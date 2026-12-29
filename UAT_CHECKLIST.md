# Panduan & Daftar Periksa User Acceptance Testing (`UAT_CHECKLIST.md`)

Dokumen ini berisi panduan akun pengujian lokal, alur akses portal, catatan kondisi data aktual database, serta daftar skenario pengujian manual (**User Acceptance Testing / UAT**) aplikasi **EventJogja — Sistem Manajemen Event Pariwisata dan Evaluasi Dampak Pariwisata** untuk keempat peran pengguna.

Keterangan pengisian: beri tanda `[x]` bila lulus sesuai ekspektasi, atau `[!]` bila ditemukan ketidaksesuaian lalu catat pada tabel temuan di bagian akhir dokumen.

---

## 1. Lingkungan & URL Akses Lokal

| Komponen | URL / Konfigurasi | Keterangan |
|---|---|---|
| **Beranda Publik (Frontend)** | `http://localhost:5173/` | Halaman utama EventJogja |
| **Eksplorasi & Kalender Event** | `http://localhost:5173/events` | Daftar event publik & tampilan kalender |
| **Halaman Login (4 Role)** | `http://localhost:5173/login` | Mendukung tab `Wisatawan`, `Penyelenggara Event`, `Dinas Pariwisata` (`Staf Dinas` & `Kepala Dinas`) |
| **Halaman Registrasi** | `http://localhost:5173/register` | Pendaftaran mandiri `Wisatawan` & `Penyelenggara Event` |
| **Backend REST API** | `http://localhost:3000/api` | Cek status: `http://localhost:3000/api/health` |
| **Database Lokal** | `127.0.0.1:3306` (`event_wisata_app`) | MariaDB/MySQL — 6 tabel resmi sesuai `PROTECTED.md` |

---

## 2. Daftar Akun Pengujian Lokal & Cara Mengakses Setiap Role

Seluruh akun pengujian bawaan menggunakan kata sandi yang sama: **`password123`**.

> **Penting (`BUG-003` — Validasi Portal Role):**
> Setiap akun **wajib** masuk melalui tab/subtab portal yang sesuai dengan perannya di database. Jika tab yang dipilih tidak sesuai, sistem akan menolak login dengan **HTTP `403 ROLE_MISMATCH`** (*"Portal Tidak Sesuai"*).
> Sebelum berganti akun ke peran lain pada browser yang sama, klik tombol **`Keluar`** di navbar atas atau bagian bawah sidebar terlebih dahulu.

| Peran Pengguna | Email Akun Uji | Kata Sandi | Langkah Memilih Portal di `/login` | Halaman Tujuan Setelah Login |
|---|---|---|---|---|
| **1. Wisatawan** | `andi@mail.id`<br>*(alternatif: `dewi@mail.id`, `lia@mail.id`)* | `password123` | Buka `http://localhost:5173/login` → Pastikan pill **`Wisatawan`** aktif | `/events` |
| **2. Penyelenggara Event** | `panitia@artjog.id`<br>*(alternatif: `layang@komunitas.id`, `sekaten@kraton.id`)* | `password123` | Buka `http://localhost:5173/login?tab=portal` (atau klik pill **`Penyelenggara Event`**) | `/penyelenggara` |
| **3. Staf Dinas Pariwisata** | `rani@dinpar.id`<br>*(alternatif: `bima@dinpar.id`)* | `password123` | Buka `http://localhost:5173/login?tab=dinas` (atau klik pill **`Dinas Pariwisata`**) → Pastikan subtab **`Staf Dinas`** aktif | `/staf` |
| **4. Kepala Dinas Pariwisata** | `hartono@dinpar.id` | `password123` | Buka `http://localhost:5173/login?tab=dinas` (atau klik pill **`Dinas Pariwisata`**) → Klik subtab **`Kepala Dinas`** | `/kepala-dinas` |

---

## 3. Catatan Kondisi Data Awal Database (Penting Sebelum Menguji Pemesanan Tiket)

Database `event_wisata_app` mempertahankan 5 data event contoh asli dari `docs/erd/02_data.sql` tanpa perubahan rekayasa tanggal:

1. **ARTJOG 2026** (`2026-06-01` s/d `2026-09-01`, milik `panitia@artjog.id`) — Izin `disetujui`, Kerja Sama `disetujui` (kuota 2.000), sudah memiliki data dampak.
2. **Festival Layang-Layang** (`2026-07-12` s/d `2026-07-14`, milik `layang@komunitas.id`) — Izin `disetujui`, Kerja Sama `disetujui` (kuota 500), sudah memiliki data dampak.
3. **Sekaten 2026** (`2026-08-20` s/d `2026-09-05`, milik `sekaten@kraton.id`) — Izin `disetujui`, Kerja Sama `ditolak`, sudah memiliki data dampak.
4. **Jogja Heritage Walk** (`2026-10-10` s/d `2026-10-11`, milik `layang@komunitas.id`) — Izin `disetujui` (riwayat pengajuan ulang), Kerja Sama `diajukan`, sudah memiliki data dampak.
5. **Pasar Kangen Jogja** (`2026-12-18` s/d `2026-12-20`, milik `sekaten@kraton.id`) — Izin masih **`diajukan`** (belum tampil di publik) & **belum memiliki data evaluasi dampak** (siap diuji di menu Staf Dinas).

**Cara Menguji Pemesanan E-Ticket Aktif:**
Karena kelima event awal bertanggal Juni–Desember 2026 (sudah lewat dari tanggal pelaksanaan), sistem secara benar menonaktifkan tombol pemesanan pada event yang telah selesai. Untuk menguji **pemesanan tiket aktif hingga terbit E-Ticket**, jalankan **Bagian A (Siklus Hidup Event Baru Tahun 2027)** atau buat 1 event baru bertanggal **2027** sebagai Penyelenggara, setujui izin & kerja sama tiketnya sebagai Staf Dinas, lalu pesan tiketnya sebagai Wisatawan.

> **Catatan Rate Limiter Keamanan:** Endpoint `/api/auth/login` dan `/api/auth/register` dibatasi maksimal **25 percobaan per 15 menit per IP** untuk mencegah *brute-force*. Apabila Anda menguji lebih dari 25 percobaan login berturut-turut dalam 15 menit, restart proses backend untuk mengosongkan penghitung memori.

---

## Bagian A — Pengujian Autentikasi, Registrasi, & Validasi Role (`BUG-003`)

### A.1 Matriks 16 Kombinasi Login Role × Portal
- [ ] **Akun Wisatawan (`andi@mail.id`):**
  - [ ] Tab `Wisatawan` → **Berhasil** masuk & diarahkan ke `/events`.
  - [ ] Tab `Penyelenggara Event` → **Ditolak** (`Portal Tidak Sesuai`, tanpa redirect/token).
  - [ ] Tab `Dinas Pariwisata` → Subtab `Staf Dinas` → **Ditolak** (`Portal Tidak Sesuai`).
  - [ ] Tab `Dinas Pariwisata` → Subtab `Kepala Dinas` → **Ditolak** (`Portal Tidak Sesuai`).
- [ ] **Akun Penyelenggara (`panitia@artjog.id`):**
  - [ ] Tab `Wisatawan` → **Ditolak** (`Portal Tidak Sesuai`).
  - [ ] Tab `Penyelenggara Event` → **Berhasil** masuk & diarahkan ke `/penyelenggara`.
  - [ ] Tab `Dinas Pariwisata` → Subtab `Staf Dinas` → **Ditolak** (`Portal Tidak Sesuai`).
  - [ ] Tab `Dinas Pariwisata` → Subtab `Kepala Dinas` → **Ditolak** (`Portal Tidak Sesuai`).
- [ ] **Akun Staf Dinas (`rani@dinpar.id`):**
  - [ ] Tab `Wisatawan` → **Ditolak** (`Portal Tidak Sesuai`).
  - [ ] Tab `Penyelenggara Event` → **Ditolak** (`Portal Tidak Sesuai`).
  - [ ] Tab `Dinas Pariwisata` → Subtab `Staf Dinas` → **Berhasil** masuk & diarahkan ke `/staf`.
  - [ ] Tab `Dinas Pariwisata` → Subtab `Kepala Dinas` → **Ditolak** (`Portal Tidak Sesuai`).
- [ ] **Akun Kepala Dinas (`hartono@dinpar.id`):**
  - [ ] Tab `Wisatawan` → **Ditolak** (`Portal Tidak Sesuai`).
  - [ ] Tab `Penyelenggara Event` → **Ditolak** (`Portal Tidak Sesuai`).
  - [ ] Tab `Dinas Pariwisata` → Subtab `Staf Dinas` → **Ditolak** (`Portal Tidak Sesuai`).
  - [ ] Tab `Dinas Pariwisata` → Subtab `Kepala Dinas` → **Berhasil** masuk & diarahkan ke `/kepala-dinas`.

### A.2 Perilaku UI Login & Skenario Negatif
- [ ] Saat `ROLE_MISMATCH` terjadi: muncul kotak peringatan merah `Portal Tidak Sesuai`, **email tetap tersimpan**, **kolom kata sandi otomatis dikosongkan**, tidak ada toast hijau, dan tidak ada token di `localStorage`.
- [ ] Berpindah tab utama atau subtab (`Staf Dinas` ↔ `Kepala Dinas`) otomatis menghapus pesan error sebelumnya dan mengosongkan kata sandi.
- [ ] Memasukkan kata sandi salah pada tab mana pun menampilkan pesan generik `"Email atau kata sandi salah"` (`401`) tanpa membocorkan role pemilik email.
- [ ] Tombol ikon mata pada kolom kata sandi dapat menampilkan/menyembunyikan teks sandi.

### A.3 Registrasi Mandiri (`/register`)
- [ ] Buka `/register` → Pilih **Wisatawan**, isi nama, email unik baru, dan kata sandi ≥ 8 karakter → Akun berhasil dibuat (`201`) dan otomatis masuk ke `/events`.
- [ ] Keluar, lalu buka `/login?tab=portal` → Klik tab **Daftar Akun** (`/register?peran=penyelenggara`) → Pilihan peran otomatis terpilih **Penyelenggara Event** → Daftar dengan email unik baru → Berhasil masuk ke `/penyelenggara`.
- [ ] Uji validasi form registrasi: kata sandi < 8 karakter ditolak dengan pesan error Bahasa Indonesia; email yang sudah terdaftar (`andi@mail.id`) ditolak dengan pesan duplikasi (`409`).
- [ ] Pastikan pilihan peran registrasi **tidak** mengizinkan pendaftaran mandiri sebagai `Staf Dinas` atau `Kepala Dinas`.

---

## Bagian B — Skenario UAT Role Penyelenggara Event (`/penyelenggara`)

Login menggunakan `panitia@artjog.id` (atau `sekaten@kraton.id`) melalui tab **Penyelenggara Event**.

### B.1 Dashboard & Navigasi Penyelenggara
- [ ] Dashboard `/penyelenggara` menampilkan KPI aktual milik penyelenggara yang login (Total Event, Event Mendatang, Event Selesai, Pengajuan Izin beserta rincian Disetujui/Menunggu/Ditolak, Tiket Dipesan, dan Nilai Pemesanan Bruto dengan keterangan transparan).
- [ ] Grafik pemesanan per event, daftar event terbaru, aktivitas pengajuan terbaru, dan tombol pintas **Tambah Event** berfungsi.
- [ ] Sidebar penyelenggara mendukung *collapse/expand* di desktop, menu *drawer* di layar mobile, indikator menu aktif, serta *breadcrumb* di setiap halaman.

### B.2 Manajemen Event (CRUD Event)
- [ ] Buka **Event Saya** (`/penyelenggara/event`) → Seluruh event milik penyelenggara tampil (termasuk yang masih draft/diajukan/ditolak), lengkap dengan pencarian, filter status izin & tanggal, dan pengurutan.
- [ ] Buka **Tambah Event** (`/penyelenggara/event/baru`):
  - [ ] Uji validasi gagal: kirim form kosong, isi harga negatif, atau isi `tanggal_selesai` mendahului `tanggal_mulai` → muncul pesan error spesifik di bawah field terkait.
  - [ ] Buat event baru bertanggal mendatang, misal:
    - Nama Event: `Jogja Cultural Night 2027`
    - Lokasi: `Taman Budaya Yogyakarta`
    - Tanggal Mulai: `2027-02-12` · Tanggal Selesai: `2027-02-14`
    - Harga Tiket: `35000`
    - Deskripsi: `Pertunjukan seni budaya malam Yogyakarta.`
  - [ ] Simpan → Muncul notifikasi berhasil dan event baru berstatus **Draft / Belum Diajukan**.
  - [ ] Verifikasi di jendela penyamaran (atau tanpa login) bahwa event yang belum disetujui izinnya **belum muncul** di halaman publik `/events`.
- [ ] Buka **Edit Event** pada event tersebut → Ubah deskripsi atau harga tiket → Simpan → Perubahan tersimpan di database.
- [ ] Uji **Hapus Event**:
  - [ ] Coba hapus event lama yang sudah memiliki izin/tiket (`ARTJOG 2026`) → Muncul dialog konfirmasi dengan nama event, lalu sistem menolak penghapusan (`HTTP 409`) dengan penjelasan bahwa event masih memiliki data terkait (tanpa penghapusan paksa).
  - [ ] *(Opsional)* Buat 1 event draft uji tambahan tanpa izin/tiket lalu hapus → Berhasil terhapus (`204`).

### B.3 Pengajuan Izin & Kerja Sama Tiket
- [ ] Buka **Pengajuan Izin** (`/penyelenggara/izin`) → Pilih `Jogja Cultural Night 2027` → Kirim pengajuan izin → Status tercatat **`Diajukan`** (badge kuning/oranye).
- [ ] Pastikan event yang status izinnya sedang `Diajukan` atau sudah `Disetujui` tidak dapat diajukan ganda dari dropdown.
- [ ] Klik **Detail** pada salah satu riwayat pengajuan izin untuk melihat waktu pengajuan, pemroses, dan catatan verifikasi/penolakan (mis. riwayat penolakan awal `Jogja Heritage Walk` pada akun `layang@komunitas.id`).
- [ ] Buka **Kerja Sama Tiket** (`/penyelenggara/kerja-sama`):
  - [ ] Uji validasi kuota `0` atau negatif → Ditolak.
  - [ ] Pilih `Jogja Cultural Night 2027`, isi jumlah tiket `200`, keterangan `Kuota tiket gelombang utama` → Kirim → Status tercatat **`Diajukan`**.

### B.4 Monitoring Data Pemesan Tiket
- [ ] Buka **Data Pemesan** (`/penyelenggara/pemesan`) → Menampilkan daftar pemesan hanya untuk event milik penyelenggara yang login (kode tiket, nama & email pemesan, nama event, jumlah, harga satuan, total harga, tanggal pesan) tanpa menampilkan klaim status pembayaran palsu.
- [ ] Uji filter per event, pencarian nama/kode tiket, pengurutan, serta klik tombol **Detail** pemesanan.

---

## Bagian C — Skenario UAT Role Staf Dinas Pariwisata (`/staf`)

Keluar dari akun penyelenggara, lalu login sebagai **`rani@dinpar.id`** pada tab **Dinas Pariwisata** → subtab **`Staf Dinas`**.

### C.1 Dashboard Operasional Staf
- [ ] Dashboard `/staf` menampilkan KPI aktual seluruh data (Total Event Terdaftar, Total Pengajuan Izin, Menunggu Verifikasi, Disetujui, Ditolak, Pengajuan Kerja Sama, Event Dievaluasi, Event Belum Dievaluasi).
- [ ] Grafik distribusi pengajuan, daftar pengajuan terbaru yang menunggu tindakan, daftar event belum dievaluasi, serta tombol pintas ke verifikasi izin & input dampak berfungsi.

### C.2 Manajemen Perizinan Event (`/staf/izin`)
- [ ] Daftar pengajuan menampilkan pengajuan berstatus `Diajukan` (termasuk `Pasar Kangen Jogja` dan `Jogja Cultural Night 2027` yang baru diajukan).
- [ ] Uji filter status (`Diajukan`, `Disetujui`, `Ditolak`), filter rentang tanggal, pencarian, dan tombol **Detail**.
- [ ] Uji **Penolakan Izin Tanpa Alasan**: klik **Tolak** pada salah satu pengajuan aktif → coba kirim dengan alasan kosong → sistem menolak dan mewajibkan pengisian alasan penolakan. *(Batalkan bila ingin menyetujui event uji utama, atau tolak lalu uji pengajuan ulang dari akun penyelenggara).*
- [ ] Uji **Persetujuan Izin**: klik **Setujui** pada `Jogja Cultural Night 2027` → isi catatan persetujuan opsional (mis. `"Dokumen dan jadwal telah diverifikasi"`) → konfirmasi → status berubah langsung menjadi **`Disetujui`** (badge hijau) dan tombol verifikasi tidak muncul lagi untuk pengajuan tersebut.

### C.3 Verifikasi Kerja Sama Tiket (`/staf/kerja-sama`)
- [ ] Cari pengajuan kerja sama tiket `Jogja Cultural Night 2027` (kuota `200`) → buka **Detail** → klik **Setujui** → konfirmasi → status berubah menjadi **`Disetujui`**.

### C.4 Monitoring Seluruh Event (`/staf/events`)
- [ ] Pastikan staf tetap dapat melihat seluruh event lintas penyelenggara (termasuk event yang belum memiliki izin seperti `Pasar Kangen Jogja` jika belum disetujui).
- [ ] Uji filter status waktu (`Mendatang`, `Berlangsung`, `Selesai`), filter status izin, filter status evaluasi dampak, serta modal detail event.

### C.5 Event Belum Dievaluasi & CRUD Data Dampak Pariwisata
- [ ] Buka **Event Belum Dievaluasi** (`/staf/belum-dievaluasi`) → Menampilkan event yang belum memiliki catatan dampak (mis. `Pasar Kangen Jogja` dengan prioritas event selesai di urutan atas).
- [ ] Klik **Input Data Dampak** pada `Pasar Kangen Jogja`:
  - [ ] Uji validasi: nilai negatif atau persepsi masyarakat `> 100` ditolak.
  - [ ] Isi data valid (mis. Tanggal Catat hari ini, Jumlah Pengunjung `4500`, Rata-rata Lama Tinggal `2.4` hari, Rata-rata Pengeluaran `750000` — pastikan pratinjau format Rupiah tampil, Persepsi Masyarakat `89.5`%, Sumber Data `Survei lapangan Dinas Pariwisata`) → Simpan.
  - [ ] Pastikan `Pasar Kangen Jogja` otomatis hilang dari daftar **Event Belum Dievaluasi** dan muncul di **Data Dampak Pariwisata** (`/staf/dampak`).
- [ ] Pada `/staf/dampak`, klik **Detail** untuk melihat ringkasan indikator & pencatat, klik **Edit** untuk memperbarui angka pengunjung, dan uji dialog konfirmasi **Hapus** (menampilkan nama event & tanggal pencatatan).

### C.6 Laporan Staf (`/staf/laporan`)
- [ ] Uji filter rentang periode dan event, perpindahan 4 tab rekapitulasi, tombol **Ekspor CSV** (berkas `.csv` terunduh rapi), dan tombol **Cetak Laporan** (`window.print()`).

---

## Bagian D — Skenario UAT Role Wisatawan (`/`, `/events`, `/tiket-saya`)

Keluar dari akun staf, lalu login sebagai **`andi@mail.id`** pada tab **`Wisatawan`**.

### D.1 Homepage & Eksplorasi Event
- [ ] Buka Beranda (`/`) → Pastikan seluruh tombol (`Jelajahi Event`, dll.) memiliki teks yang jelas terbaca sebelum maupun saat *hover*, dan event publik dimuat dari API aktual tanpa testimoni/angka fiktif.
- [ ] Ketik kata kunci pada kotak pencarian Hero → tekan Cari → diarahkan ke `/events` dengan hasil terfilter.
- [ ] Pada `/events`, uji:
  - [ ] Pencarian nama/lokasi (mis. `Taman Budaya` atau `Museum`).
  - [ ] Filter lokasi, rentang tanggal, harga (`Gratis` / `Berbayar`), status waktu (`Mendatang`), dan ketersediaan tiket (`Bisa Dipesan`) → `Jogja Cultural Night 2027` muncul sebagai siap dipesan.
  - [ ] Kata kunci acak yang tidak cocok menampilkan **Empty State** informatif beserta tombol reset filter.
- [ ] Pindah ke tampilan **Kalender Event** di `/events` → Navigasikan bulan/tahun ke **Februari 2027** (atau Juni–Oktober 2026) → Klik tanggal bertanda event → Daftar event pada tanggal tersebut muncul (termasuk event multi-hari) dan dapat diklik menuju Detail Event.

### D.2 Detail Event, Pemesanan Tiket, & E-Ticket
- [ ] Buka detail event yang sudah selesai (`/events/1` — `ARTJOG 2026`) → Pastikan tombol pemesanan **nonaktif** dengan keterangan bahwa event telah selesai.
- [ ] Buka detail `Jogja Cultural Night 2027` (yang izin & kerja sama tiketnya telah disetujui di Bagian C):
  - [ ] Informasi penyelenggara, jadwal, lokasi, harga tiket (`Rp 35.000`), sisa kuota (`200`), dan tombol **Bagikan Event** berfungsi.
  - [ ] Uji pilih jumlah tiket (stepper `+`/`-`, batas 1–20 dan tidak melebihi sisa kuota), periksa perhitungan ringkasan total harga (`2 × Rp 35.000 = Rp 70.000`).
  - [ ] Klik **Pesan Tiket** & konfirmasi pemesanan → Pesanan berhasil dibuat tanpa menampilkan klaim palsu "Pembayaran Terverifikasi", lalu menampilkan halaman/detail **E-Ticket**.
- [ ] Pada halaman **E-Ticket** (`/tiket-saya/:id`):
  - [ ] Terdapat kode tiket unik server (`TKT-...`), nama event, nama & email pemesan, jadwal & lokasi, jumlah tiket, harga satuan, total harga, serta waktu pemesanan.
  - [ ] Uji tombol **Unduh Bukti (.txt)** dan **Cetak E-Ticket**.
- [ ] Buka **Tiket Saya** (`/tiket-saya`) → Tiket baru muncul pada kelompok **Event Mendatang**, sedangkan riwayat tiket tahun 2026 muncul pada kelompok **Event Selesai**.

---

## Bagian E — Skenario UAT Role Kepala Dinas Pariwisata (`/kepala-dinas`)

Keluar dari akun wisatawan, lalu login sebagai **`hartono@dinpar.id`** pada tab **Dinas Pariwisata** → subtab **`Kepala Dinas`**.

### E.1 Dashboard Eksekutif & Analitik Dampak (Read-Only)
- [ ] Dashboard Eksekutif (`/kepala-dinas`) menampilkan 10 KPI aktual berdasarkan database (Total Event, Total Penyelenggara, Total Pengunjung Evaluasi, Total Tiket Dipesan, Nilai Pemesanan Bruto, Rata-rata Lama Tinggal, Rata-rata Pengeluaran, Rata-rata Persepsi Masyarakat, Event Dievaluasi, dan Event Belum Dievaluasi).
- [ ] Catatan metodologi perhitungan KPI tampil jelas (membedakan jumlah tiket vs pengunjung aktual evaluasi, nilai pesanan bruto vs pembayaran terverifikasi, serta agregasi snapshot terbaru anti *double-counting*).
- [ ] Uji filter rentang periode pada dashboard eksekutif → KPI dan grafik memperbarui data sesuai periode.
- [ ] Periksa keterbacaan visualisasi grafik Recharts (judul, satuan Rupiah/orang/hari/%, tooltip saat kursor diarahkan, legend, dan tampilan responsif):
  - [ ] Bar Chart (pengunjung per event, tiket dipesan per event, pengeluaran rata-rata).
  - [ ] Line Chart (tren dampak pariwisata & tren pemesanan tiket).
  - [ ] Donut Chart (distribusi status izin, kerja sama tiket, cakupan evaluasi).
- [ ] Buka **Analisis Dampak Pariwisata** (`/kepala-dinas/dampak`) dan **Peringkat Penyelenggara** (`/kepala-dinas/peringkat`) → Tabel peringkat event terlaris, pengunjung tertinggi, lama tinggal di atas rata-rata, serta peringkat penyelenggara tampil akurat.
- [ ] Buka **Laporan dan Rekapitulasi** (`/kepala-dinas/rekap`) → Filter, cetak laporan, dan ekspor CSV berfungsi.

### E.2 Verifikasi Pembatasan Hak Akses Read-Only Kepala Dinas
- [ ] Buka **Statistik / Monitoring Event** (`/kepala-dinas/event`), **Monitoring Perizinan** (`/kepala-dinas/perizinan`), dan **Monitoring Kerja Sama Tiket** (`/kepala-dinas/kerja-sama`).
- [ ] Pastikan Kepala Dinas hanya dapat melihat daftar & detail, serta **tidak memiliki tombol** Setujui, Tolak, Tambah Data Dampak, Edit Data Dampak, maupun Hapus Data Dampak.

---

## Bagian F — Pengujian Keamanan, RBAC, Profil, & Responsivitas

- [ ] **Profil Pengguna (`/profil`):** Ubah nama tampilan akun yang sedang login → Simpan → Nama di header/sidebar langsung diperbarui. Uji ubah kata sandi dengan kata sandi lama yang salah → Ditolak (`400`).
- [ ] **Proteksi Rute Tanpa Login:** Klik `Keluar`, lalu akses langsung `http://localhost:5173/staf` atau `http://localhost:5173/penyelenggara` → Otomatis diarahkan ke halaman `/login`.
- [ ] **Proteksi Lintas Peran (`403 Forbidden`):** Saat login sebagai `Wisatawan` (`andi@mail.id`), ketik URL `http://localhost:5173/kepala-dinas` atau `http://localhost:5173/staf` → Menampilkan halaman **403 Akses Ditolak** beserta tombol kembali ke portal peran pengguna.
- [ ] **Proteksi Kepemilikan Tiket (Anti-IDOR):** Saat login sebagai `dewi@mail.id`, coba buka URL `/tiket-saya/1` (milik `andi@mail.id`) → Ditolak dengan pesan akses tidak diizinkan (`403`).
- [ ] **Halaman Tidak Ditemukan (`404`):** Buka `http://localhost:5173/halaman-tidak-ada` atau `/events/99999` → Menampilkan tampilan 404 dengan tombol navigasi kembali ke beranda/eksplorasi.
- [ ] **Responsivitas Layar:** Kecilkan lebar jendela browser (atau gunakan DevTools Device Toolbar pada `375px` Mobile & `768px` Tablet) → Navbar/Sidebar berubah menjadi menu mobile yang dapat dibuka-tutup, tabel dapat digeser horizontal di dalam kontainer, dan halaman bebas *horizontal overflow*.

---

## Bagian G — Daftar Fitur yang Belum Berfungsi / Ditunda (Batasan Skema ERD & Backlog)

Sesuai aturan `PROTECTED.md` (larangan mengubah skema 6 tabel resmi tanpa persetujuan migrasi) dan ruang lingkup proyek, fitur berikut **belum diaktifkan** dan tercatat sebagai *pending/backlog*:

1. **Fitur yang Menunggu Persetujuan Penambahan Kolom Database (`PROTECTED.md`):**
   - **Filter Kategori Event & Jam Pelaksanaan:** Tabel `event` saat ini hanya memiliki `tanggal_mulai` dan `tanggal_selesai` (`DATE`) tanpa kolom `kategori` atau `jam_mulai`.
   - **Upload File Poster Event & Upload Dokumen Lampiran Izin:** Tabel `event` dan `izin_event` belum memiliki kolom path berkas; UI menggunakan ilustrasi tematik Yogyakarta yang konsisten tanpa form upload palsu.
   - **Catatan Alasan Penolakan pada Kerja Sama Tiket:** Tabel `kerja_sama_tiket` belum memiliki kolom `catatan` (berbeda dengan `izin_event` yang sudah memiliki kolom `catatan`).
2. **Fitur Pengembangan Lanjutan (Backlog Tahap Berikutnya):**
   - **Payment Gateway & Verifikasi Pembayaran Otomatis:** Belum terhubung ke Midtrans/Xendit; aplikasi tidak menampilkan klaim palsu "Lunas" untuk tiket berbayar dan secara jujur menandai nilai transaksi sebagai *nilai pemesanan bruto*.
   - **QR Code E-Ticket, Check-in Scanner, Pembatalan/Refund Tiket.**
   - **Lupa Kata Sandi (Reset via Email) & Notifikasi Email/Realtime.**
   - **Ekspor Berkas Native `.pdf` / `.xlsx` Server-Side:** Saat ini pelaporan mendukung **Ekspor CSV (`.csv` UTF-8 BOM, dapat dibuka langsung di Microsoft Excel)** serta **Cetak / Simpan sebagai PDF** melalui dialog cetak browser (`window.print()`).
   - **Fitur Sosial Tambahan:** Favorit event, rating & ulasan wisatawan, dan embed peta interaktif.

---

## Bagian H — Lembar Catatan Temuan UAT

| No | Peran & Halaman | Langkah Pengujian | Hasil Aktual | Ekspektasi | Prioritas (`High`/`Med`/`Low`) |
|---|---|---|---|---|---|
| 1 | | | | | |
| 2 | | | | | |
| 3 | | | | | |
