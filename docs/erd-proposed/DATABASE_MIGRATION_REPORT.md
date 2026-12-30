# Laporan Validasi dan Pengujian Migrasi Database Phase 6C (`DATABASE_MIGRATION_REPORT.md`)

**Proyek:** EventJogja (Sistem Manajemen Event Pariwisata dan Evaluasi Dampak Pariwisata)  
**Tanggal Pengujian:** 30 Desember 2026  
**Database Uji Terisolasi:** `event_wisata_mig_test` (dihapus kembali secara bersih setelah rangkaian uji selesai)  
**Database Utama:** `event_wisata_app` (**100% TIDAK DISENTUH DDL**, tetap 6 tabel dengan digest SHA-256 identik sebelum dan sesudah pengujian)  
**Skrip Validator Otomatis:** `backend/scripts/validate-migration-phase6c.js`  
**Berkas Migrasi yang Diuji:**
- `backend/migrations/proposals/001_phase6b_admin_kategori_audit.up.sql`
- `backend/migrations/proposals/001_phase6b_admin_kategori_audit.down.sql`

---

## 1. Hasil Pemeriksaan Engine & Kompatibilitas Database

| Parameter | Nilai Aktual pada Lingkungan Uji | Kompatibilitas MySQL 8.0.19+ |
|---|---|---|
| **Database Engine & Versi** | `10.11.16-MariaDB` (InnoDB) | Kompatibel (`MySQL 8.0.19+` mendukung `DROP CONSTRAINT` generik & `CHECK` aktif) |
| **`sql_mode`** | `IGNORE_SPACE,NO_ZERO_IN_DATE,NO_ZERO_DATE,NO_ENGINE_SUBSTITUTION` | Kompatibel dengan mode ketat standar MySQL 8 |
| **Character Set & Collation** | `utf8mb4` / `utf8mb4_general_ci` | DDL tidak memaksakan `utf8mb4_0900_ai_ci` sehingga berjalan di MariaDB 10.11+ maupun MySQL 8.x |
| **`CHECK` Constraints** | Aktif & ditegakkan (`errno = 4025` pada MariaDB) | Aktif & ditegakkan (`errno = 3819` / `ER_CHECK_CONSTRAINT_VIOLATED` pada MySQL 8.0.16+) |
| **Foreign Keys & `ON DELETE`** | `RESTRICT` (kategori, event, izin) & `SET NULL` (`audit_log.id_pengguna`) berfungsi | Perilaku identik pada InnoDB MySQL 8 |
| **Urutan `DROP FOREIGN KEY` (`DOWN`)** | Dipisah ke `ALTER TABLE` tersendiri sebelum `DROP COLUMN` & `DROP TABLE` | Mencegah galat InnoDB `ERROR 1553` di MariaDB maupun MySQL 8 |

### Temuan Kompatibilitas Penting untuk Phase Implementasi Backend
Pada `backend/src/middleware/error.js`, daftar `GALAT_MYSQL` saat ini memetakan `ER_CHECK_CONSTRAINT_VIOLATED` (kode MySQL 8 untuk `errno 3819`) ke HTTP `400 KENDALA_DILANGGAR`. Pada **MariaDB `10.11.16`**, pelanggaran `CHECK` constraint menghasilkan `err.errno = 4025`, yang oleh tabel simbol MySQL 8 di pustaka `mysql2` diberi label `ER_INNODB_AUTOEXTEND_SIZE_OUT_OF_RANGE`. Oleh karena itu, ketika pemilik proyek menyetujui implementasi endpoint baru, `error.js` perlu menambahkan pemeriksaan `err.errno === 4025` agar pelanggaran `CHECK` di MariaDB juga dikembalikan sebagai HTTP `400 KENDALA_DILANGGAR` (bukan `500`).

---

## 2. Bukti Pengujian Integritas Data (`UP`, `DOWN`, dan `Re-UP`)

Validator mengekspor backup read-only dari `event_wisata_app` (`13.147` byte, penanda `-- Dump completed on` terverifikasi, disimpan sementara di direktori temp OS di luar repositori Git), memulihkannya ke `event_wisata_mig_test`, lalu menghitung hash **SHA-256** atas seluruh isi baris dan kolom asli keenam tabel awal.

| Tahap Pengujian | Target Database | Jumlah Tabel | Baris 6 Tabel Inti (`pengguna` / `event` / `izin` / `kerja_sama` / `tiket` / `dampak`) | SHA-256 Data 6 Tabel Inti | Status |
|---|---|---|---|---|---|
| **0. Database Utama Sebelum Uji** | `event_wisata_app` | **6** | `13 / 6 / 7 / 5 / 10 / 5` | `04b2fef397e7b2e9e7801e8fa50c51234cd848123c0d37a9fad30e8696118f21` | Baseline |
| **1. Restore Awal ke DB Uji** | `event_wisata_mig_test` | **6** | `13 / 6 / 7 / 5 / 10 / 5` | `04b2fef397e7b2e9e7801e8fa50c51234cd848123c0d37a9fad30e8696118f21` | **LULUS (Identik)** |
| **2. Setelah Migrasi `UP`** | `event_wisata_mig_test` | **8** (+`kategori_event` 9 baris, +`audit_log` 0 baris) | `13 / 6 / 7 / 5 / 10 / 5` | `04b2fef397e7b2e9e7801e8fa50c51234cd848123c0d37a9fad30e8696118f21` | **LULUS (100% Utuh)** |
| **3. Setelah Rollback `DOWN`** | `event_wisata_mig_test` | **6** | `13 / 6 / 7 / 5 / 10 / 5` | `04b2fef397e7b2e9e7801e8fa50c51234cd848123c0d37a9fad30e8696118f21` | **LULUS (Kembali 6 Tabel)** |
| **4. Setelah Migrasi Ulang `Re-UP`** | `event_wisata_mig_test` | **8** (+`kategori_event` 9 baris) | `13 / 6 / 7 / 5 / 10 / 5` | `04b2fef397e7b2e9e7801e8fa50c51234cd848123c0d37a9fad30e8696118f21` | **LULUS (Idempoten Pasca-Rollback)** |
| **5. Database Utama Sesudah Uji** | `event_wisata_app` | **6** | `13 / 6 / 7 / 5 / 10 / 5` | `04b2fef397e7b2e9e7801e8fa50c51234cd848123c0d37a9fad30e8696118f21` | **AMAN (Tidak Tersentuh)** |

---

## 3. Bukti Pengujian Constraint, Foreign Key, & Skenario Bisnis Baru

### 3.1 Skenario Positif yang Berhasil Diterima (5/5 Lulus)
1. **Relasi Kategori & Koordinat Event Multi-Hari:** Event `ARTJOG` berhasil dikaitkan ke `id_kategori = 1` (`Seni dan Budaya`), `jam_mulai = '10:00:00'`, `jam_selesai = '21:00:00'`, dan pasangan koordinat `(-7.8013890, 110.3647220)`.
2. **Jadwal 1 Hari, Jam Selesai Terbuka, & Event Lintas Tengah Malam:**
   - Event 1 hari (`08:30:00` s.d. `16:00:00`) diterima.
   - Event dengan jam mulai tanpa batas jam tutup (`19:30:00` s.d. `NULL`) diterima.
   - Event malam tahun baru lintas tengah malam (`2027-12-31` pukul `20:30:00` s.d. `2028-01-01` pukul `01:30:00`) diterima oleh `chk_event_jam_urutan`.
3. **Pemisahan Izin Disetujui vs Surat Resmi Terbit:** Izin `#1` (`status = 'disetujui'`) berhasil dilengkapi atribut resmi lengkap (`'556/001/DISP-YK/2026'`, `'Hartono, M.Si.'`, `'2026-03-12'`), sementara izin disetujui lainnya (`#2`, `#3`) tetap valid dengan ketiga atribut bernilai `NULL` (tetap memakai watermark simulasi akademik).
4. **Dukungan Peran Kelima `admin` & `status_akun`:** Pembuatan pengguna berperannya `'admin'` dengan `status_akun = 'aktif'` diterima oleh `chk_pengguna_peran` dan `chk_pengguna_status_akun`.
5. **Ketahanan Snapshot Historis `audit_log`:** Setelah akun `admin` sementara mencatat aktivitas ke `audit_log`, nama akun diubah lalu akun dihapus. Kolom `id_pengguna` berubah menjadi `NULL` (`ON DELETE SET NULL`), sedangkan `nama_pengguna_snapshot = 'Admin Sistem Pemkot'` dan `peran_snapshot = 'admin'` **terbukti tetap utuh 100%**.

### 3.2 Skenario Negatif Pelanggaran Constraint yang Berhasil Ditolak (17/17 Ditolak)

| No | Skenario Pelanggaran yang Diuji | Constraint Penjaga | `errno` Aktual | Hasil |
|---|---|---|---|---|
| 1 | Insert nama kategori duplikat (`'Musik'`) | `uq_kategori_nama` | `1062` | Ditolak |
| 2 | Insert status kategori tidak valid (`'arsip'`) | `chk_kategori_status` | `4025` | Ditolak |
| 3 | Update `event.id_kategori` ke ID yang tidak ada (`9999`) | `fk_event_kategori` | `1452` | Ditolak |
| 4 | Delete baris `kategori_event` yang sedang dipakai oleh `event` | `fk_event_kategori` (`ON DELETE RESTRICT`) | `1451` | Ditolak |
| 5 | Event 1 hari dengan `jam_selesai` (`09:00`) < `jam_mulai` (`17:00`) | `chk_event_jam_urutan` | `4025` | Ditolak |
| 6 | Event dengan `jam_mulai = NULL` tetapi `jam_selesai = '21:00:00'` | `chk_event_jam_lengkap` | `4025` | Ditolak |
| 7 | Event dengan `latitude` terisi tanpa `longitude` (`NULL`) | `chk_event_koordinat_pasangan` | `4025` | Ditolak |
| 8 | Event dengan `longitude` terisi tanpa `latitude` (`NULL`) | `chk_event_koordinat_pasangan` | `4025` | Ditolak |
| 9 | Event dengan `latitude` di luar rentang bumi (`-95.12`) | `chk_event_latitude` | `4025` | Ditolak |
| 10 | Nomor surat izin resmi duplikat (`'556/001/DISP-YK/2026'`) | `uq_izin_nomor_surat` | `1062` | Ditolak |
| 11 | Penerbitan surat izin parsial tanpa `tanggal_terbit` | `chk_izin_penerbitan_resmi` | `4025` | Ditolak |
| 12 | Pengisian atribut surat resmi pada izin berstatus `'ditolak'` | `chk_izin_penerbitan_resmi` | `4025` | Ditolak |
| 13 | `tanggal_terbit` mendahului `tanggal_diproses` | `chk_izin_penerbitan_resmi` | `4025` | Ditolak |
| 14 | Peran pengguna tidak dikenal (`'superadmin'`) | `chk_pengguna_peran` | `4025` | Ditolak |
| 15 | Nilai `status_akun` tidak dikenal (`'dibekukan'`) | `chk_pengguna_status_akun` | `4025` | Ditolak |
| 16 | Nilai `audit_log.status` tidak valid (`'pending'`) | `chk_audit_status` | `4025` | Ditolak |
| 17 | Nilai `audit_log.peran_snapshot` tidak valid (`'root'`) | `chk_audit_peran_snapshot` | `4025` | Ditolak |

---

## 4. Kompatibilitas Endpoint Backend Existing di Atas Skema 8 Tabel

Pengujian integrasi menggunakan Express `app` aktual terhadap `event_wisata_mig_test` setelah migrasi `UP` membuktikan **13/13** endpoint existing tetap berjalan tanpa regresi:
- `GET /api/health` -> `200`
- `GET /api/events` (katalog publik) -> `200`
- `GET /api/events/1` (detail event publik) -> `200`
- `GET /api/events?scope=saya` (penyelenggara) -> `200`
- `GET /api/penyelenggara/ringkasan` -> `200`
- `GET /api/izin` (kepala dinas) -> `200`
- `GET /api/kerja-sama` (staf dinas) -> `200`
- `GET /api/dampak` (staf dinas) -> `200`
- `GET /api/dampak/event-tanpa-data` -> `200`
- `GET /api/dashboard/ringkasan-eksekutif` -> `200`
- `GET /api/tiket/saya` (wisatawan) -> `200`
- `GET /api/auth/me` -> `200`
- `POST /api/auth/register` dengan `peran: 'admin'` -> `400` (registrasi publik admin tetap ditolak)

---

## 5. Dokumentasi Data Tambahan yang Hilang Saat Rollback (`DOWN`)

Sesuai prinsip pelaporan jujur berbasis bukti pengujian:
- **Terhadap Data 6 Tabel Awal:** Migrasi `UP` maupun rollback `DOWN` **terbukti mempertahankan 100% baris dan nilai kolom asli** pada `pengguna`, `event`, `izin_event`, `kerja_sama_tiket`, `tiket`, dan `data_dampak` (dibuktikan oleh kecocokan hash SHA-256 `04b2fef397e7b2e9e7801e8fa50c51234cd848123c0d37a9fad30e8696118f21`).
- **Terhadap Data Baru Skema v2:** Rollback `DOWN` **TIDAK bersifat zero data loss bagi data fitur v2**. Pada uji rollback di `event_wisata_mig_test`, eksekusi `DOWN` secara permanen menghapus:
  1. Seluruh baris tabel `kategori_event` (`9` baris kategori awal + kategori baru yang dibuat admin).
  2. Seluruh baris riwayat pada tabel `audit_log` (`2` baris uji pada saat pengujian).
  3. Nilai pada kolom tambahan `event` (`id_kategori`, `jam_mulai`, `jam_selesai`, `latitude`, `longitude`).
  4. Nilai pada kolom tambahan `izin_event` (`nomor_surat`, `pejabat_pengesah`, `tanggal_terbit`).
  5. Nilai pada kolom tambahan `pengguna` (`status_akun`, `created_at`), serta mengharuskan akun dengan `peran = 'admin'` diarsipkan/dihapus terlebih dahulu sebelum `chk_pengguna_peran` dikembalikan ke 4 peran awal.

---

## 6. Risiko Migrasi yang Tersisa dan Mitigasinya

1. **Implicit Commit DDL pada MySQL/MariaDB:** Pernyataan `ALTER TABLE` dan `CREATE TABLE` tidak dapat dibungkus dalam satu transaksi `ROLLBACK` otomatis. **Mitigasi:** Wajib menjalankan `mysqldump` ke luar folder Git dan menguji restore ke `event_wisata_mig_test` tepat sebelum migrasi utama dijalankan (SOP Bagian 5 pada `DATABASE_CHANGE_PROPOSAL.md`).
2. **Keberadaan Akun `peran = 'admin'` Saat Rollback `DOWN`:** Jika di masa depan admin sudah dibuat di database utama lalu dilakukan rollback ke 6 tabel, `ADD CONSTRAINT chk_pengguna_peran CHECK (peran IN ('penyelenggara','staf','kepala','wisatawan'))` akan gagal apabila masih ada baris `peran = 'admin'`. **Mitigasi:** SOP pra-rollback mewajibkan ekspor arsip lalu penghapusan/konversi baris `peran = 'admin'` sebelum menjalankan `DOWN`.
3. **Perbedaan `errno` Pelanggaran `CHECK` MariaDB (`4025`) vs MySQL (`3819`):** **Mitigasi:** Tambahkan pemetaan `err.errno === 4025` pada `backend/src/middleware/error.js` bersamaan dengan implementasi kode backend v2.

---

## 7. Kesimpulan Kesiapan Migrasi

Berdasarkan verifikasi DDL, kecocokan SHA-256 pra/pasca-migrasi, 17 pengujian penolakan constraint, 5 pengujian skenario bisnis positif, 13 pengujian regresi endpoint REST API, serta uji siklus penuh `UP -> DOWN -> Re-UP` pada `event_wisata_mig_test` tanpa menyentuh `event_wisata_app`, paket migrasi skema 8 tabel dinyatakan:

**STATUS KESIAPAN: `READY FOR APPROVAL`**
