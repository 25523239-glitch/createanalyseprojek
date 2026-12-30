# Kamus Data Skema Usulan 8 Tabel (`DATA_DICTIONARY.md`)

**Proyek:** EventJogja (Sistem Manajemen Event Pariwisata dan Evaluasi Dampak Pariwisata)  
**Versi Skema:** Usulan v2.0 (8 Tabel, InnoDB, `utf8mb4`)  
**Engine Teruji:** MariaDB `10.11.16` & kompatibel MySQL `8.0.19+`  
**Status:** Rancangan tervalidasi di database uji `event_wisata_mig_test` (belum dijalankan di `event_wisata_app`).

---

## Ringkasan 8 Entitas

| No | Nama Tabel | Status Skema v2 | Primary Key | Jumlah Kolom | Fungsi Utama |
|---|---|---|---|---|---|
| 1 | `pengguna` | Diperluas (+2 kolom, +1 nilai peran) | `id_pengguna` | 7 | Akun autentikasi 5 peran (`wisatawan`, `penyelenggara`, `staf`, `kepala`, `admin`) dan status keaktifan akun. |
| 2 | `kategori_event` | **Tabel Baru (`F-04`)** | `id_kategori` | 6 | Master kategori event pariwisata beserta status aktif/nonaktif. |
| 3 | `event` | Diperluas (+5 kolom) | `id_event` | 13 | Data event pariwisata, jadwal tanggal & jam pelaksanaan, pasangan koordinat lokasi, penyelenggara, dan kategori. |
| 4 | `izin_event` | Diperluas (+3 kolom) | `id_izin` | 10 | Pengajuan izin penyelenggaraan event, status verifikasi, dan atribut penerbitan surat izin resmi. |
| 5 | `kerja_sama_tiket` | Tetap (tidak berubah) | `id_kerja_sama` | 8 | Pengajuan dan persetujuan kuota penjualan tiket daring melalui EventJogja. |
| 6 | `tiket` | Tetap (tidak berubah) | `id_tiket` | 7 | Transaksi pemesanan e-ticket wisatawan beserta kode unik dan harga satuan historis. |
| 7 | `data_dampak` | Tetap (tidak berubah) | `id_dampak` | 9 | Pencatatan indikator dampak pariwisata per event oleh Staf Dinas Pariwisata. |
| 8 | `audit_log` | **Tabel Baru (`F-21`)** | `id_log` | 10 | Catatan jejak aktivitas pengguna lintas modul bersifat *append-only* dengan snapshot identitas historis. |

---

## 1. Tabel `pengguna`

| Kolom | Tipe Data | Null | Default | Kunci / Constraint | Deskripsi |
|---|---|---|---|---|---|
| `id_pengguna` | `INT UNSIGNED` | `NOT NULL` | `AUTO_INCREMENT` | `PK` | Identitas unik pengguna. |
| `nama` | `VARCHAR(100)` | `NOT NULL` | - | - | Nama lengkap pengguna atau nama instansi penyelenggara. |
| `email` | `VARCHAR(100)` | `NOT NULL` | - | `UK` (`uq_pengguna_email`) | Alamat email unik untuk autentikasi login. |
| `kata_sandi_hash` | `VARCHAR(255)` | `NOT NULL` | - | - | Hash kata sandi menggunakan `bcrypt` (kata sandi teks asli tidak pernah disimpan). |
| `peran` | `VARCHAR(20)` | `NOT NULL` | - | `CHECK` (`chk_pengguna_peran`) | Peran akun: `'penyelenggara'`, `'staf'`, `'kepala'`, `'wisatawan'`, atau `'admin'`. |
| `status_akun` *(baru)* | `VARCHAR(15)` | `NOT NULL` | `'aktif'` | `CHECK` (`chk_pengguna_status_akun`) | Status akun: `'aktif'` atau `'nonaktif'`. Diperiksa saat login dan pada setiap request terproteksi. |
| `created_at` *(baru)* | `DATETIME` | `NOT NULL` | `CURRENT_TIMESTAMP` | - | Waktu pembuatan akun di database. |

---

## 2. Tabel `kategori_event` *(Tabel Baru - `F-04`)*

| Kolom | Tipe Data | Null | Default | Kunci / Constraint | Deskripsi |
|---|---|---|---|---|---|
| `id_kategori` | `INT UNSIGNED` | `NOT NULL` | `AUTO_INCREMENT` | `PK` | Identitas unik master kategori event. |
| `nama_kategori` | `VARCHAR(80)` | `NOT NULL` | - | `UK` (`uq_kategori_nama`) | Nama kategori unik (contoh: `Seni dan Budaya`, `Musik`, `Kuliner`, `Festival`). |
| `deskripsi` | `TEXT` | `NULL` | `NULL` | - | Penjelasan cakupan jenis acara dalam kategori tersebut. |
| `status` | `VARCHAR(15)` | `NOT NULL` | `'aktif'` | `CHECK` (`chk_kategori_status`) | Status ketersediaan kategori pada form pilihan baru (`'aktif'` atau `'nonaktif'`). |
| `created_at` | `DATETIME` | `NOT NULL` | `CURRENT_TIMESTAMP` | - | Waktu penambahan kategori. |
| `updated_at` | `DATETIME` | `NOT NULL` | `CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP` | - | Waktu pembaruan terakhir kategori. |

---

## 3. Tabel `event`

| Kolom | Tipe Data | Null | Default | Kunci / Constraint | Deskripsi |
|---|---|---|---|---|---|
| `id_event` | `INT UNSIGNED` | `NOT NULL` | `AUTO_INCREMENT` | `PK` | Identitas unik event pariwisata. |
| `nama_event` | `VARCHAR(150)` | `NOT NULL` | - | - | Judul atau nama resmi event. |
| `deskripsi` | `TEXT` | `NULL` | `NULL` | - | Rincian kegiatan, agenda, dan informasi publik acara. |
| `lokasi` | `VARCHAR(150)` | `NOT NULL` | - | - | Nama tempat atau alamat pelaksanaan acara di Yogyakarta. |
| `latitude` *(baru)* | `DECIMAL(10,7)` | `NULL` | `NULL` | `CHECK` (`chk_event_latitude`, `chk_event_koordinat_pasangan`) | Koordinat lintang (`-90` s.d. `90`). Wajib diisi berpasangan dengan `longitude` atau keduanya `NULL`. |
| `longitude` *(baru)* | `DECIMAL(10,7)` | `NULL` | `NULL` | `CHECK` (`chk_event_longitude`, `chk_event_koordinat_pasangan`) | Koordinat bujur (`-180` s.d. `180`). Wajib diisi berpasangan dengan `latitude` atau keduanya `NULL`. |
| `tanggal_mulai` | `DATE` | `NOT NULL` | - | `CHECK` (`chk_event_tanggal`) | Tanggal hari pertama pelaksanaan event. |
| `tanggal_selesai` | `DATE` | `NOT NULL` | - | `CHECK` (`tanggal_selesai >= tanggal_mulai`) | Tanggal hari terakhir pelaksanaan event. |
| `jam_mulai` *(baru)* | `TIME` | `NULL` | `NULL` | `CHECK` (`chk_event_jam_lengkap`, `chk_event_jam_urutan`) | Jam mulai acara. Wajib terisi apabila `jam_selesai` diisi. |
| `jam_selesai` *(baru)* | `TIME` | `NULL` | `NULL` | `CHECK` (`chk_event_jam_lengkap`, `chk_event_jam_urutan`) | Jam selesai acara (`NULL` berarti *"s.d. selesai"*). Mendukung multi-hari dan lintas tengah malam (`tanggal_selesai > tanggal_mulai`). |
| `harga_tiket` | `INT UNSIGNED` | `NOT NULL` | `0` | - | Harga tiket per orang dalam Rupiah (`0` untuk acara gratis). |
| `id_penyelenggara` | `INT UNSIGNED` | `NOT NULL` | - | `FK` (`fk_event_penyelenggara` -> `pengguna.id_pengguna`, `ON DELETE RESTRICT`) | Akun penyelenggara pemilik acara. |
| `id_kategori` *(baru)* | `INT UNSIGNED` | `NULL` | `NULL` | `FK` (`fk_event_kategori` -> `kategori_event.id_kategori`, `ON DELETE RESTRICT`) | Relasi kategori event (`NULL` untuk event lama yang belum dikategorikan). |

---

## 4. Tabel `izin_event`

| Kolom | Tipe Data | Null | Default | Kunci / Constraint | Deskripsi |
|---|---|---|---|---|---|
| `id_izin` | `INT UNSIGNED` | `NOT NULL` | `AUTO_INCREMENT` | `PK` | Identitas unik pengajuan izin event. |
| `nomor_surat` *(baru)* | `VARCHAR(100)` | `NULL` | `NULL` | `UK` (`uq_izin_nomor_surat`), `CHECK` (`chk_izin_penerbitan_resmi`) | Nomor surat izin resmi. `NULL` selama surat resmi belum diterbitkan (mode pratinjau simulasi akademik). |
| `id_event` | `INT UNSIGNED` | `NOT NULL` | - | `FK` (`fk_izin_event` -> `event.id_event`, `ON DELETE RESTRICT`) | Event yang diajukan izinnya. |
| `id_pemroses` | `INT UNSIGNED` | `NULL` | `NULL` | `FK` (`fk_izin_pemroses` -> `pengguna.id_pengguna`, `ON DELETE RESTRICT`) | Staf Dinas yang memverifikasi pengajuan (`NULL` saat masih `'diajukan'`). |
| `tanggal_pengajuan` | `DATE` | `NOT NULL` | - | - | Tanggal pengajuan dikirim oleh penyelenggara. |
| `status` | `VARCHAR(15)` | `NOT NULL` | `'diajukan'` | `CHECK` (`chk_izin_status`) | Status pengajuan: `'diajukan'`, `'disetujui'`, atau `'ditolak'`. |
| `catatan` | `TEXT` | `NULL` | `NULL` | - | Catatan persetujuan atau alasan penolakan dari Staf Dinas. |
| `tanggal_diproses` | `DATE` | `NULL` | `NULL` | `CHECK` (`chk_izin_tanggal`: `>= tanggal_pengajuan`) | Tanggal keputusan verifikasi disimpan. |
| `pejabat_pengesah` *(baru)* | `VARCHAR(100)` | `NULL` | `NULL` | `CHECK` (`chk_izin_penerbitan_resmi`) | Nama dan jabatan pejabat yang menerbitkan surat resmi. |
| `tanggal_terbit` *(baru)* | `DATE` | `NULL` | `NULL` | `CHECK` (`chk_izin_penerbitan_resmi`: `>= tanggal_diproses`) | Tanggal penerbitan resmi surat keputusan izin. |

---

## 5. Tabel `kerja_sama_tiket` *(Tidak Berubah)*

| Kolom | Tipe Data | Null | Default | Kunci / Constraint | Deskripsi |
|---|---|---|---|---|---|
| `id_kerja_sama` | `INT UNSIGNED` | `NOT NULL` | `AUTO_INCREMENT` | `PK` | Identitas unik pengajuan kerja sama penjualan tiket. |
| `id_event` | `INT UNSIGNED` | `NOT NULL` | - | `FK` (`fk_kerja_event` -> `event.id_event`, `ON DELETE RESTRICT`) | Event yang diajukan kerja sama tiketnya. |
| `id_pemroses` | `INT UNSIGNED` | `NULL` | `NULL` | `FK` (`fk_kerja_pemroses` -> `pengguna.id_pengguna`, `ON DELETE RESTRICT`) | Staf Dinas pemroses verifikasi (`NULL` saat `'diajukan'`). |
| `jumlah_tiket_diajukan` | `INT UNSIGNED` | `NOT NULL` | - | `CHECK` (`chk_kerja_jumlah`: `> 0`) | Kuota tiket yang diajukan untuk dijual melalui sistem. |
| `keterangan` | `TEXT` | `NULL` | `NULL` | - | Keterangan tambahan pengajuan dari penyelenggara. |
| `tanggal_pengajuan` | `DATE` | `NOT NULL` | - | - | Tanggal pengajuan kerja sama. |
| `status` | `VARCHAR(15)` | `NOT NULL` | `'diajukan'` | `CHECK` (`chk_kerja_status`) | Status kerja sama: `'diajukan'`, `'disetujui'`, atau `'ditolak'`. |
| `tanggal_diproses` | `DATE` | `NULL` | `NULL` | - | Tanggal pengajuan diverifikasi oleh Staf Dinas. |

---

## 6. Tabel `tiket` *(Tidak Berubah)*

| Kolom | Tipe Data | Null | Default | Kunci / Constraint | Deskripsi |
|---|---|---|---|---|---|
| `id_tiket` | `INT UNSIGNED` | `NOT NULL` | `AUTO_INCREMENT` | `PK` | Identitas unik transaksi pemesanan tiket. |
| `kode_tiket` | `VARCHAR(30)` | `NOT NULL` | - | `UK` (`uq_tiket_kode`) | Kode e-ticket unik yang diterbitkan server (`TKT-...`). |
| `id_event` | `INT UNSIGNED` | `NOT NULL` | - | `FK` (`fk_tiket_event` -> `event.id_event`, `ON DELETE RESTRICT`) | Event yang dipesan tiketnya. |
| `id_pemesan` | `INT UNSIGNED` | `NOT NULL` | - | `FK` (`fk_tiket_pemesan` -> `pengguna.id_pengguna`, `ON DELETE RESTRICT`) | Akun wisatawan pemesan tiket. |
| `jumlah` | `INT UNSIGNED` | `NOT NULL` | - | `CHECK` (`chk_tiket_jumlah`: `> 0`) | Jumlah lembar tiket dalam satu pesanan. |
| `harga_satuan` | `INT UNSIGNED` | `NOT NULL` | - | - | Harga satuan tiket dalam Rupiah saat transaksi dibuat (catatan historis). |
| `tanggal_pesan` | `DATETIME` | `NOT NULL` | `CURRENT_TIMESTAMP` | - | Tanggal dan waktu pemesanan dilakukan. |

---

## 7. Tabel `data_dampak` *(Tidak Berubah)*

| Kolom | Tipe Data | Null | Default | Kunci / Constraint | Deskripsi |
|---|---|---|---|---|---|
| `id_dampak` | `INT UNSIGNED` | `NOT NULL` | `AUTO_INCREMENT` | `PK` | Identitas unik catatan evaluasi dampak pariwisata. |
| `id_event` | `INT UNSIGNED` | `NOT NULL` | - | `FK` (`fk_dampak_event` -> `event.id_event`, `ON DELETE RESTRICT`) | Event yang dievaluasi dampaknya. |
| `id_pencatat` | `INT UNSIGNED` | `NOT NULL` | - | `FK` (`fk_dampak_pencatat` -> `pengguna.id_pengguna`, `ON DELETE RESTRICT`) | Akun Staf Dinas yang mencatat data evaluasi. |
| `tanggal_catat` | `DATE` | `NOT NULL` | - | - | Tanggal pencatatan atau pengumpulan data survei. |
| `jumlah_pengunjung` | `INT UNSIGNED` | `NOT NULL` | - | - | Jumlah pengunjung aktual yang tercatat pada periode evaluasi. |
| `lama_tinggal_hari` | `DECIMAL(5,2)` | `NOT NULL` | - | `CHECK` (`chk_dampak_lama`: `>= 0`) | Rata-rata lama tinggal wisatawan dalam satuan hari. |
| `pengeluaran_rata_rata` | `INT UNSIGNED` | `NOT NULL` | - | - | Rata-rata pengeluaran wisatawan dalam Rupiah. |
| `persepsi_warga_persen` | `DECIMAL(5,2)` | `NULL` | `NULL` | `CHECK` (`chk_dampak_persepsi`: `BETWEEN 0 AND 100`) | Persentase persepsi positif masyarakat sekitar (`0` s.d. `100`, opsional). |
| `sumber_data` | `VARCHAR(50)` | `NOT NULL` | `'input staf'` | - | Keterangan sumber perolehan data (survei lapangan, laporan panitia, input staf). |

---

## 8. Tabel `audit_log` *(Tabel Baru - `F-21`)*

| Kolom | Tipe Data | Null | Default | Kunci / Constraint | Deskripsi |
|---|---|---|---|---|---|
| `id_log` | `BIGINT UNSIGNED` | `NOT NULL` | `AUTO_INCREMENT` | `PK` | Identitas urut log aktivitas berkapasitas besar. |
| `id_pengguna` | `INT UNSIGNED` | `NULL` | `NULL` | `FK` (`fk_audit_pengguna` -> `pengguna.id_pengguna`, `ON DELETE SET NULL`), `INDEX` (`idx_audit_pengguna`) | Referensi akun pelaku (`NULL` bila login gagal untuk email tidak terdaftar atau bila akun pelaku dihapus di masa depan). |
| `nama_pengguna_snapshot` | `VARCHAR(100)` | `NULL` | `NULL` | - | Snapshot nama pelaku tepat saat aktivitas terjadi agar riwayat tetap terbaca walau profil berubah atau akun dihapus. |
| `peran_snapshot` | `VARCHAR(30)` | `NULL` | `NULL` | `CHECK` (`chk_audit_peran_snapshot`) | Snapshot peran pelaku saat aktivitas terjadi (`'penyelenggara'`, `'staf'`, `'kepala'`, `'wisatawan'`, `'admin'`, atau `NULL`). |
| `aktivitas` | `VARCHAR(60)` | `NOT NULL` | - | `INDEX` (`idx_audit_modul_aktivitas`) | Kode aksi terstandar (contoh: `LOGIN`, `CREATE_EVENT`, `APPROVE_IZIN`, `BOOK_TIKET`, `MANAGE_KATEGORI`). |
| `modul` | `VARCHAR(50)` | `NOT NULL` | - | `INDEX` (`idx_audit_modul_aktivitas`) | Domain modul aplikasi (`autentikasi`, `event`, `perizinan`, `kerja_sama`, `tiket`, `dampak`, `kategori`, `pengguna`). |
| `id_referensi` | `VARCHAR(64)` | `NULL` | `NULL` | - | Kunci bisnis entitas yang diakses/diubah (mis. `id_event`, `id_izin`, atau `kode_tiket`). |
| `deskripsi` | `VARCHAR(500)` | `NOT NULL` | - | - | Ringkasan kejadian berbahasa Indonesia. Dilarang memuat password, hash sandi, JWT, atau rahasia sesi. |
| `status` | `VARCHAR(15)` | `NOT NULL` | `'berhasil'` | `CHECK` (`chk_audit_status`) | Hasil eksekusi aktivitas: `'berhasil'` atau `'gagal'`. |
| `created_at` | `DATETIME` | `NOT NULL` | `CURRENT_TIMESTAMP` | `INDEX` (`idx_audit_created_at`) | Waktu kejadian menurut jam server. |
