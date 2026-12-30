// Pengujian terisolasi Phase 6C: Backup -> Restore ke event_wisata_mig_test -> UP -> Uji Constraint & API -> DOWN -> Re-UP.
// KEAMANAN MUTLAK: DILARANG menjalankan DDL apa pun pada database utama event_wisata_app.
process.env.NODE_ENV = 'test';

const assert = require('node:assert/strict');
const { execFileSync } = require('node:child_process');
const crypto = require('node:crypto');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const dotenv = require('dotenv');
const mysql = require('mysql2/promise');
const request = require('supertest');

// Muat konfigurasi koneksi dari backend/.env namun paksa pool ORM/query aplikasi HANYA mengarah ke event_wisata_mig_test
dotenv.config({ path: path.resolve(__dirname, '..', '.env') });
const MAIN_DB = 'event_wisata_app';
const TEST_DB = 'event_wisata_mig_test';
process.env.DB_NAME = TEST_DB;

const config = require('../src/config');
const db = require('../src/db');
const { createApp } = require('../src/app');
const { signToken } = require('../src/middleware/auth');

const MYSQLDUMP_BIN = 'C:\\xampp\\mysql\\bin\\mysqldump.exe';

const UP_SQL_PATH = path.resolve(
  __dirname,
  '..',
  'migrations',
  'proposals',
  '001_phase6b_admin_kategori_audit.up.sql',
);
const DOWN_SQL_PATH = path.resolve(
  __dirname,
  '..',
  'migrations',
  'proposals',
  '001_phase6b_admin_kategori_audit.down.sql',
);

const CORE_6_TABLES = ['data_dampak', 'event', 'izin_event', 'kerja_sama_tiket', 'pengguna', 'tiket'];
const EXPECTED_8_TABLES = [
  'audit_log',
  'data_dampak',
  'event',
  'izin_event',
  'kategori_event',
  'kerja_sama_tiket',
  'pengguna',
  'tiket',
];

const CANONICAL_QUERIES = {
  pengguna: 'SELECT id_pengguna, nama, email, kata_sandi_hash, peran FROM pengguna ORDER BY id_pengguna',
  event:
    'SELECT id_event, nama_event, deskripsi, lokasi, tanggal_mulai, tanggal_selesai, harga_tiket, id_penyelenggara FROM event ORDER BY id_event',
  izin_event:
    'SELECT id_izin, id_event, id_pemroses, tanggal_pengajuan, status, catatan, tanggal_diproses FROM izin_event ORDER BY id_izin',
  kerja_sama_tiket:
    'SELECT id_kerja_sama, id_event, id_pemroses, jumlah_tiket_diajukan, keterangan, tanggal_pengajuan, status, tanggal_diproses FROM kerja_sama_tiket ORDER BY id_kerja_sama',
  tiket:
    'SELECT id_tiket, kode_tiket, id_event, id_pemesan, jumlah, harga_satuan, tanggal_pesan FROM tiket ORDER BY id_tiket',
  data_dampak:
    'SELECT id_dampak, id_event, id_pencatat, tanggal_catat, jumlah_pengunjung, lama_tinggal_hari, pengeluaran_rata_rata, persepsi_warga_persen, sumber_data FROM data_dampak ORDER BY id_dampak',
};

async function assertOnTestDb(conn) {
  const [[row]] = await conn.query('SELECT DATABASE() AS current_db');
  assert.equal(
    row.current_db,
    TEST_DB,
    `SAFETY ABORT: Koneksi berada pada '${row.current_db}', bukan '${TEST_DB}'!`,
  );
  assert.notEqual(row.current_db, MAIN_DB, 'SAFETY ABORT: Dilarang menyentuh database utama!');
}

async function listTables(conn) {
  const [rows] = await conn.query('SHOW TABLES');
  return rows.map((r) => Object.values(r)[0]).sort();
}

async function captureCanonicalDataset(conn) {
  const snapshot = {};
  const counts = {};
  for (const [tbl, sql] of Object.entries(CANONICAL_QUERIES)) {
    const [rows] = await conn.query(sql);
    snapshot[tbl] = rows;
    counts[tbl] = rows.length;
  }
  const digest = crypto.createHash('sha256').update(JSON.stringify(snapshot)).digest('hex');
  return { snapshot, counts, digest };
}

async function expectSqlFailure(conn, label, sql, params = [], expectedErrnos = []) {
  let failed = false;
  let capturedErr = null;
  try {
    await conn.query(sql, params);
  } catch (err) {
    failed = true;
    capturedErr = err;
  }
  assert.equal(failed, true, `Seharusnya GAGAL namun justru BERHASIL: ${label}`);
  if (expectedErrnos.length > 0) {
    assert.ok(
      expectedErrnos.includes(capturedErr.errno),
      `Errno tidak sesuai untuk [${label}]: dapat ${capturedErr.errno} (${capturedErr.code}), harap salah satu dari [${expectedErrnos.join(', ')}] — ${capturedErr.message}`,
    );
  }
  return {
    label,
    errno: capturedErr.errno,
    code: capturedErr.code,
    message: capturedErr.sqlMessage || capturedErr.message,
  };
}

async function readMainDbSummary() {
  const roConn = await mysql.createConnection({
    host: config.db.host,
    port: config.db.port,
    user: config.db.user,
    password: config.db.password,
    database: MAIN_DB,
    dateStrings: true,
    decimalNumbers: true,
  });
  try {
    const tables = await listTables(roConn);
    const { counts, digest } = await captureCanonicalDataset(roConn);
    return { tables, counts, digest };
  } finally {
    await roConn.end();
  }
}

async function main() {
  const report = {
    engine: null,
    mainDbBefore: null,
    mainDbAfter: null,
    backupVerification: null,
    initialTestDb: null,
    upMigration: null,
    constraintChecks: [],
    acceptedChecks: [],
    apiCompatibility: [],
    preRollbackNewDataInventory: null,
    downRollback: null,
    reUpMigration: null,
  };

  // 0. Catat kondisi awal database utama secara read-only
  report.mainDbBefore = await readMainDbSummary();
  assert.deepEqual(report.mainDbBefore.tables, CORE_6_TABLES, 'Database utama harus memiliki 6 tabel asli');

  // 1. Uji prosedur Backup mysqldump dari event_wisata_app ke berkas sementara di luar Git
  const tempDumpFile = path.join(os.tmpdir(), `eventjogja_phase6c_verify_${Date.now()}.sql`);
  const adminConn = await mysql.createConnection({
    host: config.db.host,
    port: config.db.port,
    user: config.db.user,
    password: config.db.password,
    multipleStatements: true,
    dateStrings: true,
    decimalNumbers: true,
  });

  const origPool = db.pool;

  try {
    const [[engineInfo]] = await adminConn.query(
      'SELECT VERSION() AS version, @@sql_mode AS sql_mode, @@character_set_server AS charset, @@collation_server AS collation',
    );
    report.engine = engineInfo;

    const dumpArgs = [
      '-h',
      config.db.host,
      '-P',
      String(config.db.port),
      '-u',
      config.db.user,
      ...(config.db.password ? [`-p${config.db.password}`] : []),
      '--single-transaction',
      '--routines',
      '--triggers',
      '--no-tablespaces',
      '--default-character-set=utf8mb4',
      MAIN_DB,
      `--result-file=${tempDumpFile}`,
    ];
    execFileSync(MYSQLDUMP_BIN, dumpArgs, { stdio: 'pipe' });

    const dumpStat = fs.statSync(tempDumpFile);
    const dumpContent = fs.readFileSync(tempDumpFile, 'utf8');
    assert.ok(dumpStat.size > 1000, 'Ukuran berkas backup harus > 1 KB');
    assert.match(dumpContent, /Dump completed on/, 'Berkas backup harus memiliki penanda Dump completed on');
    report.backupVerification = {
      bytes: dumpStat.size,
      completedMarkerFound: true,
      storedOutsideGit: !tempDumpFile.startsWith(path.resolve(__dirname, '..', '..')),
    };

    // 2. Buat database pengujian TERISOLASI event_wisata_mig_test & restore hasil backup
    await adminConn.query(`DROP DATABASE IF EXISTS \`${TEST_DB}\``);
    await adminConn.query(`CREATE DATABASE \`${TEST_DB}\` DEFAULT CHARACTER SET utf8mb4`);
    await adminConn.changeUser({ database: TEST_DB });
    await assertOnTestDb(adminConn);

    await adminConn.query(dumpContent);
    await assertOnTestDb(adminConn);

    const initialTables = await listTables(adminConn);
    assert.deepEqual(initialTables, CORE_6_TABLES);
    const beforeDataset = await captureCanonicalDataset(adminConn);
    assert.equal(
      beforeDataset.digest,
      report.mainDbBefore.digest,
      'Restore ke event_wisata_mig_test harus identik 100% dengan data awal event_wisata_app',
    );
    report.initialTestDb = {
      database: TEST_DB,
      tables: initialTables,
      counts: beforeDataset.counts,
      sha256: beforeDataset.digest,
    };

    // 3. Jalankan Migrasi UP pada event_wisata_mig_test
    await assertOnTestDb(adminConn);
    const upSql = fs.readFileSync(UP_SQL_PATH, 'utf8');
    await adminConn.query(upSql);

    const tablesAfterUp = await listTables(adminConn);
    assert.deepEqual(tablesAfterUp, EXPECTED_8_TABLES, 'Migrasi UP harus menghasilkan tepat 8 tabel');

    const afterUpCore = await captureCanonicalDataset(adminConn);
    assert.deepEqual(
      afterUpCore.snapshot,
      beforeDataset.snapshot,
      'Seluruh baris & nilai kolom 6 tabel awal wajib utuh tanpa perubahan setelah UP',
    );

    const [[katCount]] = await adminConn.query('SELECT COUNT(*) AS total FROM kategori_event');
    assert.equal(Number(katCount.total), 9, 'Tabel kategori_event harus berisi 9 kategori awal');

    const [[activeUsersCount]] = await adminConn.query(
      "SELECT COUNT(*) AS total FROM pengguna WHERE status_akun = 'aktif' AND created_at IS NOT NULL",
    );
    assert.equal(
      Number(activeUsersCount.total),
      beforeDataset.counts.pengguna,
      'Seluruh pengguna lama harus memperoleh default status_akun = aktif dan created_at terisi',
    );

    report.upMigration = {
      tablesCount: tablesAfterUp.length,
      tables: tablesAfterUp,
      coreDataSha256Match: afterUpCore.digest === beforeDataset.digest,
      coreDataSha256: afterUpCore.digest,
      seededCategories: Number(katCount.total),
    };

    // 4. Uji Constraint, Foreign Key, & Kasus Bisnis Baru pada event_wisata_mig_test
    await assertOnTestDb(adminConn);

    // 4A. Kategori Event & FK ON DELETE RESTRICT
    report.constraintChecks.push(
      await expectSqlFailure(
        adminConn,
        'Kategori duplikat ditolak (uq_kategori_nama)',
        "INSERT INTO kategori_event (nama_kategori, status) VALUES ('Musik', 'aktif')",
        [],
        [1062],
      ),
    );
    report.constraintChecks.push(
      await expectSqlFailure(
        adminConn,
        'Status kategori tidak valid ditolak (chk_kategori_status)',
        "INSERT INTO kategori_event (nama_kategori, status) VALUES ('Kategori Uji Invalid', 'arsip')",
        [],
        [4025, 3819],
      ),
    );
    report.constraintChecks.push(
      await expectSqlFailure(
        adminConn,
        'FK event.id_kategori tidak ada ditolak (fk_event_kategori)',
        'UPDATE event SET id_kategori = 999 WHERE id_event = 1',
        [],
        [1452],
      ),
    );

    await adminConn.query(
      "UPDATE event SET id_kategori = 1, jam_mulai = '10:00:00', jam_selesai = '21:00:00', latitude = -7.8000600, longitude = 110.3532400 WHERE id_event = 1",
    );
    report.acceptedChecks.push('Event multi-hari (ARTJOG) berhasil dikaitkan ke kategori #1 beserta jam & pasangan koordinat');

    report.constraintChecks.push(
      await expectSqlFailure(
        adminConn,
        'Hapus kategori yang masih dipakai event ditolak (ON DELETE RESTRICT)',
        'DELETE FROM kategori_event WHERE id_kategori = 1',
        [],
        [1451],
      ),
    );

    // 4B. Event jam_mulai / jam_selesai (1 hari, terbuka, multi-hari, lintas tengah malam) & pasangan koordinat
    const [insOneDay] = await adminConn.query(
      `INSERT INTO event (nama_event, lokasi, latitude, longitude, tanggal_mulai, tanggal_selesai, jam_mulai, jam_selesai, harga_tiket, id_penyelenggara, id_kategori)
       VALUES ('Uji Satu Hari', 'Kotagede', -7.8277000, 110.3997000, '2027-05-10', '2027-05-10', '08:30:00', '16:00:00', 0, 1, 8)`,
    );
    const [insOpenEnd] = await adminConn.query(
      `INSERT INTO event (nama_event, lokasi, tanggal_mulai, tanggal_selesai, jam_mulai, jam_selesai, harga_tiket, id_penyelenggara, id_kategori)
       VALUES ('Wayang Semalam Suntuk Terbuka', 'Alun-Alun Selatan', '2027-07-01', '2027-07-01', '19:30:00', NULL, 0, 3, 1)`,
    );
    const [insMidnight] = await adminConn.query(
      `INSERT INTO event (nama_event, lokasi, tanggal_mulai, tanggal_selesai, jam_mulai, jam_selesai, harga_tiket, id_penyelenggara, id_kategori)
       VALUES ('Malam Tahun Baru Jogja Lintas Tengah Malam', 'Titik Nol Kilometer', '2027-12-31', '2028-01-01', '20:30:00', '01:30:00', 0, 3, 4)`,
    );
    report.acceptedChecks.push(
      'Event 1 hari (08:30-16:00), jam selesai terbuka (19:30-NULL), dan event lintas tengah malam (2027-12-31 20:30 s.d. 2028-01-01 01:30) diterima',
    );

    report.constraintChecks.push(
      await expectSqlFailure(
        adminConn,
        'Event 1 hari dengan jam_selesai < jam_mulai ditolak (chk_event_jam_urutan)',
        `INSERT INTO event (nama_event, lokasi, tanggal_mulai, tanggal_selesai, jam_mulai, jam_selesai, harga_tiket, id_penyelenggara)
         VALUES ('Jam Terbalik', 'Malioboro', '2027-05-10', '2027-05-10', '17:00:00', '09:00:00', 0, 1)`,
        [],
        [4025, 3819],
      ),
    );
    report.constraintChecks.push(
      await expectSqlFailure(
        adminConn,
        'Event dengan jam_selesai terisi tetapi jam_mulai NULL ditolak (chk_event_jam_lengkap)',
        `INSERT INTO event (nama_event, lokasi, tanggal_mulai, tanggal_selesai, jam_mulai, jam_selesai, harga_tiket, id_penyelenggara)
         VALUES ('Tanpa Jam Mulai', 'Malioboro', '2027-05-10', '2027-05-10', NULL, '21:00:00', 0, 1)`,
        [],
        [4025, 3819],
      ),
    );
    report.constraintChecks.push(
      await expectSqlFailure(
        adminConn,
        'Koordinat hanya latitude tanpa longitude ditolak (chk_event_koordinat_pasangan)',
        'UPDATE event SET latitude = -7.7956000, longitude = NULL WHERE id_event = 2',
        [],
        [4025, 3819],
      ),
    );
    report.constraintChecks.push(
      await expectSqlFailure(
        adminConn,
        'Koordinat hanya longitude tanpa latitude ditolak (chk_event_koordinat_pasangan)',
        'UPDATE event SET latitude = NULL, longitude = 110.3695000 WHERE id_event = 2',
        [],
        [4025, 3819],
      ),
    );
    report.constraintChecks.push(
      await expectSqlFailure(
        adminConn,
        'Latitude di luar rentang [-90, 90] ditolak (chk_event_latitude)',
        'UPDATE event SET latitude = -95.1234567, longitude = 110.3695000 WHERE id_event = 2',
        [],
        [4025, 3819],
      ),
    );

    // 4C. izin_event: Pemisahan disetujui sistem vs surat resmi diterbitkan
    await adminConn.query(
      "UPDATE izin_event SET nomor_surat = '556/001/DISP-YK/2026', pejabat_pengesah = 'Hartono, M.Si.', tanggal_terbit = '2026-03-12' WHERE id_izin = 1",
    );
    report.acceptedChecks.push(
      'Izin disetujui (#1) berhasil dilengkapi nomor_surat, pejabat_pengesah, dan tanggal_terbit resmi; izin disetujui lain (#2, #3) tetap sah tanpa surat resmi (mode simulasi)',
    );

    report.constraintChecks.push(
      await expectSqlFailure(
        adminConn,
        'Nomor surat duplikat ditolak (uq_izin_nomor_surat)',
        "UPDATE izin_event SET nomor_surat = '556/001/DISP-YK/2026', pejabat_pengesah = 'Hartono, M.Si.', tanggal_terbit = '2026-04-21' WHERE id_izin = 2",
        [],
        [1062],
      ),
    );
    report.constraintChecks.push(
      await expectSqlFailure(
        adminConn,
        'Penerbitan surat parsial tanpa tanggal_terbit ditolak (chk_izin_penerbitan_resmi)',
        "UPDATE izin_event SET nomor_surat = '556/002/DISP-YK/2026', pejabat_pengesah = 'Hartono, M.Si.', tanggal_terbit = NULL WHERE id_izin = 2",
        [],
        [4025, 3819],
      ),
    );
    report.constraintChecks.push(
      await expectSqlFailure(
        adminConn,
        'Penerbitan surat pada izin berstatus ditolak (#4) ditolak (chk_izin_penerbitan_resmi)',
        "UPDATE izin_event SET nomor_surat = '556/004/DISP-YK/2026', pejabat_pengesah = 'Hartono, M.Si.', tanggal_terbit = '2026-08-10' WHERE id_izin = 4",
        [],
        [4025, 3819],
      ),
    );
    report.constraintChecks.push(
      await expectSqlFailure(
        adminConn,
        'tanggal_terbit mendahului tanggal_diproses ditolak (chk_izin_penerbitan_resmi)',
        "UPDATE izin_event SET nomor_surat = '556/003/DISP-YK/2026', pejabat_pengesah = 'Hartono, M.Si.', tanggal_terbit = '2026-05-05' WHERE id_izin = 3",
        [],
        [4025, 3819],
      ),
    );

    // 4D. pengguna: Role admin & status_akun
    const [insAdmin] = await adminConn.query(
      "INSERT INTO pengguna (nama, email, kata_sandi_hash, peran, status_akun) VALUES ('Admin Sistem Pemkot', 'admin.uji@jogjakota.go.id', '$2b$10$abcdefghijklmnopqrstuv1234567890123456789012345678901', 'admin', 'aktif')",
    );
    const tempAdminId = insAdmin.insertId;
    report.acceptedChecks.push(`Pembuatan akun role 'admin' (id=${tempAdminId}) diterima oleh chk_pengguna_peran`);

    report.constraintChecks.push(
      await expectSqlFailure(
        adminConn,
        'Peran pengguna tidak dikenal (superadmin) ditolak (chk_pengguna_peran)',
        "INSERT INTO pengguna (nama, email, kata_sandi_hash, peran) VALUES ('X', 'x@jogjakota.go.id', 'hash', 'superadmin')",
        [],
        [4025, 3819],
      ),
    );
    report.constraintChecks.push(
      await expectSqlFailure(
        adminConn,
        'status_akun tidak valid (dibekukan) ditolak (chk_pengguna_status_akun)',
        'UPDATE pengguna SET status_akun = ? WHERE id_pengguna = ?',
        ['dibekukan', tempAdminId],
        [4025, 3819],
      ),
    );

    // 4E. audit_log & Pelestarian Snapshot Identitas Historis Pelaku
    const [insLog1] = await adminConn.query(
      `INSERT INTO audit_log (id_pengguna, nama_pengguna_snapshot, peran_snapshot, aktivitas, modul, id_referensi, deskripsi, status)
       VALUES (?, 'Admin Sistem Pemkot', 'admin', 'MANAGE_KATEGORI', 'kategori', '1', 'Memperbarui deskripsi kategori Seni dan Budaya', 'berhasil')`,
      [tempAdminId],
    );
    await adminConn.query(
      `INSERT INTO audit_log (id_pengguna, nama_pengguna_snapshot, peran_snapshot, aktivitas, modul, id_referensi, deskripsi, status)
       VALUES (4, 'Rani Staf Dinas', 'staf', 'APPROVE_IZIN', 'perizinan', '1', 'Menyetujui pengajuan izin event ARTJOG 2026', 'berhasil')`,
    );

    report.constraintChecks.push(
      await expectSqlFailure(
        adminConn,
        'Status audit_log tidak valid (pending) ditolak (chk_audit_status)',
        "INSERT INTO audit_log (aktivitas, modul, deskripsi, status) VALUES ('LOGIN', 'autentikasi', 'Uji', 'pending')",
        [],
        [4025, 3819],
      ),
    );
    report.constraintChecks.push(
      await expectSqlFailure(
        adminConn,
        'peran_snapshot tidak valid (root) ditolak (chk_audit_peran_snapshot)',
        "INSERT INTO audit_log (peran_snapshot, aktivitas, modul, deskripsi, status) VALUES ('root', 'LOGIN', 'autentikasi', 'Uji', 'gagal')",
        [],
        [4025, 3819],
      ),
    );

    // Ubah nama lalu hapus akun admin sementara -> verifikasi ON DELETE SET NULL mempertahankan snapshot!
    await adminConn.query("UPDATE pengguna SET nama = 'Nama Berubah Sebelum Hapus', status_akun = 'nonaktif' WHERE id_pengguna = ?", [
      tempAdminId,
    ]);
    await adminConn.query('DELETE FROM pengguna WHERE id_pengguna = ?', [tempAdminId]);

    const [[preservedLog]] = await adminConn.query(
      'SELECT id_pengguna, nama_pengguna_snapshot, peran_snapshot, aktivitas FROM audit_log WHERE id_log = ?',
      [insLog1.insertId],
    );
    assert.equal(preservedLog.id_pengguna, null, 'FK audit_log.id_pengguna harus menjadi NULL saat pengguna dihapus');
    assert.equal(
      preservedLog.nama_pengguna_snapshot,
      'Admin Sistem Pemkot',
      'nama_pengguna_snapshot harus tetap menyimpan identitas historis saat aksi terjadi',
    );
    assert.equal(preservedLog.peran_snapshot, 'admin', 'peran_snapshot harus tetap menyimpan peran historis');
    report.acceptedChecks.push(
      'Snapshot historis audit_log (nama_pengguna_snapshot & peran_snapshot) terbukti tetap utuh meskipun akun pelaku diubah namanya lalu dihapus (ON DELETE SET NULL)',
    );

    // 5. Verifikasi Kompatibilitas Endpoint Backend Existing terhadap Skema 8 Tabel di event_wisata_mig_test
    assert.equal(config.db.database, TEST_DB, 'Pool aplikasi wajib mengarah ke database pengujian terisolasi');
    const app = createApp();
    const tokPenyelenggara = `Bearer ${signToken({ id_pengguna: 1, peran: 'penyelenggara' })}`;
    const tokStaf = `Bearer ${signToken({ id_pengguna: 4, peran: 'staf' })}`;
    const tokKepala = `Bearer ${signToken({ id_pengguna: 6, peran: 'kepala' })}`;
    const tokWisatawan = `Bearer ${signToken({ id_pengguna: 7, peran: 'wisatawan' })}`;

    try {
      const apiProbes = [
        ['GET /api/health', () => request(app).get('/api/health'), 200],
        ['GET /api/events (publik)', () => request(app).get('/api/events'), 200],
        ['GET /api/events/1 (detail publik)', () => request(app).get('/api/events/1'), 200],
        [
          'GET /api/events?scope=saya (penyelenggara)',
          () => request(app).get('/api/events?scope=saya').set('Authorization', tokPenyelenggara),
          200,
        ],
        [
          'GET /api/penyelenggara/ringkasan',
          () => request(app).get('/api/penyelenggara/ringkasan').set('Authorization', tokPenyelenggara),
          200,
        ],
        ['GET /api/izin (kepala dinas)', () => request(app).get('/api/izin').set('Authorization', tokKepala), 200],
        [
          'GET /api/kerja-sama (staf dinas)',
          () => request(app).get('/api/kerja-sama').set('Authorization', tokStaf),
          200,
        ],
        ['GET /api/dampak (staf dinas)', () => request(app).get('/api/dampak').set('Authorization', tokStaf), 200],
        [
          'GET /api/dampak/event-tanpa-data',
          () => request(app).get('/api/dampak/event-tanpa-data').set('Authorization', tokStaf),
          200,
        ],
        [
          'GET /api/dashboard/ringkasan-eksekutif',
          () => request(app).get('/api/dashboard/ringkasan-eksekutif').set('Authorization', tokKepala),
          200,
        ],
        ['GET /api/tiket/saya (wisatawan)', () => request(app).get('/api/tiket/saya').set('Authorization', tokWisatawan), 200],
        ['GET /api/auth/me', () => request(app).get('/api/auth/me').set('Authorization', tokKepala), 200],
        [
          'POST /api/auth/register menolak peran admin (400)',
          () =>
            request(app)
              .post('/api/auth/register')
              .send({ nama: 'Admin Ilegal', email: 'ilegal@mail.id', kata_sandi: 'password123', peran: 'admin' }),
          400,
        ],
      ];

      for (const [name, fn, expectedStatus] of apiProbes) {
        const res = await fn();
        assert.equal(res.status, expectedStatus, `Endpoint gagal pada skema 8 tabel: ${name} -> ${res.status}`);
        report.apiCompatibility.push({ endpoint: name, status: res.status, expected: expectedStatus });
      }
    } finally {
      await db.pool.end();
    }

    // 6. Bersihkan hanya 3 baris event uji sementara (insOneDay, insOpenEnd, insMidnight),
    //    tetapi BIARKAN data v2 pada kategori_event, audit_log, event #1 (id_kategori, jam, lat/lon),
    //    dan izin_event #1 (nomor_surat, pejabat_pengesah, tanggal_terbit) untuk membuktikan dampak Rollback DOWN!
    await assertOnTestDb(adminConn);
    await adminConn.query('DELETE FROM event WHERE id_event IN (?, ?, ?)', [
      insOneDay.insertId,
      insOpenEnd.insertId,
      insMidnight.insertId,
    ]);

    const [[auditBeforeDown]] = await adminConn.query('SELECT COUNT(*) AS total FROM audit_log');
    const [[katBeforeDown]] = await adminConn.query('SELECT COUNT(*) AS total FROM kategori_event');
    const [[evWithNewCols]] = await adminConn.query(
      'SELECT COUNT(*) AS total FROM event WHERE id_kategori IS NOT NULL OR jam_mulai IS NOT NULL OR latitude IS NOT NULL',
    );
    const [[izinWithSurat]] = await adminConn.query(
      'SELECT COUNT(*) AS total FROM izin_event WHERE nomor_surat IS NOT NULL OR tanggal_terbit IS NOT NULL',
    );
    report.preRollbackNewDataInventory = {
      kategori_event_rows_dropped_on_rollback: Number(katBeforeDown.total),
      audit_log_rows_dropped_on_rollback: Number(auditBeforeDown.total),
      event_rows_with_v2_columns_dropped_on_rollback: Number(evWithNewCols.total),
      izin_event_rows_with_v2_columns_dropped_on_rollback: Number(izinWithSurat.total),
    };

    // 7. Jalankan Rollback DOWN pada event_wisata_mig_test
    await assertOnTestDb(adminConn);
    const downSql = fs.readFileSync(DOWN_SQL_PATH, 'utf8');
    await adminConn.query(downSql);

    const tablesAfterDown = await listTables(adminConn);
    assert.deepEqual(tablesAfterDown, CORE_6_TABLES, 'Rollback DOWN harus mengembalikan skema tepat menjadi 6 tabel');

    const afterDownCore = await captureCanonicalDataset(adminConn);
    assert.deepEqual(
      afterDownCore.snapshot,
      beforeDataset.snapshot,
      'Seluruh data asli pada 6 tabel awal harus identik 100% setelah Rollback DOWN',
    );
    report.downRollback = {
      tablesCount: tablesAfterDown.length,
      tables: tablesAfterDown,
      coreDataSha256Match: afterDownCore.digest === beforeDataset.digest,
      coreDataSha256: afterDownCore.digest,
      counts: afterDownCore.counts,
    };

    // 8. Uji Migrasi Ulang (Re-UP) Setelah Rollback pada event_wisata_mig_test
    await assertOnTestDb(adminConn);
    await adminConn.query(upSql);

    const tablesAfterReUp = await listTables(adminConn);
    assert.deepEqual(tablesAfterReUp, EXPECTED_8_TABLES, 'Migrasi ulang (Re-UP) harus kembali menghasilkan 8 tabel');
    const afterReUpCore = await captureCanonicalDataset(adminConn);
    assert.deepEqual(afterReUpCore.snapshot, beforeDataset.snapshot);
    const [[katReUp]] = await adminConn.query('SELECT COUNT(*) AS total FROM kategori_event');
    assert.equal(Number(katReUp.total), 9);

    report.reUpMigration = {
      tablesCount: tablesAfterReUp.length,
      tables: tablesAfterReUp,
      coreDataSha256Match: afterReUpCore.digest === beforeDataset.digest,
      seededCategories: Number(katReUp.total),
    };

    // Hapus database uji sementara setelah seluruh tahapan terbukti lulus
    await adminConn.query(`DROP DATABASE IF EXISTS \`${TEST_DB}\``);
  } finally {
    if (fs.existsSync(tempDumpFile)) {
      fs.unlinkSync(tempDumpFile);
    }
    await adminConn.end();
  }

  // 9. Verifikasi akhir: Database utama event_wisata_app TIDAK TERSENTUH sama sekali
  report.mainDbAfter = await readMainDbSummary();
  assert.deepEqual(report.mainDbAfter.tables, CORE_6_TABLES);
  assert.equal(
    report.mainDbAfter.digest,
    report.mainDbBefore.digest,
    'SAFETY CHECK: Digest SHA-256 database utama event_wisata_app harus identik sebelum dan sesudah pengujian!',
  );

  console.log(JSON.stringify({ ok: true, report }, null, 2));
}

main().catch((err) => {
  console.error('MIGRATION_VALIDATION_FAILED:', err);
  process.exit(1);
});
