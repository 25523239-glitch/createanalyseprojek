-- PROPOSAL MIGRASI DATABASE PHASE 6B (UP) — BELUM DIEKSEKUSI (MENUNGGU PERSETUJUAN PEMILIK PROYEK)
-- Sesuai PROTECTED.md: Berkas ini ditempatkan terpisah dari docs/erd/ dan TIDAK mengubah berkas ERD asli.
-- Kompatibel dengan MySQL 8.0.16+ dan MariaDB 10.11+.

-- 1. Perluas tabel pengguna untuk mendukung role kelima ('admin') dan status akun
ALTER TABLE pengguna
  DROP CONSTRAINT chk_pengguna_peran;

ALTER TABLE pengguna
  ADD COLUMN status_akun VARCHAR(15) NOT NULL DEFAULT 'aktif' AFTER peran,
  ADD COLUMN created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP AFTER status_akun,
  ADD CONSTRAINT chk_pengguna_peran
    CHECK (peran IN ('penyelenggara', 'staf', 'kepala', 'wisatawan', 'admin')),
  ADD CONSTRAINT chk_pengguna_status_akun
    CHECK (status_akun IN ('aktif', 'nonaktif'));

-- 2. Buat tabel master kategori_event (F-04)
CREATE TABLE kategori_event (
  id_kategori   INT UNSIGNED NOT NULL AUTO_INCREMENT,
  nama_kategori VARCHAR(80)  NOT NULL,
  deskripsi     TEXT         NULL,
  status        VARCHAR(15)  NOT NULL DEFAULT 'aktif',
  created_at    DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at    DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id_kategori),
  CONSTRAINT uq_kategori_nama UNIQUE (nama_kategori),
  CONSTRAINT chk_kategori_status CHECK (status IN ('aktif', 'nonaktif'))
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- Data awal 9 kategori event yang diusulkan
INSERT INTO kategori_event (nama_kategori, deskripsi, status) VALUES
  ('Seni dan Budaya', 'Pertunjukan seni tradisi, teater, tari, batik, dan pelestarian warisan budaya Yogyakarta.', 'aktif'),
  ('Musik', 'Konser musik, pertunjukan gamelan, jazz, dan panggung hiburan musik.', 'aktif'),
  ('Kuliner', 'Bazar kuliner tradisional, pasar makanan khas, dan festival gastronomi.', 'aktif'),
  ('Festival', 'Perayaan tahunan, karnaval budaya, dan rangkaian acara komunitas lintas bidang.', 'aktif'),
  ('Olahraga', 'Lari wisata, sepeda budaya, kompetisi olahraga rekreasi, dan kebugaran.', 'aktif'),
  ('Pameran', 'Pameran seni rupa kontemporer, kriya, fotografi, dan instalasi kreatif.', 'aktif'),
  ('Edukasi', 'Lokakarya kreatif, diskusi budaya, seminar kepariwisataan, dan kelas komunitas.', 'aktif'),
  ('Pariwisata', 'Jelajah kawasan cagar budaya, tur kampung wisata, dan promosi destinasi kota.', 'aktif'),
  ('Lainnya', 'Kegiatan publik dan acara pariwisata lain di luar kategori utama.', 'aktif');

-- 3. Tambahkan relasi kategori, jam pelaksanaan, dan koordinat lokasi opsional pada tabel event (F-04 & F-06)
ALTER TABLE event
  ADD COLUMN id_kategori     INT UNSIGNED  NULL AFTER id_penyelenggara,
  ADD COLUMN jam_pelaksanaan VARCHAR(50)   NULL AFTER tanggal_selesai,
  ADD COLUMN latitude        DECIMAL(10,7) NULL AFTER lokasi,
  ADD COLUMN longitude       DECIMAL(10,7) NULL AFTER latitude,
  ADD CONSTRAINT fk_event_kategori
    FOREIGN KEY (id_kategori) REFERENCES kategori_event(id_kategori)
    ON DELETE RESTRICT ON UPDATE CASCADE,
  ADD CONSTRAINT chk_event_latitude
    CHECK (latitude IS NULL OR (latitude BETWEEN -90 AND 90)),
  ADD CONSTRAINT chk_event_longitude
    CHECK (longitude IS NULL OR (longitude BETWEEN -180 AND 180));

-- 4. Tambahkan kolom opsional penerbitan resmi pada tabel izin_event (F-12)
ALTER TABLE izin_event
  ADD COLUMN nomor_surat      VARCHAR(100) NULL AFTER id_izin,
  ADD COLUMN pejabat_pengesah VARCHAR(100) NULL AFTER tanggal_diproses,
  ADD CONSTRAINT uq_izin_nomor_surat UNIQUE (nomor_surat);

-- 5. Buat tabel audit_log bersifat append-only (F-21)
CREATE TABLE audit_log (
  id_log       BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  id_pengguna  INT UNSIGNED    NULL,
  aktivitas    VARCHAR(60)     NOT NULL,
  modul        VARCHAR(50)     NOT NULL,
  id_referensi VARCHAR(64)     NULL,
  deskripsi    VARCHAR(500)    NOT NULL,
  status       VARCHAR(15)     NOT NULL DEFAULT 'berhasil',
  created_at   DATETIME        NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id_log),
  CONSTRAINT chk_audit_status CHECK (status IN ('berhasil', 'gagal')),
  CONSTRAINT fk_audit_pengguna
    FOREIGN KEY (id_pengguna) REFERENCES pengguna(id_pengguna)
    ON DELETE SET NULL ON UPDATE CASCADE,
  INDEX idx_audit_created_at (created_at DESC),
  INDEX idx_audit_pengguna (id_pengguna, created_at DESC),
  INDEX idx_audit_modul_aktivitas (modul, aktivitas, created_at DESC)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
