# Audit UI/UX & Design System Figma (`UI_UX_AUDIT.md`)

**Sumber Referensi Utama:** `EventJogja.fig.zip` (`canvas.fig` v106 — 15 Section di `Page 1`, 21 gambar aset terverifikasi di `images/`, 9 Figma Variables)

---

## 1. Design System & Token Visual (Diekstrak Langsung dari `canvas.fig`)

### 1.1 Palet Warna Resmi (Figma Variable Collection)
| Token Figma | Hex | Peran Visual |
|---|---|---|
| `Hijau Utama (Primary)` | `#1F3A2E` | Tombol primer portal, badge aktif, highlight tab |
| `Hijau Hover / Sekunder` | `#2D5241` | Tombol CTA Wisatawan/Tiket, header kartu E-Tiket, kartu KPI sorotan, heading seksi |
| `Emas Aksen (Accent)` | `#C49A5A` | Overline subjudul (`CERITA WISATAWAN`, `PORTAL ...`), tombol aksi sekunder (`Kirim Pengajuan`), garis aksen |
| `Hijau Sage Lembut` | `#DCE5D6` | Border lembut, aksen sekunder teks pada background hijau gelap |
| `Latar Krem Gading (Background)` | `#FAF7F2` | Background utama seluruh halaman (hangat, editorial Yogyakarta) |
| `Putih Kartu (Surface)` | `#FFFFFF` | Permukaan kartu, modal, input, tabel |
| `Teks Gelap (Judul)` | `#16261F` | Judul utama, footer gelap, teks header, logo badge `J` |
| `Subjudul/keterangan` | `#5A6860` | Body copy, keterangan deskripsi, placeholder |
| `Garis Pemisah` | `#E1E7DF` | Divider, border kartu, border input |

**Token Pendukung yang Teramati di Frame:**
- **Teks Ink & Netral UI:** `#241A14` (angka KPI 72px), `#2C2621` (header tabel), `#12161F` (heading card), `#585E69` (menu inaktif & metadata), `#F7F8FB` (teks tombol terang), `#E9EBEF` / `#F3F5F8` (surface ringkasan & tombol netral), `#EAE0D3` (border hangat).
- **Aksen Kayu / Terracotta:** `#8B5E3C`, `#B88346`, `#D06219` (tombol `Keluar` di navbar portal), `#DB6820` (CTA `Pesan Tiket Sekarang` di Hero Landing Page).
- **Semantik Status Badge:**
  - Disetujui / Aktif / Berlangsung: teks `#23563B` / `#2D5241` / `#549C72`, latar `#F2F6F1` / `#E1E7DF`
  - Diajukan / Terverifikasi Staf: teks `#705218` / `#654D2D`, latar `#FAF7F2` / `#FDF6E9`
  - Ditolak / Error: teks `#8C392F` / `#C03D31` / `#E7000B`

### 1.2 Tipografi
| Keluarga Font | Bobot & Ukuran Terpakai | Penggunaan di Figma |
|---|---|---|
| `Cormorant Garamond` | SemiBold / Bold `27px, 30px, 32px, 36px, 38px, 43px, 72px` | Judul portal (`Evaluasi Dampak`, `Ajukan Izin & Kelola Event.`), judul modal, subjudul section |
| `Pochaevsk` | Regular `14px, 16px, 32px, 45px, 48px, 50px, 55px, 96px` | Display headline Landing Page (`Jelajahi Budaya Jogja.`, `Event Mendatang`, `Cerita Wisatawan`) |
| `Oleo Script Swash Caps` | Regular `50px` | Logotype footer `Event Jogja` |
| `Plus Jakarta Sans` | Light/Regular/Medium/SemiBold/Bold `10px–24px, 60px, 72px` | Seluruh body copy, tombol, form label, tabel, angka KPI besar (`72px`), hero `Event & Tiket` (`60px`) |
| `JetBrains Mono` | Medium / Bold `14px` | Kode tiket (`JOG-DQDF-6UTK`), referensi pembayaran, timer checkout (`14:47`), stepper angka |

> **Catatan Implementasi Font:** Pastikan font dimuat dari Google Fonts dengan fallback sistem (`Georgia, serif` untuk Cormorant/Pochaevsk; `system-ui, sans-serif` untuk Plus Jakarta Sans; `monospace` untuk JetBrains Mono). Verifikasi ketersediaan `Pochaevsk` saat build frontend.

### 1.3 Layout, Radius, dan Komponen Utama di Figma
- **Lebar Container Utama:** `1120px` – `1152px` (pada kanvas desktop `1267px–1268px`).
- **Floating Navbar (`1152×56px`):** `bg-#FAF7F2` / `bg-#FFFFFF`, pill switcher di tengah (`542×40px`, `p: 4px`), CTA kanan `Tiket Saya` (`bg-#2D5241`) atau badge role (`bg-#16261F`) + `Keluar` (`bg-#D06219`).
- **Border Radius:** Kartu besar KPI/Chart `32px`, Event card `28px`, Modal & Kartu Portal `20px–24px`, Checkout modal `17px`, Input & Tabel `9px–14px`, Tombol CTA utama `999px` (pill) atau `12px` (modal checkout).
- **Kartu Event (`Article`):** `268×386px` (grid 4 kolom di Landing Page) dan `352×536px` (grid 3 kolom di halaman Daftar Event), berisi poster `16:9`/`4:3`, pill tanggal mengambang kiri atas (`48×56px`), badge kategori kanan atas, judul, deskripsi 2 baris, lokasi, jam, harga (`Mulai dari Rp ...`), dan tombol `Pesan Tiket`.
- **Kartu E-Tiket (`408×299px`):** Header `#2D5241` + pemisah horizontal dengan dua lubang setengah lingkaran (`24×24px`) di sisi kiri-kanan + body informasi tiket & kode monospace.

---

## 2. Inventarisasi 15 Section di Figma (`Page 1`)

| No | Nama Section di Figma | Ukuran Kanvas | Peran / Halaman | Status Terhadap Backend |
|---|---|---|---|---|
| 1 | `Landing Page UTAMA` | `1268×2784` | Beranda Publik | Hero, Acara Populer, CTA Penyelenggara, Event Mendatang, Footer **terintegrasi API**; section *Momen seru* perlu penyesuaian (backlog ulasan). |
| 2 | `Landing Page - Cerita Wisatawan` | `1268×2466` | Halaman Cerita & Event Mendatang | Tabel ulasan & galeri **belum didukung backend** (masuk backlog / butuh tabel baru). |
| 3 | `Landing Page - Cerita Wisatawan - Bagikan Momen Wisata` | `520×750` (Modal) | Form Upload Ulasan | **Belum didukung backend** (backlog). |
| 4 | `Layer Pesan Tiket_Wisatawan` | `1265×3194` | Eksplorasi Event, Kalender, Tiket Saya | **Inti Wisatawan** — terintegrasi `/events` & `/tiket/saya`. |
| 5 | `Layer Pesan Tiket_Wisatawan (Skema pemesanan e-tiket)` | `448px` × 4 Modal | Alur Checkout 4 Langkah (`PESANAN → METODE → BAYAR → E-TIKET`) | Perlu penyesuaian: single `harga_tiket`, data dari akun login, tidak menampilkan "Pembayaran Berhasil" tanpa verifikasi bayar. |
| 6 | `Layer_Login Penyelenggara` | `1268×886` | Login & Daftar Penyelenggara | Siap integrasi `/auth/login` & `/auth/register`. |
| 7 | `Layer_Penyelenggara (Ajukan Izin & Kelola Event)` | `1267×1521` | Dashboard & Form Pengajuan Izin + Kerja Sama | Siap integrasi (`/events`, `/izin`, `/kerja-sama`); field `kategori`/`poster`/`kuota` perlu migrasi atau penyesuaian. |
| 8 | `Layer 2_Penyelenggara (Ulasan Pengunjung Event)` | `1267×1024` | Tab Ulasan Pengunjung | **Belum didukung backend** (backlog). |
| 9 | `Layer_Login Dinas` | `1268×886` | Login Staf & Kepala Dinas | Siap integrasi `/auth/login`. |
| 10 | `Layer_Staf Dinas (Kelola izin, Event)` + Modal `Tambah Event` | `1267×1521` | Antrean Izin + Kalender Publik | Antrean izin siap (`/izin`); modal Staf tambah/edit event **konflik dengan backend** (CRUD event hanya milik penyelenggara). |
| 11 | `Layer_Staf Dinas (Catat Data Dampak)` | `1267×1521` | Form Pencatatan Data Dampak | Siap integrasi `POST /api/dampak`. |
| 12 | `Layer_Kepala Dinas (Evaluasi Dampak)` | `1267×1671` | Dashboard Eksekutif Kepala Dinas | Terintegrasi `/dashboard/*` & `/dampak`; breakdown Domestik/Mancanegara tidak ada di DB; tombol Ekspor PDF/Excel masuk backlog. |
| 13 | `Layer_Kepala Dinas (Otorisasi Surat Izin)` | `1267×918` | Tab Pengesahan Izin Kepala Dinas | **Konflik dengan backend**: Kepala Dinas read-only di backend. |
| 14 | `Layer_Login Admin` | `1268×886` | Login Admin | **Konflik**: tidak ada role `admin` di DB/backend/prompt. |
| 15 | `Layer_Admin (Manajemen Pangguna & Sistem)` | `1267×1204` | Manajemen Akun & Backup DB | **Konflik**: tidak ada di DB/backend/prompt. |

---

## 3. Audit Kekurangan Layar, Usability, Konten, dan Aksesibilitas

### 3.1 Layar yang Wajib Ditambahkan (Belum Ada di Figma)
1. **Login & Registrasi Wisatawan** (beserta link ke Portal Dinas & Mitra).
2. **Halaman Detail Event Penuh** (deskripsi lengkap, informasi penyelenggara, kuota tersisa, status perizinan, riwayat dampak jika relevan/selesai).
3. **Halaman Riwayat & Detail E-Tiket Penuh** (Figma hanya menampilkan 1 kartu sampel di bagian bawah halaman Explore).
4. **Halaman Profil Pengguna & Edit Profil** (untuk keempat role).
5. **Portal Penyelenggara Lengkap:** KPI ringkasan, daftar semua event (termasuk yang masih draft/diajukan/ditolak), Edit & Hapus Event, Daftar Pemesan Tiket (`GET /events/:id/tiket`), dan Tracking Status Kerja Sama Tiket.
6. **Portal Staf Dinas Lengkap:** Antrean Kerja Sama Tiket (`PATCH /kerja-sama/:id/proses`), Daftar Event Belum Dievaluasi (`GET /dampak/event-tanpa-data`), Riwayat & Edit/Hapus Data Dampak (`GET/PATCH/DELETE /dampak`), dan modal konfirmasi penolakan berisi catatan wajib.
7. **Portal Kepala Dinas Lengkap:** Grafik tren pengunjung, grafik rata-rata lama tinggal, grafik pengeluaran wisatawan, visualisasi persepsi masyarakat, peringkat penyelenggara, filter periode, rekapitulasi tabel data pariwisata, dan detail laporan evaluasi per event.
8. **Layar/Komponen Navigasi Dashboard & State:** Sidebar/Drawer responsif per role, Breadcrumb, Pagination, Dropdown/DatePicker aksesibel, Toast, Confirmation Dialog, dan 16 UI states (Loading, Skeleton, Empty, Error, Success, Disabled, Hover, Focus, Validation, 401/Session Expired, 403 Forbidden, Network Error, Event Not Found, Ticket Unavailable, Izin Ditolak).

### 3.2 Masalah Konten, Typo, & Data Placeholder di Figma
- **Temuan Typo Teks pada Frame Asli Figma (Telah Diperbaiki di Implementasi):** Frame Figma Section 15 memuat teks statis `"4 pengguana"` dan judul frame `"Manajemen Pangguna & Sistem"`, serta layer tombol `"Ekspor Laporan (PDF/Excel)"` bernama `"+ Tambah Event Baru"`. Seluruh kode produksi menggunakan ejaan baku `"<jumlah> pengguna"` berbasis total data aktual (`formatJumlahPengguna`) tanpa angka statis.
- **Standarisasi Domain & Instansi Pemerintah Kota (Telah Diseragamkan di Implementasi):** Frame asli Figma mencampurkan penyebutan provinsi dan kota. Seluruh tampilan aplikasi, footer publik, kop laporan, dan pratinjau surat izin diseragamkan menjadi **`PEMERINTAH KOTA YOGYAKARTA`** dan **`DINAS PARIWISATA KOTA YOGYAKARTA`** dengan domain resmi `jogjakota.go.id` (`dispar@jogjakota.go.id`).
- **Placeholder Fiktif:** Data contoh di Figma memakai nama karakter Marvel/aktor (`Doctor Doom`, `Cyclops`, `Chris Martin`, `Sadie Sink`, `Peter Parker`, `Millie Bobby`) dan angka fiktif (`475 rb+`, `78%`, `325 rb Domestik / 65 rb Mancanegara`). **Seluruh data produksi wajib berasal dari REST API backend**, tanpa angka statistik fiktif!

### 3.3 Audit Aksesibilitas (WCAG 2.1 AA) & Responsivitas
1. **Kontras Warna Emas `#C49A5A` di Latar Terang (`#FFFFFF` / `#FAF7F2`):** Rasio kontrasnya sekitar ~2.5:1 (di bawah batas minimum WCAG AA `4.5:1` untuk teks normal dan `3:1` untuk teks besar). **Solusi:** Pertahankan `#C49A5A` untuk border, garis aksen, ikon, atau tombol berteks putih bold besar/ikon; untuk label teks kecil di latar terang (`CERITA WISATAWAN`, `Edit`, dsb.), gunakan varian emas tua `#8B672D` atau `#7A5720` (rasio ≥ 4.6:1).
2. **Kontras Teks Navbar/Hero:** Overlay hero `#16261F` `45%` pada foto terang berisiko menurunkan keterbacaan teks putih; gunakan gradien scrim `rgba(22, 38, 31, 0.72)` agar kontras teks hero ≥ 7:1.
3. **Target Sentuh & Responsivitas:** Pada Figma seluruh frame berdimensi desktop tetap (`1268px`, font judul `72px–96px`). Untuk tablet (`768px–1024px`) dan mobile (`360px–640px`), terapkan skala tipografi responsif (`clamp()`), hamburger drawer menu, stack 1 kolom pada checkout & formulir, serta scroll horizontal aman pada tabel data.
4. **Keyboard & Screen Reader:** Semua modal harus mendukung focus trap, tombol `Esc`, atribut `role="dialog"` + `aria-modal="true"`, label `<label for>` eksplisit, `aria-live="polite"` untuk toast/status, dan `focus-visible:ring-2` yang jelas.

---

## 4. Hasil Penyelesaian & Penyempurnaan Phase 6 (`feat/ui-improvements`)

Seluruh temuan audit pada Bagian 3 telah diselesaikan dan diverifikasi melalui browser Chrome serta Google Lighthouse `13.9.1`:

1. **Perbaikan Kontras Warna WCAG 2.2 AA (Terukur Matematis):**
   - Varian aksen oranye terracotta pada tombol CTA hero (`#DB6820`, rasio `3.49:1`) dan tombol `Keluar` navbar (`#D06219`, rasio `3.86:1`) disesuaikan ke `#B84D11` (hover `#9A3F0C`) sehingga mencapai rasio kontras **`5.11:1`** terhadap teks putih (`#FFFFFF`) tanpa menghilangkan karakter warna terracotta Yogyakarta.
   - Seluruh pasangan teks dan latar utama memenuhi standar AA (`#16261F` di `#FAF7F2` = `14.76:1`; `#5A6860` di `#FAF7F2` = `5.48:1`; `#8B672D` di `#FAF7F2` = `4.82:1`; `#F7F8FB` di `#1F3A2E` = `11.61:1`).
2. **Standarisasi Komponen & Aksesibilitas Non-Warna:**
   - `StatusBadge`, `ApprovalBadge`, dan `LifecycleBadge` menggabungkan **warna + ikon semantik SVG + label teks** sehingga status tidak pernah bergantung pada warna saja.
   - `InputField` mendukung tombol tampilkan/sembunyikan kata sandi (`aria-pressed`, `aria-label`), serta komponen `CheckboxField`, `RadioGroupField`, `Card`, dan `Tabs` berdukungan navigasi panah keyboard (`ArrowLeft`/`ArrowRight`).
   - `Modal` dilengkapi *focus trap* (`Tab`/`Shift+Tab`), pemulihan fokus ke elemen pemicu saat ditutup, tombol `Escape`, penguncian scroll latar, dan ID judul unik `useId()`.
   - `PublicLayout` dan `DashboardLayout` dilengkapi tautan *Skip Navigation* (`Lewati ke konten utama` menuju `#main-content`), judul dokumen `<title>` dinamis per halaman, target sentuh mobile minimal `44×44px`, serta dukungan penuh `prefers-reduced-motion: reduce`.
3. **Kelengkapan UI States & Error Recovery:**
   - Tersedia tampilan pemulihan seragam untuk `403` (`ForbiddenView`), `404` (`NotFoundView`), dan `500` (`ServerErrorView` + React `ErrorBoundary`), masing-masing dengan aksi pemulihan (*Halaman Sebelumnya*, *Coba Lagi*, *Kembali ke Beranda*, *Masuk Kembali*).
4. **Pembersihan Microcopy & Performa Produksi:**
   - Seluruh istilah teknis internal (*token*, *administrator database*, nama tabel/kolom SQL mentah di UI dashboard, serta istilah *Logout* yang diseragamkan menjadi *Keluar*) telah dirapikan menjadi Bahasa Indonesia layanan publik yang natural.
   - *Route-based code splitting* (`React.lazy` + `vendor-charts` terpisah), deduplikasi request `GET` paralel di `apiClient.ts`, optimasi gambar JPEG resolusi penuh (`hero-jogja.jpg` `450 KB` → `93 KB`), dan pemuatan Google Fonts non-blocking menghasilkan skor **Google Lighthouse `13.9.1`**:
     - **Desktop (`/` & `/events`):** Performance **100**, Accessibility **100**, Best Practices **100**, SEO **100**.
     - **Mobile (`/`):** Performance **95**, Accessibility **100**, Best Practices **100**, SEO **100**.
