-- PROPOSAL ROLLBACK DATABASE EVENTJOGJA v2 (DOWN) — BELUM DIEKSEKUSI PADA DATABASE UTAMA
-- Mengembalikan struktur database dari 8 tabel menjadi 6 tabel asli (01_skema (1).sql).
-- Prasyarat sebelum rollback:
--   1) Ekspor / arsipkan isi tabel audit_log dan kategori_event beserta kolom tambahan event & izin_event bila diperlukan.
--   2) Pastikan tidak ada baris pengguna dengan peran = 'admin' agar pengembalian chk_pengguna_peran ke 4 peran tidak gagal.

-- 1. Hapus tabel audit_log
DROP TABLE IF EXISTS audit_log;

-- 2. Hapus constraint dan kolom tambahan penerbitan surat pada tabel izin_event
ALTER TABLE izin_event
  DROP CONSTRAINT chk_izin_penerbitan_resmi;

ALTER TABLE izin_event
  DROP INDEX uq_izin_nomor_surat,
  DROP COLUMN tanggal_terbit,
  DROP COLUMN pejabat_pengesah,
  DROP COLUMN nomor_surat;

-- 3. Lepas foreign key kategori terlebih dahulu sebelum menghapus constraint, kolom, dan tabel induk
ALTER TABLE event
  DROP FOREIGN KEY fk_event_kategori;

ALTER TABLE event
  DROP CONSTRAINT chk_event_koordinat_pasangan,
  DROP CONSTRAINT chk_event_latitude,
  DROP CONSTRAINT chk_event_longitude,
  DROP CONSTRAINT chk_event_jam_lengkap,
  DROP CONSTRAINT chk_event_jam_urutan;

ALTER TABLE event
  DROP COLUMN id_kategori,
  DROP COLUMN jam_selesai,
  DROP COLUMN jam_mulai,
  DROP COLUMN longitude,
  DROP COLUMN latitude;

-- 4. Hapus tabel master kategori_event
DROP TABLE IF EXISTS kategori_event;

-- 5. Kembalikan tabel pengguna ke constraint 4 peran asli
ALTER TABLE pengguna
  DROP CONSTRAINT chk_pengguna_peran,
  DROP CONSTRAINT chk_pengguna_status_akun;

ALTER TABLE pengguna
  DROP COLUMN created_at,
  DROP COLUMN status_akun,
  ADD CONSTRAINT chk_pengguna_peran
    CHECK (peran IN ('penyelenggara', 'staf', 'kepala', 'wisatawan'));
