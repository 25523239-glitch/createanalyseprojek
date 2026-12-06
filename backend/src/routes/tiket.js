const express = require('express');
const crypto = require('crypto');
const { z } = require('zod');
const db = require('../db');
const { notFound, forbidden, conflict } = require('../utils/errors');
const { authenticate, authorize } = require('../middleware/auth');
const { validate } = require('../middleware/validate');
const { idParam, paginasi } = require('../validation');
const { ambilEvent, pastikanPemilik } = require('./events');

const router = express.Router();

const pesanSchema = z.object({
  id_event: z.number().int().positive(),
  jumlah: z.number().int().min(1).max(20),
});

const SELECT_TIKET = `
  SELECT t.id_tiket, t.kode_tiket, t.id_event, e.nama_event, e.lokasi, e.tanggal_mulai, e.tanggal_selesai,
         t.id_pemesan, t.jumlah, t.harga_satuan, t.jumlah * t.harga_satuan AS total, t.tanggal_pesan
  FROM tiket t
  JOIN event e ON t.id_event = e.id_event`;

// F5 Pemesanan tiket. Satu pesanan = satu baris dengan satu kode unik.
// Harga disalin ke harga_satuan saat pesan (catatan historis, tidak ikut berubah bila harga event diubah).
router.post('/tiket', authenticate, authorize('wisatawan'), validate({ body: pesanSchema }), async (req, res) => {
  const { id_event, jumlah } = req.valid.body;
  const kode = `TKT-${crypto.randomBytes(5).toString('hex').toUpperCase()}`;

  const idTiket = await db.withTransaction(async (conn) => {
    const [[event]] = await conn.query(
      'SELECT harga_tiket, tanggal_selesai >= CURDATE() AS masih_berlaku FROM event WHERE id_event = ? LOCK IN SHARE MODE',
      [id_event],
    );
    if (!event) throw notFound('Event tidak ditemukan');
    if (!event.masih_berlaku) throw conflict('Event sudah selesai, tiket tidak bisa dipesan');

    const [izin] = await conn.query(
      "SELECT 1 FROM izin_event WHERE id_event = ? AND status = 'disetujui' LIMIT 1",
      [id_event],
    );
    if (izin.length === 0) throw conflict('Event belum mendapat izin, tiket belum bisa dipesan');

    const [hasil] = await conn.query(
      'INSERT INTO tiket (kode_tiket, id_event, id_pemesan, jumlah, harga_satuan) VALUES (?, ?, ?, ?, ?)',
      [kode, id_event, req.user.id, jumlah, event.harga_tiket],
    );
    return hasil.insertId;
  });

  const [data] = await db.query(`${SELECT_TIKET} WHERE t.id_tiket = ?`, [idTiket]);
  res.status(201).json({ data });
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

// Riwayat pemesan per event (Q8, diperumum untuk semua event).
router.get(
  '/events/:id/tiket',
  authenticate,
  authorize('penyelenggara', 'staf', 'kepala'),
  validate({ params: idParam, query: z.object(paginasi) }),
  async (req, res) => {
    const event = await ambilEvent(req.valid.params.id);
    if (req.user.peran === 'penyelenggara') pastikanPemilik(event, req.user);
    const { limit, offset } = req.valid.query;
    const data = await db.query(
      `SELECT t.id_tiket, t.kode_tiket, t.jumlah, t.harga_satuan, t.jumlah * t.harga_satuan AS total, t.tanggal_pesan,
              p.id_pengguna AS id_pemesan, p.nama AS nama_pemesan, p.email AS email_pemesan
       FROM tiket t
       JOIN pengguna p ON t.id_pemesan = p.id_pengguna
       WHERE t.id_event = ?
       ORDER BY t.tanggal_pesan, t.id_tiket LIMIT ? OFFSET ?`,
      [event.id_event, limit, offset],
    );
    res.json({ data, meta: { limit, offset, jumlah: data.length } });
  },
);

module.exports = router;
