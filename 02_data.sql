-- 02_data.sql : data contoh Sistem Manajemen Event Pariwisata dan Evaluasi Dampak (P21)
-- Kelompok 1 Create Analysis, PABW SIF302. Jalankan SESUDAH 01_skema.sql, pada basis data yang masih kosong.
-- ARTJOG, lama tinggal, pengeluaran, dan persepsi mengikuti brief MPTI; selebihnya data simulasi.
USE event_wisata;

-- 11 pengguna: 3 penyelenggara, 2 staf, 1 kepala, 5 wisatawan (Lia sengaja belum pernah memesan tiket)
INSERT INTO pengguna (id_pengguna, nama, email, kata_sandi_hash, peran) VALUES
 (1,  'Panitia ARTJOG',            'panitia@artjog.id',      'hash-01', 'penyelenggara'),
 (2,  'Komunitas Layang-Layang',   'layang@komunitas.id',    'hash-02', 'penyelenggara'),
 (3,  'Panitia Sekaten',           'sekaten@kraton.id',      'hash-03', 'penyelenggara'),
 (4,  'Rani Staf Dinas',           'rani@dinpar.id',         'hash-04', 'staf'),
 (5,  'Bima Staf Dinas',           'bima@dinpar.id',         'hash-05', 'staf'),
 (6,  'Hartono Kepala Dinas',      'hartono@dinpar.id',      'hash-06', 'kepala'),
 (7,  'Andi Wisatawan',            'andi@mail.id',           'hash-07', 'wisatawan'),
 (8,  'Dewi Wisatawan',            'dewi@mail.id',           'hash-08', 'wisatawan'),
 (9,  'Rudi Wisatawan',            'rudi@mail.id',           'hash-09', 'wisatawan'),
 (10, 'Maya Wisatawan',            'maya@mail.id',           'hash-10', 'wisatawan'),
 (11, 'Lia Wisatawan',             'lia@mail.id',            'hash-11', 'wisatawan');

-- 5 event (Pasar Kangen Jogja sengaja belum punya tiket maupun data dampak)
INSERT INTO event (id_event, nama_event, deskripsi, lokasi, tanggal_mulai, tanggal_selesai, harga_tiket, id_penyelenggara) VALUES
 (1, 'ARTJOG 2026',                    'Pameran seni rupa kontemporer tahunan', 'Jogja National Museum', '2026-06-01', '2026-09-01', 50000, 1),
 (2, 'Festival Layang-Layang',         'Festival layang-layang di pantai',      'Pantai Parangtritis',   '2026-07-12', '2026-07-14', 15000, 2),
 (3, 'Sekaten 2026',                   'Pasar malam tradisi Sekaten',           'Alun-Alun Utara',       '2026-08-20', '2026-09-05', 10000, 3),
 (4, 'Jogja Heritage Walk',            'Jalan kaki wisata cagar budaya',        'Kotagede',              '2026-10-10', '2026-10-11', 25000, 2),
 (5, 'Pasar Kangen Jogja',             NULL,                                    'Taman Budaya Yogyakarta','2026-12-18', '2026-12-20', 0,     3);

-- 6 izin event (id_pemroses NULL = belum diproses)
INSERT INTO izin_event (id_izin, id_event, id_pemroses, tanggal_pengajuan, status, catatan, tanggal_diproses) VALUES
 (1, 1, 4,    '2026-03-01', 'disetujui', 'Berkas lengkap',            '2026-03-10'),
 (2, 2, 4,    '2026-04-15', 'disetujui', NULL,                        '2026-04-20'),
 (3, 3, 5,    '2026-05-02', 'disetujui', 'Syarat keamanan dipenuhi',  '2026-05-12'),
 (4, 4, 5,    '2026-08-01', 'ditolak',   'Dokumen kurang',            '2026-08-09'),
 (5, 4, 5,    '2026-08-20', 'disetujui', 'Pengajuan ulang lengkap',   '2026-08-30'),
 (6, 5, NULL, '2026-11-05', 'diajukan',  NULL,                        NULL);

-- 5 kerja sama tiket
INSERT INTO kerja_sama_tiket (id_kerja_sama, id_event, id_pemroses, jumlah_tiket_diajukan, keterangan, tanggal_pengajuan, status, tanggal_diproses) VALUES
 (1, 1, 4,    2000, 'Tiket promosi bersama dinas', '2026-04-01', 'disetujui', '2026-04-05'),
 (2, 2, 5,    500,  'Paket wisata pantai',         '2026-05-20', 'disetujui', '2026-05-25'),
 (3, 3, 4,    1000, 'Kuota untuk warga',           '2026-06-10', 'ditolak',   '2026-06-15'),
 (4, 4, NULL, 300,  NULL,                          '2026-08-22', 'diajukan',  NULL),
 (5, 5, NULL, 800,  'Tiket komunitas',             '2026-11-10', 'diajukan',  NULL);

-- 10 tiket (harga_satuan = harga saat pesan)
INSERT INTO tiket (id_tiket, kode_tiket, id_event, id_pemesan, jumlah, harga_satuan, tanggal_pesan) VALUES
 (1,  'TKT-0001-ARTJOG',   1, 7,  2, 50000, '2026-06-05 10:15:00'),
 (2,  'TKT-0002-ARTJOG',   1, 8,  4, 50000, '2026-06-20 14:30:00'),
 (3,  'TKT-0003-ARTJOG',   1, 9,  1, 50000, '2026-07-01 09:00:00'),
 (4,  'TKT-0004-LAYANG',   2, 7,  3, 15000, '2026-07-10 08:45:00'),
 (5,  'TKT-0005-LAYANG',   2, 10, 2, 15000, '2026-07-11 16:20:00'),
 (6,  'TKT-0006-SEKATEN',  3, 8,  5, 10000, '2026-08-22 19:05:00'),
 (7,  'TKT-0007-SEKATEN',  3, 9,  2, 10000, '2026-08-25 11:40:00'),
 (8,  'TKT-0008-ARTJOG',   1, 10, 3, 50000, '2026-08-15 13:10:00'),
 (9,  'TKT-0009-HERITAGE', 4, 7,  2, 25000, '2026-10-05 10:00:00'),
 (10, 'TKT-0010-SEKATEN',  3, 7,  1, 10000, '2026-09-01 12:00:00');

-- 5 data dampak (persepsi NULL = belum disurvei)
INSERT INTO data_dampak (id_dampak, id_event, id_pencatat, tanggal_catat, jumlah_pengunjung, lama_tinggal_hari, pengeluaran_rata_rata, persepsi_warga_persen, sumber_data) VALUES
 (1, 1, 4, '2026-09-10', 390000, 4.08, 9520000, 55.00, 'brief MPTI'),
 (2, 2, 5, '2026-07-20', 45000,  1.50, 650000,  64.00, 'brief MPTI'),
 (3, 3, 4, '2026-09-10', 120000, 2.30, 800000,  NULL,  'input staf'),
 (4, 4, 5, '2026-10-15', 3500,   1.20, 450000,  NULL,  'input staf'),
 (5, 1, 4, '2026-07-15', 150000, 3.90, 9100000, NULL,  'input staf');
