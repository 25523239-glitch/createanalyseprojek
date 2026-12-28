const express = require('express');
const { z } = require('zod');
const db = require('../db');
const { authenticate, authorize } = require('../middleware/auth');
const { validate } = require('../middleware/validate');
const { tanggal } = require('../validation');

const router = express.Router();
router.use('/dashboard', authenticate, authorize('staf', 'kepala'));

const filterPeriode = z
  .object({
    dari: tanggal.optional(),
    sampai: tanggal.optional(),
    id_event: z.coerce.number().int().positive().optional(),
  })
  .refine((d) => !d.dari || !d.sampai || d.sampai >= d.dari, {
    message: 'sampai tidak boleh sebelum dari',
    path: ['sampai'],
  });

function bangunFilterEvent(query, alias = 'e') {
  const where = [];
  const params = [];
  if (query.dari) {
    where.push(`${alias}.tanggal_selesai >= ?`);
    params.push(query.dari);
  }
  if (query.sampai) {
    where.push(`${alias}.tanggal_mulai <= ?`);
    params.push(query.sampai);
  }
  if (query.id_event) {
    where.push(`${alias}.id_event = ?`);
    params.push(query.id_event);
  }
  return { klausa: where.length ? `WHERE ${where.join(' AND ')}` : '', params };
}

// F4 Dashboard evaluasi dampak. Setiap endpoint merujuk query di docs/erd/03_query.sql.

// Q4: tiket terjual dan nilai pesanan per event. Event tanpa pesanan tampil dengan angka 0.
router.get('/dashboard/ringkasan-event', validate({ query: filterPeriode }), async (req, res) => {
  const { klausa, params } = bangunFilterEvent(req.valid.query);
  const data = await db.query(
    `SELECT e.id_event, e.nama_event, e.lokasi, e.tanggal_mulai, e.tanggal_selesai,
            COALESCE(SUM(t.jumlah), 0) AS tiket_terjual,
            COALESCE(SUM(t.jumlah * t.harga_satuan), 0) AS pendapatan
     FROM event e
     LEFT JOIN tiket t ON e.id_event = t.id_event
     ${klausa}
     GROUP BY e.id_event, e.nama_event, e.lokasi, e.tanggal_mulai, e.tanggal_selesai
     ORDER BY tiket_terjual DESC, e.id_event`,
    params,
  );
  res.json({ data });
});

// Q5: event yang tiketnya terjual minimal ?min (bawaan 5).
router.get(
  '/dashboard/event-laris',
  validate({ query: filterPeriode.safeExtend({ min: z.coerce.number().int().min(1).default(5) }) }),
  async (req, res) => {
    const { min, dari, sampai, id_event } = req.valid.query;
    const { klausa, params } = bangunFilterEvent({ dari, sampai, id_event });
    const data = await db.query(
      `SELECT e.id_event, e.nama_event, SUM(t.jumlah) AS tiket_terjual
       FROM event e
       JOIN tiket t ON e.id_event = t.id_event
       ${klausa}
       GROUP BY e.id_event, e.nama_event
       HAVING SUM(t.jumlah) >= ?
       ORDER BY tiket_terjual DESC`,
      [...params, min],
    );
    res.json({ data, meta: { min } });
  },
);

// Q6: event dengan rata-rata lama tinggal di atas rata-rata seluruh data dampak.
router.get('/dashboard/lama-tinggal-di-atas-rata-rata', validate({ query: filterPeriode }), async (req, res) => {
  const { klausa, params } = bangunFilterEvent(req.valid.query);
  const data = await db.query(
    `SELECT e.id_event, e.nama_event, ROUND(AVG(d.lama_tinggal_hari), 2) AS rata_lama_tinggal
     FROM event e
     JOIN data_dampak d ON e.id_event = d.id_event
     ${klausa}
     GROUP BY e.id_event, e.nama_event
     HAVING AVG(d.lama_tinggal_hari) > (SELECT AVG(lama_tinggal_hari) FROM data_dampak)
     ORDER BY rata_lama_tinggal DESC`,
    params,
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
router.get('/dashboard/peringkat-penyelenggara', validate({ query: filterPeriode }), async (req, res) => {
  const { klausa, params } = bangunFilterEvent(req.valid.query);
  const data = await db.query(
    `SELECT p.id_pengguna, p.nama AS penyelenggara,
            COUNT(DISTINCT e.id_event) AS jumlah_event,
            SUM(t.jumlah) AS tiket_terjual,
            COALESCE(SUM(t.jumlah * t.harga_satuan), 0) AS nilai_pesanan
     FROM pengguna p
     JOIN event e ON p.id_pengguna = e.id_penyelenggara
     JOIN tiket t ON e.id_event = t.id_event
     ${klausa}
     GROUP BY p.id_pengguna, p.nama
     ORDER BY tiket_terjual DESC`,
    params,
  );
  res.json({ data });
});

// Ringkasan eksekutif terpadu untuk Kepala Dinas & Staf menggunakan data aktual database.
router.get('/dashboard/ringkasan-eksekutif', validate({ query: filterPeriode }), async (req, res) => {
  const { dari, sampai, id_event } = req.valid.query;
  const { klausa: klausaE, params: paramsE } = bangunFilterEvent({ dari, sampai, id_event }, 'e');

  const [eventRow] = await db.query(
    `SELECT COUNT(*) AS total_event,
            COUNT(DISTINCT e.id_penyelenggara) AS penyelenggara_aktif,
            SUM(CASE WHEN EXISTS (SELECT 1 FROM izin_event iz WHERE iz.id_event = e.id_event AND iz.status = 'disetujui') THEN 1 ELSE 0 END) AS berizin_disetujui,
            SUM(CASE WHEN NOT EXISTS (SELECT 1 FROM izin_event iz WHERE iz.id_event = e.id_event AND iz.status = 'disetujui') THEN 1 ELSE 0 END) AS belum_berizin,
            SUM(CASE WHEN e.tanggal_mulai > CURDATE() THEN 1 ELSE 0 END) AS akan_datang,
            SUM(CASE WHEN e.tanggal_mulai <= CURDATE() AND e.tanggal_selesai >= CURDATE() THEN 1 ELSE 0 END) AS sedang_berlangsung,
            SUM(CASE WHEN e.tanggal_selesai < CURDATE() THEN 1 ELSE 0 END) AS sudah_selesai,
            SUM(CASE WHEN EXISTS (SELECT 1 FROM data_dampak dd WHERE dd.id_event = e.id_event) THEN 1 ELSE 0 END) AS sudah_dievaluasi,
            SUM(CASE WHEN NOT EXISTS (SELECT 1 FROM data_dampak dd WHERE dd.id_event = e.id_event) THEN 1 ELSE 0 END) AS belum_dievaluasi
     FROM event e ${klausaE}`,
    paramsE,
  );

  const [orgCountRow] = await db.query(
    "SELECT COUNT(*) AS total_penyelenggara FROM pengguna WHERE peran = 'penyelenggara'",
  );

  const [izinRow] = await db.query(
    `SELECT COUNT(*) AS total,
            SUM(CASE WHEN i.status = 'diajukan' THEN 1 ELSE 0 END) AS diajukan,
            SUM(CASE WHEN i.status = 'disetujui' THEN 1 ELSE 0 END) AS disetujui,
            SUM(CASE WHEN i.status = 'ditolak' THEN 1 ELSE 0 END) AS ditolak
     FROM izin_event i
     JOIN event e ON i.id_event = e.id_event
     ${klausaE}`,
    paramsE,
  );

  const [kerjaRow] = await db.query(
    `SELECT COUNT(*) AS total,
            SUM(CASE WHEN ks.status = 'diajukan' THEN 1 ELSE 0 END) AS diajukan,
            SUM(CASE WHEN ks.status = 'disetujui' THEN 1 ELSE 0 END) AS disetujui,
            SUM(CASE WHEN ks.status = 'ditolak' THEN 1 ELSE 0 END) AS ditolak,
            COALESCE(SUM(CASE WHEN ks.status = 'disetujui' THEN ks.jumlah_tiket_diajukan ELSE 0 END), 0) AS total_kuota_disetujui
     FROM kerja_sama_tiket ks
     JOIN event e ON ks.id_event = e.id_event
     ${klausaE}`,
    paramsE,
  );

  const [tiketRow] = await db.query(
    `SELECT COUNT(t.id_tiket) AS total_transaksi,
            COALESCE(SUM(t.jumlah), 0) AS total_tiket_dipesan,
            COALESCE(SUM(t.jumlah * t.harga_satuan), 0) AS nilai_pesanan_bruto
     FROM tiket t
     JOIN event e ON t.id_event = e.id_event
     ${klausaE}`,
    paramsE,
  );

  const [dampakRow] = await db.query(
    `SELECT COUNT(d.id_dampak) AS jumlah_laporan_dampak,
            COUNT(DISTINCT d.id_event) AS total_event_terevaluasi,
            COALESCE(SUM(d.jumlah_pengunjung), 0) AS total_pengunjung_tercatat,
            ROUND(AVG(d.lama_tinggal_hari), 2) AS rata_lama_tinggal_hari,
            ROUND(AVG(d.pengeluaran_rata_rata), 0) AS rata_pengeluaran_rupiah,
            ROUND(AVG(d.persepsi_warga_persen), 2) AS rata_persepsi_warga_persen,
            COUNT(d.persepsi_warga_persen) AS jumlah_survei_persepsi
     FROM data_dampak d
     JOIN event e ON d.id_event = e.id_event
     ${klausaE}`,
    paramsE,
  );

  const perbandingan_event_raw = await db.query(
    `SELECT e.id_event, e.nama_event, e.lokasi, e.tanggal_mulai, e.tanggal_selesai, e.harga_tiket,
            p.nama AS penyelenggara,
            (SELECT i.status FROM izin_event i WHERE i.id_event = e.id_event ORDER BY i.id_izin DESC LIMIT 1) AS status_izin,
            (SELECT ks.status FROM kerja_sama_tiket ks WHERE ks.id_event = e.id_event ORDER BY ks.id_kerja_sama DESC LIMIT 1) AS status_kerja_sama,
            (SELECT ks.jumlah_tiket_diajukan FROM kerja_sama_tiket ks WHERE ks.id_event = e.id_event AND ks.status = 'disetujui' ORDER BY ks.id_kerja_sama DESC LIMIT 1) AS kuota_tiket,
            COALESCE((SELECT SUM(t.jumlah) FROM tiket t WHERE t.id_event = e.id_event), 0) AS tiket_terjual,
            COALESCE((SELECT SUM(t.jumlah * t.harga_satuan) FROM tiket t WHERE t.id_event = e.id_event), 0) AS nilai_pesanan,
            (SELECT d.jumlah_pengunjung FROM data_dampak d WHERE d.id_event = e.id_event ORDER BY d.tanggal_catat DESC, d.id_dampak DESC LIMIT 1) AS pengunjung_terbaru,
            COALESCE((SELECT SUM(d.jumlah_pengunjung) FROM data_dampak d WHERE d.id_event = e.id_event), 0) AS total_pengunjung,
            (SELECT ROUND(AVG(d.lama_tinggal_hari), 2) FROM data_dampak d WHERE d.id_event = e.id_event) AS rata_lama_tinggal,
            (SELECT ROUND(AVG(d.pengeluaran_rata_rata), 0) FROM data_dampak d WHERE d.id_event = e.id_event) AS rata_pengeluaran,
            (SELECT ROUND(AVG(d.persepsi_warga_persen), 2) FROM data_dampak d WHERE d.id_event = e.id_event) AS rata_persepsi_warga,
            (SELECT COUNT(*) FROM data_dampak d WHERE d.id_event = e.id_event) AS jumlah_laporan_dampak,
            (e.tanggal_selesai < CURDATE()) AS sudah_selesai,
            (e.tanggal_mulai <= CURDATE() AND e.tanggal_selesai >= CURDATE()) AS sedang_berlangsung,
            (e.tanggal_mulai > CURDATE()) AS akan_datang
     FROM event e
     JOIN pengguna p ON e.id_penyelenggara = p.id_pengguna
     ${klausaE}
     ORDER BY COALESCE(pengunjung_terbaru, 0) DESC, e.tanggal_mulai ASC`,
    paramsE,
  );

  const perbandingan_event = perbandingan_event_raw.map((row) => ({
    ...row,
    kuota_tiket: row.kuota_tiket != null ? Number(row.kuota_tiket) : null,
    tiket_terjual: Number(row.tiket_terjual ?? 0),
    nilai_pesanan: Number(row.nilai_pesanan ?? 0),
    pengunjung_terbaru: row.pengunjung_terbaru != null ? Number(row.pengunjung_terbaru) : null,
    total_pengunjung: Number(row.total_pengunjung ?? 0),
    rata_lama_tinggal: row.rata_lama_tinggal != null ? Number(row.rata_lama_tinggal) : null,
    rata_pengeluaran: row.rata_pengeluaran != null ? Number(row.rata_pengeluaran) : null,
    rata_persepsi_warga: row.rata_persepsi_warga != null ? Number(row.rata_persepsi_warga) : null,
    jumlah_laporan_dampak: Number(row.jumlah_laporan_dampak ?? 0),
    sudah_selesai: Boolean(row.sudah_selesai),
    sedang_berlangsung: Boolean(row.sedang_berlangsung),
    akan_datang: Boolean(row.akan_datang),
  }));

  // Hitung agregasi berbasis snapshot terbaru per event untuk mencegah double counting
  // apabila satu event memiliki lebih dari satu baris pencatatan evaluasi berkala.
  const evaluatedEvents = perbandingan_event.filter((ev) => ev.jumlah_laporan_dampak > 0);
  const totalPengunjungTerbaruPerEvent = evaluatedEvents.reduce((sum, ev) => sum + (ev.pengunjung_terbaru ?? 0), 0);
  const jumlahEventMultiEvaluasi = evaluatedEvents.filter((ev) => ev.jumlah_laporan_dampak > 1).length;

  const tren_dampak = await db.query(
    `SELECT d.id_dampak, d.id_event, e.nama_event, d.tanggal_catat,
            d.jumlah_pengunjung, d.lama_tinggal_hari, d.pengeluaran_rata_rata,
            d.persepsi_warga_persen, d.sumber_data
     FROM data_dampak d
     JOIN event e ON d.id_event = e.id_event
     ${klausaE}
     ORDER BY d.tanggal_catat ASC, d.id_dampak ASC`,
    paramsE,
  );

  const tren_pemesanan_raw = await db.query(
    `SELECT DATE_FORMAT(t.tanggal_pesan, '%Y-%m-%d') AS tanggal,
            COUNT(t.id_tiket) AS jumlah_transaksi,
            COALESCE(SUM(t.jumlah), 0) AS tiket_dipesan,
            COALESCE(SUM(t.jumlah * t.harga_satuan), 0) AS nilai_pesanan
     FROM tiket t
     JOIN event e ON t.id_event = e.id_event
     ${klausaE}
     GROUP BY DATE_FORMAT(t.tanggal_pesan, '%Y-%m-%d')
     ORDER BY tanggal ASC`,
    paramsE,
  );
  const tren_pemesanan = tren_pemesanan_raw.map((row) => ({
    tanggal: row.tanggal,
    jumlah_transaksi: Number(row.jumlah_transaksi ?? 0),
    tiket_dipesan: Number(row.tiket_dipesan ?? 0),
    nilai_pesanan: Number(row.nilai_pesanan ?? 0),
  }));

  res.json({
    data: {
      event: {
        total_event: Number(eventRow?.total_event ?? 0),
        total_penyelenggara: Number(orgCountRow?.total_penyelenggara ?? 0),
        penyelenggara_aktif: Number(eventRow?.penyelenggara_aktif ?? 0),
        berizin_disetujui: Number(eventRow?.berizin_disetujui ?? 0),
        belum_berizin: Number(eventRow?.belum_berizin ?? 0),
        akan_datang: Number(eventRow?.akan_datang ?? 0),
        sedang_berlangsung: Number(eventRow?.sedang_berlangsung ?? 0),
        sudah_selesai: Number(eventRow?.sudah_selesai ?? 0),
        sudah_dievaluasi: Number(eventRow?.sudah_dievaluasi ?? 0),
        belum_dievaluasi: Number(eventRow?.belum_dievaluasi ?? 0),
      },
      perizinan: {
        total: Number(izinRow?.total ?? 0),
        diajukan: Number(izinRow?.diajukan ?? 0),
        disetujui: Number(izinRow?.disetujui ?? 0),
        ditolak: Number(izinRow?.ditolak ?? 0),
      },
      kerja_sama: {
        total: Number(kerjaRow?.total ?? 0),
        diajukan: Number(kerjaRow?.diajukan ?? 0),
        disetujui: Number(kerjaRow?.disetujui ?? 0),
        ditolak: Number(kerjaRow?.ditolak ?? 0),
        total_kuota_disetujui: Number(kerjaRow?.total_kuota_disetujui ?? 0),
      },
      pemesanan_tiket: {
        total_transaksi: Number(tiketRow?.total_transaksi ?? 0),
        total_tiket_dipesan: Number(tiketRow?.total_tiket_dipesan ?? 0),
        nilai_pesanan_bruto: Number(tiketRow?.nilai_pesanan_bruto ?? 0),
      },
      dampak_pariwisata: {
        jumlah_laporan_dampak: Number(dampakRow?.jumlah_laporan_dampak ?? 0),
        total_event_terevaluasi: Number(dampakRow?.total_event_terevaluasi ?? 0),
        jumlah_event_multi_evaluasi: jumlahEventMultiEvaluasi,
        total_pengunjung_terbaru_per_event: totalPengunjungTerbaruPerEvent,
        total_pengunjung_tercatat: Number(dampakRow?.total_pengunjung_tercatat ?? 0),
        rata_lama_tinggal_hari: dampakRow?.rata_lama_tinggal_hari != null ? Number(dampakRow.rata_lama_tinggal_hari) : null,
        rata_pengeluaran_rupiah: dampakRow?.rata_pengeluaran_rupiah != null ? Number(dampakRow.rata_pengeluaran_rupiah) : null,
        rata_persepsi_warga_persen:
          dampakRow?.rata_persepsi_warga_persen != null ? Number(dampakRow.rata_persepsi_warga_persen) : null,
        jumlah_survei_persepsi: Number(dampakRow?.jumlah_survei_persepsi ?? 0),
      },
      perbandingan_event,
      tren_dampak,
      tren_pemesanan,
    },
  });
});

module.exports = router;
