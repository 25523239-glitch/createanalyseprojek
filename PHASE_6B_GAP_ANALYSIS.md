# Analisis Kesenjangan Kebutuhan Dokumen & Portal Admin (`PHASE_6B_GAP_ANALYSIS.md`)

**Proyek:** EventJogja (Sistem Manajemen Event Pariwisata dan Evaluasi Dampak Pariwisata)  
**Branch:** `feat/document-requirements`  
**Acuan Evaluasi:** Dokumen Proyek Kelompok (Halaman 17 & 19), `EventJogja.fig.zip` (Section 13, 14, 15), Skema Resmi 6 Tabel (`docs/erd/01_skema (1).sql`), `PROTECTED.md`, dan `AGENTS.md`.

---

## 1. Ringkasan Eksekutif

Evaluasi Phase 6B menyelaraskan kebutuhan tambahan dokumen kelompok terhadap arsitektur 4 peran dan skema 6 tabel resmi yang dilindungi oleh `PROTECTED.md`. Sesuai aturan proyek (larangan menjalankan migrasi tanpa persetujuan, larangan membuat CRUD palsu berbasis `localStorage`, serta larangan memalsukan nomor surat resmi, koordinat lokasi, maupun riwayat audit log):

1. **Fitur yang langsung dapat diselesaikan tanpa mengubah skema 6 tabel (`COMPLETED`):**
   - **`F-06` (Detail Event dan Peta Lokasi Interaktif):** Terintegrasi menggunakan **Leaflet + OpenStreetMap** pada `/events/:id` beserta endpoint backend `GET /api/geocode` (OpenStreetMap Nominatim terbatas wilayah Daerah Istimewa Yogyakarta dengan caching memori 24 jam dan fallback jujur ke pencarian Google Maps bila koordinat spesifik tidak ditemukan).
   - **`F-12` (Pratinjau Surat Izin Digital):** Terintegrasi sebagai dokumen pratinjau format A4 siap cetak/PDF pada Portal Kepala Dinas (`/kepala-dinas/perizinan` dan `/kepala-dinas/rekap`, tetap 100% *read-only*), Portal Staf Dinas (`/staf/izin` dan `/staf/laporan`), serta Portal Penyelenggara (`/penyelenggara/izin` dan `/penyelenggara/event/:id`) dengan data aktual database dan watermark wajib `SIMULASI AKADEMIK — TIDAK BERLAKU SEBAGAI IZIN`.
   - **`Minor-01` (Perbaikan Domain Pemerintah Kota):** Seluruh rujukan domain provinsi `jogjaprov.go.id` pada aplikasi telah diganti menjadi `jogjakota.go.id` (`dispar@jogjakota.go.id`, `pariwisata.jogjakota.go.id`) dengan penamaan instansi konsisten **`PEMERINTAH KOTA YOGYAKARTA`** dan **`DINAS PARIWISATA KOTA YOGYAKARTA`**, tanpa merusak akun seed pengujian di `docs/erd/02_data.sql`.
   - **`Minor-02` (Audit & Perbaikan Typo Label Jumlah Pengguna):** Seluruh repositori telah diaudit (`0` kemunculan typo `"pengguana"` pada source code `frontend/` maupun `backend/`), dilengkapi helper dinamis `formatJumlahPengguna(total)` berbasis jumlah data aktual tanpa angka statis `4`.
2. **Fitur yang membutuhkan persetujuan perubahan database & role kelima sebelum implementasi (`NEED DATABASE APPROVAL`):**
   - **`F-04` (Master Kategori Event):** Membutuhkan tabel baru `kategori_event`, kolom relasi `event.id_kategori` (`ON DELETE RESTRICT`), serta role `admin`.
   - **`F-21` (Audit Log Aktivitas Pengguna):** Membutuhkan tabel baru `audit_log` (append-only) di database serta role `admin`.
   - **Portal Admin (Role Kelima `admin`):** Skema terlindungi `01_skema (1).sql` saat ini membatasi `pengguna.peran` dengan `CHECK (peran IN ('penyelenggara','staf','kepala','wisatawan'))`.

---

## 2. Perbandingan Kebutuhan Dokumen vs Implementasi Aktual

| Kode | Fitur / Kebutuhan Dokumen | Dukungan Skema 6 Tabel Saat Ini | Status Implementasi Phase 6B | Kesenjangan (Gap) yang Membutuhkan Persetujuan DB |
|---|---|---|---|---|
| **F-06** | Detail Event & Peta Interaktif (Leaflet + OSM, marker, popup, Google Maps, petunjuk arah) | Tabel `event` hanya menyimpan `lokasi VARCHAR(150)` tanpa `latitude`, `longitude`, `jam_mulai`, `jam_selesai`, `id_kategori` | **COMPLETED** (Geocoding aktual OSM Nominatim DIY + cache server & sesi + fallback jujur tanpa koordinat fiktif) | Penambahan opsional `event.latitude` + `event.longitude` (wajib berpasangan atau keduanya `NULL`), serta `event.jam_mulai` (`TIME NULL`) dan `event.jam_selesai` (`TIME NULL`) yang mendukung event multi-hari dan lintas tengah malam. |
| **F-12** | Pratinjau Surat Izin Digital (Klik `"Surat Izin Terbit"`, format A4, kop Pemkot Yogyakarta, cetak/PDF) | Tabel `izin_event` menyimpan `id_izin`, `tanggal_pengajuan`, `status`, `catatan`, `tanggal_diproses`, `id_pemroses` tanpa atribut penerbitan SK | **COMPLETED** (Viewer A4 siap cetak/PDF dengan watermark wajib simulasi akademik & Kepala Dinas tetap *read-only*) | Penambahan `izin_event.nomor_surat`, `pejabat_pengesah`, dan `tanggal_terbit` dengan constraint `chk_izin_penerbitan_resmi` untuk membedakan persetujuan sistem dari surat resmi yang telah diterbitkan. |
| **F-04** | Master Kategori Event (CRUD kategori di Portal Admin + relasi ke form, kartu, detail, & filter event) | **Tidak didukung**: tidak ada tabel `kategori_event` dan tidak ada kolom kategori di tabel `event` | **READY FOR APPROVAL** (DDL, ERD v2, dan migrasi `UP`/`DOWN` tervalidasi di database uji `event_wisata_mig_test`) | Wajib membuat tabel `kategori_event`, menambah FK `event.id_kategori` (`ON DELETE RESTRICT`), serta mengaktifkan role `admin`. |
| **F-21** | Audit Log Aktivitas Pengguna (Pencatatan aktivitas lintas modul di backend + tabel read-only di Portal Admin) | **Tidak didukung**: tidak ada tabel `audit_log` pada skema 6 tabel | **READY FOR APPROVAL** (DDL `audit_log` dengan `nama_pengguna_snapshot` & `peran_snapshot` tervalidasi di `event_wisata_mig_test`) | Wajib membuat tabel `audit_log` append-only dengan snapshot identitas historis pelaku serta mengaktifkan role `admin`. |
| **Minor-01** | Perubahan domain `jogjaprov.go.id` ke `jogjakota.go.id` & standarisasi nama instansi Pemkot Yogyakarta | Tidak memerlukan perubahan struktur tabel (`docs/erd/02_data.sql` dilindungi sehingga email akun uji `@dinpar.id` dipertahankan) | **COMPLETED** | Jika pemilik proyek menyetujui pembaruan data akun contoh kedinasan dari `@dinpar.id` ke `@jogjakota.go.id`, perlu skrip update terpisah dengan memperhatikan unique constraint & panduan login UAT. |
| **Minor-02** | Perbaikan typo Figma `"4 pengguana"` menjadi label dinamis `"<N> pengguna"` | Tabel `pengguna` sudah mendukung `COUNT(*)` aktual | **COMPLETED** pada kode saat ini (`0` typo di kode + helper dinamis `formatJumlahPengguna`); komponen tabel pengguna Portal Admin menunggu role `admin` | Endpoint `GET /api/admin/pengguna` akan mengembalikan `meta.total` dinamis ketika Portal Admin disetujui. |

---

## 3. Analisis Kesenjangan (Gap Analysis) Portal Admin & Role Kelima (`admin`)

Pada dokumen proyek halaman 19 serta frame Figma Section 14 (`Layer_Login Admin`) dan Section 15 (`Layer_Admin`), terdapat **Portal Admin** yang terpisah dari keempat peran utama (`wisatawan`, `penyelenggara`, `staf`, `kepala`). Hasil verifikasi pada source code dan database menunjukkan Portal Admin belum diaktifkan karena keterbatasan skema yang dilindungi.

### 3.1 Mengapa Hak Admin Tidak Boleh Langsung Diberikan kepada Staf Dinas
Memberikan seluruh hak pengelolaan kategori, manajemen pengguna, dan pembacaan audit log langsung kepada role `staf` melanggar prinsip **Pemisahan Wewenang (*Separation of Duties*)**:
1. **Independensi Audit Log (`F-21`):** `staf` adalah aktor operasional utama yang memproses persetujuan/penolakan izin, verifikasi kerja sama tiket, serta input/edit/hapus data dampak pariwisata. Pemeriksa jejak audit harus berada pada peran administrator sistem yang terpisah agar pengawasan akuntabilitas berjalan objektif.
2. **Keamanan Manajemen Pengguna:** Apabila akun operasional `staf` dapat mengubah peran pengguna atau membuat akun pejabat (`kepala`), terjadi risiko eskalasi hak akses (*privilege escalation*).
3. **Kesesuaian Dokumen Proyek:** Halaman 19 dokumen proyek dan Figma Section 14-15 secara eksplisit memisahkan Portal Admin dari Portal Staf Dinas.

### 3.2 Perubahan Struktur Database untuk Role `admin`
Pada `docs/erd/01_skema (1).sql` baris 14, tabel `pengguna` memiliki constraint:
```sql
CONSTRAINT chk_pengguna_peran CHECK (peran IN ('penyelenggara','staf','kepala','wisatawan'))
```
Agar role `admin` dapat disimpan secara sah di MySQL 8.x / MariaDB 10.11+, diperlukan migrasi:
1. Memperbarui constraint `chk_pengguna_peran` menjadi `CHECK (peran IN ('penyelenggara','staf','kepala','wisatawan','admin'))`.
2. Menambahkan kolom opsional `status_akun VARCHAR(15) NOT NULL DEFAULT 'aktif'` (`CHECK (status_akun IN ('aktif','nonaktif'))`) apabila Portal Admin membutuhkan fitur penonaktifan akun tanpa menghapus histori FK (`ON DELETE RESTRICT`).

### 3.3 Dampaknya terhadap Authentication & Penyediaan Akun Admin
1. **Larangan Registrasi Publik Admin:** Endpoint `POST /api/auth/register` (`backend/src/routes/auth.js`) **wajib tetap hanya menerima** `peran: 'wisatawan' | 'penyelenggara'`. Pengiriman `peran: 'admin'` pada registrasi publik harus ditolak dengan HTTP `400 VALIDASI_GAGAL`.
2. **Validasi Role pada Login (`POST /api/auth/login`):**
   - Skema validasi login diperluas menjadi `z.enum(['wisatawan', 'penyelenggara', 'staf', 'kepala', 'admin'])`.
   - Akun `admin` hanya dapat login apabila memilih portal `admin` (mis. melalui rute khusus `/admin/login` atau tab khusus Administrator Sistem), dan akan ditolak dengan HTTP `403 ROLE_MISMATCH` bila mencoba masuk lewat tab Wisatawan, Penyelenggara, Staf Dinas, atau Kepala Dinas (begitu pula sebaliknya: 25 kombinasi matriks 5x5 menghasilkan 5 kombinasi berhasil dan 20 kombinasi ditolak `403 ROLE_MISMATCH`).
3. **Penyediaan Akun Admin Awal:** Dibuat melalui skrip seed/CLI internal terproteksi (mis. `npm run db:seed-admin` yang membaca `ADMIN_EMAIL` dan `ADMIN_INITIAL_PASSWORD` dari variabel lingkungan lokal, tidak pernah di-hardcode di source code).

### 3.4 Authorization, Middleware, & Protected Routes
1. **Backend Middleware (`backend/src/middleware/auth.js`):**
   - Middleware `authenticate` dan `authorize(...roles)` yang sudah ada kompatibel penuh dengan role ke-5 (`authorize('admin')`).
   - Bila kolom `status_akun` disetujui, `authenticate` perlu memverifikasi status aktif pengguna agar akun yang dinonaktifkan segera kehilangan akses API.
2. **Frontend Protected Routes (`frontend/src/App.tsx` & `DashboardLayout.tsx`):**
   - Rute terproteksi baru dengan `<ProtectedRoute allowedRoles={['admin']}>`:
     - `/admin` : Ringkasan sistem (total pengguna aktif, total kategori aktif, ringkasan aktivitas hari ini).
     - `/admin/pengguna` : Manajemen pengguna internal & mitra dengan penghitung dinamis `formatJumlahPengguna(meta.total)` (memastikan tidak ada label statis `"4 pengguana"`).
     - `/admin/kategori` : CRUD Master Kategori Event (`F-04`).
     - `/admin/audit-log` : Tabel pemantauan Audit Log Aktivitas Pengguna bersifat *read-only* (`F-21`).

### 3.5 Matriks Hak Akses 5 Role (RBAC Matrix Usulan)

| Modul / Fitur | Publik | Wisatawan | Penyelenggara | Staf Dinas | Kepala Dinas | Admin Sistem (Usulan) |
|---|---|---|---|---|---|---|
| Eksplorasi, Kalender, Detail Event, & Peta (`F-06`) | Baca | Baca | Baca | Baca | Baca | Baca |
| Pemesanan Tiket & E-Ticket Milik Sendiri | - | Buat & Baca | - | - | - | - |
| CRUD Event Milik Sendiri, Pengajuan Izin & Kerja Sama | - | - | Buat, Baca, Ubah, Hapus* | - | - | - |
| Verifikasi Izin, Verifikasi Kerja Sama, & CRUD Data Dampak | - | - | - | Buat, Baca, Ubah, Hapus | - | - |
| Pratinjau & Cetak Surat Izin Digital (`F-12`) | - | - | Baca (Milik Sendiri) | Baca (Semua) | Baca (Semua, Read-Only) | - |
| Dashboard Analitik Eksekutif & Rekapitulasi | - | - | - | Baca | Baca (Read-Only) | - |
| Master Kategori Event (`F-04`) | Baca (Filter) | Baca (Filter) | Baca (Pilih di Form) | Baca | Baca | **Buat, Baca, Ubah, Hapus*** |
| Audit Log Aktivitas Pengguna (`F-21`) | - | - | - | - | - | **Baca (Read-Only)** |
| Manajemen Akun Pengguna Internal | - | - | - | - | - | **Buat, Baca, Ubah Status** |

*\*Catatan: Penghapusan event maupun kategori tetap tunduk pada aturan integritas referensial `ON DELETE RESTRICT` (HTTP `409` bila masih digunakan oleh data terkait).*

---

## 4. Keputusan yang Dibutuhkan dari Pemilik Proyek

Sebelum tim menjalankan migrasi dan mengimplementasikan `F-04`, `F-21`, serta Portal Admin pada sprint berikutnya, mohon konfirmasi pemilik proyek atas 4 poin berikut:
1. **Persetujuan Migrasi Skema Aditif:** Apakah pemilik proyek menyetujui eksekusi skrip migrasi terpisah di `backend/migrations/` (tanpa menyentuh `docs/erd/*`) sebagaimana dirinci pada `DATABASE_CHANGE_PROPOSAL.md`?
2. **Aktivasi Role Kelima (`admin`):** Apakah Portal Admin diakses melalui halaman khusus `/admin/login` atau ditambahkan sebagai tab pada `/login`?
3. **Relasi Kategori pada Event Lama:** Setelah tabel `kategori_event` dibuat, apakah 5 data event contoh existing dibiarkan memiliki `id_kategori = NULL` (ditampilkan sebagai `"Belum Berkategori"`) atau dipetakan ke kategori awal (`Seni dan Budaya`, `Festival`, `Kuliner`, `Pariwisata`)?
4. **Email Akun Uji Kedinasan di Database Lokal:** Apakah akun uji existing (`rani@dinpar.id`, `bima@dinpar.id`, `hartono@dinpar.id`) tetap dipertahankan agar kompatibel dengan `docs/erd/02_data.sql` dan `UAT_CHECKLIST.md`, sementara akun kedinasan baru menggunakan domain `@jogjakota.go.id`?
