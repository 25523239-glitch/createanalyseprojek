const express = require('express');
const { z } = require('zod');
const db = require('../db');
const { notFound, forbidden, HttpError } = require('../utils/errors');
const { updateById } = require('../utils/sql');
const { authenticate, authorize } = require('../middleware/auth');
const { validate } = require('../middleware/validate');
const { tanggal, idParam, paginasi } = require('../validation');

const router = express.Router();

const dasarEvent = z.object({
  nama_event: z.string().trim().min(1).max(150),
  deskripsi: z.string().trim().max(65535).nullish(),
  lokasi: z.string().trim().min(1).max(150),
  tanggal_mulai: tanggal,
  tanggal_selesai: tanggal,
  harga_tiket: z.number().int().min(0).max(4294967295),
});

const urutanTanggal = (d) => !d.tanggal_mulai || !d.tanggal_selesai || d.tanggal_selesai >= d.tanggal_mulai;
const pesanTanggal = { message: 'tanggal_selesai tidak boleh sebelum tanggal_mulai', path: ['tanggal_selesai'] };

const buatEventSchema = dasarEvent.refine(urutanTanggal, pesanTanggal);
const ubahEventSchema = dasarEvent
  .partial()
  .refine((d) => Object.keys(d).length > 0, { message: 'Kirim minimal satu field yang diubah' });

const listQuery = z.object({
  q: z.string().trim().max(100).optional(),
  id_penyelenggara: z.coerce.number().int().positive().optional(),
  dari: tanggal.optional(),
  sampai: tanggal.optional(),
  ...paginasi,
});

const SELECT_EVENT = `
  SELECT e.id_event, e.nama_event, e.deskripsi, e.lokasi, e.tanggal_mulai, e.tanggal_selesai,
         e.harga_tiket, e.id_penyelenggara, p.nama AS penyelenggara
  FROM event e
  JOIN pengguna p ON e.id_penyelenggara = p.id_pengguna`;

async function ambilEvent(id) {
  const [event] = await db.query(`${SELECT_EVENT} WHERE e.id_event = ?`, [id]);
  if (!event) throw notFound('Event tidak ditemukan');
  return event;
}

function pastikanPemilik(event, user) {
  if (event.id_penyelenggara !== user.id) throw forbidden('Event ini bukan milik Anda');
}

// F1 Kalender event (Q1). Terbuka untuk umum.
router.get('/events', validate({ query: listQuery }), async (req, res) => {
  const { q, id_penyelenggara, dari, sampai, limit, offset } = req.valid.query;
  const where = [];
  const params = [];
  if (q) {
    where.push('(e.nama_event LIKE ? OR e.lokasi LIKE ?)');
    params.push(`%${q}%`, `%${q}%`);
  }
  if (id_penyelenggara) {
    where.push('e.id_penyelenggara = ?');
    params.push(id_penyelenggara);
  }
  if (dari) {
    where.push('e.tanggal_selesai >= ?');
    params.push(dari);
  }
  if (sampai) {
    where.push('e.tanggal_mulai <= ?');
    params.push(sampai);
  }
  const klausa = where.length ? `WHERE ${where.join(' AND ')}` : '';
  const data = await db.query(`${SELECT_EVENT} ${klausa} ORDER BY e.tanggal_mulai, e.id_event LIMIT ? OFFSET ?`, [
    ...params,
    limit,
    offset,
  ]);
  res.json({ data, meta: { limit, offset, jumlah: data.length } });
});

router.get('/events/:id', validate({ params: idParam }), async (req, res) => {
  res.json({ data: await ambilEvent(req.valid.params.id) });
});

router.post(
  '/events',
  authenticate,
  authorize('penyelenggara'),
  validate({ body: buatEventSchema }),
  async (req, res) => {
    const d = req.valid.body;
    const [hasil] = await db.pool.query('INSERT INTO event SET ?', [
      { ...d, deskripsi: d.deskripsi ?? null, id_penyelenggara: req.user.id },
    ]);
    res.status(201).json({ data: await ambilEvent(hasil.insertId) });
  },
);

router.patch(
  '/events/:id',
  authenticate,
  authorize('penyelenggara'),
  validate({ params: idParam, body: ubahEventSchema }),
  async (req, res) => {
    const event = await ambilEvent(req.valid.params.id);
    pastikanPemilik(event, req.user);
    const gabungan = { ...event, ...req.valid.body };
    if (gabungan.tanggal_selesai < gabungan.tanggal_mulai) {
      throw new HttpError(400, pesanTanggal.message, 'VALIDASI_GAGAL');
    }
    await updateById(db.pool, 'event', 'id_event', event.id_event, req.valid.body);
    res.json({ data: await ambilEvent(event.id_event) });
  },
);

// Skema memakai ON DELETE RESTRICT: event yang sudah punya izin, tiket, atau data dampak ditolak (409).
router.delete(
  '/events/:id',
  authenticate,
  authorize('penyelenggara'),
  validate({ params: idParam }),
  async (req, res) => {
    const event = await ambilEvent(req.valid.params.id);
    pastikanPemilik(event, req.user);
    await db.pool.query('DELETE FROM event WHERE id_event = ?', [event.id_event]);
    res.status(204).end();
  },
);

module.exports = router;
module.exports.ambilEvent = ambilEvent;
module.exports.pastikanPemilik = pastikanPemilik;
