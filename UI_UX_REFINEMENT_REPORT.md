# Laporan Penyempurnaan UI/UX, Responsivitas, Aksesibilitas, & Performa — Phase 6 (`UI_UX_REFINEMENT_REPORT.md`)

**Proyek:** EventJogja — Sistem Manajemen Event Pariwisata dan Evaluasi Dampak Pariwisata  
**Branch:** `feat/ui-improvements`  
**Referensi Visual:** `EventJogja.fig.zip` (15 section Figma, palet hijau botani `#1F3A2E` / `#2D5241`, krem gading `#FAF7F2`, emas `#C49A5A` / `#8B672D`, terracotta `#B84D11`)

---

## 1. Ringkasan Hasil Audit UI/UX Lintas 4 Role

Audit menyeluruh dilakukan pada seluruh 23 halaman aktif (Wisatawan, Penyelenggara Event, Staf Dinas Pariwisata, dan Kepala Dinas Pariwisata) serta 14 modul komponen UI reusable. Temuan utama yang diidentifikasi dan langsung diperbaiki pada Phase 6 meliputi:

1. **Kontras Warna WCAG 2.2 AA:** Tombol CTA oranye hero (`#DB6820`, rasio `3.49:1`) dan tombol `Keluar` navbar (`#D06219`, rasio `3.86:1`) sebelumnya berada di bawah ambang `4.5:1` untuk teks berukuran normal (`12px–16px`). Keduanya diperbaiki menjadi `#B84D11` (hover `#9A3F0C`) dengan rasio kontras **`5.11:1`** tanpa mengubah nuansa terracotta Yogyakarta.
2. **Aksesibilitas Status Non-Warna:** `ApprovalBadge` dan `LifecycleBadge` sebelumnya hanya membedakan status dengan warna latar/teks. Kini setiap badge menyertakan ikon semantik (`CheckCircle2`, `Clock3`, `XCircle`, `CalendarCheck2`, `PlayCircle`, `FileEdit`, `MinusCircle`) + label teks.
3. **Ergonomi Formulir & Fokus Keyboard:** Input kata sandi pada halaman Masuk, Daftar, dan Profil kini memiliki tombol tampilkan/sembunyikan sandi. Komponen `Modal` kini menerapkan *focus trap* (`Tab`/`Shift+Tab`), pemulihan fokus ke tombol pemicu, dan penutupan dengan `Escape`. Seluruh tab memakai komponen `Tabs` standar dengan dukungan panah `ArrowLeft`/`ArrowRight`.
4. **Target Sentuh & Layar Kecil (`320px`):** Tombol menu mobile diperbesar ke `44×44px` disertai label `"Menu"`, padding hero dan filter tanggal pada halaman Eksplorasi disesuaikan agar proporsional penuh di lebar `320px`.
5. **Pembersihan Jargon Teknis & Konsistensi Microcopy:** Teks internal seperti *"token tidak valid"*, *"administrator database"*, *"diterbitkan server"*, *"di database"*, nama tabel/kolom SQL mentah (`izin_event`, `kerja_sama_tiket`, `data_dampak`, `tanggal_catat`, `INNER JOIN tabel tiket`), serta label `"Logout"` (diseragamkan menjadi `"Keluar"`) telah dirapikan menjadi Bahasa Indonesia layanan publik yang natural.
6. **Performa Bundle & Gambar:** Monolith JS `1.096,55 kB` dipecah dengan `React.lazy` dan `manualChunks` (`vendor-charts` `407,43 kB` hanya diunduh saat membuka dashboard beranalitik; entry aplikasi utama turun menjadi **`90,83 kB` / `22,93 kB` gzip**). Permintaan `GET` ganda dideduplikasi di `apiClient.ts`, dan aset JPEG resolusi penuh dioptimalkan (`hero-jogja.jpg` `450 KB` → `93 KB`).

---

## 2. Daftar Komponen Design System yang Disempurnakan

| Komponen / Berkas | Penyempurnaan yang Diterapkan |
|---|---|
| `frontend/src/index.css` | Token CSS lengkap (warna brand, semantik status, radius, shadow, durasi transisi), kursor interaktif dasar, gaya `.skip-to-content`, animasi ringan `170–200ms`, dan aturan `@media (prefers-reduced-motion: reduce)`. |
| `Button.tsx` | Varian `orange` menggunakan `#B84D11` (`5.11:1` AA), tinggi minimum konsisten (`36px`/`42px`/`46px`), indikator `:focus-visible` kontras tinggi di permukaan terang maupun gelap. |
| `FormFields.tsx` | Toggle tampilkan/sembunyikan kata sandi pada `InputField` (`type="password"`), pengaitan `aria-describedby` untuk `hint` & `error`, serta penambahan `CheckboxField` dan `RadioGroupField`. |
| `StatusBadge.tsx` | Dukungan prop `icon` serta penyematan ikon status otomatis pada `ApprovalBadge` dan `LifecycleBadge`. |
| `Modal.tsx` | *Focus trap* `Tab`/`Shift+Tab`, fokus awal otomatis, pemulihan fokus saat ditutup, `Escape` handler, kunci scroll `body`, `useId()` unik, dan tombol tutup `40×40px`. |
| `FeedbackStates.tsx` & `ErrorBoundary.tsx` | Penambahan `ServerErrorView` (`500`), `ErrorBoundary` global, `PageLoader` aksesibel untuk `Suspense`, serta tombol pemulihan lengkap pada `ForbiddenView` (`403`) dan `NotFoundView` (`404`). |
| `NavigationWidgets.tsx` & `Card.tsx` | Komponen `Tabs` berdukungan `ArrowLeft`/`ArrowRight`, `Breadcrumb` dengan `aria-current="page"`, `Pagination` berlapis `<nav>`, dan komponen `Card` standar (`min-w-0`). |
| `Dropdown.tsx` & `ToastContext.tsx` | Navigasi keyboard `ArrowUp`/`ArrowDown`/`Escape` pada `Dropdown`; role `alert`/`status` adaptif dan animasi masuk halus pada `ToastProvider`. |
| `PublicLayout.tsx` & `DashboardLayout.tsx` | Tautan *Skip Navigation* (`#main-content`), judul `<title>` dinamis otomatis, target sentuh mobile `44×44px`, penutupan drawer via `Escape`, dan istilah konsisten `Keluar`. |

---

## 3. Verifikasi Kontras Warna WCAG 2.2 AA

Perhitungan dilakukan menggunakan rumus luminansi relatif WCAG 2.x:

| Pasangan Elemen | Warna Teks | Warna Latar | Rasio Kontras | Status WCAG 2.2 AA |
|---|---|---|---|---|
| Teks utama di latar krem | `#16261F` | `#FAF7F2` | **14.76 : 1** | Lulus (AAA) |
| Teks tombol primer hijau | `#F7F8FB` | `#1F3A2E` | **11.61 : 1** | Lulus (AAA) |
| Teks tombol sekunder hijau | `#F7F8FB` | `#2D5241` | **8.26 : 1** | Lulus (AAA) |
| Teks sekunder di permukaan kartu | `#5A6860` | `#FFFFFF` | **5.86 : 1** | Lulus (AA) |
| Teks sekunder di latar krem | `#5A6860` | `#FAF7F2` | **5.48 : 1** | Lulus (AA) |
| Label emas aksesibel di kartu | `#8B672D` | `#FFFFFF` | **5.15 : 1** | Lulus (AA) |
| Label emas aksesibel di latar krem | `#8B672D` | `#FAF7F2` | **4.82 : 1** | Lulus (AA) |
| **CTA Terracotta & Tombol Keluar (Diperbaiki)** | `#FFFFFF` | `#B84D11` | **5.11 : 1** | **Lulus (AA)** *(sebelumnya 3.49–3.86:1)* |
| Tombol emas aksen berteks gelap | `#16261F` | `#C49A5A` | **6.10 : 1** | Lulus (AA) |
| Badge Disetujui | `#23563B` | `#F2F6F1` | **7.80 : 1** | Lulus (AAA) |
| Badge Menunggu / Diajukan | `#705218` | `#FDF6E9` | **6.72 : 1** | Lulus (AA) |
| Badge Ditolak / Alert Galat | `#8C392F` | `#FEF2F2` | **7.00 : 1** | Lulus (AAA) |

---

## 4. Hasil Pengujian Responsif 9 Ukuran Layar

Pengujian otomatis melalui headless Chrome (`e2e_phase6.mjs`) memverifikasi `document.documentElement.scrollWidth <= window.innerWidth` pada **9 ukuran viewport** di 5 tata letak utama (**45/45 kombinasi lulus tanpa horizontal overflow**):

| Halaman / Layout | 320px | 375px | 390px | 430px | 768px | 1024px | 1366px | 1440px | 1920px |
|---|---|---|---|---|---|---|---|---|---|
| Homepage (`/`) | Lulus | Lulus | Lulus | Lulus | Lulus | Lulus | Lulus | Lulus | Lulus |
| Eksplorasi & Kalender (`/events`) | Lulus | Lulus | Lulus | Lulus | Lulus | Lulus | Lulus | Lulus | Lulus |
| Dashboard Penyelenggara (`/penyelenggara`) | Lulus | Lulus | Lulus | Lulus | Lulus | Lulus | Lulus | Lulus | Lulus |
| Dashboard Staf Dinas (`/staf`) | Lulus | Lulus | Lulus | Lulus | Lulus | Lulus | Lulus | Lulus | Lulus |
| Dashboard Eksekutif (`/kepala-dinas`) | Lulus | Lulus | Lulus | Lulus | Lulus | Lulus | Lulus | Lulus | Lulus |

---

## 5. Hasil Optimasi Performa & Skor Aktual Google Lighthouse `13.9.1`

### 5.1 Perbandingan Ukuran Bundle & Aset Produksi
- **Entry JS Aplikasi (`dist/assets/index-*.js`):** Turun dari `1.096,55 kB` (`284,95 kB` gzip) menjadi **`90,83 kB` (`22,93 kB` gzip)** + `vendor-react` `292,07 kB` (`91,73 kB` gzip).
- **Bundle Grafik (`vendor-charts`):** `407,43 kB` (`109,59 kB` gzip) dipisahkan penuh sehingga **0 byte** `recharts` diunduh pada halaman publik dan alur wisatawan.
- **Permintaan API Beranda:** Turun dari 3–4 panggilan `GET /api/events` menjadi **1 panggilan terdeduplikasi**.
- **Gambar Hero (`hero-jogja.jpg`, `1344×756`):** Turun dari `450 KB` menjadi **`93 KB`** (-79%) tanpa pengurangan resolusi piksel.

### 5.2 Skor Aktual Google Lighthouse `13.9.1` (Production Build `vite preview` + Live API)

| Halaman & Profil Uji | Performance | Accessibility | Best Practices | SEO | FCP | LCP | TBT | CLS |
|---|---|---|---|---|---|---|---|---|
| **Homepage (`/`) — Desktop** | **100** | **100** | **100** | **100** | 0.2 s | 0.8 s | 0 ms | 0 |
| **Homepage (`/`) — Mobile (Slow 4G)** | **95** | **100** | **100** | **100** | 0.8 s | 2.9 s | 10 ms | 0.004 |
| **Eksplorasi Event (`/events`) — Desktop** | **100** | **100** | **100** | **100** | 0.2 s | 0.8 s | 0 ms | 0 |

*(Seluruh kategori melampaui target minimal `90`.)*

---

## 6. Hasil Pengujian Regresi & Keterbatasan yang Dicatat

- **Backend API Tests (`cd backend; npm test`):** `45/45` lulus.
- **Frontend Typecheck, ESLint, & Production Build:** `0` error, `0` warning.
- **Frontend Unit & Accessibility Tests (`cd frontend; npm test`):** `25/25` lulus (5 berkas uji termasuk `phase6.test.tsx`).
- **Chrome Visual, A11y, 9-Viewport, & 4-Role Regression (`e2e_phase6.mjs`):** `20/20` grup skenario lulus, `0` runtime/console error, `0` gambar rusak.
- **Catatan Keterbatasan Font:** Keluarga font display `Pochaevsk` dideklarasikan sesuai spesifikasi Figma dengan fallback editorial `'Cormorant Garamond', Georgia, serif` sehingga tipografi tetap konsisten pada perangkat yang tidak memasang font lokal `Pochaevsk`.
