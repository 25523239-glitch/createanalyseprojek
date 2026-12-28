# Rencana Implementasi EventJogja (`IMPLEMENTATION_PLAN.md`)

Rencana ini disusun berdasarkan prioritas, dependensi teknis, dan aturan repositori (`AGENTS.md` & `PROTECTED.md`). **Implementasi Phase 2 ke atas dimulai setelah dokumen Phase 1 dan keputusan konflik di bawah disetujui pemilik proyek.**

---

## 0. Keputusan yang Dibutuhkan Sebelum Eksekusi Phase 2

1. **Konflik Role Admin & Otorisasi Kepala Dinas:** Mengikuti backend saat ini (4 role resmi: `wisatawan`, `penyelenggara`, `staf`, `kepala`; Kepala read-only; Staf tidak CRUD event), atau perluasan workflow 2-tahap?
2. **Migrasi Skema Aditif (`backend/migrations/`):** Menyetujui penambahan kolom opsional (`event.kategori`, `event.jam_pelaksanaan`, `event.kuota_tiket`, `kerja_sama_tiket.catatan_pemroses`, serta opsi domestik/mancanegara pada `data_dampak`), atau bertahan tanpa migrasi?
3. **Aturan Pemesanan Tiket (`POST /api/tiket`):** Apakah wisatawan **wajib** mensyaratkan `kerja_sama_tiket.status = 'disetujui'` + cek kuota `jumlah_tiket_diajukan`, atau kuota berasal dari kolom `event.kuota_tiket`?
4. **Halaman Cerita Wisatawan (Figma):** Ditunda ke Backlog (Bagian 12) agar fokus bebas data fiktif, atau disiapkan sebagai proposal tabel baru?

---

## 1. Prioritas & Dependensi Antar Fase

```
Phase 1 (Audit & Planning) ──▶ [Persetujuan Pemilik Proyek]
                                     │
         ┌───────────────────────────┴───────────────────────────┐
         ▼                                                       ▼
Phase 1B (Perbaikan Backend & Setup DB)              Phase 2 (Core Frontend & Design System)
  - Setup .env & Verifikasi MySQL                      - Vite + React + TS + Tailwind
  - Fix BUG-01 (filter publik disetujui)               - Tokens Figma, Fonts, Reusable UI
  - Fix BUG-02 (kuota & FOR UPDATE)                    - API Client, Auth Context, RBAC Routes
  - Fix BUG-03 (idempotency & rate limit)              - Public Layout & Dashboard Role Layout
         │                                                       │
         └───────────────────────────┬───────────────────────────┘
                                     ▼
         Phase 3 (Wisatawan) ──▶ Phase 4 (Penyelenggara) ──▶ Phase 5 (Staf & Kepala Dinas)
                                     │
                                     ▼
         Phase 6 (Responsive, Accessibility, Security, Bug Fix)
                                     │
                                     ▼
         Phase 7 (Testing E2E/API/RBAC & Dokumentasi Final)
```

---

## 2. Rincian Fase Implementasi

### Phase 1B — Stabilisasi Backend & Setup Database (Branch: `fix/stabilisasi-api-dan-tiket`)
- **Setup Lingkungan:** Buat `backend/.env` lokal (dari `.env.example`), verifikasi koneksi MySQL `event_wisata`, jalankan `npm run db:init` & `npm run db:dev-passwords`.
- **Migrasi Aditif (bila disetujui):** Tambah `backend/migrations/001_aditif_event_dan_kuota.sql` tanpa menyentuh `docs/erd/`.
- **Perbaikan API Kritis:**
  1. `GET /api/events` & `GET /api/events/:id`: Filter publik hanya event berizin `'disetujui'` + kembalikan ringkasan status izin, kerja sama, kuota, dan tiket terjual; dukung mode pemilik (`penyelenggara`) dan internal (`staf`/`kepala`), serta filter `lokasi`, `harga_min`, `harga_maks`, `kategori` (jika disetujui).
  2. `POST /api/tiket`: Gunakan `FOR UPDATE`, validasi kerja sama `'disetujui'` & sisa kuota agar anti-overselling, dan dukung idempotency untuk mencegah repeated request ganda.
  3. `PATCH /api/auth/me`: Edit profil pengguna (`nama`, ganti kata sandi opsional).
  4. Perluasan `GET /api/dashboard/*` & endpoint ringkasan penyelenggara: Filter periode (`dari`, `sampai`), filter `id_event`, serta statistik agregat aktual untuk Kepala Dinas, Staf, dan Penyelenggara (hanya event miliknya).
  5. Keamanan: Rate limiting pada `/auth/login`, `/auth/register`, `/tiket`.
- **Verifikasi:** Perbarui & jalankan `npm test` di `backend/` + uji langsung terhadap MySQL riil.

### Phase 2 — Core Frontend & Design System (Branch: `feat/core-frontend`)
- **Inisialisasi:** `frontend/` menggunakan **React 19 + Vite + TypeScript + Tailwind CSS** (+ `react-router-dom`, `lucide-react`, `recharts` untuk grafik Kepala Dinas).
- **Design System (`src/styles/tokens.css`, `tailwind.config.*`):**
  - Token warna Figma (`#1F3A2E`, `#2D5241`, `#C49A5A` + varian aksesibel `#8B672D`, `#DCE5D6`, `#FAF7F2`, `#16261F`, `#E1E7DF`), tipografi (`Cormorant Garamond`, `Pochaevsk`, `Oleo Script Swash Caps`, `Plus Jakarta Sans`, `JetBrains Mono`).
- **Reusable UI Kit (`src/components/ui/`):**
  - `Button`, `Input`, `Select`, `Textarea`, `DatePicker`, `Modal`, `ConfirmDialog`, `ToastProvider`, `StatusBadge`, `Pagination`, `SearchBar`, `FilterBar`, `Breadcrumb`, `StatCard`, `EventCard`, `DataTable`, `Skeleton`, `EmptyState`, `ErrorState`, `Tooltip`.
- **Layouts & Auth:**
  - `PublicLayout` (Navbar mengambang + Footer editorial EventJogja) & `DashboardLayout` (Header portal + Sidebar responsif / Mobile Drawer + Tab role switcher).
  - `AuthContext` + `ProtectedRoute` + `RoleRoute` (menangani 401 Session Expired, 403 Forbidden, loading auth).

### Phase 3 — Alur Wisatawan & Publik (Branch: `feat/wisatawan-pages`)
- **Halaman:**
  1. `HomePage`: Hero section, Sorotan Event Populer (dari API aktual), CTA Penyelenggara, Event Mendatang (4 kartu).
  2. `EventsExplorePage`: Pencarian, filter kategori/lokasi/tanggal/harga, toggle tampilan Grid & Kalender Event interaktif.
  3. `EventDetailPage`: Informasi lengkap event, nama penyelenggara, status izin & kuota tersisa, tombol Pesan Tiket (nonaktif dengan alasan jelas bila tidak memenuhi syarat).
  4. `TicketBookingModal` / `CheckoutFlow`: Ringkasan pesanan (data dari profil login), pilih jumlah (1–maks sisa kuota/20), konfirmasi & cegah double-click, tampilkan E-Tiket dengan status transparan (tidak mengklaim pembayaran lunas jika berbayar tanpa verifikasi).
  5. `MyTicketsPage` & `TicketDetailPage`: Riwayat pemesanan, detail kartu E-Tiket dengan kode unik `TKT-...`, status pemesanan.
  6. `AuthPages` (`LoginPage`, `RegisterPage`) + `ProfilePage` (lihat & edit profil).

### Phase 4 — Portal Penyelenggara Event (Branch: `feat/penyelenggara-portal`)
- **Halaman & Fitur:**
  1. `OrganizerDashboardPage`: Ringkasan KPI event milik sendiri, status perizinan & kerja sama, total tiket terjual, daftar event dengan filter & aksi cepat.
  2. `EventFormModal` / `OrganizerEventFormPage`: Tambah, Edit, Hapus event (hanya bila belum dirujuk; tampilkan pesan aturan bisnis jelas jika 409).
  3. `OrganizerEventDetailPage`: Detail event, form & riwayat pengajuan izin (`POST /events/:id/izin`), form pengajuan kerja sama tiket (`POST /events/:id/kerja-sama`), tracking status & catatan penolakan, daftar pemesan tiket (`GET /events/:id/tiket`), dan statistik event.
  4. `OrganizerProfilePage`.

### Phase 5 — Portal Dinas Pariwisata: Staf & Kepala Dinas (Branch: `feat/dinas-portal`)
- **Staf Dinas:**
  1. `StaffDashboardPage`: Ringkasan antrean izin, antrean kerja sama tiket, dan event menunggu evaluasi dampak.
  2. `StaffPermitsPage`: Daftar & filter pengajuan izin, modal detail + Setujui / Tolak (catatan wajib saat ditolak).
  3. `StaffCooperationsPage`: Daftar & verifikasi pengajuan kerja sama tiket.
  4. `StaffEventMonitoringPage`: Daftar event terdaftar (read-only monitoring) + pencarian, filter, pagination.
  5. `StaffImpactPage`: Daftar event tanpa data dampak (`/dampak/event-tanpa-data`), form input data dampak (`POST /dampak`), tabel riwayat evaluasi + Edit/Hapus data dampak (`PATCH/DELETE /dampak/:id`).
- **Kepala Dinas (Read-Only Eksekutif):**
  1. `ExecutiveDashboardPage`: Filter periode & fokus event; KPI cards aktual (Jumlah event, statistik izin, pemesanan tiket, pengunjung dampak, rata-rata lama tinggal, rata-rata pengeluaran, persepsi warga).
  2. Visualisasi Recharts berlabel satuan & keterangan sumber data (aktual vs estimasi vs belum tersedia):
     - Bar chart perbandingan antar-event (Pengunjung, Lama Tinggal, Pengeluaran, Persepsi).
     - Line chart tren pengunjung & dampak berdasarkan tanggal catat.
     - Donut chart komposisi status izin / persepsi warga.
     - Tabel Peringkat Penyelenggara (`Q9`) & Event Lama Tinggal di Atas Rata-rata (`Q6`).
  3. `ExecutiveRecapPage` & `ExecutiveEvaluationDetailPage`: Rekapitulasi lengkap data pariwisata dan detail laporan per event.

### Phase 6 — Polish, UI States, Aksesibilitas, & Audit Keamanan (Branch: `fix/polish-a11y-security`)
- Verifikasi responsivitas (360px mobile, 768px tablet, 1280px+ desktop).
- Lengkapi seluruh 16 UI states pada setiap halaman.
- Audit WCAG AA contrast, focus indicator, semantic landmarks, label & alt text.
- Audit keamanan ulang (IDOR, privilege escalation, rate limit, env secrets, input validation).

### Phase 7 — Pengujian Menyeluruh & Dokumentasi Final (Branch: `test/e2e-dan-dokumentasi`)
- Uji seluruh 11 skenario alur utama + 10 skenario kondisi gagal terhadap MySQL riil dan UI browser.
- Jalankan `npm test` backend + unit/integration test frontend + verifikasi responsive di browser.
- Terbitkan `TEST_REPORT.md`, `CHANGELOG.md`, `README.md` root yang lengkap, serta perbarui `TASK_CHECKLIST.md`.

---

## 3. Backlog Pengembangan Lanjutan (Bagian 12 — Jangan Diimplementasi Sebelum Inti Selesai)

| Fitur Backlog | Prioritas | Kompleksitas | Dependensi | Kebutuhan Perubahan DB |
|---|---|---|---|---|
| **Kategori event** | Tinggi | Rendah | Form & filter event | Ya: `event.kategori` (atau tabel `kategori_event`) |
| **Kuota tiket event** | Tinggi | Sedang | Validasi checkout | Sebagian: bisa pakai `kerja_sama_tiket.jumlah_tiket_diajukan` atau tambah `event.kuota_tiket` |
| **Upload poster event** | Tinggi | Sedang | Storage lokal/S3, validasi MIME/ukuran (`multer`) | Ya: `event.poster_url` |
| **Upload dokumen perizinan** | Tinggi | Sedang | Storage aman + auth file download | Ya: `izin_event.dokumen_url` (atau tabel lampiran) |
| **Ekspor laporan PDF & Excel** | Sedang | Sedang | Data dashboard Kepala Dinas | Tidak (dihitung dari query aktual) |
| **QR code e-ticket** | Sedang | Rendah | Kode tiket unik `TKT-...` sudah ada | Tidak (jika payload QR hanya kode/token; ya jika signed token check-in) |
| **Rating dan ulasan ("Cerita Wisatawan")** | Sedang | Sedang | Event selesai + tiket terverifikasi | Ya: tabel baru `ulasan_event` |
| **Lupa password** | Sedang | Sedang | SMTP / Email provider | Ya: tabel/kolom `password_reset_token` |
| **Notifikasi** | Rendah-Sedang | Sedang | Event izin/kerja sama/tiket | Ya: tabel `notifikasi` |
| **Payment gateway (QRIS/VA)** | Rendah (Lanjutan) | Tinggi | Midtrans/Xendit + Webhook verification | Ya: tabel `pembayaran` + `tiket.status_bayar` |
| **QR scanner check-in** | Rendah | Sedang | QR E-ticket & role petugas/penyelenggara | Ya: kolom `tiket.waktu_checkin`, `tiket.id_petugas_checkin` |
| **Favorit event** | Rendah | Rendah | Auth wisatawan | Ya: tabel `favorit_event` (`id_pengguna`, `id_event`) |
| **Integrasi peta** | Rendah | Sedang | Leaflet / Google Maps + geocoding | Ya: `event.latitude`, `event.longitude` |
