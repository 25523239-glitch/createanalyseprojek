const express = require('express');
const { z } = require('zod');
const db = require('../db');
const { notFound, conflict } = require('../utils/errors');
const { authenticate, authorize } = require('../middleware/auth');
const { validate } = require('../middleware/validate');
const { idParam, paginasi, statusPersetujuan } = require('../validation');
const { ambilEvent, pastikanPemilik } = require('./events');

// Izin event (F2) dan kerja sama tiket punya alur yang sama:
// penyelenggara mengajukan -> staf memproses (disetujui/ditolak) -> penyelenggara dan kepala memantau.
// Fungsi ini membuat kedua router dari satu konfigurasi. Nilai cfg hanya konstanta dari kode.
function buatRouterPersetujuan(cfg) {
  const { table, pk, basePath, nestedPath, label, createSchema, createColumns, processSchema, processColumns, blockStatuses } = cfg;
  const router = express.Router();
  const wajibLogin = [authenticate, authorize('penyelenggara', 'staf', 'kepala')];

  const SELECT = `
    SELECT t.*, e.nama_event, e.id_penyelenggara, s.nama AS diproses_oleh
    FROM ${table} t
    JOIN event e ON t.id_event = e.id_event
    LEFT JOIN pengguna s ON t.id_pemroses = s.id_pengguna`;

  // Penyelenggara hanya melihat pengajuan untuk event miliknya.
  function batasan(user) {
    return user.peran === 'penyelenggara' ? [' AND e.id_penyelenggara = ?', [user.id]] : ['', []];
  }

  async function ambil(id, user) {
    const [sqlBatas, paramBatas] = batasan(user);
    const [baris] = await db.query(`${SELECT} WHERE t.${pk} = ?${sqlBatas}`, [id, ...paramBatas]);
    if (!baris) throw notFound(`${label} tidak ditemukan`);
    return baris;
  }

  router.post(
    `/events/:id/${nestedPath}`,
    authenticate,
    authorize('penyelenggara'),
    validate({ params: idParam, body: createSchema }),
    async (req, res) => {
      const event = await ambilEvent(req.valid.params.id);
      pastikanPemilik(event, req.user);

      const placeholders = blockStatuses.map(() => '?').join(',');
      const [ada] = await db.query(
        `SELECT ${pk} FROM ${table} WHERE id_event = ? AND status IN (${placeholders}) LIMIT 1`,
        [event.id_event, ...blockStatuses],
      );
      if (ada) throw conflict(`Event ini sudah punya ${label} berstatus ${blockStatuses.join(' atau ')}`);

      const kolom = ['id_event', 'tanggal_pengajuan', ...createColumns];
      const nilai = [event.id_event, ...createColumns.map((c) => req.valid.body[c] ?? null)];
      const [hasil] = await db.pool.query(
        `INSERT INTO ${table} (${kolom.join(',')}) VALUES (?, CURDATE()${createColumns.map(() => ', ?').join('')})`,
        nilai,
      );
      res.status(201).json({ data: await ambil(hasil.insertId, req.user) });
    },
  );

  const listQuery = z.object({
    status: statusPersetujuan.optional(),
    id_event: z.coerce.number().int().positive().optional(),
    ...paginasi,
  });

  router.get(`/${basePath}`, ...wajibLogin, validate({ query: listQuery }), async (req, res) => {
    const { status, id_event, limit, offset } = req.valid.query;
    const [sqlBatas, paramBatas] = batasan(req.user);
    const where = [`1=1${sqlBatas}`];
    const params = [...paramBatas];
    if (status) {
      where.push('t.status = ?');
      params.push(status);
    }
    if (id_event) {
      where.push('t.id_event = ?');
      params.push(id_event);
    }
    const [countRow] = await db.query(
      `SELECT COUNT(*) AS total FROM ${table} t JOIN event e ON t.id_event = e.id_event WHERE ${where.join(' AND ')}`,
      params,
    );
    const data = await db.query(
      `${SELECT} WHERE ${where.join(' AND ')} ORDER BY t.tanggal_pengajuan DESC, t.${pk} DESC LIMIT ? OFFSET ?`,
      [...params, limit, offset],
    );
    const total = Number(countRow?.total ?? data.length);
    res.json({ data, meta: { limit, offset, jumlah: data.length, total } });
  });

  router.get(`/${basePath}/:id`, ...wajibLogin, validate({ params: idParam }), async (req, res) => {
    res.json({ data: await ambil(req.valid.params.id, req.user) });
  });

  // Hanya staf. Pengajuan yang sudah diproses tidak bisa diproses ulang (penyelenggara mengajukan ulang).
  router.patch(
    `/${basePath}/:id/proses`,
    authenticate,
    authorize('staf'),
    validate({ params: idParam, body: processSchema }),
    async (req, res) => {
      const id = req.valid.params.id;
      await ambil(id, req.user);
      const set = ['status = ?', 'id_pemroses = ?', 'tanggal_diproses = GREATEST(CURDATE(), tanggal_pengajuan)'];
      const params = [req.valid.body.status, req.user.id];
      for (const c of processColumns) {
        set.push(`${c} = ?`);
        params.push(req.valid.body[c] ?? null);
      }
      const [hasil] = await db.pool.query(
        `UPDATE ${table} SET ${set.join(', ')} WHERE ${pk} = ? AND status = 'diajukan'`,
        [...params, id],
      );
      if (hasil.affectedRows === 0) throw conflict(`${label} ini sudah diproses`);
      res.json({ data: await ambil(id, req.user) });
    },
  );

  return router;
}

module.exports = { buatRouterPersetujuan };
