# Proposal Perubahan Skema Database v2 (`DATABASE_CHANGE_PROPOSAL.md`)

**Proyek:** EventJogja (Sistem Manajemen Event Pariwisata dan Evaluasi Dampak Pariwisata)  
**Versi Proposal:** **v2.0 (Revisi Phase 6C, Tervalidasi pada Database Uji Terisolasi `event_wisata_mig_test`)**  
**Status Eksekusi Database Utama:** **MENUNGGU PERSETUJUAN PEMILIK PROYEK (BELUM DIEKSEKUSI PADA `event_wisata_app`)**  
**Kepatuhan `PROTECTED.md`:** Seluruh berkas asli pada `docs/erd/` (`01_skema (1).sql`, `02_data.sql`, `03_query.sql`, `schema.sql`, `erd_proyek.*`) dan `Worksheet_20_Faiz_Ratif_Az_Zubair.docx` **tidak diubah sama sekali**. Rancangan DDL dan ERD revisi ditempatkan terpisah pada:
- `backend/migrations/proposals/001_phase6b_admin_kategori_audit.up.sql`
- `backend/migrations/proposals/001_phase6b_admin_kategori_audit.down.sql`
- `docs/erd-proposed/` (`erd_eventjogja_v2.svg`, `erd_eventjogja_v2.png`, `schema_proposed.sql`, `DATA_DICTIONARY.md`, `DATABASE_MIGRATION_REPORT.md`, `ROLE_PERMISSION_MATRIX.md`)

---

## 1. Ringkasan Penyempurnaan Proposal (Revisi Phase 6C)

Berdasarkan hasil peninjauan pemilik proyek, proposal skema 8 tabel disempurnakan pada empat aspek utama:

1. **Tabel `event` (Waktu Terstruktur & Pasangan Koordinat):**
   - Mengganti kolom teks bebas `jam_pelaksanaan VARCHAR(50)` menjadi **`jam_mulai TIME NULL`** dan **`jam_selesai TIME NULL`**.
   - Mendukung acara satu hari dengan jam spesifik, acara dengan jam mulai terbuka (*"pukul 19.00 s.d. selesai"*, `jam_selesai IS NULL`), acara multi-hari (`tanggal_selesai > tanggal_mulai`), maupun acara malam yang **melewati tengah malam** (`tanggal_selesai > tanggal_mulai` dengan `jam_selesai < jam_mulai`, mis. pukul `20:30:00` hingga `01:30:00` hari berikutnya).
   - Menambahkan constraint pasangan koordinat **`chk_event_koordinat_pasangan`** yang mewajibkan `latitude` dan `longitude` **diisi keduanya sebagai pasangan atau keduanya `NULL`**.
2. **Tabel `audit_log` (Snapshot Identitas Historis Pelaku):**
   - Menambahkan kolom **`nama_pengguna_snapshot VARCHAR(100) NULL`** dan **`peran_snapshot VARCHAR(30) NULL`** (`chk_audit_peran_snapshot`).
   - Menjamin jejak historis pelaku aktivitas tetap utuh dan akurat meskipun pengguna di kemudian hari mengubah nama profil, mengalami perubahan peran, dinonaktifkan, atau dihapus (`ON DELETE SET NULL` pada `id_pengguna`).
   - Mempertahankan larangan mutlak penyimpanan kata sandi, hash sandi, token JWT, header `Authorization`, maupun kredensial rahasia.
3. **Tabel `izin_event` (Pemisahan Persetujuan Sistem vs Penerbitan Surat Resmi):**
   - Mempertahankan `nomor_surat VARCHAR(100) NULL UNIQUE` dan `pejabat_pengesah VARCHAR(100) NULL`, serta menambahkan **`tanggal_terbit DATE NULL`**.
   - Menambahkan constraint **`chk_izin_penerbitan_resmi`** yang membedakan secara tegas dua kondisi bisnis:
     - **Izin Disetujui di Sistem (`status = 'disetujui'`, ketiga atribut surat `NULL`):** Event layak tampil di kalender publik, tetapi pratinjau surat izin **wajib tetap menampilkan watermark `SIMULASI AKADEMIK — TIDAK BERLAKU SEBAGAI IZIN`**.
     - **Surat Izin Resmi Terbit (`status = 'disetujui'`, ketiga atribut `nomor_surat`, `pejabat_pengesah`, dan `tanggal_terbit` terisi lengkap serta `tanggal_terbit >= tanggal_diproses`):** Dokumen resmi telah diterbitkan.
4. **Tabel `pengguna` (Penegakan `status_akun` & Perlindungan Admin Aktif Terakhir):**
   - `status_akun` (`'aktif' | 'nonaktif'`) wajib diperiksa bukan hanya saat `POST /api/auth/login`, tetapi juga pada **setiap request terproteksi** di middleware `authenticate` sehingga akun yang dinonaktifkan **segera kehilangan akses** meskipun masih memegang JWT lama yang belum kedaluwarsa.
   - Proteksi transaksi backend (`SELECT ... FOR UPDATE`) mencegah penonaktifan atau perubahan peran pada akun `admin` aktif terakhir (*anti-admin-lockout*).
   - Registrasi publik (`POST /api/auth/register`) tetap menolak pembuatan akun `admin`, `staf`, dan `kepala`.

---

## 2. Spesifikasi Tabel Baru

### 2.1 Tabel Baru: `kategori_event` (`F-04`)

| Kolom | Tipe Data | Null | Default | Keterangan & Constraint |
|---|---|---|---|---|
| `id_kategori` | `INT UNSIGNED` | `NOT NULL` | `AUTO_INCREMENT` | **PRIMARY KEY** |
| `nama_kategori` | `VARCHAR(80)` | `NOT NULL` | - | **UNIQUE** (`uq_kategori_nama`), mencegah kategori duplikat |
| `deskripsi` | `TEXT` | `NULL` | `NULL` | Ruang lingkup kategori event |
| `status` | `VARCHAR(15)` | `NOT NULL` | `'aktif'` | `chk_kategori_status`: `CHECK (status IN ('aktif', 'nonaktif'))` |
| `created_at` | `DATETIME` | `NOT NULL` | `CURRENT_TIMESTAMP` | Waktu pembuatan baris |
| `updated_at` | `DATETIME` | `NOT NULL` | `CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP` | Waktu pembaruan terakhir |

**Data Awal (9 Kategori):** `Seni dan Budaya`, `Musik`, `Kuliner`, `Festival`, `Olahraga`, `Pameran`, `Edukasi`, `Pariwisata`, `Lainnya`.

### 2.2 Tabel Baru: `audit_log` (`F-21`)

| Kolom | Tipe Data | Null | Default | Keterangan & Constraint |
|---|---|---|---|---|
| `id_log` | `BIGINT UNSIGNED` | `NOT NULL` | `AUTO_INCREMENT` | **PRIMARY KEY** |
| `id_pengguna` | `INT UNSIGNED` | `NULL` | `NULL` | **FOREIGN KEY** `fk_audit_pengguna` ke `pengguna(id_pengguna)` (`ON DELETE SET NULL ON UPDATE CASCADE`) |
| `nama_pengguna_snapshot` | `VARCHAR(100)` | `NULL` | `NULL` | Salinan nama pelaku pada saat kejadian berlangsung (`NULL` hanya bila percobaan login anonim gagal untuk email tidak terdaftar) |
| `peran_snapshot` | `VARCHAR(30)` | `NULL` | `NULL` | `chk_audit_peran_snapshot`: `CHECK (peran_snapshot IS NULL OR peran_snapshot IN ('penyelenggara','staf','kepala','wisatawan','admin'))` |
| `aktivitas` | `VARCHAR(60)` | `NOT NULL` | - | Kode aktivitas terstandar (`LOGIN`, `LOGOUT`, `REGISTER`, `CREATE_EVENT`, `UPDATE_EVENT`, `DELETE_EVENT`, `SUBMIT_IZIN`, `APPROVE_IZIN`, `REJECT_IZIN`, `SUBMIT_KERJA_SAMA`, `APPROVE_KERJA_SAMA`, `REJECT_KERJA_SAMA`, `BOOK_TIKET`, `CREATE_DAMPAK`, `UPDATE_DAMPAK`, `DELETE_DAMPAK`, `MANAGE_KATEGORI`, `UPDATE_PENGGUNA`) |
| `modul` | `VARCHAR(50)` | `NOT NULL` | - | Modul aplikasi (`autentikasi`, `event`, `perizinan`, `kerja_sama`, `tiket`, `dampak`, `kategori`, `pengguna`) |
| `id_referensi` | `VARCHAR(64)` | `NULL` | `NULL` | ID entitas bisnis terkait (`id_event`, `id_izin`, `kode_tiket`, `id_dampak`, `id_kategori`, `id_pengguna`) |
| `deskripsi` | `VARCHAR(500)` | `NOT NULL` | - | Ringkasan kejadian tanpa data sensitif/kredensial |
| `status` | `VARCHAR(15)` | `NOT NULL` | `'berhasil'` | `chk_audit_status`: `CHECK (status IN ('berhasil', 'gagal'))` |
| `created_at` | `DATETIME` | `NOT NULL` | `CURRENT_TIMESTAMP` | Timestamp server (ditampilkan dalam zona waktu `Asia/Jakarta` di UI) |

**Indeks:**
- `idx_audit_created_at (created_at)`
- `idx_audit_pengguna (id_pengguna, created_at)`
- `idx_audit_modul_aktivitas (modul, aktivitas, created_at)`

---

## 3. Spesifikasi Perubahan pada Tabel Existing

### 3.1 Tabel `pengguna`

| Perubahan | Definisi DDL | Tujuan Bisnis & Keamanan |
|---|---|---|
| Kolom baru `status_akun` | `VARCHAR(15) NOT NULL DEFAULT 'aktif'` | Menyimpan status keaktifan akun tanpa perlu menghapus histori FK |
| Kolom baru `created_at` | `DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP` | Mencatat waktu pendaftaran/pembuatan akun |
| Constraint `chk_pengguna_peran` | `CHECK (peran IN ('penyelenggara','staf','kepala','wisatawan','admin'))` | Menambahkan dukungan role kelima `admin` |
| Constraint `chk_pengguna_status_akun` | `CHECK (status_akun IN ('aktif','nonaktif'))` | Menjamin hanya nilai status akun yang valid |

**Aturan Keamanan Backend Wajib Saat Implementasi:**
1. **`POST /api/auth/login`:** Setelah verifikasi kata sandi dan kecocokan portal `peran`, periksa `pengguna.status_akun === 'aktif'`. Bila `'nonaktif'`, tolak login dengan HTTP `403 AKUN_NONAKTIF` tanpa menerbitkan JWT.
2. **Middleware `authenticate` & `authenticateOptional`:** Setelah memverifikasi tanda tangan JWT, lakukan pemeriksaan ringan ke database (`SELECT id_pengguna, peran, status_akun FROM pengguna WHERE id_pengguna = ?`). Bila baris tidak ditemukan atau `status_akun !== 'aktif'`, tolak request dengan HTTP `401 AKUN_NONAKTIF` / `TOKEN_TIDAK_VALID` sehingga token lama langsung tidak berlaku saat akun dinonaktifkan. Peran efektif `req.user.peran` juga diambil dari baris database terkini.
3. **Perlindungan Admin Aktif Terakhir:** Pada `PATCH /api/admin/pengguna/:id`, jalankan transaksi dengan `SELECT id_pengguna FROM pengguna WHERE peran = 'admin' AND status_akun = 'aktif' FOR UPDATE`. Jika target adalah satu-satunya admin aktif dan request hendak mengubah `status_akun` menjadi `'nonaktif'` atau mengubah `peran` selain `'admin'`, tolak dengan HTTP `409 ADMIN_TERAKHIR` (termasuk menolak penonaktifan akun diri sendiri `req.user.id === targetId`).
4. **Registrasi Publik (`POST /api/auth/register`):** Skema Zod tetap dikunci pada `z.enum(['penyelenggara', 'wisatawan'])`.

### 3.2 Tabel `event`

| Kolom Baru | Tipe Data | Null | Constraint & Aturan Validasi |
|---|---|---|---|
| `id_kategori` | `INT UNSIGNED` | `NULL` | `fk_event_kategori`: `FOREIGN KEY (id_kategori) REFERENCES kategori_event(id_kategori) ON DELETE RESTRICT ON UPDATE CASCADE` |
| `jam_mulai` | `TIME` | `NULL` | Waktu mulai harian atau waktu pembukaan acara |
| `jam_selesai` | `TIME` | `NULL` | `chk_event_jam_lengkap`: `CHECK (jam_selesai IS NULL OR jam_mulai IS NOT NULL)`<br>`chk_event_jam_urutan`: `CHECK (jam_mulai IS NULL OR jam_selesai IS NULL OR tanggal_selesai > tanggal_mulai OR jam_selesai > jam_mulai)` |
| `latitude` | `DECIMAL(10,7)` | `NULL` | `chk_event_latitude`: `CHECK (latitude IS NULL OR (latitude BETWEEN -90 AND 90))` |
| `longitude` | `DECIMAL(10,7)` | `NULL` | `chk_event_longitude`: `CHECK (longitude IS NULL OR (longitude BETWEEN -180 AND 180))`<br>`chk_event_koordinat_pasangan`: `CHECK ((latitude IS NULL AND longitude IS NULL) OR (latitude IS NOT NULL AND longitude IS NOT NULL))` |

**Penjelasan Dukungan Jadwal Event Multi-Hari & Lintas Tengah Malam:**
- **Event 1 hari (`tanggal_selesai = tanggal_mulai`):** `jam_selesai` wajib lebih besar dari `jam_mulai` (mis. `09:00:00` s.d. `17:00:00`), atau `jam_selesai = NULL` (*"s.d. selesai"*).
- **Event lintas tengah malam (`tanggal_selesai > tanggal_mulai`, mis. `2027-12-31` s.d. `2028-01-01`):** Kondisi `tanggal_selesai > tanggal_mulai` bernilai benar sehingga `jam_mulai = '20:30:00'` dan `jam_selesai = '01:30:00'` **diterima secara sah**.
- **Event multi-hari rutin (`tanggal_selesai > tanggal_mulai`, mis. pameran 3 bulan pukul `10:00:00` s.d. `21:00:00` setiap hari):** Kondisi `tanggal_selesai > tanggal_mulai` juga bernilai benar sehingga diterima secara sah.

### 3.3 Tabel `izin_event`

| Kolom Baru | Tipe Data | Null | Constraint & Aturan Validasi |
|---|---|---|---|
| `nomor_surat` | `VARCHAR(100)` | `NULL` | `uq_izin_nomor_surat`: `UNIQUE (nomor_surat)` |
| `pejabat_pengesah` | `VARCHAR(100)` | `NULL` | Nama & jabatan pejabat penerbit surat resmi |
| `tanggal_terbit` | `DATE` | `NULL` | `chk_izin_penerbitan_resmi`: ketiga kolom (`nomor_surat`, `pejabat_pengesah`, `tanggal_terbit`) wajib seluruhnya `NULL` (belum diterbitkan surat resmi) **atau** seluruhnya terisi hanya ketika `status = 'disetujui'`, `tanggal_terbit >= tanggal_pengajuan`, dan `tanggal_terbit >= tanggal_diproses`. |

### 3.4 Catatan Kompatibilitas Engine MariaDB 10.11 vs MySQL 8.0.19+
1. **Collation Portabel:** DDL tidak memaksakan `utf8mb4_0900_ai_ci` khusus MySQL 8, melainkan menggunakan `DEFAULT CHARSET=utf8mb4` sehingga mewarisi `utf8mb4_general_ci` pada MariaDB 10.11+ maupun collation bawaan pada MySQL 8.0.19+.
2. **Pemetaan Kode Galat `CHECK` Constraint di Backend (`backend/src/middleware/error.js`):** MySQL 8 mengembalikan `err.code = 'ER_CHECK_CONSTRAINT_VIOLATED'` (`errno = 3819`), sedangkan MariaDB 10.11 mengembalikan `err.errno = 4025` (yang oleh tabel konstanta MySQL 8 pada pustaka `mysql2` diterjemahkan menjadi `err.code = 'ER_INNODB_AUTOEXTEND_SIZE_OUT_OF_RANGE'`). Saat implementasi endpoint baru pasca-persetujuan migrasi, `error.js` perlu memetakan `err.errno === 4025` ke HTTP `400 KENDALA_DILANGGAR` berdampingan dengan `ER_CHECK_CONSTRAINT_VIOLATED`.

---

## 4. Kontrak Endpoint Tambahan yang Diusulkan

| Grup | Metode & Endpoint | Otorisasi | Ringkasan Kontrak |
|---|---|---|---|
| **Kategori (`F-04`)** | `GET /api/kategori`<br>`GET /api/kategori/:id`<br>`POST /api/kategori`<br>`PATCH /api/kategori/:id`<br>`DELETE /api/kategori/:id` | Publik (baca aktif); `admin` (baca semua & CRUD) | Mengembalikan `jumlah_event` per kategori; menolak nama duplikat (`409`); menolak hapus kategori yang masih dipakai event (`409 MASIH_DIRUJUK` dari `ON DELETE RESTRICT`). |
| **Audit Log (`F-21`)** | `GET /api/audit-log`<br>`GET /api/audit-log/:id`<br>`POST /api/auth/logout` | `admin` (baca log); semua role login (`logout`) | Read-only tanpa endpoint edit/hapus; mendukung filter `q`, `id_pengguna`, `peran`, `modul`, `aktivitas`, `status`, `dari`, `sampai`, `limit`, `offset`; menampilkan `nama_pengguna_snapshot` & `peran_snapshot`. |
| **Admin Pengguna** | `GET /api/admin/pengguna`<br>`POST /api/admin/pengguna`<br>`PATCH /api/admin/pengguna/:id` | `admin` | Menampilkan `meta.total` dinamis (`formatJumlahPengguna`), menyediakan akun kedinasan baru, mengubah `status_akun` dengan proteksi admin aktif terakhir (`409`). |

---

## 5. Prosedur Standar Backup, Migrasi Bertahap, Pemulihan, dan Rollback

> **Penting:** Seluruh berkas backup `.sql` **dilarang disimpan di dalam repositori Git / GitHub** (`.gitignore` sudah memblokir `*backup*.sql`, `*dump*.sql`, `backups/`, dan `dumps/`). Simpan berkas backup di direktori lokal terproteksi di luar folder repositori (mis. `C:\backups\eventjogja\`).

### 5.1 Prosedur Backup Database Utama & Verifikasi Backup
1. Buat folder backup di luar repositori Git:
   ```powershell
   New-Item -ItemType Directory -Force -Path C:\backups\eventjogja
   ```
2. Jalankan `mysqldump` konsisten secara transaksional tanpa mengunci tabel produksi:
   ```powershell
   C:\xampp\mysql\bin\mysqldump.exe -u root --single-transaction --routines --triggers --events --default-character-set=utf8mb4 event_wisata_app --result-file=C:\backups\eventjogja\event_wisata_app_pre_v2.sql
   ```
3. **Verifikasi Keberhasilan Backup:**
   - Pastikan ukuran berkas `> 0` byte dan baris penutup memuat `-- Dump completed on`.
   - Uji restore ke database pengujian terisolasi `event_wisata_mig_test`:
     ```powershell
     C:\xampp\mysql\bin\mysql.exe -u root -e "DROP DATABASE IF EXISTS event_wisata_mig_test; CREATE DATABASE event_wisata_mig_test CHARACTER SET utf8mb4 COLLATE utf8mb4_general_ci;"
     C:\xampp\mysql\bin\mysql.exe -u root event_wisata_mig_test -e "SOURCE C:/backups/eventjogja/event_wisata_app_pre_v2.sql"
     ```
   - Cocokkan `COUNT(*)` keenam tabel antara `event_wisata_app` dan `event_wisata_mig_test` hingga identik 100%.

### 5.2 Prosedur Migrasi Bertahap (Setelah Disetujui Pemilik Proyek)
1. Aktifkan *maintenance window* singkat (hentikan sementara proses tulis atau jalankan saat trafik rendah).
2. Pastikan backup poin 5.1 telah terverifikasi dan lolos uji restore di `event_wisata_mig_test`.
3. Pastikan target koneksi eksplisit mengarah ke database yang dituju, lalu jalankan `001_phase6b_admin_kategori_audit.up.sql`.
4. Verifikasi `SHOW TABLES` menghasilkan **8 tabel**, `SELECT COUNT(*)` pada 6 tabel lama tidak berubah, dan `SELECT COUNT(*) FROM kategori_event` bernilai `9`.
5. Jalankan penyediaan akun `admin` awal melalui skrip CLI berbasis environment variable, lalu nyalakan backend versi baru.

### 5.3 Pemulihan Jika Migrasi Gagal di Tengah Eksekusi
Karena pernyataan DDL (`CREATE TABLE`, `ALTER TABLE`) di MySQL / MariaDB melakukan *implicit commit* per pernyataan:
1. Jika salah satu langkah pada `UP` gagal sebelum selesai, **jangan menjalankan aplikasi di atas skema setengah bermigrasi**.
2. Pulihkan langsung dari berkas backup terverifikasi (`event_wisata_app_pre_v2.sql`) ke database bersih atau jalankan bagian `DOWN` yang bersesuaian setelah memeriksa `SHOW TABLES` dan `SHOW CREATE TABLE`, lalu verifikasi kembali jumlah baris seluruh 6 tabel terhadap catatan pra-migrasi.

### 5.4 Prosedur Arsip Data Baru & Rollback (`DOWN`)
**Peringatan Kehilangan Data Saat Rollback:** Menjalankan `001_phase6b_admin_kategori_audit.down.sql` akan mempertahankan 100% baris dan kolom asli pada keenam tabel awal, **tetapi secara permanen menghapus data tambahan v2 berikut**:
- Seluruh baris pada tabel `audit_log` dan `kategori_event`.
- Nilai kolom `id_kategori`, `jam_mulai`, `jam_selesai`, `latitude`, dan `longitude` pada tabel `event`.
- Nilai kolom `nomor_surat`, `pejabat_pengesah`, dan `tanggal_terbit` pada tabel `izin_event`.
- Nilai kolom `status_akun` dan `created_at` (serta akun berperannya `'admin'`) pada tabel `pengguna`.

Oleh karena itu, **sebelum menjalankan `DOWN`**, wajib lakukan langkah penyimpanan berikut di luar Git:
1. Ekspor tabel dan kolom baru ke berkas arsip di `C:\backups\eventjogja\archive_v2_only.sql` (`mysqldump` khusus `kategori_event`, `audit_log`, serta hasil query `SELECT` kolom tambahan `event`, `izin_event`, dan `pengguna`).
2. Tangani baris pengguna dengan `peran = 'admin'` (arsipkan lalu hapus atau ubah perannya) karena constraint 4 peran asli `chk_pengguna_peran` akan menolak keberadaan nilai `'admin'`.
3. Eksekusi `001_phase6b_admin_kategori_audit.down.sql` dan verifikasi skema kembali tepat menjadi **6 tabel**.
