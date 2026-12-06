# Aturan Repositori

Berlaku untuk semua kontributor dan agen AI di repositori ini.

## 1. Setiap update wajib lewat branch, lalu merge

Jangan commit langsung ke `main`. Setiap perubahan, sekecil apa pun (kode, dokumen, konfigurasi), dikerjakan dengan alur ini:

1. Pastikan `main` bersih dan terbaru: `git checkout main` lalu `git pull`.
2. Buat branch baru dari `main`: `git checkout -b <jenis>/<deskripsi-singkat>`.
   - Jenis: `feat`, `fix`, `docs`, `chore`, `refactor`, `test`.
   - Contoh: `feat/endpoint-tiket`, `fix/validasi-tanggal-event`.
3. Kerjakan dan commit hanya di branch itu. Satu branch untuk satu topik.
4. Jalankan tes sebelum merge: `npm test` di folder `backend/`.
5. Merge ke `main` dengan merge commit: `git checkout main` lalu `git merge --no-ff <branch>`.
6. Hapus branch yang sudah di-merge: `git branch -d <branch>`.

Larangan:
- Tidak ada `git commit` saat posisi di `main` (kecuali commit hasil merge).
- Tidak ada `git push --force` ke `main`.
- Tidak ada rebase atau squash pada `main` yang sudah dipublikasikan.

Pesan commit memakai bahasa Indonesia, ringkas, dalam bentuk perintah. Contoh: `Tambah endpoint pemesanan tiket`.

## 2. Bagian yang tidak boleh diganggu

Bagian yang dilindungi didaftarkan di [PROTECTED.md](PROTECTED.md). Sebelum mengubah file apa pun, baca daftar itu.

- Jangan mengubah, memindahkan, mengganti nama, atau menghapus file yang terdaftar di sana.
- Jika sebuah fitur menuntut perubahan pada bagian terlindungi, berhenti dan minta persetujuan pemilik proyek. Jangan mengubahnya sendiri.
- Kode baru harus menyesuaikan diri dengan bagian terlindungi, bukan sebaliknya.
