# Changelog — EventJogja

Catatan perubahan pengembangan aplikasi full-stack **EventJogja — Sistem Manajemen Event Pariwisata dan Evaluasi Dampak Pariwisata**.

---

## [Phase 6C] — Database Migration Validation & Preparation (`feat/document-requirements`)

### Added
- **Validator Migrasi Terisolasi (`backend/scripts/validate-migration-phase6c.js`)**: Mengotomatiskan backup read-only `event_wisata_app` di luar repositori Git, restore ke database uji terisolasi `event_wisata_mig_test`, eksekusi siklus penuh `UP` (6 ke 8 tabel) -> `DOWN` (kembali ke 6 tabel) -> `Re-UP`, verifikasi integritas data 6 tabel inti berbasis digest SHA-256 (`04b2fef...`), 17 uji penolakan constraint, 5 uji skenario bisnis positif (termasuk event multi-hari, event lintas tengah malam, dan pelestarian snapshot `audit_log` pasca-penghapusan akun), serta 13 uji regresi endpoint REST API existing tanpa menyentuh `event_wisata_app`.
- **Paket ERD Usulan 8 Tabel & Dokumentasi Teknis (`docs/erd-proposed/`)**: Menambahkan diagram Crow's Foot 8 tabel `erd_eventjogja_v2.svg` dan `erd_eventjogja_v2.png`, DDL mandiri `schema_proposed.sql`, kamus data `DATA_DICTIONARY.md`, matriks otorisasi 5 peran `ROLE_PERMISSION_MATRIX.md`, serta laporan empiris `DATABASE_MIGRATION_REPORT.md` tanpa mengubah berkas terlindungi di `docs/erd/`.

### Changed
- **Revisi Proposal & Skrip Migrasi Database v2.0 (`DATABASE_CHANGE_PROPOSAL.md`, `001_phase6b_admin_kategori_audit.{up,down}.sql`, `PHASE_6B_GAP_ANALYSIS.md`)**: Mengganti `jam_pelaksanaan` menjadi `jam_mulai TIME NULL` dan `jam_selesai TIME NULL` (`chk_event_jam_lengkap`, `chk_event_jam_urutan`), mewajibkan pengisian berpasangan `latitude` & `longitude` (`chk_event_koordinat_pasangan`), menambahkan `nama_pengguna_snapshot` dan `peran_snapshot` pada `audit_log`, menambahkan `tanggal_terbit DATE NULL` beserta `chk_izin_penerbitan_resmi` pada `izin_event`, merinci SOP backup/restore/rollback, serta mendokumentasikan penegakan `pengguna.status_akun` pada setiap request terproteksi dan perlindungan admin aktif terakhir.

---

## [Phase 6B] — Additional Features & Document Requirements Alignment (`feat/document-requirements`)

### Added
- **Peta Lokasi Interaktif pada Detail Event (`F-06` — `EventLocationMap.tsx`, `EventDetailPage.tsx`, `geocodeService.ts`, `backend/src/routes/geocode.js`)**: Mengintegrasikan peta interaktif **Leaflet + OpenStreetMap** yang dipisah ke chunk `vendor-map` terpisah, dilengkapi marker SVG EventJogja, popup nama & lokasi acara bebas XSS, kontrol zoom aksesibel `44x44px`, tombol `Buka di Google Maps` dan `Petunjuk Arah`, atribusi OpenStreetMap, serta endpoint `GET /api/geocode?lokasi=...` berbasis OpenStreetMap Nominatim khusus wilayah Daerah Istimewa Yogyakarta dengan caching memori 24 jam, throttle 1 req/detik, dan fallback jujur tanpa koordinat fiktif bila lokasi tidak terpetakan.
- **Pratinjau Surat Izin Digital Format A4 (`F-12` — `DigitalPermitPreviewModal.tsx`)**: Menyediakan pratinjau dokumen surat izin format A4 berlatar putih dengan kop resmi **`PEMERINTAH KOTA YOGYAKARTA`** dan **`DINAS PARIWISATA KOTA YOGYAKARTA`**, cetak A4 terisolasi (`@media print`), panduan simpan PDF browser, data aktual database (`izin_event`, `event`, `pengguna`), serta watermark wajib **`SIMULASI AKADEMIK — TIDAK BERLAKU SEBAGAI IZIN`** tanpa nomor surat/stempel/tanda tangan/QR fiktif. Dipicu melalui tombol `Surat Izin Terbit` pada Portal Kepala Dinas (`/kepala-dinas/perizinan` & `/kepala-dinas/rekap`, tetap *Read-Only*), Portal Staf (`/staf/izin` & `/staf/laporan`), dan Portal Penyelenggara (`/penyelenggara/izin` & `/penyelenggara/event/:id`).
- **Dokumen Manajemen Perubahan Database & Gap Analysis Portal Admin**: Menambahkan `PHASE_6B_GAP_ANALYSIS.md`, `DATABASE_CHANGE_PROPOSAL.md`, `FEATURE_REQUIREMENT_MAPPING.md`, serta skrip proposal DDL terpisah yang belum dieksekusi di `backend/migrations/proposals/001_phase6b_admin_kategori_audit.{up,down}.sql` untuk kebutuhan `F-04` (`kategori_event`), `F-21` (`audit_log`), dan role kelima `admin`.
- **Suite Pengujian Otomatis Phase 6B (`frontend/src/test/phase6b.test.tsx`, `backend/test/api.test.js`)**: Menambahkan pengujian unit/integrasi untuk geocoding DIY + caching (`53/53` tes backend lulus) serta komponen peta Leaflet, pratinjau surat izin A4 Read-Only Kepala Dinas, domain Pemkot Yogyakarta, dan helper jumlah pengguna dinamis (`40/40` tes Vitest frontend lulus).

### Changed
- **Standarisasi Domain & Nama Instansi Pemerintah Kota (`Minor-01`)**: Memperbarui kontak resmi aplikasi dari `dispar@jogjaprov.go.id` menjadi `dispar@jogjakota.go.id` (`pariwisata.jogjakota.go.id`) dan menyeragamkan penamaan instansi menjadi `PEMERINTAH KOTA YOGYAKARTA` serta `DINAS PARIWISATA KOTA YOGYAKARTA` pada `PublicLayout.tsx`, `DashboardLayout.tsx`, `TourismReportPage.tsx`, `StaffEventMonitoringPage.tsx`, `EventDetailPage.tsx`, dan `UI_UX_AUDIT.md`.
- **Pelabelan Dinamis Jumlah Pengguna (`Minor-02`)**: Menambahkan utilitas `formatJumlahPengguna` pada `frontend/src/utils/format.ts` dan menerapkannya pada badge jumlah pengguna `ExecutiveRankingPage.tsx` tanpa angka statis `4` maupun typo `"pengguana"`.

---

## [Phase 6 Refinement & Post-UAT Polish] — Penyempurnaan UI/UX, Konten, Caching API, & Regresi 4 Role (`feat/ui-improvements`)

### Added
- **Caching Respons GET Jangka Pendek & Invalidasi Otomatis (`apiClient.ts`)**: Menambahkan cache respons `GET` di memori (`TTL 8 detik` pada runtime aplikasi) yang secara otomatis dikosongkan setiap terjadi mutasi data (`POST`/`PATCH`/`PUT`/`DELETE`) atau perubahan sesi autentikasi (`setStoredToken`).
- **Panduan & Skenario UAT Multi-Role (`UAT_CHECKLIST.md`)**: Panduan akun uji keempat peran, aturan pemilihan portal login, serta daftar periksa skenario UAT lengkap.
- **Perluasan Suite Pengujian (`phase6.test.tsx`, `login-role.test.tsx`)**: Total **34/34** tes unit/integrasi Vitest frontend dan **50/50** tes API backend lulus, ditambah verifikasi Chrome E2E alur lengkap Wisatawan, regresi 4 role, dan audit responsif **72/72** kombinasi (`9` viewport × `8` halaman).

### Changed
- **Pembersihan Menyeluruh Jargon Teknis & Konsistensi Microcopy**: Menghapus penyebutan nama endpoint REST API, nama tabel SQL mentah (`izin_event`, `kerja_sama_tiket`, `tiket`, `event`, `data_dampak`), frasa `"diterbitkan oleh server"`, serta kode query internal (`Q4`–`Q9`) pada `TicketDetailPage`, `TicketBookingModal`, `StaffCooperationsPage`, `OrganizerPermitsPage`, `OrganizerDashboardPage`, `OrganizerEventFormPage`, `OrganizerEventsPage`, `OrganizerOrdersPage`, `ImpactFormModal`, `StaffImpactPage`, dan `ExecutiveRankingPage`.
- **Ergonomi Formulir, Kontras, & Microinteractions**: Menambahkan validasi per-field berbahasa Indonesia dan sinkronisasi nilai bebas *flash* pada `ProfilePage.tsx`, memperkuat kontras teks merah danger/error ke `#9F2D22` (`6.18:1` WCAG 2.2 AA), memperbesar tombol stepper tiket ke `44×44px`, serta menambahkan umpan balik tekan/elevasi halus `150–220ms` yang menghormati `prefers-reduced-motion`.
- **Optimasi Render, Fetch Paralel, & Aset Gambar**: Mengubah pemuatan `EventDetailPage` menjadi paralel (`Promise.allSettled`), membatasi fetch data kalender `EventsExplorePage` secara kondisional, mememoisasi `EventCard` & `StatCard` (`React.memo`), serta mengoptimalkan aset JPEG (`portal-banner.jpg`, `pasar-kangen.jpg`, `artjog.jpg`, `lampion.jpg`) pada resolusi asli penuh.

### Fixed
- Memperbaiki tampilan nilai enum peran mentah (`user.peran`) pada pesan pembatasan pemesanan di `EventDetailPage.tsx` agar menampilkan label peran Bahasa Indonesia yang rapi (`getRoleLabel(user.peran)`).

---

## [Hotfix] — Validasi Login Berbasis Peran / Portal (`fix/role-based-login`)

### Fixed
- **Validasi Peran Saat Autentikasi (`POST /api/auth/login`)**: Menambahkan parameter wajib `peran` (`wisatawan` | `penyelenggara` | `staf` | `kepala`) pada skema login backend (`backend/src/routes/auth.js`). Setelah email dan kata sandi terverifikasi (`401 LOGIN_GAGAL` generik bila salah agar tidak membocorkan peran akun), backend mencocokkan portal yang dipilih dengan `pengguna.peran` di database dan menolak ketidakcocokan dengan HTTP `403 ROLE_MISMATCH` **sebelum** membuat JWT. Klaim `peran` di JWT tetap selalu diambil dari baris database.
- **Validasi Portal & Penanganan State di Halaman Login (`LoginPage.tsx`, `AuthContext.tsx`, `authService.ts`)**: Mengirim peran tab/subtab aktif (`Wisatawan`, `Penyelenggara Event`, `Dinas Pariwisata` → `Staf Dinas` / `Kepala Dinas`), menampilkan pesan peringatan inline `Portal Tidak Sesuai` tanpa menyimpan token atau mengalihkan halaman saat `ROLE_MISMATCH`, mempertahankan email sambil mengosongkan kata sandi, membersihkan error & kata sandi ketika berpindah tab/subtab, serta membatalkan respons login usang (*stale request*).

### Added
- **Pengujian Otomatis Matriks 16 Kombinasi Role**: Menambahkan 5 skenario tes API baru di `backend/test/api.test.js` (total **50/50** lulus) serta suite tes unit frontend `frontend/src/test/login-role.test.tsx` (total **30/30** lulus).

---

## [Phase 6] — UI/UX Refinement, Responsive Design, Accessibility & Performance (`feat/ui-improvements`)

### Added
- **Komponen UI Standar & Pemulihan Galat**: Komponen `Card` (`src/components/ui/Card.tsx`), `Tabs` dengan navigasi keyboard `ArrowLeft`/`ArrowRight` (`NavigationWidgets.tsx`), `CheckboxField` & `RadioGroupField` serta tombol tampilkan/sembunyikan kata sandi pada `InputField` (`FormFields.tsx`), `PageLoader`, `ServerErrorView` (`500`), dan React `ErrorBoundary` (`ErrorBoundary.tsx`).
- **Aksesibilitas WCAG 2.2 AA**: Tautan *Skip Navigation* (`Lewati ke konten utama` → `#main-content`) pada `PublicLayout` dan `DashboardLayout`, *focus trap* `Tab`/`Shift+Tab` + pemulihan fokus + `Escape` pada `Modal`, navigasi panah pada `Dropdown`, pembaruan `<title>` halaman dinamis, ikon semantik pendamping warna pada `ApprovalBadge` & `LifecycleBadge`, serta dukungan `prefers-reduced-motion: reduce`.
- **Optimasi Performa & SEO**: *Route-based code splitting* (`React.lazy` + `Suspense`) dengan pemisahan chunk `vendor-charts` (`recharts` tidak lagi dimuat pada beranda publik), deduplikasi request `GET` paralel pada `apiClient.ts`, `frontend/public/robots.txt`, meta description SEO, pemuatan Google Fonts non-blocking, serta laporan lengkap `UI_UX_REFINEMENT_REPORT.md` dan suite uji `frontend/src/test/phase6.test.tsx` (total **25/25** tes Vitest lulus).

### Changed
- **Design System & Kontras Tombol**: Memperluas design tokens semantik pada `frontend/src/index.css` dan menyesuaikan warna tombol terracotta (`Button` varian `orange` & tombol `Keluar` navbar) ke `#B84D11` (rasio kontras **`5.11:1`** terhadap `#FFFFFF`, lulus WCAG 2.2 AA).
- **Microcopy & Konsistensi Istilah**: Menghapus jargon teknis developer/database (*token*, *administrator database*, nama tabel/kolom SQL mentah pada UI dashboard) dan menyeragamkan tombol keluar sidebar menjadi `Keluar`.
- **Optimasi Aset Gambar**: Mengoptimalkan kompresi JPEG resolusi penuh tanpa penurunan dimensi (`hero-jogja.jpg` `450 KB` → `93 KB`, `batik.jpg` `279 KB` → `133 KB`) serta melengkapi atribut `width`, `height`, `fetchPriority="high"` (hero), dan `loading="lazy"` (below-the-fold).

### Fixed
- Memperbesar area sentuh (*touch target*) kontrol mobile utama menjadi minimal `44×44px` (tombol menu navigasi mobile, menu portal, stepper tiket, navigasi kalender, tombol tutup dialog) dan memperbaiki lebar input filter tanggal pada layar `320px`.
- Menghapus berkas placeholder lama yang tidak lagi terpakai (`frontend/src/pages/Phase2ShellPages.tsx`).

---

## [Phase 5] — Portal Staf Dinas & Kepala Dinas Pariwisata (`feat/dinas-pariwisata`)

### Added
- **Dashboard Staf Dinas Pariwisata (`/staf`)**: KPI operasional dari seluruh data database aktual (total event, total pengajuan izin beserta rincian menunggu/disetujui/ditolak, pengajuan kerja sama tiket, cakupan event dievaluasi vs belum dievaluasi), grafik batang distribusi izin & kerja sama (Recharts), daftar pengajuan terbaru lintas izin & kerja sama, daftar prioritas event yang membutuhkan evaluasi dampak, serta *quick action* Verifikasi Izin dan Input Data Dampak.
- **Navigasi Sidebar Staf & Kepala Dinas**: Menu lengkap sesuai peran (*Dashboard*, *Manajemen Perizinan*, *Kerja Sama Tiket*, *Monitoring Event*, *Data Dampak Pariwisata*, *Event Belum Dievaluasi*, *Laporan*, *Profil Saya*, *Logout* untuk Staf; serta *Dashboard Eksekutif*, *Statistik Event*, *Monitoring Perizinan*, *Monitoring Kerja Sama Tiket*, *Analisis Dampak Pariwisata*, *Peringkat Penyelenggara*, *Laporan dan Rekapitulasi*, *Profil Saya*, *Logout* untuk Kepala Dinas) dengan *active state*, *collapsible sidebar*, *mobile drawer*, dan *breadcrumb*.
- **Manajemen Perizinan Event (`/staf/izin` & mode Read-Only `/kepala-dinas/perizinan`)**: Pencarian nama event/penyelenggara/lokasi, filter status & rentang tanggal pengajuan, sorting terbaru/terlama, pagination, detail pengajuan lengkap, persetujuan dengan dialog konfirmasi + catatan opsional, dan penolakan 2 tahap dengan alasan wajib.
- **Verifikasi Kerja Sama Tiket (`/staf/kerja-sama` & mode Read-Only `/kepala-dinas/kerja-sama`)**: Daftar & detail pengajuan kerja sama tiket, filter status & pencarian, pagination, serta persetujuan/penolakan dengan dialog konfirmasi sesuai kontrak backend tanpa kolom catatan fiktif.
- **Monitoring Event Internal (`/staf/events` & mode Read-Only `/kepala-dinas/event`)**: Menggunakan `GET /api/events?scope=semua` agar event belum berizin tetap terlihat oleh Dinas Pariwisata; dilengkapi filter status waktu (mendatang/berlangsung/selesai), status izin, dan status evaluasi dampak, plus modal detail event beserta daftar pemesan terbaru.
- **CRUD Data Dampak Pariwisata (`/staf/dampak`) & Event Belum Dievaluasi (`/staf/belum-dievaluasi`)**: Formulir input & edit data dampak (`ImpactFormModal`) dengan pratinjau format Rupiah, validasi non-negatif & persepsi opsional 0–100%, modal detail dampak dengan rincian pencatat & sumber data, dialog konfirmasi hapus yang menampilkan nama event & tanggal pencatatan, serta antrean `/dampak/event-tanpa-data` yang memprioritaskan event selesai dengan auto-refresh setelah penyimpanan.
- **Dashboard Eksekutif Read-Only (`/kepala-dinas`), Analisis Dampak (`/kepala-dinas/dampak`), & Peringkat Penyelenggara (`/kepala-dinas/peringkat`)**: 10 KPI aktual, visualisasi lengkap Recharts (Bar Chart pengunjung, tiket dipesan, pengeluaran rata-rata; Line Chart tren dampak & tren pemesanan tiket; Donut Chart distribusi izin, kerja sama, dan cakupan evaluasi; tabel ranking Q4/Q5/Q6/Q7/Q9), catatan transparansi metodologi KPI (anti double-counting snapshot terbaru per event, data kosong tidak dihitung nol, pemisahan tiket vs pengunjung & nilai bruto vs pembayaran terverifikasi, indikator asli `pengeluaran_rata_rata` tanpa dikalikan lama tinggal), serta penegakan akses Read-Only di frontend & backend (`403`).
- **Laporan & Rekapitulasi Terpadu (`/staf/laporan` & `/kepala-dinas/rekap`)**: Rekapitulasi 5 domain (event, perizinan, kerja sama tiket, pemesanan tiket, dampak pariwisata) dengan filter periode & event, 4 tab tabel, detail modal event, tampilan siap cetak browser (`window.print()`), dan ekspor CSV aman RFC-4180 ber-BOM UTF-8 dengan mitigasi *CSV formula injection* (`frontend/src/utils/csv.ts`) tanpa tombol PDF/Excel palsu.
- **Pengujian Otomatis & E2E 4 Role**: Total **45/45** tes backend (`backend/test/api.test.js`), **21/21** tes frontend (`frontend/src/test/dinas.test.tsx`), dan **31/31** skenario E2E Chrome 4-role + responsif (`375px`, `768px`, `1366px`, `1920px`) + regresi Phase 2–4 pada database terisolasi.

### Changed
- Memperkaya secara aditif (tanpa mengubah ERD terlindungi): `GET /api/izin` & `GET /api/kerja-sama` (join penyelenggara/lokasi/tanggal + filter `q`, `dari`, `sampai`, `sort`, `meta.total`), `GET /api/events?scope=semua` (filter `status_evaluasi`, `status_kerja_sama`), `GET /api/dampak` & `GET /api/dampak/event-tanpa-data` (info lengkap penyelenggara/jadwal & urutan prioritas event selesai), serta `GET /api/dashboard/ringkasan-eksekutif` (`total_penyelenggara`, `total_pengunjung_terbaru_per_event`, `jumlah_event_multi_evaluasi`, `tren_pemesanan`, dan rincian `perbandingan_event`).

### Fixed
- Memperbaiki *horizontal overflow* pada viewport mobile `375px` di halaman dashboard (`415/375` → `375/375`) dengan menambahkan `min-w-0` pada item CSS Grid pembungkus grafik/tabel serta pemformatan responsif `StatCard` dan label sumbu Y Rupiah ringkas (`Rp X jt` / `Rp X rb`).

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
