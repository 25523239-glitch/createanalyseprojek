-- 03_query.sql : query untuk halaman aplikasi Sistem Manajemen Event Pariwisata dan Evaluasi Dampak (P21)
-- Kelompok 1 Create Analysis, PABW SIF302. Jalankan sesudah 01_skema.sql dan 02_data.sql.
-- Setiap query diawali komentar: pertanyaan bisnis, halaman atau fitur, teknik, dan jumlah baris.
USE event_wisata;

-- Q1
-- Pertanyaan: Event apa saja yang ada di kalender, siapa penyelenggaranya, dan kapan mulainya?
-- Halaman/fitur: F1 Kalender event (halaman daftar event, juga dibaca wisatawan)
-- Teknik: JOIN dua tabel, ORDER BY
-- Jumlah baris: 5
SELECT e.nama_event, e.lokasi, e.tanggal_mulai, e.tanggal_selesai, p.nama AS penyelenggara
FROM event e
JOIN pengguna p ON e.id_penyelenggara = p.id_pengguna
ORDER BY e.tanggal_mulai;

-- Q2
-- Pertanyaan: Bagaimana status izin untuk event milik penyelenggara tertentu (contoh id 2) dan siapa staf yang memprosesnya?
-- Halaman/fitur: F2 Status izin (halaman penyelenggara)
-- Teknik: JOIN tiga tabel (izin_event, event, pengguna; LEFT JOIN untuk pemroses yang boleh NULL)
-- Jumlah baris: 3
SELECT e.nama_event, i.tanggal_pengajuan, i.status, i.catatan, s.nama AS diproses_oleh
FROM izin_event i
JOIN event e ON i.id_event = e.id_event
LEFT JOIN pengguna s ON i.id_pemroses = s.id_pengguna
WHERE e.id_penyelenggara = 2
ORDER BY i.tanggal_pengajuan;

-- Q3
-- Pertanyaan: Event mana yang belum punya data dampak sama sekali?
-- Halaman/fitur: F3 Pencatatan data dampak (daftar event yang perlu diisi staf)
-- Teknik: LEFT JOIN dengan IS NULL
-- Jumlah baris: 1
SELECT e.id_event, e.nama_event
FROM event e
LEFT JOIN data_dampak d ON e.id_event = d.id_event
WHERE d.id_dampak IS NULL;

-- Q4
-- Pertanyaan: Berapa tiket terjual dan pendapatan tiket setiap event? Event tanpa pesanan tetap tampil dengan angka 0.
-- Halaman/fitur: F4 Dashboard evaluasi dampak (kartu angka dan grafik per event)
-- Teknik: LEFT JOIN, GROUP BY, SUM, COALESCE
-- Jumlah baris: 5
SELECT e.nama_event,
       COALESCE(SUM(t.jumlah), 0) AS tiket_terjual,
       COALESCE(SUM(t.jumlah * t.harga_satuan), 0) AS pendapatan
FROM event e
LEFT JOIN tiket t ON e.id_event = t.id_event
GROUP BY e.id_event, e.nama_event
ORDER BY tiket_terjual DESC;

-- Q5
-- Pertanyaan: Event mana yang tiketnya terjual minimal 5?
-- Halaman/fitur: F4 Dashboard (daftar event laris yang layak dipromosikan)
-- Teknik: GROUP BY dengan HAVING
-- Jumlah baris: 3
SELECT e.nama_event, SUM(t.jumlah) AS tiket_terjual
FROM event e
JOIN tiket t ON e.id_event = t.id_event
GROUP BY e.id_event, e.nama_event
HAVING SUM(t.jumlah) >= 5
ORDER BY tiket_terjual DESC;

-- Q6
-- Pertanyaan: Event mana yang rata-rata lama tinggal wisatawannya di atas rata-rata seluruh data dampak?
-- Halaman/fitur: F4 Dashboard perbandingan dampak antar event (Kepala Dinas)
-- Teknik: subquery di HAVING, GROUP BY
-- Jumlah baris: 1
SELECT e.nama_event, ROUND(AVG(d.lama_tinggal_hari), 2) AS rata_lama_tinggal
FROM event e
JOIN data_dampak d ON e.id_event = d.id_event
GROUP BY e.id_event, e.nama_event
HAVING AVG(d.lama_tinggal_hari) > (SELECT AVG(lama_tinggal_hari) FROM data_dampak)
ORDER BY rata_lama_tinggal DESC;

-- Q7
-- Pertanyaan: Wisatawan mana yang belum pernah memesan tiket?
-- Halaman/fitur: F5 Pemesanan tiket (target promosi ke pengguna yang belum memesan)
-- Teknik: LEFT JOIN dengan IS NULL
-- Jumlah baris: 1
SELECT p.nama, p.email
FROM pengguna p
LEFT JOIN tiket t ON p.id_pengguna = t.id_pemesan
WHERE p.peran = 'wisatawan' AND t.id_tiket IS NULL;

-- Q8
-- Pertanyaan: Siapa saja pengguna yang pernah memesan tiket event ARTJOG?
-- Halaman/fitur: F5 Pemesanan tiket (riwayat pemesan per event)
-- Teknik: subquery bertingkat dengan IN
-- Jumlah baris: 4
SELECT nama, email
FROM pengguna
WHERE id_pengguna IN (SELECT id_pemesan
                      FROM tiket
                      WHERE id_event IN (SELECT id_event
                                         FROM event
                                         WHERE nama_event LIKE 'ARTJOG%'));

-- Q9
-- Pertanyaan (uji jalur ERD): Penyelenggara mana yang eventnya paling banyak terjual tiketnya?
-- Jalur tabel: pengguna -> event -> tiket (FK ke PK pada setiap anak panah)
-- Halaman/fitur: F4 Dashboard (peringkat penyelenggara)
-- Teknik: JOIN tiga tabel, GROUP BY, ORDER BY
-- Jumlah baris: 3
SELECT p.nama AS penyelenggara, SUM(t.jumlah) AS tiket_terjual
FROM pengguna p
JOIN event e ON p.id_pengguna = e.id_penyelenggara
JOIN tiket t ON e.id_event = t.id_event
GROUP BY p.id_pengguna, p.nama
ORDER BY tiket_terjual DESC;
