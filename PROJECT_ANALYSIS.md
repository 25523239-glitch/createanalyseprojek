# Analisis Proyek EventJogja (`PROJECT_ANALYSIS.md`)

**Proyek:** EventJogja — Sistem Manajemen Event Pariwisata dan Evaluasi Dampak Pariwisata  
**Tanggal Analisis:** 28 Desember 2026  
**Status Fase:** Phase 1 (Audit & Persiapan — Menunggu Persetujuan Pemilik Proyek sebelum Implementasi Besar / Perubahan Skema)

---

## 1. Ringkasan Eksekutif

Repositori `createanalyseprojek` saat ini berisi **dokumentasi ERD & SQL (`docs/erd/`)**, **backend REST API (`backend/`)** berbasis Node.js + Express 5 + MySQL, serta file desain referensi **`EventJogja.fig.zip`** yang telah diekstrak dan dianalisis strukturnya. **Frontend belum tersedia sama sekali di repositori.**

Temuan paling krusial pada Phase 1 adalah adanya **sejumlah ketidakselarasan (konflik) antara desain Figma, skema database resmi yang dilindungi (`PROTECTED.md`), implementasi backend saat ini, dokumen worksheet `Worksheet_20_Faiz_Ratif_Az_Zubair.docx`, dan kebutuhan fungsional prompt**, serta **2 celah logika bisnis kritis pada backend** (event belum berizin muncul di daftar publik, dan pemesanan tiket belum memvalidasi kerja sama maupun kuota tiket).

---

## 2. Inventarisasi Teknologi, Struktur Folder, dan Lingkungan

### 2.1 Struktur Repositori Saat Ini
- [AGENTS.md](file:///C:/xampp/htdocs/createanalyseprojek/AGENTS.md) — Aturan kerja Git (wajib lewat branch `feat|fix|docs|chore|refactor|test/...`, `npm test` sebelum merge `--no-ff` ke `main`, pesan commit Bahasa Indonesia).
- [PROTECTED.md](file:///C:/xampp/htdocs/createanalyseprojek/PROTECTED.md) — Daftar berkas acuan yang **tidak boleh diubah/dihapus** tanpa persetujuan pemilik proyek.
- [README.md](file:///C:/xampp/htdocs/createanalyseprojek/README.md) — Deskripsi awal repositori dan catatan draf ERD.
- [Worksheet_20_Faiz_Ratif_Az_Zubair.docx](file:///C:/xampp/htdocs/createanalyseprojek/Worksheet_20_Faiz_Ratif_Az_Zubair.docx) — Worksheet P20 (berisi normalisasi PustakaUII & catatan tugas kelompok).
- `docs/erd/` (Dilindungi):
  - [01_skema (1).sql](file:///C:/xampp/htdocs/createanalyseprojek/docs/erd/01_skema%20%281%29.sql) — Skema resmi 6 tabel (MySQL 8.x).
  - [02_data.sql](file:///C:/xampp/htdocs/createanalyseprojek/docs/erd/02_data.sql) — Data contoh (11 pengguna, 5 event, 6 izin, 5 kerja sama, 10 tiket, 5 data dampak).
  - [03_query.sql](file:///C:/xampp/htdocs/createanalyseprojek/docs/erd/03_query.sql) — 9 query acuan (Q1–Q9).
  - [schema.sql](file:///C:/xampp/htdocs/createanalyseprojek/docs/erd/schema.sql) — Dokumentasi pemetaan relasional P20 (6 tabel).
  - [erd_proyek.png](file:///C:/xampp/htdocs/createanalyseprojek/docs/erd/erd_proyek.png) & [erd_proyek.svg](file:///C:/xampp/htdocs/createanalyseprojek/docs/erd/erd_proyek.svg) — Diagram ERD crow's foot resmi.
- `backend/`:
  - [package.json](file:///C:/xampp/htdocs/createanalyseprojek/backend/package.json), [package-lock.json](file:///C:/xampp/htdocs/createanalyseprojek/backend/package-lock.json), [.env.example](file:///C:/xampp/htdocs/createanalyseprojek/backend/.env.example), [.gitignore](file:///C:/xampp/htdocs/createanalyseprojek/backend/.gitignore), [README.md](file:///C:/xampp/htdocs/createanalyseprojek/backend/README.md)
  - `scripts/`: [init-db.js](file:///C:/xampp/htdocs/createanalyseprojek/backend/scripts/init-db.js), [set-dev-passwords.js](file:///C:/xampp/htdocs/createanalyseprojek/backend/scripts/set-dev-passwords.js)
  - `src/`: [app.js](file:///C:/xampp/htdocs/createanalyseprojek/backend/src/app.js), [config.js](file:///C:/xampp/htdocs/createanalyseprojek/backend/src/config.js), [db.js](file:///C:/xampp/htdocs/createanalyseprojek/backend/src/db.js), [server.js](file:///C:/xampp/htdocs/createanalyseprojek/backend/src/server.js), [validation.js](file:///C:/xampp/htdocs/createanalyseprojek/backend/src/validation.js)
  - `src/middleware/`: [auth.js](file:///C:/xampp/htdocs/createanalyseprojek/backend/src/middleware/auth.js), [error.js](file:///C:/xampp/htdocs/createanalyseprojek/backend/src/middleware/error.js), [validate.js](file:///C:/xampp/htdocs/createanalyseprojek/backend/src/middleware/validate.js)
  - `src/utils/`: [errors.js](file:///C:/xampp/htdocs/createanalyseprojek/backend/src/utils/errors.js), [sql.js](file:///C:/xampp/htdocs/createanalyseprojek/backend/src/utils/sql.js)
  - `src/routes/`: [index.js](file:///C:/xampp/htdocs/createanalyseprojek/backend/src/routes/index.js), [auth.js](file:///C:/xampp/htdocs/createanalyseprojek/backend/src/routes/auth.js), [events.js](file:///C:/xampp/htdocs/createanalyseprojek/backend/src/routes/events.js), [izin.js](file:///C:/xampp/htdocs/createanalyseprojek/backend/src/routes/izin.js), [kerjaSama.js](file:///C:/xampp/htdocs/createanalyseprojek/backend/src/routes/kerjaSama.js), [persetujuan.js](file:///C:/xampp/htdocs/createanalyseprojek/backend/src/routes/persetujuan.js), [tiket.js](file:///C:/xampp/htdocs/createanalyseprojek/backend/src/routes/tiket.js), [dampak.js](file:///C:/xampp/htdocs/createanalyseprojek/backend/src/routes/dampak.js), [dashboard.js](file:///C:/xampp/htdocs/createanalyseprojek/backend/src/routes/dashboard.js)
  - `test/`: [api.test.js](file:///C:/xampp/htdocs/createanalyseprojek/backend/test/api.test.js)
- `frontend/`: **Belum ada.**

### 2.2 Stack Teknologi & Dependency Terpasang
| Komponen | Teknologi / Versi | Status |
|---|---|---|
| Runtime | Node.js `v24.21.0` (`engines: >=20`) | Tersedia |
| Web Framework | Express `^5.3.0` | Terpasang di `backend/` |
| Driver Database | `mysql2` `^3.26.1` (`dateStrings: true`, `decimalNumbers: true`) | Terpasang di `backend/` |
| Validasi Input | `zod` `^4.6.7` | Terpasang di `backend/` |
| Autentikasi & Hash | `jsonwebtoken` `^9.0.3`, `bcryptjs` `^3.0.3` | Terpasang di `backend/` |
| Keamanan & Konfig | `helmet` `^8.3.0`, `cors` `^2.8.6`, `dotenv` `^18.0.10` | Terpasang di `backend/` |
| Pengujian Backend | `node --test` + `supertest` `^7.3.2` | **33/33 lulus** (pool di-stub) |
| Database Server | MySQL 8.x (`127.0.0.1:3306`, `event_wisata`) | **Belum berjalan / `ECONNREFUSED`** saat cek lingkungan; `backend/.env` belum ada |
| Frontend | Rekomendasi: React + Vite + TypeScript + Tailwind CSS (atau sesuai persetujuan) | Belum dibuat |

### 2.3 Keterbatasan Pembacaan & Verifikasi File
- **`EventJogja.fig.zip`**: Berisi `canvas.fig` (format biner `fig-kiwi` v106), `meta.json`, `thumbnail.png`, dan 46 berkas gambar mentah (`images/`). Seluruh struktur biner `canvas.fig` berhasil didekompresi (`zlib` + `zstd`) dan didekode 100% (`0` sisa byte: 680 definisi skema Kiwi, 3.621 node, 15 section di `Page 1`, 21 referensi gambar yang seluruhnya ada di `images/`). **Keterbatasan:** Figma Desktop/API tidak tersedia untuk ekspor PNG resolusi penuh per frame, sehingga tampilan visual diverifikasi dari kombinasi `thumbnail.png` + seluruh data geometrik, warna, font, dan teks node di `canvas.fig`.
- **Database MySQL Live**: Port `127.0.0.1:3306` berstatus `ECONNREFUSED` saat audit (kemungkinan layanan MySQL XAMPP belum dijalankan atau akses luar workspace dibatasi sandbox), dan `backend/.env` belum dibuat. Oleh karena itu, integrasi query SQL terhadap MySQL riil belum dapat dieksekusi pada tahap audit ini.

---

## 3. Analisis Database & Skema Relasional (`docs/erd/01_skema (1).sql`)

Skema resmi terdiri atas **6 tabel InnoDB** (`event_wisata`, `utf8mb4`):

| Tabel | Primary Key | Foreign Key | Constraint Penting |
|---|---|---|---|
| `pengguna` | `id_pengguna` | — | `UNIQUE (email)`, `CHECK (peran IN ('penyelenggara','staf','kepala','wisatawan'))` |
| `event` | `id_event` | `id_penyelenggara → pengguna` (`RESTRICT/CASCADE`) | `CHECK (tanggal_selesai >= tanggal_mulai)` |
| `izin_event` | `id_izin` | `id_event → event`, `id_pemroses → pengguna` (`NULL` allowed) | `CHECK (status IN ('diajukan','disetujui','ditolak'))`, `CHECK (tanggal_diproses IS NULL OR tanggal_diproses >= tanggal_pengajuan)` |
| `kerja_sama_tiket` | `id_kerja_sama` | `id_event → event`, `id_pemroses → pengguna` (`NULL` allowed) | `CHECK (jumlah_tiket_diajukan > 0)`, `CHECK (status IN ('diajukan','disetujui','ditolak'))` |
| `tiket` | `id_tiket` | `id_event → event`, `id_pemesan → pengguna` | `UNIQUE (kode_tiket)`, `CHECK (jumlah > 0)`, `harga_satuan` historis, `tanggal_pesan DATETIME` |
| `data_dampak` | `id_dampak` | `id_event → event`, `id_pencatat → pengguna` | `CHECK (lama_tinggal_hari >= 0)`, `CHECK (persepsi_warga_persen BETWEEN 0 AND 100)`, `sumber_data` default `'input staf'` |

### Konflik Dokumen Internal: `Worksheet_20_Faiz_Ratif_Az_Zubair.docx` vs `docs/erd/`
Di dalam `Worksheet_20_Faiz_Ratif_Az_Zubair.docx` (bagian Tugas Kelompok), tertulis rencana 12 tabel (pemisahan tabel kategori, lokasi, penyelenggara, dan `statistik_pengunjung` per segmen asal & usia). Namun, seluruh berkas acuan terlindungi di `docs/erd/` (`01_skema (1).sql`, `02_data.sql`, `03_query.sql`, `schema.sql`, `erd_proyek.png`) dan seluruh implementasi `backend/` menggunakan **skema 6 tabel**. Sesuai `PROTECTED.md`, skema 6 tabel adalah **single source of truth** database saat ini; setiap penambahan kolom/tabel wajib dibuat lewat migrasi terpisah di `backend/migrations/` setelah persetujuan pemilik proyek.

---

## 4. Analisis Backend, Bug, & Audit Keamanan

### 4.1 Hal yang Sudah Baik di Backend
1. **Query Parameterized**: Seluruh query menggunakan placeholder `?` / `??` (kolom konstan di `updateById`), tahan terhadap SQL Injection.
2. **Enkripsi Kata Sandi & Auth**: `bcryptjs` (cost 10) untuk hashing; respon `/auth/register`, `/auth/login`, `/auth/me` tidak membocorkan `kata_sandi_hash`; `id_penyelenggara`, `id_pemesan`, `id_pemroses`, `id_pencatat` selalu diambil dari JWT (`req.user.id`), bukan dari body request.
3. **Validasi Request Ketat**: `zod` v4 dengan middleware `validate()` membuang field tak dikenal dan mengembalikan format error terstandar (`400 VALIDASI_GAGAL`).
4. **Error Mapping Bersih**: `errorHandler` memetakan galat MySQL (`ER_DUP_ENTRY` → 409, `ER_ROW_IS_REFERENCED_2` → 409, `ER_NO_REFERENCED_ROW_2` → 400, dll.) dan tidak mengekspos stack trace ke klien.
5. **Security Headers**: `helmet()` aktif dan `x-powered-by` dinonaktifkan; `express.json({ limit: '100kb' })` membatasi payload.

### 4.2 Bug & Celah Logika Bisnis yang Ditemukan
| ID | Tingkat | Lokasi | Masalah | Dampak |
|---|---|---|---|---|
| **BUG-01** | **Kritis** | `backend/src/routes/events.js` (`GET /events`, `GET /events/:id`) | Tidak memfilter `izin_event.status = 'disetujui'` untuk endpoint publik, dan tidak mengembalikan `status_izin`, `status_kerja_sama`, `kuota_tiket`, maupun `tiket_terjual`. | Event yang masih `diajukan`, `ditolak`, atau belum punya izin (draft) **tampil di halaman publik** (melanggar aturan publikasi Section 5 & 3A). Di sisi lain, penyelenggara tetap perlu melihat event miliknya sendiri yang belum disetujui. |
| **BUG-02** | **Kritis** | `backend/src/routes/tiket.js` (`POST /tiket`) | Tidak memeriksa apakah event memiliki `kerja_sama_tiket` berstatus `'disetujui'`, dan tidak memeriksa total `tiket.jumlah` terjual terhadap `kerja_sama_tiket.jumlah_tiket_diajukan`. Selain itu menggunakan `LOCK IN SHARE MODE` bukan `FOR UPDATE`. | Event dengan kerja sama `'ditolak'` (mis. Sekaten di `02_data.sql`) atau tanpa kerja sama tetap bisa dipesan; berisiko **overselling** tanpa batas kuota dan race condition pada request bersamaan. |
| **BUG-03** | **Sedang** | `backend/src/routes/tiket.js` (`POST /tiket`) | Tidak ada pencegahan pemesanan ganda (idempotency key / deduplikasi request berulang). | Klik tombol pesan dua kali berturut-turut menerbitkan dua kode tiket berbeda dan menggandakan pesanan wisatawan. |
| **BUG-04** | **Sedang** | `docs/erd/02_data.sql` vs tanggal berjalan (`2026-12-28`) | Kelima event pada `02_data.sql` memiliki `tanggal_selesai` antara `2026-07-14` hingga `2026-12-20`. | Per `2026-12-28`, seluruh event seed berstatus **sudah selesai** (`masih_berlaku = 0`), sehingga tidak ada satu pun event seed yang dapat dipesan tiketnya tanpa menambah data event baru. |
| **BUG-05** | **Rendah-Sedang** | `backend/src/routes/events.js` (`PATCH /events/:id`) | Penyelenggara masih bisa mengedit harga/tanggal/lokasi event walaupun `izin_event` sudah `'disetujui'` atau sudah ada `tiket` terjual. | Perubahan tanggal/harga pasca-persetujuan izin berpotensi melanggar izin yang sudah diterbitkan (walau `tiket.harga_satuan` historis aman). |
| **BUG-06** | **Rendah** | `backend/src/routes/persetujuan.js` | `kerja_sama_tiket` hanya menerima `{ status }` saat `PATCH /kerja-sama/:id/proses`, tidak menerima alasan/catatan penolakan seperti `izin_event` (padahal `kerja_sama_tiket` punya kolom `keterangan` di skema). | Penyelenggara tidak menerima catatan alasan mengapa pengajuan kerja sama tiket ditolak staf. |

### 4.3 Temuan Audit Keamanan Tambahan
| Aspek | Kondisi Saat Ini | Risiko & Rekomendasi |
|---|---|---|
| **Rate Limiting** | Belum ada rate limiter di `app.js` atau `auth.js`. | Rentan brute-force login, spam registrasi, dan spam pemesanan tiket. Tambahkan `express-rate-limit` khususnya pada `/auth/login`, `/auth/register`, dan `/tiket`. |
| **CORS** | Jika `CORS_ORIGIN` kosong di `.env`, `cors({})` mengizinkan seluruh origin (`*`). | Aman untuk dev lokal; pastikan `.env.example` dan dokumentasi mewajibkan `CORS_ORIGIN` spesifik di production. |
| **Status Pengguna Aktif** | `authenticate` hanya verifikasi JWT tanpa cek keberadaan user di DB. | Jika akun dihapus/dinonaktifkan, token lama tetap valid hingga `8h`. |
| **XSS & Sanitasi** | Backend menyimpan teks mentah hasil `.trim()`. | Pastikan frontend selalu merender teks secara declarative (React JSX escaping) tanpa `dangerouslySetInnerHTML`, dan tambahkan validasi/sanitasi URL bila nanti ada link/poster. |
| **CSRF** | Autentikasi memakai header `Authorization: Bearer <token>`, bukan cookie. | Tidak rentan CSRF tradisional; jika token disimpan di `localStorage`, wajib lindungi ketat dari XSS (CSP via Helmet + bebas `dangerouslySetInnerHTML`). |
| **Pembayaran Tiket** | Belum ada tabel pembayaran atau status verifikasi bayar. | Jangan tampilkan status "Pembayaran Berhasil" untuk event berbayar jika hanya berupa simulasi tanpa verifikasi; gunakan status yang jujur (mis. "Kode Pemesanan Diterbitkan — Pembayaran di Lokasi/Menunggu Konfirmasi" atau tunggu persetujuan desain mekanisme pembayaran). |

---

## 5. Daftar Konflik Antara Desain Figma, Skema 6 Tabel, Backend API, dan Prompt

Bagian ini merangkum **6 konflik/kesenjangan struktural** yang harus diputuskan pemilik proyek sebelum masuk Phase 2:

### Konflik 1 — Role & Portal `Admin`
- **Figma:** Memiliki tab `Admin` di Login, `Layer_Login Admin`, dan halaman penuh `Layer_Admin (Manajemen Pangguna & Sistem)` (Daftar Pengguna, `+ Tambah Akun`, `Edit`, `Nonaktifkan`, `Backup Database`).
- **Database & Backend & Prompt:** Hanya mendukung **4 role** (`wisatawan`, `penyelenggara`, `staf`, `kepala`). Tidak ada peran `admin`, kolom status aktif/nonaktif, atau endpoint manajemen akun.
- **Rekomendasi:** Sembunyikan/hapus opsi Portal `Admin` pada implementasi inti agar konsisten dengan 4 role resmi di `01_skema (1).sql` dan prompt (opsi `admin` dapat masuk backlog jika suatu saat disetujui).

### Konflik 2 — Alur Pengesahan Izin & Hak CRUD Event Staf vs Kepala Dinas
- **Figma:**
  - `Layer_Staf Dinas (Kelola izin, Event)` memiliki tombol `Setujui` / `Tolak` izin **dan** panel CRUD `Daftar Event & Kalender Publik` (`+ Tambah Event Baru`, `Edit`, `Hapus`).
  - `Layer_Kepala Dinas (Otorisasi Surat Izin)` memiliki tab `Otorisasi Surat Izin` dengan status `Terverifikasi Staf` dan tombol aksi **`Tolak` / `Sahkan Izin`** oleh Kepala Dinas.
- **Backend & Dokumentasi (`README.md`):**
  - Persetujuan izin bersifat **1 tahap**: Staf memproses langsung (`diajukan` → `disetujui` | `ditolak`).
  - Kepala Dinas bersifat **read-only** (tidak berhak memproses izin/kerja sama atau menambah data dampak).
  - Staf **tidak berhak** membuat/mengubah/menghapus event (`POST/PATCH/DELETE /events` eksklusif milik `penyelenggara`).
- **Rekomendasi:** Ikuti arsitektur backend resmi (1 tahap: Staf memproses izin & kerja sama; Kepala Dinas memantau status perizinan dan evaluasi dampak secara read-only; CRUD event hanya oleh Penyelenggara), **ATAU** jika alur 2 tahap Kepala Dinas diinginkan, ajukan migrasi status `'terverifikasi_staf'` pada `izin_event` terlebih dahulu.

### Konflik 3 — Fitur "Cerita Wisatawan" (Ulasan, Kesan, Galeri Foto) & Ekspor PDF/Excel
- **Figma:** Memiliki halaman lengkap `Landing Page - Cerita Wisatawan`, modal `Bagikan Momen Wisata` (unggah foto, pilih tag kesan, ulasan), section `Momen seru dari pengunjung Jogja` di Beranda, dan tab `Ulasan pengunjung event` di Portal Penyelenggara, serta tombol `Ekspor Laporan (PDF/Excel)` di Portal Kepala Dinas.
- **Database & Backend:** Belum memiliki tabel ulasan/cerita maupun upload media.
- **Prompt Bagian 12 (Optional Features):** "Rating dan ulasan", "Upload poster event", dan "Ekspor laporan PDF dan Excel" secara eksplisit ditetapkan sebagai **backlog pengembangan** yang **tidak boleh langsung diimplementasikan sebelum fitur utama selesai**, dan **tidak boleh memakai data hardcoded/fiktif pada fitur production**.
- **Rekomendasi:** Fokuskan implementasi Phase 2–5 pada fitur inti yang didukung API riil (tanpa data ulasan fiktif atau form upload palsu). Fitur Cerita Wisatawan, Upload Poster, dan Ekspor Laporan masuk `IMPLEMENTATION_PLAN.md` Backlog + proposal migrasi opsional.

### Konflik 4 — Alur Checkout Tiket, Simulasi Pembayaran, & Multi-Tier Harga
- **Figma:** Modal 4 langkah (`PESANAN` → `METODE` QRIS/Transfer/E-Wallet → `BAYAR` timer 14:47 + "Saya Sudah Bayar" → `E-TIKET` "Pembayaran berhasil", kode `JOG-DQDF-6UTK`, QR code), dengan **3 varian harga per event** (`Domestik Rp 75.000`, `Mancanegara Rp 150.000`, `Tiket Terusan Rp 250.000`), field data tamu (`Nama lengkap`, `Email`, `Nomor HP`), serta biaya layanan.
- **Backend & Database:** Tabel `event` hanya punya **1 kolom `harga_tiket`**, tabel `tiket` hanya menyimpan `kode_tiket` (`TKT-XXXXXXXXXX` server-generated), `id_pemesan` (dari JWT login `wisatawan`, bukan tamu tanpa login), `jumlah`, `harga_satuan`, `tanggal_pesan`. Tidak ada tabel pembayaran, biaya layanan, nomor HP, atau QR code generator di backend.
- **Aturan Prompt Bagian 6:** *"Untuk tiket berbayar, jangan menampilkan status pembayaran berhasil apabila belum ada mekanisme verifikasi pembayaran. QR code, check-in scanner, payment gateway, refund, dan pembatalan tiket merupakan fitur pengembangan lanjutan."*
- **Rekomendasi:** Gunakan modal checkout bergaya Figma (1 harga standar dari `event.harga_tiket`, data pemesan otomatis dari profil login `/auth/me`, ringkasan pemesanan & total `jumlah × harga_satuan`, konfirmasi pemesanan memanggil `POST /api/tiket`), dan pada kartu E-Tiket tampilkan kode unik `TKT-...` serta status jujur (**"Tiket Terbit (Gratis)"** jika `harga_satuan === 0`, atau **"Pesanan Tercatat — Menunggu Pembayaran / Verifikasi"** jika `harga_satuan > 0`, bukan klaim "Pembayaran Berhasil").

### Konflik 5 — Atribut Event & Data Dampak yang Ada di UI Figma/Prompt vs Skema 6 Tabel
- **Figma & Prompt:** Membutuhkan `kategori`, `jam_pelaksanaan`, `poster_event`, `kuota_tiket`, serta di Dashboard Kepala Dinas Figma menampilkan rincian `Domestik` vs `Mancanegara` pada KPI pengunjung.
- **Skema `01_skema (1).sql`:** Tidak memiliki kolom `kategori`, `jam_mulai`/`jam_selesai`, `poster_url`, `kuota_tiket` di `event` (kuota hanya ada di `kerja_sama_tiket.jumlah_tiket_diajukan`), dan `data_dampak` hanya menyimpan total `jumlah_pengunjung` tanpa kolom pemecah domestik/mancanegara.
- **Rekomendasi:**
  - *Tanpa migrasi DB:* Data dampak hanya menampilkan total `jumlah_pengunjung` (tidak mengarang rasio domestik/mancanegara fiktif!); kuota penjualan tiket diturunkan dari `kerja_sama_tiket` berstatus `'disetujui'`; filter kategori/jam/poster dicatat di proposal migrasi aditif (lihat Bagian 6).
  - *Dengan migrasi DB (disarankan jika disetujui pemilik):* Tambahkan migrasi aditif di `backend/migrations/` (tanpa mengubah `docs/erd/`).

### Konflik 6 — Kelengkapan Layar Role di Figma vs Kebutuhan Aplikasi
Figma belum memiliki desain layar untuk:
1. Halaman Login & Registrasi **Wisatawan** (Figma hanya menyediakan login Penyelenggara, Dinas, Admin).
2. Halaman **Detail Event** penuh (penyelenggara, deskripsi lengkap, status izin/kerja sama, sisa kuota).
3. Halaman **Riwayat & Detail E-Tiket** penuh serta **Profil & Edit Profil** pengguna.
4. **Dashboard Penyelenggara** (KPI ringkasan, daftar event milik sendiri, edit/hapus event, daftar pemesan per event `GET /events/:id/tiket`, status kerja sama tiket).
5. **Antrean Kerja Sama Tiket**, **Daftar Event Tanpa Data Dampak**, dan **Riwayat/Edit/Hapus Data Dampak** di Portal Staf Dinas.
6. **Dashboard Analitik Lanjutan Kepala Dinas** (grafik tren pengunjung, lama tinggal, pengeluaran, persepsi warga, peringkat penyelenggara Q9, filter periode, rekapitulasi, detail laporan evaluasi).

Seluruh layar yang belum ada di Figma akan dirancang konsisten menggunakan Design System Figma (`#1F3A2E`, `#FAF7F2`, `#C49A5A`, `Cormorant Garamond` / `Plus Jakarta Sans` / `JetBrains Mono`, kartu radius `20px`/`28px`, pill tabs).

---

## 6. Proposal Perubahan Database & Endpoint (Menunggu Persetujuan)

Sesuai `PROTECTED.md`, perubahan berikut **TIDAK menyentuh `docs/erd/`**, melainkan akan ditempatkan sebagai berkas migrasi baru di `backend/migrations/` **hanya jika Anda menyetujui**:

### Opsi A — Migrasi Minimum Aditif yang Sangat Disarankan (Tanpa Mengubah Relasi 6 Tabel)
1. **Tabel `event`**:
   - Tambah kolom opsional: `kategori VARCHAR(50) NULL`, `jam_pelaksanaan VARCHAR(50) NULL`, `kuota_tiket INT UNSIGNED NULL` (atau pakai `kerja_sama_tiket.jumlah_tiket_diajukan` yang disetujui sebagai kuota platform), `poster_url VARCHAR(500) NULL` (untuk fase lanjutan).
   - Mendukung filter kategori di eksplorasi event, tampilan jam/badge kategori seperti di Figma, dan validasi kuota.
2. **Tabel `kerja_sama_tiket`**:
   - Tambah kolom opsional: `catatan_pemroses TEXT NULL` agar Staf Dinas dapat memberi alasan ketika menolak pengajuan kerja sama tiket (simetris dengan `izin_event.catatan`).
3. **Tabel `data_dampak`** (opsional sesuai Figma Kepala Dinas):
   - Tambah `pengunjung_domestik INT UNSIGNED NULL` dan `pengunjung_mancanegara INT UNSIGNED NULL` (jika ingin menampilkan breakdown Domestik vs Mancanegara aktual di kartu Kepala Dinas).

### Opsi B — Penambahan Endpoint Backend (Tanpa Mengubah Skema 6 Tabel)
Perubahan API berikut dapat langsung diimplementasikan di `backend/src/routes/` tanpa migrasi database:
1. Perbaiki `GET /api/events` & `GET /api/events/:id`:
   - Untuk publik/wisatawan: default hanya menampilkan event dengan `izin_event.status = 'disetujui'` (serta kembalikan ringkasan `status_izin`, `status_kerja_sama`, `kuota_tiket`, `tiket_terjual`, `sisa_tiket`).
   - Tambah filter `lokasi`, `harga_min`, `harga_maks`, `hanya_tersedia=true`, dan dukung mode `milik_saya=true` / `semua=true` khusus untuk role `penyelenggara` (event miliknya sendiri termasuk draft/diajukan/ditolak), `staf`, dan `kepala`.
2. Perbaiki `POST /api/tiket`:
   - Validasi wajib ada `kerja_sama_tiket` berstatus `'disetujui'` (atau sesuai kebijakan bisnis yang disetujui), cek `SUM(tiket.jumlah) + jumlah <= kuota_disetujui` dalam transaksi dengan row lock `FOR UPDATE` pada event, dan dukung header `Idempotency-Key` (atau deduplikasi jangka pendek) untuk mencegah double-submit.
3. Tambah `PATCH /api/auth/me`: Mengizinkan pengguna mengubah `nama` (dan opsi ganti kata sandi) secara aman.
4. Tambah `GET /api/events/:id/ringkasan` atau perluasan statistik untuk `penyelenggara` pemilik event (total tiket terjual, pendapatan estimasi pesanan, riwayat izin & kerja sama).
5. Perluas `GET /api/dashboard/*`: Dukung filter query `dari`, `sampai`, `id_event` serta tambahkan endpoint agregasi `GET /api/dashboard/ringkasan-eksekutif` (total event, izin per status, total pengunjung dampak, rata-rata lama tinggal, pengeluaran, persepsi warga, tren per event/tanggal) untuk Kepala Dinas & Staf.

> **Keputusan yang dibutuhkan dari pemilik proyek sebelum Phase 2:**
> 1. Apakah Anda menyetujui **Opsi A (migrasi aditif di `backend/migrations/`)**, atau tetap ketat pada 6 tabel persis tanpa kolom baru?
> 2. Apakah pemesanan tiket wisatawan **wajib** mensyaratkan `kerja_sama_tiket` `'disetujui'` selain `izin_event` `'disetujui'`?
> 3. Untuk Konflik 1 & 2 (Portal Admin & Otorisasi 2-tahap Kepala Dinas di Figma): apakah kita mengikuti **4 role & alur 1-tahap backend saat ini** (Admin dihapus/backlog, Kepala read-only), atau memperluas backend agar mendukung alur Figma?
> 4. Untuk Konflik 3 (Cerita Wisatawan/Ulasan): apakah ditunda ke Backlog (Bagian 12) sementara menu publik fokus pada Beranda, Eksplorasi/Kalender Event, Tiket Saya, dan Portal Dinas & Mitra?
