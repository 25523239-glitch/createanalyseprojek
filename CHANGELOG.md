# Changelog — EventJogja

Catatan perubahan pengembangan aplikasi full-stack **EventJogja — Sistem Manajemen Event Pariwisata dan Evaluasi Dampak Pariwisata**.

---

## [Phase 4] — Portal Penyelenggara Event (`feat/penyelenggara`)

### Added
- **Dashboard Penyelenggara (`/penyelenggara`)**: KPI aktual dari backend (`total_event`, event mendatang/berlangsung/selesai, total pengajuan izin beserta rincian disetujui/menunggu/ditolak, total tiket dipesan, dan nilai pemesanan tiket bruto dengan keterangan transparan), grafik batang Recharts perbandingan pemesanan tiket per event, daftar event terbaru, aktivitas pengajuan terbaru, serta quick action tambah event.
- **Navigasi Sidebar Penyelenggara**: Menu lengkap (*Dashboard*, *Event Saya*, *Tambah Event*, *Pengajuan Izin*, *Kerja Sama Tiket*, *Data Pemesan*, *Profil Saya*, *Logout*) dengan indikator aktif, mode *collapsed sidebar* desktop, *mobile drawer*, dan *breadcrumb* lintas halaman.
- **Manajemen Event (`/penyelenggara/event`, `/penyelenggara/event/baru`, `/penyelenggara/event/:id`, `/penyelenggara/event/:id/edit`)**: Daftar seluruh event milik penyelenggara (termasuk draft, diajukan, ditolak, disetujui) dengan pencarian, filter status izin/waktu/tanggal, sorting, pagination, formulir tambah/edit tervalidasi per field dengan konfirmasi meninggalkan form belum disimpan, detail event lengkap, serta penanganan hapus event HTTP `409` (`ON DELETE RESTRICT`) tanpa penghapusan paksa.
- **Pengajuan Izin Event (`/penyelenggara/izin`)**: Formulir pengajuan izin & pengajuan ulang setelah ditolak, pencegahan pengajuan ganda pada event berstatus `diajukan`/`disetujui`, tracking status detail (`GET /api/izin/:id`), catatan penolakan staf, serta filter status & event.
- **Kerja Sama Tiket (`/penyelenggara/kerja-sama`)**: Formulir pengajuan kuota tiket (validasi integer `> 0`), detail pengajuan (`GET /api/kerja-sama/:id`), filter status & event, serta penolakan pengajuan ganda.
- **Monitoring Data Pemesan Tiket (`/penyelenggara/pemesan`)**: Daftar pemesan lintas semua event milik penyelenggara (`GET /api/penyelenggara/tiket`) atau per event (`GET /api/events/:id/tiket`), pencarian pemesan/kode tiket, filter tanggal, sorting, pagination, ringkasan jumlah tiket & nilai pesanan bruto, serta modal detail tiket (`GET /api/tiket/:id`) tanpa status pembayaran fiktif.
- **Pengujian Otomatis**: Tambahan pengujian backend (`backend/test/api.test.js`, total 41 tes) dan pengujian frontend (`frontend/src/test/organizer.test.tsx`, total 17 tes) serta pengujian E2E & regresi browser Chrome.

### Changed
- Memperkaya `GET /api/penyelenggara/ringkasan`, `GET /api/events?scope=saya&status_izin=draft`, `GET /api/events/:id/tiket`, dan paginasi `GET /api/izin` serta `GET /api/kerja-sama` secara aditif tanpa mengubah ERD terlindungi.
- Menambahkan polyfill `ResizeObserver` pada `frontend/src/test/setup.ts` untuk dukungan pengujian komponen grafik Recharts di jsdom.

---

## [Git Workflow & Styling Recovery] — Stabilisasi Dev Server & Konfigurasi Git

### Fixed
- Memulihkan kompilasi utility class Tailwind CSS v4 pada Vite dev server port `5173`, menetapkan `cacheDir: 'node_modules/.vite'` pada `frontend/vite.config.ts`, serta menambahkan `frontend/public/favicon.svg`.

### Added
- Menambahkan aturan permanen Automatic Git Workflow (Conventional Commits, keamanan Git, laporan otomatis) pada `AGENTS.md` serta melengkapi `.gitignore` di root, `backend/`, dan `frontend/`.

---

## [Phase 3] — Fitur Wisatawan (`feat/wisatawan-pages`)

### Added
- Homepage publik terintegrasi REST API aktual, Eksplorasi Event (pencarian, filter lokasi/tanggal/harga/status/ketersediaan, sorting, pagination), Kalender Event interaktif multi-hari, Detail Event & info penyelenggara, alur Pemesanan Tiket dengan `Idempotency-Key` & pencegahan double-submit, E-Ticket dengan kode unik `TKT-...` (cetak & unduh bukti), serta Riwayat Pemesanan dengan pengelompokan event mendatang vs selesai.

---

## [Phase 2] — Core Frontend & Design System (`feat/core-frontend`)

### Added
- Setup `frontend/` (React 19 + Vite 6 + TypeScript + Tailwind CSS v4 + ESLint 9), design system Figma EventJogja, 20+ reusable UI components, `apiClient`, domain service layer, `AuthContext`, `ProtectedRoute`, `PublicLayout`, `DashboardLayout`, `LoginPage`, `RegisterPage`, `ProfilePage`, serta perbaikan kontras tombol hero `Masuk Akun`.

---

## [Phase 1 & 1B] — Audit Proyek & Stabilisasi Backend

### Added
- Dokumentasi analisis (`PROJECT_ANALYSIS.md`, `API_MAPPING.md`, `UI_UX_AUDIT.md`, `IMPLEMENTATION_PLAN.md`, `TASK_CHECKLIST.md`).
- Perbaikan filter event publik (`status_izin = 'disetujui'`), transaksi pemesanan tiket anti-overselling (`FOR UPDATE` + cek kerja sama disetujui + `Idempotency-Key`), `PATCH /api/auth/me`, `GET /api/penyelenggara/ringkasan`, `GET /api/dashboard/ringkasan-eksekutif`, dan in-memory rate limiter.
