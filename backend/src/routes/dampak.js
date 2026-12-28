const express = require('express');
const { z } = require('zod');
const db = require('../db');
const { notFound } = require('../utils/errors');
const { updateById } = require('../utils/sql');
const { authenticate, authorize } = require('../middleware/auth');
const { validate } = require('../middleware/validate');
const { tanggal, idParam, paginasi } = require('../validation');

const router = express.Router();
const staf = [authenticate, authorize('staf')];
const stafDanKepala = [authenticate, authorize('staf', 'kepala')];

const dasarDampak = z.object({
  id_event: z.number().int().positive(),
  tanggal_catat: tanggal,
  jumlah_pengunjung: z.number().int().min(0).max(4294967295),
  lama_tinggal_hari: z.number().min(0).max(999.99),
  pengeluaran_rata_rata: z.number().int().min(0).max(4294967295), // Rupiah
  persepsi_warga_persen: z.number().min(0).max(100).nullish(),
  sumber_data: z.string().trim().min(1).max(50),
});

// Default hanya di skema buat. Zod 4 tetap menerapkan default pada .partial(), yang akan menimpa nilai lama saat PATCH.
const buatSchema = dasarDampak.extend({ sumber_data: dasarDampak.shape.sumber_data.default('input staf') });
const ubahSchema = dasarDampak
  .omit({ id_event: true })
  .partial()
  .refine((d) => Object.keys(d).length > 0, { message: 'Kirim minimal satu field yang diubah' });

const SELECT = `
  SELECT d.*, e.nama_event, e.lokasi, e.tanggal_mulai, e.tanggal_selesai,
         org.nama AS penyelenggara, p.nama AS pencatat
  FROM data_dampak d
  JOIN event e ON d.id_event = e.id_event
  JOIN pengguna org ON e.id_penyelenggara = org.id_pengguna
  JOIN pengguna p ON d.id_pencatat = p.id_pengguna`;

async function ambil(id) {
  const [baris] = await db.query(`${SELECT} WHERE d.id_dampak = ?`, [id]);
  if (!baris) throw notFound('Data dampak tidak ditemukan');
  return baris;
}

// F3 Daftar event yang belum punya data dampak (Q3). Harus didaftarkan sebelum '/dampak/:id'.
// Event yang sudah selesai diprioritaskan paling atas agar segera dievaluasi staf.
router.get('/dampak/event-tanpa-data', ...stafDanKepala, async (req, res) => {
  const rows = await db.query(
    `SELECT e.id_event, e.nama_event, e.lokasi, e.tanggal_mulai, e.tanggal_selesai, e.harga_tiket,
            e.id_penyelenggara, p.nama AS penyelenggara,
            (SELECT i.status FROM izin_event i WHERE i.id_event = e.id_event ORDER BY i.id_izin DESC LIMIT 1) AS status_izin,
            (e.tanggal_selesai < CURDATE()) AS sudah_selesai,
            (e.tanggal_mulai <= CURDATE() AND e.tanggal_selesai >= CURDATE()) AS sedang_berlangsung,
            (e.tanggal_mulai > CURDATE()) AS akan_datang
     FROM event e
     JOIN pengguna p ON e.id_penyelenggara = p.id_pengguna
     LEFT JOIN data_dampak d ON e.id_event = d.id_event
     WHERE d.id_dampak IS NULL
     ORDER BY (e.tanggal_selesai < CURDATE()) DESC, e.tanggal_selesai DESC, e.tanggal_mulai ASC`,
  );
  const data = rows.map((r) => ({
    ...r,
    sudah_selesai: Boolean(r.sudah_selesai),
    sedang_berlangsung: Boolean(r.sedang_berlangsung),
    akan_datang: Boolean(r.akan_datang),
  }));
  res.json({ data });
});

router.get(
  '/dampak',
  ...stafDanKepala,
  validate({
    query: z.object({
      id_event: z.coerce.number().int().positive().optional(),
      q: z.string().trim().max(100).optional(),
      dari: tanggal.optional(),
      sampai: tanggal.optional(),
      ...paginasi,
    }),
  }),
  async (req, res) => {
    const { id_event, q, dari, sampai, limit, offset } = req.valid.query;
    const where = [];
    const params = [];
    if (id_event) {
      where.push('d.id_event = ?');
      params.push(id_event);
    }
    if (q) {
      where.push('(e.nama_event LIKE ? OR e.lokasi LIKE ? OR d.sumber_data LIKE ? OR p.nama LIKE ?)');
      params.push(`%${q}%`, `%${q}%`, `%${q}%`, `%${q}%`);
    }
    if (dari) {
      where.push('d.tanggal_catat >= ?');
      params.push(dari);
    }
    if (sampai) {
      where.push('d.tanggal_catat <= ?');
      params.push(sampai);
    }
    const klausa = where.length ? `WHERE ${where.join(' AND ')}` : '';
    const [countRow] = await db.query(
      `SELECT COUNT(*) AS total
       FROM data_dampak d
       JOIN event e ON d.id_event = e.id_event
       JOIN pengguna p ON d.id_pencatat = p.id_pengguna
       ${klausa}`,
      params,
    );
    const data = await db.query(`${SELECT} ${klausa} ORDER BY d.tanggal_catat DESC, d.id_dampak DESC LIMIT ? OFFSET ?`, [
      ...params,
      limit,
      offset,
    ]);
    const total = Number(countRow?.total ?? data.length);
    res.json({ data, meta: { limit, offset, jumlah: data.length, total } });
  },
);

router.get('/dampak/:id', ...stafDanKepala, validate({ params: idParam }), async (req, res) => {
  res.json({ data: await ambil(req.valid.params.id) });
});

router.post('/dampak', ...staf, validate({ body: buatSchema }), async (req, res) => {
  const d = req.valid.body;
  const [hasil] = await db.pool.query('INSERT INTO data_dampak SET ?', [
    { ...d, persepsi_warga_persen: d.persepsi_warga_persen ?? null, id_pencatat: req.user.id },
  ]);
  res.status(201).json({ data: await ambil(hasil.insertId) });
});

router.patch('/dampak/:id', ...staf, validate({ params: idParam, body: ubahSchema }), async (req, res) => {
  await ambil(req.valid.params.id);
  await updateById(db.pool, 'data_dampak', 'id_dampak', req.valid.params.id, req.valid.body);
  res.json({ data: await ambil(req.valid.params.id) });
});

router.delete('/dampak/:id', ...staf, validate({ params: idParam }), async (req, res) => {
  await ambil(req.valid.params.id);
  await db.pool.query('DELETE FROM data_dampak WHERE id_dampak = ?', [req.valid.params.id]);
  res.status(204).end();
});

module.exports = router;
