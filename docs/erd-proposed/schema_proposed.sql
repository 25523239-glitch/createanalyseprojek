-- schema_proposed.sql : Usulan Skema Relasional 8 Tabel EventJogja v2 (Phase 6C)
-- CATATAN KEPATUHAN PROTECTED.md:
-- 1. Berkas ini adalah RANCANGAN USULAN terpisah di docs/erd-proposed/ dan TIDAK menggantikan docs/erd/01_skema (1).sql tanpa persetujuan pemilik proyek.
-- 2. Kompatibel penuh pada MariaDB 10.11+ dan MySQL 8.0.19+ (InnoDB, utf8mb4).

CREATE DATABASE IF NOT EXISTS event_wisata_v2 DEFAULT CHARACTER SET utf8mb4;
USE event_wisata_v2;

-- 1. pengguna (5 peran: penyelenggara, staf, kepala, wisatawan, admin)
CREATE TABLE pengguna (
  id_pengguna     INT UNSIGNED NOT NULL AUTO_INCREMENT,
  nama            VARCHAR(100) NOT NULL,
  email           VARCHAR(100) NOT NULL,
  kata_sandi_hash VARCHAR(255) NOT NULL,
  peran           VARCHAR(20)  NOT NULL,
  status_akun     VARCHAR(15)  NOT NULL DEFAULT 'aktif',
  created_at      DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id_pengguna),
  CONSTRAINT uq_pengguna_email UNIQUE (email),
  CONSTRAINT chk_pengguna_peran
    CHECK (peran IN ('penyelenggara', 'staf', 'kepala', 'wisatawan', 'admin')),
  CONSTRAINT chk_pengguna_status_akun
    CHECK (status_akun IN ('aktif', 'nonaktif'))
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- 2. kategori_event (F-04 Master Kategori Event)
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

-- Data awal 9 kategori event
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

-- 3. event (pengguna 1:N event; kategori_event 0..1:N event)
CREATE TABLE event (
  id_event         INT UNSIGNED  NOT NULL AUTO_INCREMENT,
  nama_event       VARCHAR(150)  NOT NULL,
  deskripsi        TEXT          NULL,
  lokasi           VARCHAR(150)  NOT NULL,
  latitude         DECIMAL(10,7) NULL,
  longitude        DECIMAL(10,7) NULL,
  tanggal_mulai    DATE          NOT NULL,
  tanggal_selesai  DATE          NOT NULL,
  jam_mulai        TIME          NULL,
  jam_selesai      TIME          NULL,
  harga_tiket      INT UNSIGNED  NOT NULL DEFAULT 0,
  id_penyelenggara INT UNSIGNED  NOT NULL,
  id_kategori      INT UNSIGNED  NULL,
  PRIMARY KEY (id_event),
  CONSTRAINT chk_event_tanggal
    CHECK (tanggal_selesai >= tanggal_mulai),
  CONSTRAINT chk_event_latitude
    CHECK (latitude IS NULL OR (latitude BETWEEN -90 AND 90)),
  CONSTRAINT chk_event_longitude
    CHECK (longitude IS NULL OR (longitude BETWEEN -180 AND 180)),
  CONSTRAINT chk_event_koordinat_pasangan
    CHECK ((latitude IS NULL AND longitude IS NULL) OR (latitude IS NOT NULL AND longitude IS NOT NULL)),
  CONSTRAINT chk_event_jam_lengkap
    CHECK (jam_selesai IS NULL OR jam_mulai IS NOT NULL),
  CONSTRAINT chk_event_jam_urutan
    CHECK (
      jam_mulai IS NULL
      OR jam_selesai IS NULL
      OR tanggal_selesai > tanggal_mulai
      OR jam_selesai > jam_mulai
    ),
  CONSTRAINT fk_event_penyelenggara
    FOREIGN KEY (id_penyelenggara) REFERENCES pengguna(id_pengguna)
    ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT fk_event_kategori
    FOREIGN KEY (id_kategori) REFERENCES kategori_event(id_kategori)
    ON DELETE RESTRICT ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- 4. izin_event (event 1:N izin_event; pengguna 0..1:N izin_event sebagai pemroses)
CREATE TABLE izin_event (
  id_izin           INT UNSIGNED NOT NULL AUTO_INCREMENT,
  nomor_surat       VARCHAR(100) NULL,
  id_event          INT UNSIGNED NOT NULL,
  id_pemroses       INT UNSIGNED NULL,
  tanggal_pengajuan DATE         NOT NULL,
  status            VARCHAR(15)  NOT NULL DEFAULT 'diajukan',
  catatan           TEXT         NULL,
  tanggal_diproses  DATE         NULL,
  pejabat_pengesah  VARCHAR(100) NULL,
  tanggal_terbit    DATE         NULL,
  PRIMARY KEY (id_izin),
  CONSTRAINT uq_izin_nomor_surat UNIQUE (nomor_surat),
  CONSTRAINT chk_izin_status CHECK (status IN ('diajukan', 'disetujui', 'ditolak')),
  CONSTRAINT chk_izin_tanggal CHECK (tanggal_diproses IS NULL OR tanggal_diproses >= tanggal_pengajuan),
  CONSTRAINT chk_izin_penerbitan_resmi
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
    ),
  CONSTRAINT fk_izin_event
    FOREIGN KEY (id_event) REFERENCES event(id_event)
    ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT fk_izin_pemroses
    FOREIGN KEY (id_pemroses) REFERENCES pengguna(id_pengguna)
    ON DELETE RESTRICT ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- 5. kerja_sama_tiket (event 1:N kerja_sama_tiket; pengguna 0..1:N kerja_sama_tiket sebagai pemroses)
CREATE TABLE kerja_sama_tiket (
  id_kerja_sama         INT UNSIGNED NOT NULL AUTO_INCREMENT,
  id_event              INT UNSIGNED NOT NULL,
  id_pemroses           INT UNSIGNED NULL,
  jumlah_tiket_diajukan INT UNSIGNED NOT NULL,
  keterangan            TEXT         NULL,
  tanggal_pengajuan     DATE         NOT NULL,
  status                VARCHAR(15)  NOT NULL DEFAULT 'diajukan',
  tanggal_diproses      DATE         NULL,
  PRIMARY KEY (id_kerja_sama),
  CONSTRAINT chk_kerja_jumlah CHECK (jumlah_tiket_diajukan > 0),
  CONSTRAINT chk_kerja_status CHECK (status IN ('diajukan', 'disetujui', 'ditolak')),
  CONSTRAINT fk_kerja_event
    FOREIGN KEY (id_event) REFERENCES event(id_event)
    ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT fk_kerja_pemroses
    FOREIGN KEY (id_pemroses) REFERENCES pengguna(id_pengguna)
    ON DELETE RESTRICT ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- 6. tiket (event 1:N tiket; pengguna 1:N tiket sebagai pemesan)
CREATE TABLE tiket (
  id_tiket      INT UNSIGNED NOT NULL AUTO_INCREMENT,
  kode_tiket    VARCHAR(30)  NOT NULL,
  id_event      INT UNSIGNED NOT NULL,
  id_pemesan    INT UNSIGNED NOT NULL,
  jumlah        INT UNSIGNED NOT NULL,
  harga_satuan  INT UNSIGNED NOT NULL,
  tanggal_pesan DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id_tiket),
  CONSTRAINT uq_tiket_kode UNIQUE (kode_tiket),
  CONSTRAINT chk_tiket_jumlah CHECK (jumlah > 0),
  CONSTRAINT fk_tiket_event
    FOREIGN KEY (id_event) REFERENCES event(id_event)
    ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT fk_tiket_pemesan
    FOREIGN KEY (id_pemesan) REFERENCES pengguna(id_pengguna)
    ON DELETE RESTRICT ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- 7. data_dampak (event 1:N data_dampak; pengguna 1:N data_dampak sebagai pencatat)
CREATE TABLE data_dampak (
  id_dampak             INT UNSIGNED NOT NULL AUTO_INCREMENT,
  id_event              INT UNSIGNED NOT NULL,
  id_pencatat           INT UNSIGNED NOT NULL,
  tanggal_catat         DATE         NOT NULL,
  jumlah_pengunjung     INT UNSIGNED NOT NULL,
  lama_tinggal_hari     DECIMAL(5,2) NOT NULL,
  pengeluaran_rata_rata INT UNSIGNED NOT NULL,
  persepsi_warga_persen DECIMAL(5,2) NULL,
  sumber_data           VARCHAR(50)  NOT NULL DEFAULT 'input staf',
  PRIMARY KEY (id_dampak),
  CONSTRAINT chk_dampak_lama CHECK (lama_tinggal_hari >= 0),
  CONSTRAINT chk_dampak_persepsi CHECK (persepsi_warga_persen BETWEEN 0 AND 100),
  CONSTRAINT fk_dampak_event
    FOREIGN KEY (id_event) REFERENCES event(id_event)
    ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT fk_dampak_pencatat
    FOREIGN KEY (id_pencatat) REFERENCES pengguna(id_pengguna)
    ON DELETE RESTRICT ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- 8. audit_log (F-21 Audit Log Aktivitas Pengguna bersifat append-only dengan snapshot historis)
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
