# Daftar Tugas Proyek EventJogja (`TASK_CHECKLIST.md`)

Keterangan status: `[x]` Selesai · `[ ]` Belum dikerjakan · `[-]` Ditunda / Backlog

---

## Phase 1 — Audit dan Persiapan
- [x] Ekstrak dan inspeksi berkas desain `EventJogja.fig.zip` (dekode biner `canvas.fig`, 15 section, variabel warna, tipografi, gambar aset).
- [x] Analisis seluruh source code backend (`backend/src/*`, `scripts/*`, `test/api.test.js`).
- [x] Analisis skema database resmi & ERD (`docs/erd/*`) serta `PROTECTED.md` & `AGENTS.md`.
- [x] Identifikasi teknologi, dependency, dan jalankan baseline `npm test` backend (33/33 lulus dengan stub pool).
- [x] Susun dokumentasi awal: `PROJECT_ANALYSIS.md`, `API_MAPPING.md`, `UI_UX_AUDIT.md`, `IMPLEMENTATION_PLAN.md`, `TASK_CHECKLIST.md`.
- [ ] Review & persetujuan pemilik proyek atas konflik desain/backend dan proposal migrasi database.

## Phase 1B — Stabilisasi Backend & Lingkungan Database
- [x] Konfigurasi `backend/.env` lokal (tanpa commit kredensial) dan nyalakan MariaDB/MySQL `127.0.0.1:3306`.
- [x] Jalankan `npm run db:init` & `npm run db:dev-passwords` pada `event_wisata_app` serta verifikasi skema 6 tabel.
- [ ] Implementasi migrasi aditif di `backend/migrations/` (menunggu persetujuan pemilik proyek).
- [x] Perbaiki filter publik `GET /api/events` & `GET /api/events/:id` (hanya event berizin `disetujui` + info kuota/status).
- [x] Perbaiki transaksi `POST /api/tiket` (cek kerja sama disetujui, cek sisa kuota `FOR UPDATE`, anti double-submit).
- [x] Tambah `PATCH /api/auth/me` (edit profil), rate limiter auth/tiket, dan perluasan filter/statistik dashboard & penyelenggara.
- [x] Tambah unit/integration test untuk seluruh perbaikan backend dan pastikan `npm test` lulus (50/50 lulus termasuk matriks 16 kombinasi validasi role login).

## Phase 2 — Core Frontend & Design System
- [x] Inisialisasi folder `frontend/` (React 19 + Vite + TypeScript + Tailwind CSS + ESLint).
- [x] Implementasi token warna, tipografi (`Cormorant Garamond`, `Pochaevsk`, `Oleo Script Swash Caps`, `Plus Jakarta Sans`, `JetBrains Mono`), aset gambar Figma, dan tema di CSS/Tailwind.
- [x] Bangun komponen UI reusable (`Button`, `InputField`, `TextareaField`, `SelectField`, `DatePickerField`, `Modal`, `ConfirmDialog`, `Toast`, `StatusBadge`, `ApprovalBadge`, `LifecycleBadge`, `Pagination`, `SearchBar`, `FilterBar`, `Dropdown`, `Breadcrumb`, `Tooltip`, `StatCard`, `EventCard`, `DataTable`, `Skeleton`, `EmptyState`, `ErrorState`, `StateAlert`, `ForbiddenView`, `NotFoundView`).
- [x] Bangun `apiClient` terpusat, domain service layer (`authService`, `eventService`, `approvalService`, `ticketService`, `impactService`, `dashboardService`), `AuthContext`, `ProtectedRoute`, serta penanganan 401/403/network error.
- [x] Bangun `PublicLayout` (Navbar + mobile drawer + Footer), `DashboardLayout` (Banner portal + Sidebar role + mobile drawer), halaman `LoginPage`, `RegisterPage`, `ProfilePage`, dan gateway rute Phase 2 (`HomeShellPage`, `EventsExploreShellPage`, `RolePortalShellPage`).
- [x] Verifikasi `typecheck`, `lint`, `build`, unit/component tests (8/8 lulus), serta uji live API login/register/profile/RBAC terhadap MariaDB lokal.
- [x] Verifikasi visual interaktif (default/hover/focus/active & responsif 375px–1920px) menggunakan headless Chrome via Playwright.

## Phase 3 — Fitur Wisatawan
- [x] Homepage publik terhubung API aktual (`GET /api/events`, hero search, sorotan populer, banner penyelenggara, event mendatang/terdaftar, informasi pariwisata tanpa data fiktif).
- [x] Halaman Eksplorasi Event (pencarian nama/lokasi, filter tanggal, lokasi, harga gratis/berbayar, status waktu, ketersediaan tiket, sorting, pagination; kategori ditunda karena butuh kolom DB).
- [x] Kalender Event interaktif (navigasi bulan & tahun, penanda tanggal event & multi-hari, daftar event per tanggal, tautan ke detail & pemesanan).
- [x] Halaman Detail Event & info penyelenggara, tombol bagikan event, event terkait, serta validasi kelayakan pemesanan (izin, kerja sama, kuota, tanggal).
- [x] Alur pemesanan tiket (pemilihan jumlah 1–20/sisa kuota, ringkasan, konfirmasi tanpa simulasi pembayaran palsu, pencegahan double submit + `Idempotency-Key`, penanganan gagal).
- [x] E-Ticket dengan kode tiket unik server (`TKT-...`), identitas pemesan, detail pemesanan, cetak/PDF & unduh bukti `.txt`, Riwayat Pemesanan dengan pengelompokan event mendatang vs selesai, empty state, dan proteksi akses `403`.
- [x] Halaman Login, Registrasi, Profil Pengguna, Edit Profil, dan Logout (selesai di Phase 2 & terverifikasi E2E di Phase 3).

## Phase 4 — Fitur Penyelenggara Event
- [x] Dashboard Penyelenggara (ringkasan jumlah event mendatang/selesai, perizinan, pemesanan tiket, nilai pemesanan bruto, grafik pemesanan aktual, event terbaru, aktivitas pengajuan terbaru, quick action).
- [x] Navigasi sidebar penyelenggara lengkap (Dashboard, Event Saya, Tambah Event, Pengajuan Izin, Kerja Sama Tiket, Data Pemesan, Profil Saya, Logout) dengan active state, collapsed sidebar desktop, mobile drawer, dan breadcrumb.
- [x] Daftar event milik penyelenggara (`GET /api/events?scope=saya`) termasuk draft/diajukan/ditolak/disetujui dengan pencarian, filter status izin/waktu/tanggal, sorting, pagination, dan status lifecycle.
- [x] Tambah, Edit, Detail, dan Hapus event (validasi per field, harga ≥ 0, urutan tanggal, pencegahan double submit, konfirmasi form belum disimpan, dan penanganan HTTP 409 `ON DELETE RESTRICT`).
- [x] Form & riwayat pengajuan izin event (`POST /api/events/:id/izin`, `GET /api/izin`, `GET /api/izin/:id`), tracking status, catatan penolakan, pencegahan pengajuan ganda, dan pengajuan ulang setelah ditolak.
- [x] Form pengajuan & tracking status kerja sama tiket (`POST /api/events/:id/kerja-sama`, `GET /api/kerja-sama`, `GET /api/kerja-sama/:id`) dengan validasi kuota > 0 dan filter status.
- [x] Monitoring data pemesan tiket per event & lintas event milik sendiri (`GET /api/events/:id/tiket`, `GET /api/penyelenggara/tiket`, `GET /api/tiket/:id`) dengan pencarian, filter tanggal, sorting, pagination, detail modal, tanpa klaim status pembayaran palsu, serta Profil Penyelenggara & Logout.

## Phase 5 — Fitur Staf & Kepala Dinas Pariwisata
- [x] Dashboard Staf Dinas (`/staf`: KPI aktual mencakup seluruh data, strip status rinci, grafik distribusi izin & kerja sama, daftar pengajuan terbaru, prioritas event belum dievaluasi, quick action verifikasi izin & input data dampak).
- [x] Verifikasi pengajuan izin event (`/staf/izin`: search, filter status & tanggal pengajuan, sorting, pagination, detail modal, persetujuan dengan konfirmasi + catatan opsional, penolakan 2 tahap dengan alasan wajib).
- [x] Verifikasi pengajuan kerja sama tiket (`/staf/kerja-sama`: daftar, detail, persetujuan & penolakan dengan dialog konfirmasi sesuai kontrak backend tanpa field catatan fiktif, filter status, pencarian, pagination).
- [x] Monitoring event internal (`/staf/events` & `/kepala-dinas/event`: akses `scope=semua`, filter waktu mendatang/berlangsung/selesai, filter status izin, filter evaluasi dampak, pencarian, sorting, pagination, modal detail event + pemesan).
- [x] Daftar event butuh evaluasi (`/staf/belum-dievaluasi` berbasis `GET /api/dampak/event-tanpa-data` prioritas event selesai + auto-refresh) serta CRUD lengkap data dampak (`/staf/dampak`: tambah, lihat detail, edit, hapus dengan validasi Rupiah, nilai non-negatif, persepsi 0–100 opsional, dan dialog konfirmasi).
- [x] Dashboard Eksekutif Kepala Dinas Read-Only (`/kepala-dinas`: 10 KPI aktual termasuk anti-double-counting pengunjung terbaru per event, filter periode & event, Bar/Line/Donut charts Recharts, peringkat Q4/Q5/Q6/Q7/Q9, catatan transparansi metodologi KPI, penegakan read-only frontend & backend `403`).
- [x] Visualisasi Dampak Pariwisata (`/kepala-dinas/dampak`), Peringkat Penyelenggara (`/kepala-dinas/peringkat`), Monitoring Read-Only Perizinan & Kerja Sama (`/kepala-dinas/perizinan`, `/kepala-dinas/kerja-sama`), serta Laporan & Rekapitulasi terpadu siap cetak & ekspor CSV aman (`/staf/laporan`, `/kepala-dinas/rekap`).

## Phase 6 — Improvement (UX, Aksesibilitas, Keamanan, & Performa)
- [x] Uji & perbaiki layout responsif pada 9 ukuran layar (`320px`, `375px`, `390px`, `430px`, `768px`, `1024px`, `1366px`, `1440px`, `1920px` — 72/72 kombinasi halaman×viewport bebas horizontal overflow, target sentuh mobile ≥ `44×44px`).
- [x] Lengkapi seluruh UI states & komponen standar (`Card`, `Tabs` keyboard-accessible, `CheckboxField`, `RadioGroupField`, toggle visibilitas password, validasi per-field `ProfilePage`, `PageLoader`, `403 ForbiddenView`, `404 NotFoundView`, `500 ServerErrorView`, dan React `ErrorBoundary`), perbaiki label peran `EventDetailPage`, serta bersihkan seluruh istilah teknis internal/SQL/endpoint dari UI keempat role.
- [x] Audit & sempurnakan aksesibilitas WCAG 2.2 AA (kontras oranye terracotta `#B84D11` `5.11:1`, merah danger/error `#9F2D22` `6.18:1`, *Skip Navigation* `#main-content`, *focus trap* & pemulihan fokus `Modal`, status warna+ikon+teks, judul halaman `<title>` dinamis, `prefers-reduced-motion`).
- [x] Optimasi performa frontend (*route-based code splitting* `React.lazy` + pemisahan `vendor-charts`, deduplikasi `GET` in-flight + short-TTL GET cache dengan invalidasi otomatis saat mutasi pada `apiClient`, fetch paralel bebas *waterfall*, memoisasi `EventCard`/`StatCard`, optimasi aset JPEG resolusi penuh, non-blocking font, `robots.txt`) dengan hasil aktual Google Lighthouse `13.9.1`: Desktop **99/100/100/100** & Mobile **95/100/100/100**, serta verifikasi E2E penuh alur Wisatawan & regresi 4 role (`34/34` Vitest + `50/50` Backend + `UAT_CHECKLIST.md`).

## Phase 6B — Additional Features & Document Requirements Alignment
- [x] `F-06` — Detail Event & Peta Lokasi Interaktif (`EventDetailPage.tsx` + `EventLocationMap.tsx` berbasis Leaflet & OpenStreetMap + endpoint `GET /api/geocode` ber-cache memori 24 jam tanpa koordinat fiktif, lengkap tombol `Buka di Google Maps`, `Petunjuk Arah`, loading/error/unmapped fallback, dan atribusi OSM).
- [x] `F-12` — Pratinjau Surat Izin Digital (`DigitalPermitPreviewModal.tsx` format A4 berlatar putih, kop `PEMERINTAH KOTA YOGYAKARTA` & `DINAS PARIWISATA KOTA YOGYAKARTA`, cetak A4 terisolasi & simpan PDF browser, watermark wajib `SIMULASI AKADEMIK — TIDAK BERLAKU SEBAGAI IZIN`, terintegrasi pada Portal Kepala Dinas secara *Read-Only*, Portal Staf, dan Portal Penyelenggara).
- [x] `Minor-01` — Perbaikan domain pemerintah kota (`jogjaprov.go.id` ke `jogjakota.go.id` / `dispar@jogjakota.go.id`) dan penyeragaman nama instansi `PEMERINTAH KOTA YOGYAKARTA` serta `DINAS PARIWISATA KOTA YOGYAKARTA` tanpa mengubah akun seed terlindungi.
- [x] `Minor-02` — Audit bebas typo `"pengguana"` di seluruh kode aplikasi serta penerapan helper label jumlah pengguna dinamis (`formatJumlahPengguna`).
- [x] Penyusunan dokumen manajemen perubahan database & gap analysis role Admin (`PHASE_6B_GAP_ANALYSIS.md`, `DATABASE_CHANGE_PROPOSAL.md`, `FEATURE_REQUIREMENT_MAPPING.md`, serta skrip proposal SQL `backend/migrations/proposals/001_phase6b_admin_kategori_audit.up.sql` & `.down.sql`).
- [ ] `F-04` — Implementasi CRUD Master Kategori Event & relasi `event.id_kategori` (menunggu persetujuan migrasi database & role `admin` dari pemilik proyek).
- [ ] `F-21` — Implementasi tabel & tampilan Audit Log Aktivitas Pengguna pada Portal Admin (menunggu persetujuan migrasi database & role `admin` dari pemilik proyek).

## Phase 6C — Database Migration Validation & Preparation
- [x] Revisi proposal skema 8 tabel (`DATABASE_CHANGE_PROPOSAL.md` v2.0 & `001_phase6b_admin_kategori_audit.{up,down}.sql`): penggantian `jam_pelaksanaan` menjadi `jam_mulai`/`jam_selesai` (mendukung multi-hari & lintas tengah malam), pasangan koordinat `chk_event_koordinat_pasangan`, snapshot historis `audit_log` (`nama_pengguna_snapshot`, `peran_snapshot`), atribut `izin_event.tanggal_terbit` + `chk_izin_penerbitan_resmi`, serta aturan penegakan `pengguna.status_akun` & proteksi admin aktif terakhir.
- [x] Pengujian migrasi terisolasi pada `event_wisata_mig_test` (`backend/scripts/validate-migration-phase6c.js`): backup & restore terverifikasi di luar Git, siklus `UP` (6 ke 8 tabel) -> 17 uji penolakan constraint + 5 uji skenario positif + 13 uji endpoint API existing -> `DOWN` rollback (kembali 6 tabel) -> `Re-UP`, dengan kecocokan SHA-256 data 6 tabel inti 100% dan `event_wisata_app` utama tidak tersentuh.
- [x] Penyusunan rancangan ERD v2 Crow's Foot & dokumentasi lengkap di `docs/erd-proposed/` (`erd_eventjogja_v2.svg`, `erd_eventjogja_v2.png`, `schema_proposed.sql`, `DATA_DICTIONARY.md`, `DATABASE_MIGRATION_REPORT.md`, `ROLE_PERMISSION_MATRIX.md`) tanpa mengubah `docs/erd/`.
- [ ] Persetujuan pemilik proyek untuk menjalankan migrasi pada database utama `event_wisata_app`.

## Phase 7 — Pengujian & Dokumentasi Akhir
- [ ] Uji 11 skenario alur utama E2E (registrasi s/d evaluasi Kepala Dinas).
- [ ] Uji 10 skenario gagal (login salah, validasi form, 403 role salah, 404 event, izin ditolak, tiket habis/tidak tersedia, API gagal, DB error, token expired, IDOR).
- [ ] Jalankan seluruh test suite (`backend` & `frontend`) dan catat bukti aktual di `TEST_REPORT.md`.
- [ ] Finalisasi `.env.example`, `README.md`, `CHANGELOG.md`, dan dokumentasi REST API.

## Backlog Pengembangan Lanjutan (Ditunda Sesuai Bagian 12)
- [-] Upload poster event
- [-] Upload dokumen perizinan
- [-] Kategori event (bila tidak masuk migrasi aditif awal)
- [-] Kuota tiket mandiri event
- [-] Notifikasi
- [-] Lupa password
- [-] QR code e-ticket & QR scanner check-in
- [-] Payment gateway (Midtrans/Xendit)
- [-] Favorit event
- [-] Rating & ulasan ("Cerita Wisatawan")
- [x] Integrasi peta interaktif halaman Detail Event (`F-06` — Leaflet + OpenStreetMap + `GET /api/geocode`)
- [-] Ekspor laporan PDF dan Excel native server-side
