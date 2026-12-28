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

## 3. Alur Git Otomatis & Standar Commit (Aturan Permanen)

Aturan ini berlaku secara permanen untuk seluruh fase pengembangan berikutnya pada repositori EventJogja tanpa perlu pengingat ulang.

Setiap selesai mengerjakan fitur, perbaikan bug, atau satu tahap pengembangan, wajib menjalankan langkah berikut secara berurutan:

1. Periksa `git status` dan `git diff`.
2. Jalankan build dan pengujian yang relevan (`npm test` di `backend/`, serta `npm run typecheck`, `npm run lint`, `npm run build`, dan `npm test` di `frontend/`).
3. Stage **hanya** file yang berkaitan dengan pekerjaan (`git add <path>`).
4. Periksa staged diff (`git diff --cached`) untuk memastikan tidak ada file sensitif, cache, atau perubahan tidak terkait.
5. Buat commit menggunakan format **Conventional Commits**:
   - `feat:` penambahan fitur
   - `fix:` perbaikan bug
   - `style:` perubahan tampilan
   - `refactor:` perbaikan struktur kode
   - `docs:` pembaruan dokumentasi
   - `test:` penambahan pengujian
   - `chore:` konfigurasi dan maintenance
   - Contoh:
     - `feat: implement tourist event discovery`
     - `fix: restore Tailwind CSS styling`
     - `fix: resolve login button text visibility`
     - `feat: implement ticket booking flow`
     - `feat: implement organizer dashboard`
6. Push otomatis ke branch fitur yang sedang aktif (`git push -u origin <branch-fitur-aktif>`).
7. Verifikasi bahwa commit berhasil masuk ke GitHub (cocokkan hash commit lokal dengan `git ls-remote origin refs/heads/<branch-fitur-aktif>`).

## 4. Aturan Keamanan Git & Perlindungan File Sensitif

Aturan keamanan berikut wajib dipatuhi tanpa pengecualian (dan mengesampingkan tindakan merge atau penghapusan branch otomatis tanpa persetujuan eksplisit pemilik proyek):

- **Jangan** melakukan push langsung ke `main` atau `master`.
- **Jangan** melakukan force push (`--force` / `--force-with-lease`).
- **Jangan** melakukan `git reset --hard`.
- **Jangan** menghapus branch secara otomatis.
- **Jangan** melakukan merge otomatis ke `main`.
- **Jangan** menimpa perubahan anggota kelompok.
- **Jangan** melakukan commit apabila build atau pengujian gagal.
- Apabila terjadi merge conflict, hentikan proses push segera dan laporkan ke pemilik proyek.
- **Jangan** mengubah URL atau konfigurasi repository remote tanpa persetujuan pemilik proyek.
- **Jangan** menonaktifkan mekanisme keamanan atau persetujuan bawaan Antigravity.
- Pastikan `.gitignore` mencegah unggahan `node_modules/`, `.env`, `.env.local`, credentials, private key, token autentikasi, `dist/`, `build/`, `coverage/`, log, cache, dan database dump sensitif. Pertahankan `.env.example` tanpa credentials asli.

## 5. Laporan Otomatis Setelah Setiap Task

Setiap selesai mengerjakan task yang menghasilkan commit dan push, wajib menampilkan ringkasan laporan berisi:

- Nama branch aktif.
- Commit message.
- Commit hash.
- Daftar file yang berubah.
- Status testing.
- Status push GitHub.
- Link commit GitHub (`https://github.com/<owner>/<repo>/commit/<hash>`) apabila push berhasil.
