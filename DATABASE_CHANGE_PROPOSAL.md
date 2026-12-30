# Proposal Perubahan Skema Database (`DATABASE_CHANGE_PROPOSAL.md`)

**Proyek:** EventJogja (Sistem Manajemen Event Pariwisata dan Evaluasi Dampak Pariwisata)  
**Status Proposal:** **MENUNGGU PERSETUJUAN PEMILIK PROYEK (BELUM DIEKSEKUSI)**  
**Kepatuhan `PROTECTED.md`:** Seluruh berkas asli di `docs/erd/` (`01_skema (1).sql`, `02_data.sql`, `03_query.sql`, `schema.sql`, `erd_proyek.*`) dan `Worksheet_20_Faiz_Ratif_Az_Zubair.docx` **tidak diubah sama sekali**. Rancangan DDL migrasi dan rollback ditempatkan terpisah pada:
- `backend/migrations/proposals/001_phase6b_admin_kategori_audit.up.sql`
- `backend/migrations/proposals/001_phase6b_admin_kategori_audit.down.sql`

---

## 1. Tujuan Perubahan Database

Proposal aditif ini dirancang untuk memenuhi kebutuhan fitur dokumen proyek yang belum didukung oleh skema 6 tabel saat ini tanpa merusak data maupun fitur Phase 1 sampai Phase 6B yang sudah berjalan:
1. **`F-04` (Master Kategori Event):** Menyediakan tabel master `kategori_event` dan relasi `event.id_kategori` dengan proteksi penghapusan kategori yang sedang dipakai event (`ON DELETE RESTRICT`).
2. **`F-21` (Audit Log Aktivitas Pengguna):** Menyediakan tabel `audit_log` bersifat *append-only* untuk merekam aktivitas autentikasi dan transaksi bisnis lintas modul tanpa menyimpan data kredensial sensitif.
3. **Portal Admin (Role Kelima `admin`):** Memperluas constraint `chk_pengguna_peran` pada tabel `pengguna` agar mendukung peran `'admin'` serta kolom `status_akun`.
4. **Penyempurnaan Presisi `F-06` & `F-12` (Opsional Aditif):** Menambahkan kolom opsional `latitude`, `longitude`, dan `jam_pelaksanaan` pada `event`, serta `nomor_surat` pada `izin_event`.

---

## 2. Spesifikasi Tabel Baru

### 2.1 Tabel Baru: `kategori_event` (`F-04`)
Menyimpan daftar master kategori event pariwisata yang dikelola melalui Portal Admin dan digunakan pada form tambah/edit event, kartu event, halaman detail event, serta filter eksplorasi wisatawan.

| Kolom | Tipe Data | Null | Default | Keterangan & Constraint |
|---|---|---|---|---|
| `id_kategori` | `INT UNSIGNED` | `NOT NULL` | `AUTO_INCREMENT` | **PRIMARY KEY** |
| `nama_kategori` | `VARCHAR(80)` | `NOT NULL` | - | **UNIQUE** (`uq_kategori_nama`), mencegah duplikasi nama kategori |
| `deskripsi` | `TEXT` | `NULL` | `NULL` | Penjelasan ruang lingkup kategori event |
| `status` | `VARCHAR(15)` | `NOT NULL` | `'aktif'` | `CHECK (status IN ('aktif','nonaktif'))` |
| `created_at` | `DATETIME` | `NOT NULL` | `CURRENT_TIMESTAMP` | Waktu pembuatan baris |
| `updated_at` | `DATETIME` | `NOT NULL` | `CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP` | Waktu pembaruan terakhir |

**Daftar Kategori Awal yang Diusulkan (9 Kategori):**
1. `Seni dan Budaya`
2. `Musik`
3. `Kuliner`
4. `Festival`
5. `Olahraga`
6. `Pameran`
7. `Edukasi`
8. `Pariwisata`
9. `Lainnya`

### 2.2 Tabel Baru: `audit_log` (`F-21`)
Menyimpan jejak aktivitas pengguna yang dicatat otomatis oleh backend berdasarkan identitas JWT/autentikasi dan waktu server (ditampilkan dalam zona waktu `Asia/Jakarta` di UI).

| Kolom | Tipe Data | Null | Default | Keterangan & Constraint |
|---|---|---|---|---|
| `id_log` | `BIGINT UNSIGNED` | `NOT NULL` | `AUTO_INCREMENT` | **PRIMARY KEY** |
| `id_pengguna` | `INT UNSIGNED` | `NULL` | `NULL` | **FOREIGN KEY** ke `pengguna(id_pengguna)` (`ON DELETE SET NULL ON UPDATE CASCADE`; bernilai `NULL` hanya jika percobaan login gagal untuk email yang belum terdaftar) |
| `aktivitas` | `VARCHAR(60)` | `NOT NULL` | - | Kode aktivitas terstandar (mis. `LOGIN`, `LOGOUT`, `REGISTER`, `CREATE_EVENT`, `UPDATE_EVENT`, `DELETE_EVENT`, `SUBMIT_IZIN`, `APPROVE_IZIN`, `REJECT_IZIN`, `SUBMIT_KERJA_SAMA`, `APPROVE_KERJA_SAMA`, `REJECT_KERJA_SAMA`, `BOOK_TIKET`, `CREATE_DAMPAK`, `UPDATE_DAMPAK`, `DELETE_DAMPAK`, `MANAGE_KATEGORI`, `UPDATE_PROFIL`) |
| `modul` | `VARCHAR(50)` | `NOT NULL` | - | Modul aplikasi (`autentikasi`, `event`, `perizinan`, `kerja_sama`, `tiket`, `dampak`, `kategori`, `pengguna`) |
| `id_referensi` | `VARCHAR(64)` | `NULL` | `NULL` | ID entitas terkait (mis. `id_event`, `id_izin`, `kode_tiket`, `id_dampak`, `id_kategori`) |
| `deskripsi` | `VARCHAR(500)` | `NOT NULL` | - | Ringkasan aktivitas dalam Bahasa Indonesia tanpa kredensial sensitif |
| `status` | `VARCHAR(15)` | `NOT NULL` | `'berhasil'` | `CHECK (status IN ('berhasil','gagal'))` |
| `created_at` | `DATETIME` | `NOT NULL` | `CURRENT_TIMESTAMP` | Timestamp server saat kejadian berlangsung |

**Indeks Performa Query Audit Log:**
- `INDEX idx_audit_created_at (created_at DESC)` untuk pengurutan terbaru dan filter rentang tanggal.
- `INDEX idx_audit_pengguna (id_pengguna, created_at DESC)` untuk filter berdasarkan pengguna.
- `INDEX idx_audit_modul_aktivitas (modul, aktivitas, created_at DESC)` untuk filter modul dan jenis aktivitas.

**Aturan Keamanan & Privasi Audit Log:**
- **Dilarang keras** mencatat `kata_sandi`, `kata_sandi_lama`, `kata_sandi_baru`, `kata_sandi_hash`, token JWT, header `Authorization`, atau secret environment ke kolom `deskripsi`.
- Bersifat **append-only**: aplikasi hanya menyediakan `INSERT` internal dari service/middleware backend dan pembacaan `GET` khusus role `admin` tanpa endpoint `PATCH` maupun `DELETE`.

---

## 3. Spesifikasi Penambahan Kolom & Perubahan Constraint pada Tabel Existing

### 3.1 Tabel `pengguna` (Dukungan Role `admin` & Status Akun)
- **Ubah Constraint `chk_pengguna_peran`:**
  - Semula: `CHECK (peran IN ('penyelenggara','staf','kepala','wisatawan'))`
  - Usulan: `CHECK (peran IN ('penyelenggara','staf','kepala','wisatawan','admin'))`
- **Kolom Baru Opsional:**
  - `status_akun VARCHAR(15) NOT NULL DEFAULT 'aktif'` dengan `CHECK (status_akun IN ('aktif','nonaktif'))`
  - `created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP`

### 3.2 Tabel `event` (Relasi Kategori `F-04` & Koordinat Lokasi `F-06`)
| Kolom Baru | Tipe Data | Null | Default | Constraint & Relasi |
|---|---|---|---|---|
| `id_kategori` | `INT UNSIGNED` | `NULL` | `NULL` | `FOREIGN KEY fk_event_kategori (id_kategori) REFERENCES kategori_event(id_kategori) ON DELETE RESTRICT ON UPDATE CASCADE` |
| `jam_pelaksanaan` | `VARCHAR(50)` | `NULL` | `NULL` | Contoh: `'09.00 - 21.00 WIB'` |
| `latitude` | `DECIMAL(10,7)` | `NULL` | `NULL` | `CHECK (latitude IS NULL OR (latitude BETWEEN -90 AND 90))` |
| `longitude` | `DECIMAL(10,7)` | `NULL` | `NULL` | `CHECK (longitude IS NULL OR (longitude BETWEEN -180 AND 180))` |

*Catatan Penting `ON DELETE RESTRICT` pada `fk_event_kategori`:* MySQL/MariaDB secara otomatis akan menolak `DELETE FROM kategori_event WHERE id_kategori = ?` dengan kode `ER_ROW_IS_REFERENCED_2` (yang sudah dipetakan oleh `errorHandler` backend menjadi **HTTP `409`**) apabila kategori tersebut masih dipakai oleh minimal satu event.

### 3.3 Tabel `izin_event` (Opsional Penerbitan Resmi `F-12`)
| Kolom Baru | Tipe Data | Null | Default | Constraint |
|---|---|---|---|---|
| `nomor_surat` | `VARCHAR(100)` | `NULL` | `NULL` | `UNIQUE uq_izin_nomor_surat (nomor_surat)` |
| `pejabat_pengesah` | `VARCHAR(100)` | `NULL` | `NULL` | Nama & jabatan pejabat apabila SK resmi telah diterbitkan |

Selama `nomor_surat` bernilai `NULL`, komponen `DigitalPermitPreviewModal` tetap menampilkan watermark `SIMULASI AKADEMIK — TIDAK BERLAKU SEBAGAI IZIN`.

---

## 4. Peta Relasi Antar-Tabel (Setelah Migrasi Usulan)

1. `pengguna (1) ──── (N) event` melalui `event.id_penyelenggara` (`ON DELETE RESTRICT`)
2. `kategori_event (1) ──── (0..N) event` melalui `event.id_kategori` (`ON DELETE RESTRICT`) **[BARU]**
3. `event (1) ──── (N) izin_event` melalui `izin_event.id_event` (`ON DELETE RESTRICT`)
4. `pengguna (1) ──── (0..N) izin_event` melalui `izin_event.id_pemroses` (`ON DELETE RESTRICT`)
5. `event (1) ──── (N) kerja_sama_tiket` melalui `kerja_sama_tiket.id_event` (`ON DELETE RESTRICT`)
6. `pengguna (1) ──── (0..N) kerja_sama_tiket` melalui `kerja_sama_tiket.id_pemroses` (`ON DELETE RESTRICT`)
7. `event (1) ──── (N) tiket` melalui `tiket.id_event` (`ON DELETE RESTRICT`)
8. `pengguna (1) ──── (N) tiket` melalui `tiket.id_pemesan` (`ON DELETE RESTRICT`)
9. `event (1) ──── (N) data_dampak` melalui `data_dampak.id_event` (`ON DELETE RESTRICT`)
10. `pengguna (1) ──── (N) data_dampak` melalui `data_dampak.id_pencatat` (`ON DELETE RESTRICT`)
11. `pengguna (0..1) ──── (0..N) audit_log` melalui `audit_log.id_pengguna` (`ON DELETE SET NULL`) **[BARU]**

---

## 5. Analisis Dampak terhadap Database Existing & Data Lama

1. **Kompatibilitas Penuh Tanpa Kehilangan Data (*Zero Data Loss*):**
   - Seluruh kolom tambahan pada tabel existing (`event.id_kategori`, `event.jam_pelaksanaan`, `event.latitude`, `event.longitude`, `izin_event.nomor_surat`, `izin_event.pejabat_pengesah`) bersifat **`NULL`-able**, sedangkan `pengguna.status_akun` memiliki `DEFAULT 'aktif'`.
   - Seluruh data existing di `event_wisata_app` (11+ pengguna, 5+ event, riwayat perizinan, kerja sama, tiket, dan data dampak hasil UAT) **tetap utuh 100%** tanpa perlu reset database.
2. **Kompatibilitas Backward Query & Endpoint Existing:**
   - Query `SELECT` pada `events.js` cukup menggunakan `LEFT JOIN kategori_event k ON e.id_kategori = k.id_kategori` sehingga event lama yang memiliki `id_kategori IS NULL` tetap muncul normal baik di eksplorasi publik maupun dashboard penyelenggara/dinas.
   - Bila `event.latitude` dan `event.longitude` masih `NULL` pada event lama, komponen `EventLocationMap` otomatis tetap menggunakan layanan geocoding `GET /api/geocode` yang sudah berjalan di Phase 6B.

---

## 6. Spesifikasi Endpoint Tambahan yang Diusulkan

### 6.1 Master Kategori Event (`/api/kategori`)
| Metode | Endpoint | Otorisasi | Request Body / Query | Response & Aturan Bisnis |
|---|---|---|---|---|
| `GET` | `/api/kategori` | Publik (default `status=aktif`); `admin` (semua status) | `q?`, `status? ('aktif'\|'nonaktif')`, `limit`, `offset` | `200` `{ data: KategoriItem[], meta: { total, ... } }` termasuk `jumlah_event` hasil `COUNT(e.id_event)` |
| `GET` | `/api/kategori/:id` | Publik / `admin` | Params: `id` | `200` `{ data: KategoriItem }`, `404` bila tidak ditemukan |
| `POST` | `/api/kategori` | `admin` | `{ nama_kategori (1..80), deskripsi?, status?: 'aktif'\|'nonaktif' }` | `201` `{ data }`, `409` bila `nama_kategori` duplikat, mencatat `MANAGE_KATEGORI` ke `audit_log` |
| `PATCH` | `/api/kategori/:id` | `admin` | Partial `{ nama_kategori?, deskripsi?, status? }` | `200` `{ data }`, `404`, `409` bila nama duplikat |
| `DELETE` | `/api/kategori/:id` | `admin` | Params: `id` | `204` bila `jumlah_event = 0`; **`409 MASIH_DIRUJUK`** bila masih ada event yang memakai kategori tersebut |

### 6.2 Audit Log Aktivitas Pengguna (`/api/audit-log`)
| Metode | Endpoint | Otorisasi | Query / Params | Response & Aturan Bisnis |
|---|---|---|---|---|
| `GET` | `/api/audit-log` | `admin` | `q?`, `id_pengguna?`, `peran?`, `modul?`, `aktivitas?`, `status?`, `dari?`, `sampai?`, `limit`, `offset` | `200` `{ data: AuditLogItem[], meta: { total, ringkasan } }` (read-only; waktu diformat `Asia/Jakarta` di frontend) |
| `GET` | `/api/audit-log/:id` | `admin` | Params: `id` | `200` `{ data: AuditLogItem }`, `404` bila tidak ditemukan |
| `POST` | `/api/auth/logout` | Semua role login | Body: `{}` | `200` mencatat aktivitas `LOGOUT` ke `audit_log` sebelum klien menghapus JWT |

*(Tidak disediakan endpoint `PATCH` maupun `DELETE` pada `/api/audit-log`).*

### 6.3 Manajemen Pengguna Portal Admin (`/api/admin/pengguna`)
| Metode | Endpoint | Otorisasi | Request Body / Query | Response & Aturan Bisnis |
|---|---|---|---|---|
| `GET` | `/api/admin/pengguna` | `admin` | `q?`, `peran?`, `status_akun?`, `limit`, `offset` | `200` `{ data: UserAdminItem[], meta: { total } }` tanpa `kata_sandi_hash`; frontend menampilkan `formatJumlahPengguna(meta.total)` secara dinamis |
| `POST` | `/api/admin/pengguna` | `admin` | `{ nama, email, kata_sandi, peran: 'staf'\|'kepala'\|'admin' }` | `201` penyediaan akun internal kedinasan terotorisasi |
| `PATCH` | `/api/admin/pengguna/:id` | `admin` | `{ nama?, peran?, status_akun? }` | `200`; menolak penonaktifan diri sendiri (`req.user.id === id`) untuk mencegah *admin lockout* |

---

## 7. Rencana Migrasi dan Rollback

### 7.1 Prosedur Eksekusi Migrasi (Setelah Disetujui Pemilik Proyek)
1. **Backup Database Lokal:**
   - Simpan snapshot tabel saat ini (`mysqldump -u root event_wisata_app > backup_pre_phase6b.sql` di luar Git sesuai `.gitignore`).
2. **Uji pada Database Staging/Test Terisolasi Lebih Dulu:**
   - Buat database uji sementara `event_wisata_mig_test`, salin struktur `01_skema (1).sql` + `02_data.sql`, lalu jalankan `001_phase6b_admin_kategori_audit.up.sql` dan `001_phase6b_admin_kategori_audit.down.sql` untuk memverifikasi idempotensi dan integritas constraint pada MariaDB `10.11.16` / MySQL `8.x`.
3. **Jalankan Migrasi `UP` pada `event_wisata_app`:**
   - Eksekusi `backend/migrations/proposals/001_phase6b_admin_kategori_audit.up.sql` setelah dipindahkan ke `backend/migrations/001_phase6b_admin_kategori_audit.up.sql`.
4. **Provisioning Akun Admin Awal:**
   - Jalankan skrip CLI berbasis variabel lingkungan (`ADMIN_EMAIL`, `ADMIN_PASSWORD`) tanpa menulis kredensial di repositori.
5. **Verifikasi Pasca-Migrasi:**
   - Jalankan `SHOW TABLES`, `SHOW CREATE TABLE event`, `SHOW CREATE TABLE audit_log`, dan seluruh test suite backend + frontend.

### 7.2 Prosedur Rollback Aman (`DOWN`)
Apabila diperlukan pengembalian ke skema 6 tabel murni:
1. Pastikan tidak ada baris pengguna dengan `peran = 'admin'` (pindahkan atau hapus akun uji admin terlebih dahulu agar pengembalian constraint `chk_pengguna_peran` ke 4 role berjalan bersih).
2. Jalankan `backend/migrations/proposals/001_phase6b_admin_kategori_audit.down.sql` yang secara terurut:
   - Menghapus FK `fk_event_kategori` serta kolom tambahan pada `event` (`id_kategori`, `jam_pelaksanaan`, `latitude`, `longitude`),
   - Menghapus kolom tambahan pada `izin_event` (`nomor_surat`, `pejabat_pengesah`),
   - Menghapus tabel `audit_log` dan `kategori_event`,
   - Mengembalikan constraint `chk_pengguna_peran` ke 4 peran awal dan menghapus kolom `status_akun` serta `created_at` pada `pengguna`.
