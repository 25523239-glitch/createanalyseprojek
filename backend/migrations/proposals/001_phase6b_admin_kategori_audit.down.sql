-- PROPOSAL ROLLBACK DATABASE PHASE 6B (DOWN) — BELUM DIEKSEKUSI
-- Mengembalikan struktur database secara aman ke skema 6 tabel asli (01_skema (1).sql).
-- Prasyarat sebelum rollback: pastikan tidak ada baris pengguna dengan peran = 'admin'.

-- 1. Hapus tabel audit_log
DROP TABLE IF EXISTS audit_log;

-- 2. Hapus kolom tambahan pada tabel izin_event
ALTER TABLE izin_event
  DROP INDEX uq_izin_nomor_surat,
  DROP COLUMN pejabat_pengesah,
  DROP COLUMN nomor_surat;

-- 3. Hapus foreign key dan kolom tambahan pada tabel event
ALTER TABLE event
  DROP FOREIGN KEY fk_event_kategori,
  DROP CONSTRAINT chk_event_latitude,
  DROP CONSTRAINT chk_event_longitude,
  DROP COLUMN id_kategori,
  DROP COLUMN jam_pelaksanaan,
  DROP COLUMN latitude,
  DROP COLUMN longitude;

-- 4. Hapus tabel kategori_event
DROP TABLE IF EXISTS kategori_event;

-- 5. Kembalikan tabel pengguna ke constraint 4 peran asli
ALTER TABLE pengguna
  DROP CONSTRAINT chk_pengguna_peran,
  DROP CONSTRAINT chk_pengguna_status_akun,
  DROP COLUMN created_at,
  DROP COLUMN status_akun,
  ADD CONSTRAINT chk_pengguna_peran
    CHECK (peran IN ('penyelenggara', 'staf', 'kepala', 'wisatawan'));
