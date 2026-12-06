const express = require('express');
const { z } = require('zod');
const db = require('../db');
const { authenticate, authorize } = require('../middleware/auth');
const { validate } = require('../middleware/validate');

const router = express.Router();
router.use('/dashboard', authenticate, authorize('staf', 'kepala'));

// F4 Dashboard evaluasi dampak. Setiap endpoint merujuk query di docs/erd/03_query.sql.

// Q4: tiket terjual dan pendapatan per event. Event tanpa pesanan tampil dengan angka 0.
router.get('/dashboard/ringkasan-event', async (req, res) => {
  const data = await db.query(
    `SELECT e.id_event, e.nama_event,
            COALESCE(SUM(t.jumlah), 0) AS tiket_terjual,
            COALESCE(SUM(t.jumlah * t.harga_satuan), 0) AS pendapatan
     FROM event e
     LEFT JOIN tiket t ON e.id_event = t.id_event
     GROUP BY e.id_event, e.nama_event
     ORDER BY tiket_terjual DESC, e.id_event`,
  );
  res.json({ data });
});

// Q5: event yang tiketnya terjual minimal ?min (bawaan 5).
router.get(
  '/dashboard/event-laris',
  validate({ query: z.object({ min: z.coerce.number().int().min(1).default(5) }) }),
  async (req, res) => {
    const data = await db.query(
      `SELECT e.id_event, e.nama_event, SUM(t.jumlah) AS tiket_terjual
       FROM event e
       JOIN tiket t ON e.id_event = t.id_event
       GROUP BY e.id_event, e.nama_event
       HAVING SUM(t.jumlah) >= ?
       ORDER BY tiket_terjual DESC`,
      [req.valid.query.min],
    );
    res.json({ data, meta: { min: req.valid.query.min } });
  },
);

// Q6: event dengan rata-rata lama tinggal di atas rata-rata seluruh data dampak.
router.get('/dashboard/lama-tinggal-di-atas-rata-rata', async (req, res) => {
  const data = await db.query(
    `SELECT e.id_event, e.nama_event, ROUND(AVG(d.lama_tinggal_hari), 2) AS rata_lama_tinggal
     FROM event e
     JOIN data_dampak d ON e.id_event = d.id_event
     GROUP BY e.id_event, e.nama_event
     HAVING AVG(d.lama_tinggal_hari) > (SELECT AVG(lama_tinggal_hari) FROM data_dampak)
     ORDER BY rata_lama_tinggal DESC`,
  );
  res.json({ data });
});

// Q7: wisatawan yang belum pernah memesan tiket (target promosi).
router.get('/dashboard/wisatawan-belum-memesan', async (req, res) => {
  const data = await db.query(
    `SELECT p.id_pengguna, p.nama, p.email
     FROM pengguna p
     LEFT JOIN tiket t ON p.id_pengguna = t.id_pemesan
     WHERE p.peran = 'wisatawan' AND t.id_tiket IS NULL
     ORDER BY p.nama`,
  );
  res.json({ data });
});

// Q9: peringkat penyelenggara berdasarkan tiket terjual (jalur pengguna -> event -> tiket).
router.get('/dashboard/peringkat-penyelenggara', async (req, res) => {
  const data = await db.query(
    `SELECT p.id_pengguna, p.nama AS penyelenggara, SUM(t.jumlah) AS tiket_terjual
     FROM pengguna p
     JOIN event e ON p.id_pengguna = e.id_penyelenggara
     JOIN tiket t ON e.id_event = t.id_event
     GROUP BY p.id_pengguna, p.nama
     ORDER BY tiket_terjual DESC`,
  );
  res.json({ data });
});

module.exports = router;
