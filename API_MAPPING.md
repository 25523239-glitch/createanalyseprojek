# Pemetaan REST API & Kontrak Integrasi (`API_MAPPING.md`)

Dokumen ini memetakan seluruh endpoint REST API yang tersedia di `backend/src/routes/`, kontrak validasi & otorisasi, serta keterkaitannya dengan kebutuhan frontend EventJogja (4 role + publik).

**Base URL:** `http://localhost:3000/api`  
**Format Sukses:** `{ "data": <object|array>, "meta"?: { "limit": number, "offset": number, "jumlah": number } }`  
**Format Error:** `{ "error": { "kode": string, "pesan": string, "detail"?: [{ "bagian": string, "field": string|null, "pesan": string }] } }`  
**Autentikasi:** Header `Authorization: Bearer <jwt_token>` (masa berlaku default `8h`).

---

## 1. Inventarisasi Endpoint Backend Saat Ini (25 Endpoint)

### 1.1 Sistem & Autentikasi (`routes/index.js`, `routes/auth.js`)
| Metode | Path | Akses | Request Body / Query | Response & Status | Catatan / Gap |
|---|---|---|---|---|---|
| `GET` | `/api/health` | Publik | — | `200` `{ data: { status: "ok" } }` | Siap |
| `POST` | `/api/auth/register` | Publik | `{ nama (1..100), email (max 100, lowercase), kata_sandi (8..72), peran?: "wisatawan"\|"penyelenggara" }` | `201` `{ data: { pengguna, token } }`, `400`, `409` (email duplikat) | `staf`/`kepala` ditolak (`400`) |
| `POST` | `/api/auth/login` | Publik | `{ email, kata_sandi (1..72), peran: "wisatawan"\|"penyelenggara"\|"staf"\|"kepala" }` (`peran` = portal yang dipilih, **wajib**) | `200` `{ data: { pengguna, token } }`, `400` (`peran` kosong/tidak valid), `401 LOGIN_GAGAL` (email/sandi salah, pesan generik), `403 ROLE_MISMATCH` (kredensial valid tetapi portal tidak sesuai peran akun di database) | Token dibuat hanya setelah kredensial **dan** peran cocok. Peran JWT selalu dari database. |
| `GET` | `/api/auth/me` | Login (semua peran) | — | `200` `{ data: { id_pengguna, nama, email, peran } }`, `401` | Belum ada `PATCH /api/auth/me` untuk edit profil |

### 1.2 Manajemen Event (`routes/events.js`)
| Metode | Path | Akses | Request Params / Query / Body | Response & Status | Catatan / Gap |
|---|---|---|---|---|---|
| `GET` | `/api/events` | Publik | Query: `q?`, `id_penyelenggara?`, `dari? (YYYY-MM-DD)`, `sampai?`, `limit (1..100, def 50)`, `offset (def 0)` | `200` `{ data: Event[], meta }` | **BUG:** Belum memfilter `izin disetujui` untuk publik; belum ada filter `lokasi`/`harga`/`kategori`; belum menyertakan `status_izin`, `status_kerja_sama`, `kuota`, `tiket_terjual`. |
| `GET` | `/api/events/:id` | Publik | Params: `id` (`uint`) | `200` `{ data: Event }`, `400`, `404` | **BUG:** Mengembalikan event yang belum disetujui izinnya ke publik; tidak mengembalikan status izin/kuota. |
| `POST` | `/api/events` | `penyelenggara` | `{ nama_event (1..150), deskripsi?, lokasi (1..150), tanggal_mulai, tanggal_selesai (>= mulai), harga_tiket (uint >= 0) }` | `201` `{ data: Event }`, `400`, `401`, `403` | `id_penyelenggara` dari JWT. Belum ada kolom `kategori`, `jam_pelaksanaan`, `poster_url`. |
| `PATCH` | `/api/events/:id` | `penyelenggara` (pemilik) | Partial dari schema `POST` (min 1 field) | `200` `{ data: Event }`, `400`, `401`, `403`, `404` | Cek `tanggal_selesai >= tanggal_mulai` gabungan nilai lama & baru. |
| `DELETE` | `/api/events/:id` | `penyelenggara` (pemilik) | Params: `id` | `204` (kosong), `401`, `403`, `404`, `409` | `ON DELETE RESTRICT`: ditolak `409 MASIH_DIRUJUK` jika sudah ada izin/tiket/dampak. |

### 1.3 Perizinan Event (`routes/izin.js` via `routes/persetujuan.js`)
| Metode | Path | Akses | Request Body / Query | Response & Status | Catatan / Gap |
|---|---|---|---|---|---|
| `POST` | `/api/events/:id/izin` | `penyelenggara` (pemilik) | Params: `id`, Body: `{}` | `201` `{ data: Izin }`, `403`, `404`, `409` | `409` jika event sudah punya izin berstatus `'diajukan'` atau `'disetujui'`. Pengajuan ulang boleh jika sebelumnya `'ditolak'`. |
| `GET` | `/api/izin` | `penyelenggara`, `staf`, `kepala` | Query: `status? ('diajukan'\|'disetujui'\|'ditolak')`, `id_event?`, `limit`, `offset` | `200` `{ data: Izin[], meta }` | `penyelenggara` otomatis difilter `e.id_penyelenggara = req.user.id`. |
| `GET` | `/api/izin/:id` | `penyelenggara` (pemilik), `staf`, `kepala` | Params: `id` | `200` `{ data: Izin }`, `404` | `penyelenggara` lain menerima `404` karena query menyertakan batas kepemilikan. |
| `PATCH` | `/api/izin/:id/proses` | `staf` | `{ status: "disetujui"\|"ditolak", catatan? (wajib jika ditolak) }` | `200` `{ data: Izin }`, `400`, `403`, `404`, `409` | `409` jika status bukan `'diajukan'`. `id_pemroses` dari JWT. `kepala` ditolak `403`. |

### 1.4 Kerja Sama Tiket (`routes/kerjaSama.js` via `routes/persetujuan.js`)
| Metode | Path | Akses | Request Body / Query | Response & Status | Catatan / Gap |
|---|---|---|---|---|---|
| `POST` | `/api/events/:id/kerja-sama` | `penyelenggara` (pemilik) | `{ jumlah_tiket_diajukan (>0), keterangan? }` | `201` `{ data: KerjaSama }`, `400`, `403`, `404`, `409` | `blockStatuses = ['diajukan']` (catatan: bila sudah `'disetujui'`, saat ini masih bisa mengajukan lagi — perlu dicek apakah ingin memblokir `'disetujui'` juga seperti izin). |
| `GET` | `/api/kerja-sama` | `penyelenggara`, `staf`, `kepala` | Query: `status?`, `id_event?`, `limit`, `offset` | `200` `{ data: KerjaSama[], meta }` | Penyelenggara dibatasi ke event miliknya. |
| `GET` | `/api/kerja-sama/:id` | `penyelenggara` (pemilik), `staf`, `kepala` | Params: `id` | `200` `{ data: KerjaSama }`, `404` | — |
| `PATCH` | `/api/kerja-sama/:id/proses` | `staf` | `{ status: "disetujui"\|"ditolak" }` | `200` `{ data: KerjaSama }`, `400`, `403`, `404`, `409` | **Gap:** Belum menerima catatan/alasan penolakan. |

### 1.5 Tiket & Pemesanan (`routes/tiket.js`)
| Metode | Path | Akses | Request Body / Query | Response & Status | Catatan / Gap |
|---|---|---|---|---|---|
| `POST` | `/api/tiket` | `wisatawan` | `{ id_event, jumlah (int 1..20) }` | `201` `{ data: Tiket }`, `400`, `403`, `404`, `409` | **BUG:** Belum cek `kerja_sama_tiket` disetujui & sisa kuota; belum ada idempotency key. |
| `GET` | `/api/tiket/saya` | Login (semua peran) | Query: `limit`, `offset` | `200` `{ data: Tiket[], meta }` | Mengembalikan daftar tiket milik `req.user.id` urut terbaru. |
| `GET` | `/api/tiket/:id` | Pemesan, penyelenggara event tsb, `staf`, `kepala` | Params: `id` | `200` `{ data: Tiket }`, `403`, `404` | RBAC kepemilikan sudah diterapkan. |
| `GET` | `/api/events/:id/tiket` | `penyelenggara` (pemilik), `staf`, `kepala` | Params: `id`, Query: `limit`, `offset` | `200` `{ data: PemesanTiket[], meta }`, `403`, `404` | Menampilkan `kode_tiket`, `jumlah`, `harga_satuan`, `total`, `tanggal_pesan`, `nama_pemesan`, `email_pemesan`. |

### 1.6 Data Dampak Pariwisata (`routes/dampak.js`)
| Metode | Path | Akses | Request Body / Query | Response & Status | Catatan / Gap |
|---|---|---|---|---|---|
| `GET` | `/api/dampak/event-tanpa-data` | `staf`, `kepala` | — | `200` `{ data: [{ id_event, nama_event }] }` | Mengimplementasikan Q3. |
| `GET` | `/api/dampak` | `staf`, `kepala` | Query: `id_event?`, `limit`, `offset` | `200` `{ data: Dampak[], meta }` | Join `nama_event` & `pencatat`. |
| `GET` | `/api/dampak/:id` | `staf`, `kepala` | Params: `id` | `200` `{ data: Dampak }`, `404` | — |
| `POST` | `/api/dampak` | `staf` | `{ id_event, tanggal_catat, jumlah_pengunjung (>=0), lama_tinggal_hari (0..999.99), pengeluaran_rata_rata (>=0), persepsi_warga_persen? (0..100), sumber_data? (def "input staf") }` | `201` `{ data: Dampak }`, `400`, `403` | `id_pencatat` dari JWT. `kepala` ditolak `403`. |
| `PATCH` | `/api/dampak/:id` | `staf` | Partial (kecuali `id_event`), min 1 field | `200` `{ data: Dampak }`, `400`, `403`, `404` | Tidak menimpa `sumber_data` jika tidak dikirim. |
| `DELETE` | `/api/dampak/:id` | `staf` | Params: `id` | `204`, `403`, `404` | — |

### 1.7 Dashboard & Analitik (`routes/dashboard.js`)
Seluruh endpoint `/api/dashboard/*` saat ini hanya mengizinkan `staf` dan `kepala`.
| Metode | Path | Query | Sumber SQL (`03_query.sql`) | Response Data | Gap |
|---|---|---|---|---|---|
| `GET` | `/api/dashboard/ringkasan-event` | — | Q4 | `{ id_event, nama_event, tiket_terjual, pendapatan }[]` | Belum ada filter periode/event; `pendapatan` adalah nilai pesanan tiket (bukan pendapatan terverifikasi bayar). |
| `GET` | `/api/dashboard/event-laris` | `min? (int >=1, def 5)` | Q5 | `{ id_event, nama_event, tiket_terjual }[]` | — |
| `GET` | `/api/dashboard/lama-tinggal-di-atas-rata-rata` | — | Q6 | `{ id_event, nama_event, rata_lama_tinggal }[]` | — |
| `GET` | `/api/dashboard/wisatawan-belum-memesan` | — | Q7 | `{ id_pengguna, nama, email }[]` | — |
| `GET` | `/api/dashboard/peringkat-penyelenggara` | — | Q9 | `{ id_pengguna, penyelenggara, tiket_terjual }[]` | Tidak menghitung event tanpa tiket (menggunakan `INNER JOIN`). |

---

## 2. Pemetaan Halaman Frontend → Endpoint Backend

| Halaman / Fitur Frontend | Role | Endpoint yang Digunakan | Status Kesiapan Backend |
|---|---|---|---|
| **Homepage & Sorotan Event** | Publik / Wisatawan | `GET /api/events` | Perlu perbaikan filter publik (`disetujui`) + metadata kuota/izin. |
| **Eksplorasi, Search & Filter Event** | Publik / Wisatawan | `GET /api/events?q=&dari=&sampai=&limit=&offset=` | Filter `q, dari, sampai` siap; filter `lokasi`, `harga`, `kategori` perlu penambahan di backend. |
| **Kalender Event** | Publik / Wisatawan | `GET /api/events` | Siap (tanggal mulai & selesai tersedia; jam pelaksanaan belum ada di DB). |
| **Detail Event & Info Penyelenggara** | Publik / Wisatawan | `GET /api/events/:id` | Perlu tambahan field `status_izin`, `status_kerja_sama`, `kuota_tiket`, `sisa_tiket`, serta metadata penyelenggara. |
| **Login & Registrasi** | Publik | `POST /api/auth/login`, `POST /api/auth/register`, `GET /api/auth/me` | Siap (catatan: `staf` & `kepala` hanya login, bukan registrasi publik). |
| **Pemesanan & Checkout Tiket** | `wisatawan` | `POST /api/tiket` | Perlu validasi kuota & kerja sama disetujui + pencegahan double-submit. |
| **E-Ticket & Riwayat Pemesanan** | `wisatawan` | `GET /api/tiket/saya`, `GET /api/tiket/:id` | Siap. |
| **Profil & Edit Profil** | Semua login | `GET /api/auth/me` | **Belum ada:** `PATCH /api/auth/me` (edit nama / ubah password). |
| **Dashboard Penyelenggara & Statistik** | `penyelenggara` | `GET /api/events?id_penyelenggara=...`, `GET /api/izin`, `GET /api/kerja-sama` | **Gap:** Perlu endpoint statistik agregat per event milik penyelenggara & pastikan penyelenggara dapat melihat event miliknya yang masih `draft`/`diajukan`/`ditolak`. |
| **CRUD Event Penyelenggara** | `penyelenggara` | `POST/PATCH/DELETE /api/events` | Siap. |
| **Pengajuan & Tracking Izin + Kerja Sama** | `penyelenggara` | `POST /api/events/:id/izin`, `GET /api/izin`, `POST /api/events/:id/kerja-sama`, `GET /api/kerja-sama` | Siap. |
| **Daftar Pemesan Tiket Event** | `penyelenggara` | `GET /api/events/:id/tiket` | Siap. |
| **Verifikasi Izin & Kerja Sama (Staf)** | `staf` | `GET /api/izin`, `PATCH /api/izin/:id/proses`, `GET /api/kerja-sama`, `PATCH /api/kerja-sama/:id/proses` | Siap (catatan: `kerja-sama/proses` belum mendukung catatan). |
| **Monitoring Event & Evaluasi Dampak (Staf)** | `staf` | `GET /api/events`, `GET /api/dampak/event-tanpa-data`, `GET/POST/PATCH/DELETE /api/dampak` | Siap. |
| **Dashboard Eksekutif & Analisis Dampak** | `kepala` (dan `staf`) | `GET /api/dashboard/*`, `GET /api/dampak`, `GET /api/izin`, `GET /api/kerja-sama`, `GET /api/events` | **Gap:** Perlu filter periode (`dari`/`sampai`) dan endpoint ringkasan agregat dampak + perizinan. |
| **Cerita Wisatawan / Ulasan / Ekspor / Admin** | — | **Belum tersedia** | Masuk backlog / menunggu keputusan pemilik proyek. |

---

## 3. Arsitektur API Service Layer Frontend (Rencana Phase 2)

1. **`src/lib/apiClient.ts`**:
   - Base URL diambil dari `import.meta.env.VITE_API_BASE_URL` (fallback `http://localhost:3000/api` saat dev).
   - Otomatis menyisipkan `Authorization: Bearer <token>` bila sesi aktif.
   - Normalisasi respon error (`ApiError` dengan `status`, `kode`, `pesan`, `detail[]`).
   - Penanganan global `401` (`TOKEN_TIDAK_VALID` / kedaluwarsa): bersihkan sesi dan arahkan ke halaman login dengan notifikasi *"Sesi Anda telah berakhir, silakan masuk kembali"*.
   - Penanganan `403` (`DILARANG`), `404` (`TIDAK_DITEMUKAN`), `409` (`KONFLIK`), dan *Network Error* (`Failed to fetch`).
2. **Modular Domain Services**:
   - `authService.ts` (`login`, `register`, `getMe`, `updateProfile`)
   - `eventService.ts` (`listEvents`, `getEvent`, `createEvent`, `updateEvent`, `deleteEvent`, `getEventOrders`)
   - `approvalService.ts` (`submitPermit`, `listPermits`, `processPermit`, `submitCooperation`, `listCooperations`, `processCooperation`)
   - `ticketService.ts` (`bookTicket`, `listMyTickets`, `getTicketById`)
   - `impactService.ts` (`listImpacts`, `listEventsWithoutImpact`, `createImpact`, `updateImpact`, `deleteImpact`)
   - `dashboardService.ts` (`getEventSummary`, `getTopEvents`, `getAboveAvgStay`, `getUnbookedTourists`, `getOrganizerRanking`, `getExecutiveSummary`)

---

## 4. Pembaruan & Penambahan Endpoint Aktual (Phase 1B, Phase 4, & Phase 5 — Tanpa Perubahan ERD)

Seluruh gap kritis yang tercatat di Bagian 1 telah diselesaikan secara aditif menggunakan skema 6 tabel resmi (`docs/erd/01_skema (1).sql`) tanpa migrasi destruktif:

### 4.1 Endpoint Baru & Diperkaya
| Metode | Path | Akses | Query / Parameter Tambahan | Ringkasan Kontrak & Perilaku Aktual |
|---|---|---|---|---|
| `PATCH` | `/api/auth/me` | Login (semua peran) | `{ nama?, kata_sandi_lama?, kata_sandi_baru? }` | Pembaruan profil & ubah sandi aman (memverifikasi sandi lama). |
| `GET` | `/api/events` | Publik / Login (`scope=saya\|semua`) | `q`, `lokasi`, `harga` (`gratis\|berbayar`), `status_waktu`, `bisa_dipesan`, `status_izin` (termasuk `draft`), `status_evaluasi` (`belum\|sudah`), `status_kerja_sama` (`belum\|diajukan\|disetujui\|ditolak`), `dari`, `sampai`, `sort`, `limit`, `offset` | Publik hanya menerima event `status_izin = 'disetujui'`. `scope=saya` khusus `penyelenggara` (seluruh event miliknya termasuk draft/ditolak). `scope=semua` khusus `staf` & `kepala` untuk monitoring penuh. Mengembalikan `meta.total` dan indikator `status_izin`, `status_kerja_sama`, `kuota_tiket`, `tiket_terjual`, `sisa_tiket`, `jumlah_dampak`. |
| `GET` | `/api/events/:id` | Publik / Pemilik / `staf` / `kepala` | — | Event belum disetujui mengembalikan `404` untuk publik/pihak lain, namun dapat diakses pemilik event, `staf`, dan `kepala`. |
| `POST` | `/api/tiket` | `wisatawan` | Header opsional `Idempotency-Key` + `{ id_event, jumlah (1..20) }` | Transaksi `FOR UPDATE`: wajib event disetujui izin & kerja sama aktif, belum selesai, cukup kuota, mencegah overselling & double-submit, menghasilkan kode `TKT-<10 hex>`. |
| `GET` | `/api/penyelenggara/ringkasan` | `penyelenggara` | — | Agregat penuh (lintas pagination) milik penyelenggara login: event mendatang/berlangsung/selesai, izin per status, kerja sama, total tiket, nilai pesanan bruto, dan grafik per event. |
| `GET` | `/api/penyelenggara/tiket` | `penyelenggara` | `id_event?`, `q?`, `dari?`, `sampai?`, `sort?`, `limit`, `offset` | Daftar pemesanan lintas semua event milik penyelenggara login dengan total tiket & nilai bruto aktual. |
| `GET` | `/api/izin` & `GET /api/kerja-sama` | `penyelenggara`, `staf`, `kepala` | `status?`, `id_event?`, `q?`, `dari?`, `sampai?`, `sort? (terbaru\|terlama)`, `limit`, `offset` | Join nama/email penyelenggara, lokasi, tanggal pelaksanaan, harga tiket, deskripsi event, serta `meta.total`. Penyelenggara dibatasi kepemilikan; `staf` & `kepala` melihat seluruh pengajuan (`kepala` diblokir `403` pada `PATCH .../proses`). |
| `GET` | `/api/dampak` | `staf`, `kepala` | `id_event?`, `q?`, `dari?`, `sampai?`, `limit`, `offset` | Join `nama_event`, `lokasi`, `tanggal_mulai`, `tanggal_selesai`, `penyelenggara`, `pencatat`, dan `meta.total`. Mutasi (`POST`/`PATCH`/`DELETE`) khusus `staf`; `kepala` diblokir `403`. |
| `GET` | `/api/dampak/event-tanpa-data` | `staf`, `kepala` | — | Diperkaya info `penyelenggara`, `lokasi`, `tanggal_mulai`, `tanggal_selesai`, `status_izin`, serta flag `sudah_selesai`/`sedang_berlangsung`/`akan_datang` yang diurutkan memprioritaskan event selesai terlebih dahulu. |
| `GET` | `/api/dashboard/ringkasan-eksekutif` | `staf`, `kepala` | `dari? (YYYY-MM-DD)`, `sampai?`, `id_event?` | Ringkasan KPI terpadu anti-double-counting (subquery agregasi terpisah per domain): `event` (termasuk `total_penyelenggara`, `penyelenggara_aktif`, `sudah_dievaluasi`, `belum_dievaluasi`), `perizinan`, `kerja_sama`, `pemesanan_tiket`, `dampak_pariwisata` (termasuk `total_pengunjung_terbaru_per_event` & `jumlah_event_multi_evaluasi`), `perbandingan_event`, `tren_dampak`, dan `tren_pemesanan`. |
| `GET` | `/api/geocode` | Publik | `lokasi (2..150 karakter)` | Geocoding alamat event menggunakan OpenStreetMap Nominatim terikat bounding box Daerah Istimewa Yogyakarta (`viewbox` + validasi wilayah DIY), dilengkapi cache memori 24 jam, throttle 1 permintaan/detik, header `User-Agent` resmi, serta fallback `found: false` (`latitude: null, longitude: null`) tanpa koordinat fiktif apabila lokasi tidak dapat dipetakan secara akurat. |

### 4.2 Dokumentasi Metodologi Perhitungan KPI Analitik
1. **Anti Double-Counting Pengunjung (`total_pengunjung_terbaru_per_event`)**: Karena satu event dapat memiliki lebih dari satu baris pencatatan berkala di `data_dampak` (contoh pada seed: *ARTJOG 2026* memiliki pencatatan tengah acara `150.000` dan pasca acara `390.000`), KPI utama Total Pengunjung mengambil **snapshot pencatatan terbaru (`tanggal_catat` + `id_dampak` tertinggi) per `id_event`** lalu menjumlahkannya lintas event. Nilai akumulasi mentah seluruh baris (`total_pengunjung_tercatat`) tetap disimpan terpisah untuk transparansi audit.
2. **Pemisahan Pengunjung Evaluasi vs Pemesanan Tiket**: Jumlah tiket dipesan (`SUM(tiket.jumlah)`) tidak pernah dicampur atau dianggap sebagai pengunjung aktual, dan `nilai_pesanan_bruto` (`SUM(tiket.jumlah * tiket.harga_satuan)`) dilabeli secara eksplisit sebagai nilai transaksi bruto sebelum verifikasi pembayaran.
3. **Nilai Kosong (`NULL`) Tidak Dihitung Nol**: `rata_persepsi_warga_persen` dihitung dengan SQL `AVG(persepsi_warga_persen)` yang mengecualikan `NULL`, serta disertai metrik cakupan `jumlah_survei_persepsi` dibanding `jumlah_laporan_dampak`.
4. **Indikator Pengeluaran Asli (`pengeluaran_rata_rata`)**: Karena skema ERD hanya mendefinisikan `pengeluaran_rata_rata` dalam satuan Rupiah tanpa pembedaan eksplisit *per hari* vs *per kunjungan*, frontend menampilkan nilai rata-rata asli tanpa mengalikannya dengan `lama_tinggal_hari` dan menyertakan catatan kebutuhan klarifikasi kebijakan.
5. **Pencegahan Double-Counting JOIN**: Endpoint `/api/dashboard/ringkasan-eksekutif` menghitung agregasi masing-masing tabel (`event`, `izin_event`, `kerja_sama_tiket`, `tiket`, `data_dampak`) secara independen menggunakan subquery teragregasi per `id_event` sebelum digabungkan.
