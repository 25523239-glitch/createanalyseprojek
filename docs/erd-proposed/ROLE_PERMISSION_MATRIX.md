# Matriks Hak Akses dan Otorisasi 5 Peran (`ROLE_PERMISSION_MATRIX.md`)

**Proyek:** EventJogja (Sistem Manajemen Event Pariwisata dan Evaluasi Dampak Pariwisata)  
**Versi Skema Acuan:** Usulan v2.0 (8 Tabel, 5 Peran Terdaftar + Pengunjung Publik)  
**Status:** Dokumentasi rancangan RBAC Phase 6C (menunggu persetujuan migrasi pemilik proyek sebelum implementasi Portal Admin).

---

## 1. Definisi Peran Pengguna

| Kode `peran` DB | Nama Peran di UI | Cara Pembuatan Akun | Sifat Akses Utama |
|---|---|---|---|
| *(tanpa login)* | Pengunjung Publik | Tidak memerlukan akun | Membaca beranda, katalog event berizin, kalender, detail event, peta lokasi (`F-06`), dan daftar kategori aktif. |
| `wisatawan` | Wisatawan | Registrasi publik (`POST /api/auth/register`) | Memesan tiket pada event berizin yang memiliki kerja sama tiket aktif, mengunduh/mencetak e-ticket milik sendiri, mengelola profil sendiri. |
| `penyelenggara` | Penyelenggara Event | Registrasi publik (`POST /api/auth/register`) | Membuat & mengelola event milik sendiri, mengajukan izin event & kerja sama tiket, memantau pemesan tiket di event miliknya, mencetak pratinjau surat izin milik sendiri. |
| `staf` | Staf Dinas Pariwisata | Disediakan internal oleh `admin` / seed resmi | Memverifikasi (setujui/tolak) pengajuan izin & kerja sama tiket, memonitor seluruh event, mencatat/mengubah/menghapus data dampak pariwisata, mengunduh laporan. |
| `kepala` | Kepala Dinas Pariwisata | Disediakan internal oleh `admin` / seed resmi | **100% Read-Only**: Memantau dashboard eksekutif, analitik dampak, peringkat penyelenggara, rekapitulasi, dan pratinjau surat izin digital (`F-12`) tanpa hak mutasi data operasional. |
| `admin` *(usulan)* | Administrator Sistem | Seed CLI berbasis environment variable / dibuat oleh `admin` aktif lain | Mengelola Master Kategori Event (`F-04`), memantau Audit Log Aktivitas Pengguna (`F-21`) secara *read-only*, serta mengelola status akun pengguna (`aktif`/`nonaktif`) dan penyediaan akun kedinasan. |

---

## 2. Aturan Keamanan Autentikasi & Siklus Hidup Akun

1. **Larangan Registrasi Publik Admin & Kedinasan:**
   - Endpoint publik `POST /api/auth/register` hanya mengizinkan `peran IN ('wisatawan', 'penyelenggara')`.
   - Permintaan registrasi publik dengan `peran` bernilai `'admin'`, `'staf'`, atau `'kepala'` ditolak dengan HTTP `400 VALIDASI_GAGAL`.
2. **Validasi Portal Login (`POST /api/auth/login`):**
   - Pengguna wajib memilih portal yang cocok dengan `pengguna.peran` di database.
   - Urutan pemeriksaan: validasi skema body -> cari email -> verifikasi `bcrypt` (`401 LOGIN_GAGAL` generik bila salah) -> cocokkan `peran` portal (`403 ROLE_MISMATCH` bila tidak sesuai) -> periksa `status_akun === 'aktif'` (`403 AKUN_NONAKTIF` bila `'nonaktif'`) -> terbitkan JWT dengan klaim `peran` dari database.
3. **Penegakan `status_akun` pada Setiap Request Terproteksi:**
   - Middleware `authenticate` tidak hanya memeriksa tanda tangan kriptografis JWT, tetapi juga memverifikasi `SELECT id_pengguna, peran, status_akun FROM pengguna WHERE id_pengguna = ?`.
   - Ketika seorang akun diubah menjadi `status_akun = 'nonaktif'`, seluruh token JWT lama miliknya langsung ditolak dengan HTTP `401 AKUN_NONAKTIF` pada request berikutnya.
4. **Perlindungan Admin Aktif Terakhir (*Anti-Lockout*):**
   - Endpoint `PATCH /api/admin/pengguna/:id` menjalankan transaksi `SELECT id_pengguna FROM pengguna WHERE peran = 'admin' AND status_akun = 'aktif' FOR UPDATE`.
   - Sistem menolak (`409 ADMIN_TERAKHIR`) upaya penonaktifan atau penurunan peran apabila target merupakan satu-satunya akun `admin` berstatus `'aktif'`, serta menolak admin menonaktifkan akun dirinya sendiri.
5. **Perlindungan Audit Log (`F-21`):**
   - Tabel `audit_log` bersifat *append-only*: tidak ada endpoint `PATCH`, `PUT`, atau `DELETE` untuk baris audit log bagi peran mana pun, termasuk `admin`.
   - Kolom `nama_pengguna_snapshot` dan `peran_snapshot` menjaga keutuhan identitas pelaku historis sekalipun akun pengguna diubah namanya, diubah perannya, dinonaktifkan, atau dihapus (`ON DELETE SET NULL`).
   - Dilarang keras mencatat `kata_sandi`, `kata_sandi_hash`, token JWT, atau header `Authorization` ke dalam `audit_log`.

---

## 3. Matriks Hak Akses Endpoint & Modul

Keterangan: **C** = Create (Buat) · **R** = Read (Baca) · **U** = Update (Ubah) · **D** = Delete (Hapus sesuai aturan FK `RESTRICT`) · **-** = Ditolak (`401`/`403`)

| Modul / Sumber Daya | Endpoint Utama | Publik | `wisatawan` | `penyelenggara` | `staf` | `kepala` | `admin` *(usulan)* |
|---|---|---|---|---|---|---|---|
| **Autentikasi & Profil Sendiri** | `POST /api/auth/login`<br>`GET /api/auth/me`<br>`PATCH /api/auth/me` | Login / Register* | R, U (Diri sendiri) | R, U (Diri sendiri) | R, U (Diri sendiri) | R, U (Diri sendiri) | R, U (Diri sendiri) |
| **Katalog Event Publik & Peta (`F-06`)** | `GET /api/events`<br>`GET /api/events/:id`<br>`GET /api/geocode` | R (Event disetujui) | R (Event disetujui) | R (Event disetujui) | R | R | R |
| **Manajemen Event Penyelenggara** | `GET /api/events?scope=saya`<br>`POST /api/events`<br>`PATCH /api/events/:id`<br>`DELETE /api/events/:id` | - | - | **C, R, U, D** (Milik sendiri) | - | - | - |
| **Monitoring Seluruh Event Internal** | `GET /api/events?scope=semua` | - | - | - | **R** (Semua status) | **R** (Semua status) | - |
| **Pengajuan & Verifikasi Izin Event** | `POST /api/events/:id/izin`<br>`GET /api/izin`<br>`PATCH /api/izin/:id` | - | - | **C, R** (Milik sendiri) | **R, U** (Setujui / Tolak) | **R** (Read-Only) | - |
| **Pratinjau Surat Izin Digital (`F-12`)** | Viewer A4 berbasis `GET /api/izin` | - | - | **R** (Izin disetujui milik sendiri) | **R** (Semua izin disetujui) | **R** (Semua izin disetujui, Read-Only) | - |
| **Kerja Sama Penjualan Tiket** | `POST /api/events/:id/kerja-sama`<br>`GET /api/kerja-sama`<br>`PATCH /api/kerja-sama/:id` | - | - | **C, R** (Milik sendiri) | **R, U** (Setujui / Tolak) | **R** (Read-Only) | - |
| **Pemesanan Tiket & E-Ticket** | `POST /api/tiket`<br>`GET /api/tiket/saya`<br>`GET /api/tiket/:id` | - | **C, R** (Tiket milik sendiri) | **R** (Pemesan di event miliknya) | **R** (Monitoring event) | **R** (Agregat & monitoring Read-Only) | - |
| **Evaluasi Dampak Pariwisata** | `GET /api/dampak`<br>`GET /api/dampak/event-tanpa-data`<br>`POST /api/dampak`<br>`PATCH /api/dampak/:id`<br>`DELETE /api/dampak/:id` | - | - | - | **C, R, U, D** | **R** (Read-Only) | - |
| **Dashboard Analitik Eksekutif** | `GET /api/dashboard/ringkasan-eksekutif` | - | - | - | **R** | **R** (Read-Only) | - |
| **Master Kategori Event (`F-04`)** | `GET /api/kategori`<br>`POST /api/kategori`<br>`PATCH /api/kategori/:id`<br>`DELETE /api/kategori/:id` | R (Kategori aktif) | R (Kategori aktif) | R (Kategori aktif) | R (Kategori aktif) | R (Kategori aktif) | **C, R, U, D** (Semua kategori) |
| **Audit Log Aktivitas (`F-21`)** | `GET /api/audit-log`<br>`GET /api/audit-log/:id` | - | - | - | - | - | **R** (Read-Only, *append-only*) |
| **Manajemen Pengguna Sistem** | `GET /api/admin/pengguna`<br>`POST /api/admin/pengguna`<br>`PATCH /api/admin/pengguna/:id` | - | - | - | - | - | **C, R, U** (`status_akun` & akun internal) |

*\*Registrasi publik (`POST /api/auth/register`) dibatasi hanya untuk peran `wisatawan` dan `penyelenggara`.*
