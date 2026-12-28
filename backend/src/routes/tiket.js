const express = require('express');
const crypto = require('crypto');
const { z } = require('zod');
const db = require('../db');
const { notFound, forbidden, conflict } = require('../utils/errors');
const { authenticate, authorize } = require('../middleware/auth');
const { validate } = require('../middleware/validate');
const { createRateLimiter } = require('../middleware/rateLimit');
const { idParam, paginasi, tanggal } = require('../validation');
const { ambilEvent, pastikanPemilik } = require('./events');

const router = express.Router();

const pesanLimiter = createRateLimiter({
  windowMs: 60 * 1000,
  max: 20,
  pesan: 'Terlalu banyak permintaan pemesanan tiket. Silakan tunggu sebentar.',
});

// Cache idempotensi jangka pendek (10 menit) untuk mencegah pemesanan ganda akibat repeated request.
const idempotencyCache = new Map();
const IDEMPOTENCY_TTL_MS = 10 * 60 * 1000;

const pesanSchema = z.object({
  id_event: z.number().int().positive(),
  jumlah: z.number().int().min(1).max(20),
});

const SELECT_TIKET = `
  SELECT t.id_tiket, t.kode_tiket, t.id_event, e.nama_event, e.lokasi, e.tanggal_mulai, e.tanggal_selesai,
         p.nama AS penyelenggara, t.id_pemesan, pm.nama AS nama_pemesan, pm.email AS email_pemesan,
         t.jumlah, t.harga_satuan, t.jumlah * t.harga_satuan AS total, t.tanggal_pesan
  FROM tiket t
  JOIN event e ON t.id_event = e.id_event
  JOIN pengguna p ON e.id_penyelenggara = p.id_pengguna
  JOIN pengguna pm ON t.id_pemesan = pm.id_pengguna`;

// F5 Pemesanan tiket. Satu pesanan = satu baris dengan satu kode unik.
// Harga disalin ke harga_satuan saat pesan (catatan historis, tidak ikut berubah bila harga event diubah).
router.post('/tiket', authenticate, authorize('wisatawan'), pesanLimiter, validate({ body: pesanSchema }), async (req, res) => {
  const { id_event, jumlah } = req.valid.body;
  const rawIdemKey = typeof req.headers['idempotency-key'] === 'string' ? req.headers['idempotency-key'].trim() : '';
  const idemCacheKey = rawIdemKey ? `${req.user.id}:${rawIdemKey}` : null;

  if (idemCacheKey) {
    const now = Date.now();
    if (idempotencyCache.size > 500) {
      for (const [k, v] of idempotencyCache.entries()) {
        if (v.expiresAt <= now) idempotencyCache.delete(k);
      }
    }
    const existing = idempotencyCache.get(idemCacheKey);
    if (existing && existing.expiresAt > now) {
      if (existing.pending) {
        throw conflict('Permintaan pemesanan yang sama sedang diproses');
      }
      return res.status(existing.status).json({ data: existing.data });
    }
    idempotencyCache.set(idemCacheKey, { pending: true, expiresAt: now + 30000 });
  }

  try {
    const kode = `TKT-${crypto.randomBytes(5).toString('hex').toUpperCase()}`;

    const idTiket = await db.withTransaction(async (conn) => {
      const [[event]] = await conn.query(
        'SELECT harga_tiket, tanggal_selesai >= CURDATE() AS masih_berlaku FROM event WHERE id_event = ? FOR UPDATE',
        [id_event],
      );
      if (!event) throw notFound('Event tidak ditemukan');
      if (!event.masih_berlaku) throw conflict('Event sudah selesai, tiket tidak bisa dipesan');

      const [izin] = await conn.query(
        "SELECT 1 FROM izin_event WHERE id_event = ? AND status = 'disetujui' LIMIT 1",
        [id_event],
      );
      if (izin.length === 0) throw conflict('Event belum mendapat izin, tiket belum bisa dipesan');

      const [[kerjaSama]] = await conn.query(
        "SELECT id_kerja_sama, jumlah_tiket_diajukan FROM kerja_sama_tiket WHERE id_event = ? AND status = 'disetujui' ORDER BY id_kerja_sama DESC LIMIT 1",
        [id_event],
      );
      if (!kerjaSama) throw conflict('Event belum memiliki kerja sama penjualan tiket yang disetujui');

      const [[terjualRow]] = await conn.query(
        'SELECT COALESCE(SUM(jumlah), 0) AS terjual FROM tiket WHERE id_event = ?',
        [id_event],
      );
      const terjual = Number(terjualRow?.terjual ?? 0);
      const sisa = Number(kerjaSama.jumlah_tiket_diajukan) - terjual;
      if (sisa <= 0) throw conflict('Kuota tiket untuk event ini sudah habis');
      if (jumlah > sisa) throw conflict(`Kuota tiket tidak mencukupi (tersisa ${sisa} tiket)`);

      const [hasil] = await conn.query(
        'INSERT INTO tiket (kode_tiket, id_event, id_pemesan, jumlah, harga_satuan) VALUES (?, ?, ?, ?, ?)',
        [kode, id_event, req.user.id, jumlah, event.harga_tiket],
      );
      return hasil.insertId;
    });

    const [data] = await db.query(`${SELECT_TIKET} WHERE t.id_tiket = ?`, [idTiket]);
    if (idemCacheKey) {
      idempotencyCache.set(idemCacheKey, {
        pending: false,
        status: 201,
        data,
        expiresAt: Date.now() + IDEMPOTENCY_TTL_MS,
      });
    }
    res.status(201).json({ data });
  } catch (err) {
    if (idemCacheKey) idempotencyCache.delete(idemCacheKey);
    throw err;
  }
});

router.get('/tiket/saya', authenticate, validate({ query: z.object(paginasi) }), async (req, res) => {
  const { limit, offset } = req.valid.query;
  const data = await db.query(`${SELECT_TIKET} WHERE t.id_pemesan = ? ORDER BY t.tanggal_pesan DESC, t.id_tiket DESC LIMIT ? OFFSET ?`, [
    req.user.id,
    limit,
    offset,
  ]);
  res.json({ data, meta: { limit, offset, jumlah: data.length } });
});

// Pemesan, penyelenggara event itu, staf, dan kepala boleh melihat satu tiket.
router.get('/tiket/:id', authenticate, validate({ params: idParam }), async (req, res) => {
  const [tiket] = await db.query(`${SELECT_TIKET} WHERE t.id_tiket = ?`, [req.valid.params.id]);
  if (!tiket) throw notFound('Tiket tidak ditemukan');
  const { peran, id } = req.user;
  if (peran === 'wisatawan' && tiket.id_pemesan !== id) throw forbidden('Tiket ini bukan milik Anda');
  if (peran === 'penyelenggara') {
    const event = await ambilEvent(tiket.id_event);
    pastikanPemilik(event, req.user);
  }
  res.json({ data: tiket });
});

const daftarPemesanQuery = z.object({
  q: z.string().trim().max(100).optional(),
  dari: tanggal.optional(),
  sampai: tanggal.optional(),
  sort: z.enum(['tanggal_desc', 'tanggal_asc', 'jumlah_desc', 'total_desc']).default('tanggal_desc'),
  ...paginasi,
});

const ORDER_MAP_PEMESAN = {
  tanggal_desc: 't.tanggal_pesan DESC, t.id_tiket DESC',
  tanggal_asc: 't.tanggal_pesan ASC, t.id_tiket ASC',
  jumlah_desc: 't.jumlah DESC, t.tanggal_pesan DESC',
  total_desc: 'total DESC, t.tanggal_pesan DESC',
};

function bangunFilterPemesan({ q, dari, sampai }) {
  const where = [];
  const params = [];
  if (q) {
    where.push('(p.nama LIKE ? OR p.email LIKE ? OR t.kode_tiket LIKE ? OR e.nama_event LIKE ?)');
    params.push(`%${q}%`, `%${q}%`, `%${q}%`, `%${q}%`);
  }
  if (dari) {
    where.push('DATE(t.tanggal_pesan) >= ?');
    params.push(dari);
  }
  if (sampai) {
    where.push('DATE(t.tanggal_pesan) <= ?');
    params.push(sampai);
  }
  return { where, params };
}

// Riwayat pemesan lintas semua event milik penyelenggara yang sedang login.
router.get(
  '/penyelenggara/tiket',
  authenticate,
  authorize('penyelenggara'),
  validate({ query: daftarPemesanQuery.extend({ id_event: z.coerce.number().int().positive().optional() }) }),
  async (req, res) => {
    const { id_event, q, dari, sampai, sort, limit, offset } = req.valid.query;
    const baseWhere = ['e.id_penyelenggara = ?'];
    const baseParams = [req.user.id];
    if (id_event) {
      baseWhere.push('t.id_event = ?');
      baseParams.push(id_event);
    }
    const extra = bangunFilterPemesan({ q, dari, sampai });
    const whereSql = [...baseWhere, ...extra.where].join(' AND ');
    const params = [...baseParams, ...extra.params];

    const [summaryRow] = await db.query(
      `SELECT COUNT(*) AS total,
              COALESCE(SUM(t.jumlah), 0) AS total_tiket,
              COALESCE(SUM(t.jumlah * t.harga_satuan), 0) AS nilai_pesanan
       FROM tiket t
       JOIN event e ON t.id_event = e.id_event
       JOIN pengguna p ON t.id_pemesan = p.id_pengguna
       WHERE ${whereSql}`,
      params,
    );

    const data = await db.query(
      `SELECT t.id_tiket, t.kode_tiket, t.id_event, e.nama_event, e.lokasi, e.tanggal_mulai, e.tanggal_selesai,
              t.jumlah, t.harga_satuan, t.jumlah * t.harga_satuan AS total, t.tanggal_pesan,
              p.id_pengguna AS id_pemesan, p.nama AS nama_pemesan, p.email AS email_pemesan
       FROM tiket t
       JOIN event e ON t.id_event = e.id_event
       JOIN pengguna p ON t.id_pemesan = p.id_pengguna
       WHERE ${whereSql}
       ORDER BY ${ORDER_MAP_PEMESAN[sort]} LIMIT ? OFFSET ?`,
      [...params, limit, offset],
    );

    res.json({
      data,
      meta: {
        limit,
        offset,
        jumlah: data.length,
        total: Number(summaryRow?.total ?? data.length),
        total_tiket: Number(summaryRow?.total_tiket ?? 0),
        nilai_pesanan: Number(summaryRow?.nilai_pesanan ?? 0),
      },
    });
  },
);

// Riwayat pemesan per event (Q8, diperumum untuk semua event).
router.get(
  '/events/:id/tiket',
  authenticate,
  authorize('penyelenggara', 'staf', 'kepala'),
  validate({ params: idParam, query: daftarPemesanQuery }),
  async (req, res) => {
    const event = await ambilEvent(req.valid.params.id);
    if (req.user.peran === 'penyelenggara') pastikanPemilik(event, req.user);
    const { q, dari, sampai, sort, limit, offset } = req.valid.query;
    const extra = bangunFilterPemesan({ q, dari, sampai });
    const whereSql = ['t.id_event = ?', ...extra.where].join(' AND ');
    const params = [event.id_event, ...extra.params];

    const [summaryRow] = await db.query(
      `SELECT COUNT(*) AS total,
              COALESCE(SUM(t.jumlah), 0) AS total_tiket,
              COALESCE(SUM(t.jumlah * t.harga_satuan), 0) AS nilai_pesanan
       FROM tiket t
       JOIN event e ON t.id_event = e.id_event
       JOIN pengguna p ON t.id_pemesan = p.id_pengguna
       WHERE ${whereSql}`,
      params,
    );

    const data = await db.query(
      `SELECT t.id_tiket, t.kode_tiket, t.id_event, e.nama_event, e.lokasi, e.tanggal_mulai, e.tanggal_selesai,
              t.jumlah, t.harga_satuan, t.jumlah * t.harga_satuan AS total, t.tanggal_pesan,
              p.id_pengguna AS id_pemesan, p.nama AS nama_pemesan, p.email AS email_pemesan
       FROM tiket t
       JOIN event e ON t.id_event = e.id_event
       JOIN pengguna p ON t.id_pemesan = p.id_pengguna
       WHERE ${whereSql}
       ORDER BY ${ORDER_MAP_PEMESAN[sort]} LIMIT ? OFFSET ?`,
      [...params, limit, offset],
    );
    res.json({
      data,
      meta: {
        limit,
        offset,
        jumlah: data.length,
        total: Number(summaryRow?.total ?? data.length),
        total_tiket: Number(summaryRow?.total_tiket ?? 0),
        nilai_pesanan: Number(summaryRow?.nilai_pesanan ?? 0),
      },
    });
  },
);

module.exports = router;
