# Catatan: Bagian yang Tidak Boleh Diganggu

Bagian di bawah ini adalah hasil kerja yang sudah disepakati kelompok dan menjadi acuan kode. Jangan diubah, dipindah, diganti nama, atau dihapus tanpa persetujuan pemilik proyek. Aturan lengkapnya ada di [AGENTS.md](AGENTS.md).

| Bagian | Alasan |
|---|---|
| `docs/erd/01_skema (1).sql` | Skema database resmi (6 tabel, MySQL 8.x). Backend mengikuti skema ini. |
| `docs/erd/02_data.sql` | Data contoh yang dipakai untuk uji. |
| `docs/erd/03_query.sql` | Kumpulan query halaman aplikasi. Endpoint dashboard dan daftar diturunkan dari sini. |
| `docs/erd/schema.sql` | Draf skema P19 (dialek SQLite). |
| `docs/erd/erd_proyek.png`, `docs/erd/erd_proyek.svg` | Diagram ERD proyek. |
| `Worksheet_20_Faiz_Ratif_Az_Zubair.docx` | Worksheet P20 yang menjadi dasar skema. |

## Jika backend butuh kolom atau tabel baru

Jangan edit file di atas. Ajukan dulu ke pemilik proyek. Setelah disetujui, perubahan skema dibuat sebagai file migrasi baru di `backend/migrations/`, bukan dengan menyunting berkas skema asli.

## Bagian yang bebas dikerjakan

Folder `backend/` dan file konfigurasi di root repositori di luar daftar di atas.
