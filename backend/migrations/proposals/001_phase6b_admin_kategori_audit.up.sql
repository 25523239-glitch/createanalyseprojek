-- PROPOSAL MIGRASI DATABASE EVENTJOGJA v2 (UP) — BELUM DIEKSEKUSI PADA DATABASE UTAMA
-- Sesuai PROTECTED.md: Berkas ini ditempatkan terpisah dari docs/erd/ dan TIDAK mengubah berkas ERD asli.
-- Terverifikasi kompatibel pada MariaDB 10.11+ dan MySQL 8.0.19+.

-- 1. Perluas tabel pengguna untuk mendukung role kelima ('admin') dan status akun aktif/nonaktif
ALTER TABLE pengguna
  DROP CONSTRAINT chk_pengguna_peran;

ALTER TABLE pengguna
  ADD COLUMN status_akun VARCHAR(15) NOT NULL DEFAULT 'aktif' AFTER peran,
  ADD COLUMN created_at  DATETIME    NOT NULL DEFAULT CURRENT_TIMESTAMP AFTER status_akun,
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

-- 3. Tambahkan relasi kategori, jam mulai/selesai (mendukung multi-hari & lintas tengah malam),
--    serta pasangan koordinat lokasi pada tabel event (F-04 & F-06)
ALTER TABLE event
  ADD COLUMN id_kategori INT UNSIGNED  NULL AFTER id_penyelenggara,
  ADD COLUMN jam_mulai   TIME          NULL AFTER tanggal_selesai,
  ADD COLUMN jam_selesai TIME          NULL AFTER jam_mulai,
  ADD COLUMN latitude    DECIMAL(10,7) NULL AFTER lokasi,
  ADD COLUMN longitude   DECIMAL(10,7) NULL AFTER latitude,
  ADD CONSTRAINT fk_event_kategori
    FOREIGN KEY (id_kategori) REFERENCES kategori_event(id_kategori)
    ON DELETE RESTRICT ON UPDATE CASCADE,
  ADD CONSTRAINT chk_event_latitude
    CHECK (latitude IS NULL OR (latitude BETWEEN -90 AND 90)),
  ADD CONSTRAINT chk_event_longitude
    CHECK (longitude IS NULL OR (longitude BETWEEN -180 AND 180)),
  ADD CONSTRAINT chk_event_koordinat_pasangan
    CHECK ((latitude IS NULL AND longitude IS NULL) OR (latitude IS NOT NULL AND longitude IS NOT NULL)),
  ADD CONSTRAINT chk_event_jam_lengkap
    CHECK (jam_selesai IS NULL OR jam_mulai IS NOT NULL),
  ADD CONSTRAINT chk_event_jam_urutan
    CHECK (
      jam_mulai IS NULL
      OR jam_selesai IS NULL
      OR tanggal_selesai > tanggal_mulai
      OR jam_selesai > jam_mulai
    );

-- 4. Tambahkan kolom penerbitan surat izin resmi pada tabel izin_event (F-12)
--    Membedakan persetujuan sistem (status='disetujui' dengan atribut surat NULL) dari surat resmi yang telah diterbitkan.
ALTER TABLE izin_event
  ADD COLUMN nomor_surat      VARCHAR(100) NULL AFTER id_izin,
  ADD COLUMN pejabat_pengesah VARCHAR(100) NULL AFTER tanggal_diproses,
  ADD COLUMN tanggal_terbit   DATE         NULL AFTER pejabat_pengesah,
  ADD CONSTRAINT uq_izin_nomor_surat UNIQUE (nomor_surat),
  ADD CONSTRAINT chk_izin_penerbitan_resmi
    CHECK (
      (nomor_surat IS NULL AND pejabat_pengesah IS NULL AND tanggal_terbit IS NULL)
      OR (
        status = 'disetujui'
        AND nomor_surat IS NOT NULL
        AND pejabat_pengesah IS NOT NULL
        AND tanggal_terbit IS NOT NULL
        AND tanggal_terbit >= tanggal_pengajuan
        AND (tanggal_diproses IS NULL OR tanggal_terbit >= tanggal_diproses)
      )
    );

-- 5. Buat tabel audit_log bersifat append-only dengan snapshot identitas historis pelaku (F-21)
CREATE TABLE audit_log (
  id_log                 BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  id_pengguna            INT UNSIGNED    NULL,
  nama_pengguna_snapshot VARCHAR(100)    NULL,
  peran_snapshot         VARCHAR(30)     NULL,
  aktivitas              VARCHAR(60)     NOT NULL,
  modul                  VARCHAR(50)     NOT NULL,
  id_referensi           VARCHAR(64)     NULL,
  deskripsi              VARCHAR(500)    NOT NULL,
  status                 VARCHAR(15)     NOT NULL DEFAULT 'berhasil',
  created_at             DATETIME        NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id_log),
  CONSTRAINT chk_audit_status
    CHECK (status IN ('berhasil', 'gagal')),
  CONSTRAINT chk_audit_peran_snapshot
    CHECK (peran_snapshot IS NULL OR peran_snapshot IN ('penyelenggara', 'staf', 'kepala', 'wisatawan', 'admin')),
  CONSTRAINT fk_audit_pengguna
    FOREIGN KEY (id_pengguna) REFERENCES pengguna(id_pengguna)
    ON DELETE SET NULL ON UPDATE CASCADE,
  INDEX idx_audit_created_at (created_at),
  INDEX idx_audit_pengguna (id_pengguna, created_at),
  INDEX idx_audit_modul_aktivitas (modul, aktivitas, created_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
