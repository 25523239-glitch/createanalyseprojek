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
- [ ] Konfigurasi `backend/.env` lokal (tanpa commit kredensial) dan nyalakan MySQL `127.0.0.1:3306`.
- [ ] Jalankan `npm run db:init` & `npm run db:dev-passwords` serta verifikasi skema 6 tabel.
- [ ] Implementasi migrasi aditif di `backend/migrations/` (hanya jika disetujui pemilik).
- [ ] Perbaiki filter publik `GET /api/events` & `GET /api/events/:id` (hanya event berizin `disetujui` + info kuota/status).
- [ ] Perbaiki transaksi `POST /api/tiket` (cek kerja sama disetujui, cek sisa kuota `FOR UPDATE`, anti double-submit).
- [ ] Tambah `PATCH /api/auth/me` (edit profil), rate limiter auth/tiket, dan perluasan filter/statistik dashboard & penyelenggara.
- [ ] Tambah unit/integration test untuk seluruh perbaikan backend dan pastikan `npm test` lulus.

## Phase 2 — Core Frontend & Design System
- [ ] Inisialisasi folder `frontend/` (React + Vite + TypeScript + Tailwind CSS).
- [ ] Implementasi token warna, tipografi (`Cormorant Garamond`, `Pochaevsk`, `Plus Jakarta Sans`, `JetBrains Mono`), dan tema Figma di CSS/Tailwind.
- [ ] Bangun komponen UI reusable (`Button`, `Input`, `Select`, `DatePicker`, `Modal`, `ConfirmDialog`, `Toast`, `StatusBadge`, `Pagination`, `SearchBar`, `FilterBar`, `Breadcrumb`, `StatCard`, `EventCard`, `DataTable`, `Skeleton`, `EmptyState`, `ErrorState`).
- [ ] Bangun `apiClient` terpusat, `AuthContext`, `ProtectedRoute`, `RoleRoute`, serta penanganan 401/403/network error.
- [ ] Bangun `PublicLayout` (Navbar + Footer) dan `DashboardLayout` (Navigasi role + mobile drawer).

## Phase 3 — Fitur Wisatawan
- [ ] Homepage publik terhubung API aktual.
- [ ] Halaman Eksplorasi Event (pencarian, filter tanggal, lokasi, harga, kategori jika tersedia).
- [ ] Kalender Event interaktif.
- [ ] Halaman Detail Event & info penyelenggara + validasi kelayakan pemesanan.
- [ ] Alur pemesanan tiket (Checkout, ringkasan, konfirmasi, pencegahan double submit, status pembayaran transparan).
- [ ] E-Ticket dengan kode tiket unik, Riwayat Pemesanan, dan Detail Pemesanan.
- [ ] Halaman Login, Registrasi, Profil Pengguna, Edit Profil, dan Logout.

## Phase 4 — Fitur Penyelenggara Event
- [ ] Dashboard Penyelenggara (ringkasan jumlah event, pemesanan tiket, statistik event).
- [ ] Daftar event milik penyelenggara + filter & status lifecycle.
- [ ] Tambah, Edit, Detail, dan Hapus event (sesuai aturan `ON DELETE RESTRICT` & kepemilikan).
- [ ] Form & riwayat pengajuan izin event + tracking status & catatan penolakan.
- [ ] Form pengajuan & tracking status kerja sama tiket.
- [ ] Daftar pemesan tiket per event (`GET /api/events/:id/tiket`) & Profil penyelenggara.

## Phase 5 — Fitur Staf & Kepala Dinas Pariwisata
- [ ] Dashboard Staf Dinas.
- [ ] Verifikasi pengajuan izin event (Setujui / Tolak dengan catatan wajib).
- [ ] Verifikasi pengajuan kerja sama tiket.
- [ ] Monitoring event (pencarian, filter, pagination).
- [ ] Daftar event butuh evaluasi (`/dampak/event-tanpa-data`), form input, edit, hapus, dan riwayat data dampak.
- [ ] Dashboard Eksekutif Kepala Dinas (ringkasan event, pengunjung, perizinan, pemesanan tiket).
- [ ] Visualisasi Dampak Pariwisata (tren pengunjung, lama tinggal, pengeluaran, persepsi masyarakat, perbandingan antar-event, peringkat penyelenggara, filter periode, rekapitulasi, detail laporan).

## Phase 6 — Improvement (UX, Aksesibilitas, Keamanan)
- [ ] Uji & perbaiki layout responsif (Mobile 360px, Tablet 768px, Desktop 1280px+).
- [ ] Lengkapi seluruh 16 UI states di semua halaman.
- [ ] Audit aksesibilitas (kontras warna WCAG AA, keyboard navigation, label form, alt text, focus indicator).
- [ ] Audit keamanan akhir frontend & backend (rate limit, sanitasi, token expiry, IDOR, bebas hardcoded secret/data).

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
- [-] Integrasi peta
- [-] Ekspor laporan PDF dan Excel
