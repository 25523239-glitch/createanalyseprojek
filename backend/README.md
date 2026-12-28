# Backend API: Sistem Manajemen Event Pariwisata dan Evaluasi Dampak

REST API (Node.js, Express 5, MySQL) yang mengikuti skema 6 tabel di [`docs/erd`](../docs/erd). Berkas di `docs/erd` tidak diubah, lihat [PROTECTED.md](../PROTECTED.md). Alur kerja git ada di [AGENTS.md](../AGENTS.md).

## Menjalankan

```bash
cd backend
npm install
cp .env.example .env        # isi JWT_SECRET dan kredensial MySQL
npm run db:init             # jalankan 01_skema + 02_data dari docs/erd
npm run db:dev-passwords    # opsional, khusus dev: semua akun contoh berkata sandi "password123"
npm run dev                 # http://localhost:3000/api
npm test                    # tes tanpa database (pool di-stub)
```

`db:reset` menghapus database lalu membuatnya ulang, ditolak bila `NODE_ENV=production`. Data contoh memakai kata sandi palsu (`hash-01`, dst.), jadi akun contoh baru bisa login setelah `db:dev-passwords`.

Perlu MySQL 8.0.16+ (atau MariaDB 10.2+) agar `CHECK` ditegakkan.

## Konvensi

- Awalan `/api`, body JSON. Sukses: `{ "data": ..., "meta"?: ... }`. Gagal: `{ "error": { "kode", "pesan", "detail"? } }`.
- Autentikasi: `Authorization: Bearer <token>` dari `/auth/login` atau `/auth/register`. `/auth/login` mewajibkan field `peran` (portal yang dipilih) dan menolaknya dengan 403 `ROLE_MISMATCH` bila tidak sama dengan peran akun di database. Peran pada token selalu berasal dari database.
- Daftar mendukung `limit` (1-100, bawaan 50) dan `offset`.
- Status: 400 validasi, 401 belum login, 403 peran/kepemilikan salah, 404 tidak ada, 409 konflik (duplikat, sudah diproses, masih dirujuk).

## Peran

| Peran | Bisa |
|---|---|
| `wisatawan` | melihat kalender, memesan dan melihat tiket sendiri |
| `penyelenggara` | kelola event miliknya, ajukan izin dan kerja sama tiket, lihat statusnya dan pemesan event miliknya |
| `staf` | proses izin dan kerja sama, catat data dampak, lihat dashboard |
| `kepala` | lihat semua izin, kerja sama, dampak, dashboard (hanya baca) |

`/auth/register` hanya menerima peran `wisatawan` (bawaan) dan `penyelenggara`. Akun `staf` dan `kepala` dibuat lewat database.

## Endpoint

| Metode | Path | Akses | Keterangan |
|---|---|---|---|
| GET | `/health` | publik | cek hidup |
| POST | `/auth/register` | publik | `nama, email, kata_sandi (min 8), peran?` |
| POST | `/auth/login` | publik | `email, kata_sandi, peran` (wajib: `wisatawan\|penyelenggara\|staf\|kepala`, portal yang dipilih). 401 `LOGIN_GAGAL` bila email/sandi salah, 403 `ROLE_MISMATCH` bila kredensial valid tetapi portal tidak sesuai peran akun, 400 bila `peran` kosong/tidak valid |
| GET | `/auth/me` | login | profil dari token |
| GET | `/events` | publik | F1 kalender (Q1). Filter `q, id_penyelenggara, dari, sampai` |
| GET | `/events/:id` | publik | detail event |
| POST | `/events` | penyelenggara | `nama_event, deskripsi?, lokasi, tanggal_mulai, tanggal_selesai, harga_tiket` |
| PATCH | `/events/:id` | penyelenggara pemilik | ubah sebagian field |
| DELETE | `/events/:id` | penyelenggara pemilik | 409 bila sudah punya izin, tiket, atau dampak (`RESTRICT`) |
| POST | `/events/:id/izin` | penyelenggara pemilik | ajukan izin, 409 bila sudah ada yang `diajukan`/`disetujui` |
| GET | `/izin` | penyelenggara, staf, kepala | F2 (Q2). Penyelenggara hanya miliknya. Filter `status, id_event` |
| GET | `/izin/:id` | penyelenggara, staf, kepala | detail |
| PATCH | `/izin/:id/proses` | staf | `status: disetujui\|ditolak, catatan` (wajib saat ditolak). 409 bila sudah diproses |
| POST | `/events/:id/kerja-sama` | penyelenggara pemilik | `jumlah_tiket_diajukan (>0), keterangan?` |
| GET | `/kerja-sama`, `/kerja-sama/:id` | penyelenggara, staf, kepala | sama seperti izin |
| PATCH | `/kerja-sama/:id/proses` | staf | `status: disetujui\|ditolak` |
| POST | `/tiket` | wisatawan | F5. `id_event, jumlah (1-20)`. Kode unik dibuat server, `harga_satuan` disalin dari event |
| GET | `/tiket/saya` | login | riwayat pesanan sendiri |
| GET | `/tiket/:id` | pemesan, penyelenggara event, staf, kepala | detail tiket |
| GET | `/events/:id/tiket` | penyelenggara pemilik, staf, kepala | daftar pemesan event (Q8) |
| GET | `/dampak` | staf, kepala | filter `id_event` |
| GET | `/dampak/event-tanpa-data` | staf, kepala | F3 (Q3) |
| GET | `/dampak/:id` | staf, kepala | detail |
| POST | `/dampak` | staf | `id_event, tanggal_catat, jumlah_pengunjung, lama_tinggal_hari, pengeluaran_rata_rata, persepsi_warga_persen?, sumber_data?` |
| PATCH | `/dampak/:id` | staf | ubah sebagian field |
| DELETE | `/dampak/:id` | staf | hapus |
| GET | `/dashboard/ringkasan-event` | staf, kepala | F4 (Q4) tiket terjual dan pendapatan per event |
| GET | `/dashboard/event-laris?min=5` | staf, kepala | Q5 |
| GET | `/dashboard/lama-tinggal-di-atas-rata-rata` | staf, kepala | Q6 |
| GET | `/dashboard/wisatawan-belum-memesan` | staf, kepala | Q7 |
| GET | `/dashboard/peringkat-penyelenggara` | staf, kepala | Q9 |

## Aturan bisnis yang ditambahkan di atas skema

- Tiket hanya bisa dipesan untuk event yang punya izin `disetujui` dan belum selesai (`tanggal_selesai >= hari ini`).
- `id_penyelenggara`, `id_pemesan`, `id_pemroses`, dan `id_pencatat` selalu diambil dari token, tidak dari body.
- Pengajuan yang sudah diproses tidak bisa diproses ulang. Untuk pengajuan ulang, penyelenggara membuat pengajuan baru.
- Kendala database (UNIQUE, CHECK, FOREIGN KEY) tetap jadi pagar terakhir dan galatnya dipetakan ke 400/409.

## Alur uji manual cepat

1. Login sebagai `panitia@artjog.id` (penyelenggara) dan `rani@dinpar.id` (staf) setelah `db:dev-passwords`.
2. Event 5 (Pasar Kangen Jogja) punya izin `diajukan` (id 6). Staf: `PATCH /izin/6/proses` dengan `{"status":"disetujui"}`.
3. Wisatawan (`lia@mail.id`): `POST /tiket` dengan `{"id_event":5,"jumlah":2}`.
4. Staf atau kepala: `GET /dashboard/ringkasan-event`.

Event 1 sampai 4 di data contoh sudah lewat tanggalnya, jadi tiket baru untuk event itu ditolak.
