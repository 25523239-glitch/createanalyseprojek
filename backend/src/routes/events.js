const express = require('express');
const { z } = require('zod');
const db = require('../db');
const { notFound, forbidden, HttpError } = require('../utils/errors');
const { updateById } = require('../utils/sql');
const { authenticate, authenticateOptional, authorize } = require('../middleware/auth');
const { validate } = require('../middleware/validate');
const { tanggal, idParam, paginasi, statusPersetujuan } = require('../validation');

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
  lokasi: z.string().trim().max(150).optional(),
  id_penyelenggara: z.coerce.number().int().positive().optional(),
  dari: tanggal.optional(),
  sampai: tanggal.optional(),
  harga_min: z.coerce.number().int().min(0).optional(),
  harga_maks: z.coerce.number().int().min(0).optional(),
  status_waktu: z.enum(['akan_datang', 'berlangsung', 'selesai']).optional(),
  status_izin: z.enum(['draft', 'diajukan', 'disetujui', 'ditolak']).optional(),
  status_kerja_sama: z.enum(['belum', 'diajukan', 'disetujui', 'ditolak']).optional(),
  status_evaluasi: z.enum(['belum', 'sudah']).optional(),
  hanya_bisa_dipesan: z.enum(['true', 'false']).optional(),
  scope: z.enum(['publik', 'saya', 'semua']).default('publik'),
  sort: z.enum(['tanggal_asc', 'tanggal_desc', 'harga_asc', 'harga_desc', 'populer', 'terbaru']).default('tanggal_asc'),
  ...paginasi,
});

const SELECT_EVENT = `
  SELECT e.id_event, e.nama_event, e.deskripsi, e.lokasi, e.tanggal_mulai, e.tanggal_selesai,
         e.harga_tiket, e.id_penyelenggara, p.nama AS penyelenggara, p.email AS email_penyelenggara,
         (SELECT i.status FROM izin_event i WHERE i.id_event = e.id_event ORDER BY i.id_izin DESC LIMIT 1) AS status_izin,
         (SELECT i.catatan FROM izin_event i WHERE i.id_event = e.id_event ORDER BY i.id_izin DESC LIMIT 1) AS catatan_izin,
         (SELECT ks.status FROM kerja_sama_tiket ks WHERE ks.id_event = e.id_event ORDER BY ks.id_kerja_sama DESC LIMIT 1) AS status_kerja_sama,
         (SELECT ks.jumlah_tiket_diajukan FROM kerja_sama_tiket ks WHERE ks.id_event = e.id_event AND ks.status = 'disetujui' ORDER BY ks.id_kerja_sama DESC LIMIT 1) AS kuota_tiket,
         COALESCE((SELECT SUM(t.jumlah) FROM tiket t WHERE t.id_event = e.id_event), 0) AS tiket_terjual,
         (SELECT COUNT(*) FROM data_dampak d WHERE d.id_event = e.id_event) AS jumlah_dampak,
         (e.tanggal_selesai >= CURDATE()) AS masih_berlaku,
         (e.tanggal_mulai <= CURDATE() AND e.tanggal_selesai >= CURDATE()) AS sedang_berlangsung,
         (e.tanggal_mulai > CURDATE()) AS akan_datang
  FROM event e
  JOIN pengguna p ON e.id_penyelenggara = p.id_pengguna`;

function tentukanSiklus(row) {
  if (!row.status_izin) return 'draft';
  if (row.status_izin === 'diajukan') return 'diajukan';
  if (row.status_izin === 'ditolak') return 'ditolak';
  if (row.sedang_berlangsung) return 'berlangsung';
  if (row.akan_datang) return 'dipublikasikan';
  if (Number(row.jumlah_dampak ?? 0) > 0) return 'dievaluasi';
  return 'selesai';
}

function formatEvent(row) {
  if (!row) return row;
  const kuota = row.kuota_tiket != null ? Number(row.kuota_tiket) : null;
  const terjual = Number(row.tiket_terjual ?? 0);
  const sisa = kuota !== null ? Math.max(kuota - terjual, 0) : null;
  const masihBerlaku = Boolean(row.masih_berlaku);
  const sedangBerlangsung = Boolean(row.sedang_berlangsung);
  const akanDatang = Boolean(row.akan_datang);
  const bisaDipesan =
    row.status_izin === 'disetujui' &&
    row.status_kerja_sama === 'disetujui' &&
    sisa !== null &&
    sisa > 0 &&
    masihBerlaku;

  return {
    ...row,
    kuota_tiket: kuota,
    tiket_terjual: terjual,
    sisa_tiket: sisa,
    jumlah_dampak: Number(row.jumlah_dampak ?? 0),
    masih_berlaku: masihBerlaku,
    sedang_berlangsung: sedangBerlangsung,
    akan_datang: akanDatang,
    bisa_dipesan: bisaDipesan,
    status_siklus: tentukanSiklus(row),
  };
}

async function ambilEvent(id) {
  const [event] = await db.query(`${SELECT_EVENT} WHERE e.id_event = ?`, [id]);
  if (!event) throw notFound('Event tidak ditemukan');
  return formatEvent(event);
}

function pastikanPemilik(event, user) {
  if (event.id_penyelenggara !== user.id) throw forbidden('Event ini bukan milik Anda');
}

// F1 Kalender event (Q1). Default publik hanya menampilkan event yang izinnya disetujui.
router.get('/events', authenticateOptional, validate({ query: listQuery }), async (req, res) => {
  const {
    q,
    lokasi,
    id_penyelenggara,
    dari,
    sampai,
    harga_min,
    harga_maks,
    status_waktu,
    status_izin,
    status_kerja_sama,
    status_evaluasi,
    hanya_bisa_dipesan,
    scope,
    sort,
    limit,
    offset,
  } = req.valid.query;

  if (scope === 'semua' && !['staf', 'kepala'].includes(req.user?.peran)) {
    throw forbidden('Hanya staf atau kepala dinas yang dapat melihat seluruh daftar event internal');
  }
  if (scope === 'saya' && req.user?.peran !== 'penyelenggara') {
    throw forbidden('Hanya penyelenggara yang dapat mengakses daftar event milik sendiri');
  }

  const where = [];
  const params = [];

  if (q) {
    where.push('(e.nama_event LIKE ? OR e.lokasi LIKE ? OR COALESCE(e.deskripsi, "") LIKE ?)');
    params.push(`%${q}%`, `%${q}%`, `%${q}%`);
  }
  if (lokasi) {
    where.push('e.lokasi LIKE ?');
    params.push(`%${lokasi}%`);
  }
  if (scope === 'saya') {
    where.push('e.id_penyelenggara = ?');
    params.push(req.user.id);
  } else if (id_penyelenggara) {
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
  if (harga_min !== undefined) {
    where.push('e.harga_tiket >= ?');
    params.push(harga_min);
  }
  if (harga_maks !== undefined) {
    where.push('e.harga_tiket <= ?');
    params.push(harga_maks);
  }
  if (status_waktu === 'akan_datang') {
    where.push('e.tanggal_mulai > CURDATE()');
  } else if (status_waktu === 'berlangsung') {
    where.push('(e.tanggal_mulai <= CURDATE() AND e.tanggal_selesai >= CURDATE())');
  } else if (status_waktu === 'selesai') {
    where.push('e.tanggal_selesai < CURDATE()');
  }

  if (scope === 'publik') {
    where.push("EXISTS (SELECT 1 FROM izin_event iz WHERE iz.id_event = e.id_event AND iz.status = 'disetujui')");
  } else {
    if (status_izin === 'draft') {
      where.push('NOT EXISTS (SELECT 1 FROM izin_event i WHERE i.id_event = e.id_event)');
    } else if (status_izin) {
      where.push("(SELECT i.status FROM izin_event i WHERE i.id_event = e.id_event ORDER BY i.id_izin DESC LIMIT 1) = ?");
      params.push(status_izin);
    }

    if (status_kerja_sama === 'belum') {
      where.push('NOT EXISTS (SELECT 1 FROM kerja_sama_tiket ks WHERE ks.id_event = e.id_event)');
    } else if (status_kerja_sama) {
      where.push("(SELECT ks.status FROM kerja_sama_tiket ks WHERE ks.id_event = e.id_event ORDER BY ks.id_kerja_sama DESC LIMIT 1) = ?");
      params.push(status_kerja_sama);
    }

    if (status_evaluasi === 'belum') {
      where.push('NOT EXISTS (SELECT 1 FROM data_dampak dd WHERE dd.id_event = e.id_event)');
    } else if (status_evaluasi === 'sudah') {
      where.push('EXISTS (SELECT 1 FROM data_dampak dd WHERE dd.id_event = e.id_event)');
    }
  }

  if (hanya_bisa_dipesan === 'true') {
    where.push('e.tanggal_selesai >= CURDATE()');
    where.push("EXISTS (SELECT 1 FROM izin_event iz WHERE iz.id_event = e.id_event AND iz.status = 'disetujui')");
    where.push(
      `EXISTS (
        SELECT 1 FROM kerja_sama_tiket ks
        WHERE ks.id_event = e.id_event AND ks.status = 'disetujui'
          AND ks.jumlah_tiket_diajukan > COALESCE((SELECT SUM(t.jumlah) FROM tiket t WHERE t.id_event = e.id_event), 0)
      )`,
    );
  }

  const orderMap = {
    tanggal_asc: 'e.tanggal_mulai ASC, e.id_event ASC',
    tanggal_desc: 'e.tanggal_mulai DESC, e.id_event DESC',
    harga_asc: 'e.harga_tiket ASC, e.tanggal_mulai ASC',
    harga_desc: 'e.harga_tiket DESC, e.tanggal_mulai ASC',
    populer: 'tiket_terjual DESC, e.tanggal_mulai ASC',
    terbaru: 'e.id_event DESC',
  };

  const klausa = where.length ? `WHERE ${where.join(' AND ')}` : '';
  const countRows = await db.query(`SELECT COUNT(*) AS total FROM event e ${klausa}`, params);
  const rows = await db.query(
    `${SELECT_EVENT} ${klausa} ORDER BY ${orderMap[sort]} LIMIT ? OFFSET ?`,
    [...params, limit, offset],
  );
  const data = rows.map(formatEvent);
  const total = Number(countRows[0]?.total ?? data.length);
  res.json({ data, meta: { limit, offset, jumlah: data.length, total } });
});

router.get('/events/:id', authenticateOptional, validate({ params: idParam }), async (req, res) => {
  const event = await ambilEvent(req.valid.params.id);
  const bolehLihatNonPublik =
    req.user &&
    (['staf', 'kepala'].includes(req.user.peran) ||
      (req.user.peran === 'penyelenggara' && event.id_penyelenggara === req.user.id));

  if (event.status_izin !== 'disetujui' && !bolehLihatNonPublik) {
    throw notFound('Event tidak ditemukan');
  }
  res.json({ data: event });
});

// Ringkasan statistik eksklusif milik penyelenggara yang sedang login.
router.get('/penyelenggara/ringkasan', authenticate, authorize('penyelenggara'), async (req, res) => {
  const perEventRows = await db.query(
    `SELECT e.id_event, e.nama_event, e.lokasi, e.tanggal_mulai, e.tanggal_selesai, e.harga_tiket,
            (SELECT i.status FROM izin_event i WHERE i.id_event = e.id_event ORDER BY i.id_izin DESC LIMIT 1) AS status_izin,
            (SELECT i.catatan FROM izin_event i WHERE i.id_event = e.id_event ORDER BY i.id_izin DESC LIMIT 1) AS catatan_izin,
            (SELECT ks.status FROM kerja_sama_tiket ks WHERE ks.id_event = e.id_event ORDER BY ks.id_kerja_sama DESC LIMIT 1) AS status_kerja_sama,
            (SELECT ks.jumlah_tiket_diajukan FROM kerja_sama_tiket ks WHERE ks.id_event = e.id_event AND ks.status = 'disetujui' ORDER BY ks.id_kerja_sama DESC LIMIT 1) AS kuota_tiket,
            COALESCE((SELECT SUM(t.jumlah) FROM tiket t WHERE t.id_event = e.id_event), 0) AS tiket_terjual,
            COALESCE((SELECT SUM(t.jumlah * t.harga_satuan) FROM tiket t WHERE t.id_event = e.id_event), 0) AS nilai_pesanan,
            (SELECT COUNT(*) FROM tiket t WHERE t.id_event = e.id_event) AS jumlah_pesanan,
            (SELECT COUNT(*) FROM data_dampak d WHERE d.id_event = e.id_event) AS jumlah_dampak,
            (e.tanggal_selesai >= CURDATE()) AS masih_berlaku,
            (e.tanggal_mulai <= CURDATE() AND e.tanggal_selesai >= CURDATE()) AS sedang_berlangsung,
            (e.tanggal_mulai > CURDATE()) AS akan_datang
     FROM event e
     WHERE e.id_penyelenggara = ?
     ORDER BY e.tanggal_mulai DESC, e.id_event DESC`,
    [req.user.id],
  );

  const [izinRow] = await db.query(
    `SELECT COUNT(*) AS total_pengajuan_izin,
            SUM(CASE WHEN i.status = 'disetujui' THEN 1 ELSE 0 END) AS izin_disetujui,
            SUM(CASE WHEN i.status = 'diajukan' THEN 1 ELSE 0 END) AS izin_diajukan,
            SUM(CASE WHEN i.status = 'ditolak' THEN 1 ELSE 0 END) AS izin_ditolak
     FROM izin_event i
     JOIN event e ON i.id_event = e.id_event
     WHERE e.id_penyelenggara = ?`,
    [req.user.id],
  );

  const [kerjaRow] = await db.query(
    `SELECT COUNT(*) AS total_kerja_sama,
            SUM(CASE WHEN ks.status = 'disetujui' THEN 1 ELSE 0 END) AS kerja_sama_disetujui,
            SUM(CASE WHEN ks.status = 'diajukan' THEN 1 ELSE 0 END) AS kerja_sama_diajukan,
            SUM(CASE WHEN ks.status = 'ditolak' THEN 1 ELSE 0 END) AS kerja_sama_ditolak
     FROM kerja_sama_tiket ks
     JOIN event e ON ks.id_event = e.id_event
     WHERE e.id_penyelenggara = ?`,
    [req.user.id],
  );

  const per_event = perEventRows.map((r) => {
    const masihBerlaku = Boolean(r.masih_berlaku);
    const sedangBerlangsung = Boolean(r.sedang_berlangsung);
    const akanDatang = Boolean(r.akan_datang);
    return {
      ...r,
      kuota_tiket: r.kuota_tiket != null ? Number(r.kuota_tiket) : null,
      tiket_terjual: Number(r.tiket_terjual ?? 0),
      nilai_pesanan: Number(r.nilai_pesanan ?? 0),
      jumlah_pesanan: Number(r.jumlah_pesanan ?? 0),
      jumlah_dampak: Number(r.jumlah_dampak ?? 0),
      masih_berlaku: masihBerlaku,
      sedang_berlangsung: sedangBerlangsung,
      akan_datang: akanDatang,
      status_siklus: tentukanSiklus({ ...r, sedang_berlangsung: sedangBerlangsung, akan_datang: akanDatang }),
    };
  });

  const ringkasan = per_event.reduce(
    (acc, ev) => {
      acc.total_event += 1;
      if (ev.akan_datang) acc.event_mendatang += 1;
      else if (ev.sedang_berlangsung) acc.event_berlangsung += 1;
      else acc.event_selesai += 1;

      if (ev.status_izin === 'disetujui') acc.event_disetujui += 1;
      else if (ev.status_izin === 'diajukan') acc.event_diajukan += 1;
      else if (ev.status_izin === 'ditolak') acc.event_ditolak += 1;
      else acc.event_draft += 1;
      acc.total_tiket_terjual += ev.tiket_terjual;
      acc.total_pesanan += ev.jumlah_pesanan;
      acc.nilai_pesanan_total += ev.nilai_pesanan;
      return acc;
    },
    {
      total_event: 0,
      event_mendatang: 0,
      event_berlangsung: 0,
      event_selesai: 0,
      event_disetujui: 0,
      event_diajukan: 0,
      event_ditolak: 0,
      event_draft: 0,
      total_pengajuan_izin: Number(izinRow?.total_pengajuan_izin ?? 0),
      izin_disetujui: Number(izinRow?.izin_disetujui ?? 0),
      izin_diajukan: Number(izinRow?.izin_diajukan ?? 0),
      izin_ditolak: Number(izinRow?.izin_ditolak ?? 0),
      total_kerja_sama: Number(kerjaRow?.total_kerja_sama ?? 0),
      kerja_sama_disetujui: Number(kerjaRow?.kerja_sama_disetujui ?? 0),
      kerja_sama_diajukan: Number(kerjaRow?.kerja_sama_diajukan ?? 0),
      kerja_sama_ditolak: Number(kerjaRow?.kerja_sama_ditolak ?? 0),
      total_tiket_terjual: 0,
      total_pesanan: 0,
      nilai_pesanan_total: 0,
    },
  );

  res.json({ data: { ringkasan, per_event } });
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
