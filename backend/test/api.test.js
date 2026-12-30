// Tes API tanpa MySQL: pool.query diganti stub supaya yang diuji adalah autentikasi, otorisasi,
// validasi, dan logika bisnis di route. Tes terhadap database asli dijalankan manual (lihat README).
process.env.NODE_ENV = 'test';

const { test, beforeEach } = require('node:test');
const assert = require('node:assert/strict');
const request = require('supertest');
const bcrypt = require('bcryptjs');

const db = require('../src/db');
const { createApp } = require('../src/app');
const { signToken } = require('../src/middleware/auth');
const geocodeRoute = require('../src/routes/geocode');

const app = createApp();
const token = (id, peran) => `Bearer ${signToken({ id_pengguna: id, peran })}`;
const T = {
  penyelenggara: token(2, 'penyelenggara'),
  staf: token(4, 'staf'),
  kepala: token(6, 'kepala'),
  wisatawan: token(7, 'wisatawan'),
};

let panggilan;
function stubQuery(handler) {
  db.pool.query = async (sql, params) => {
    panggilan.push({ sql: sql.replace(/\s+/g, ' ').trim(), params });
    const hasil = await handler(sql.replace(/\s+/g, ' ').trim(), params);
    return [hasil, []];
  };
}
beforeEach(() => {
  panggilan = [];
  stubQuery(() => {
    throw new Error('query tidak diharapkan');
  });
});

test('GET /api/health', async () => {
  const res = await request(app).get('/api/health');
  assert.equal(res.status, 200);
  assert.equal(res.body.data.status, 'ok');
});

test('rute tidak dikenal -> 404 berformat error', async () => {
  const res = await request(app).get('/api/tidak-ada');
  assert.equal(res.status, 404);
  assert.equal(res.body.error.kode, 'RUTE_TIDAK_ADA');
});

test('body JSON rusak -> 400', async () => {
  const res = await request(app).post('/api/auth/login').set('Content-Type', 'application/json').send('{rusak');
  assert.equal(res.status, 400);
  assert.equal(res.body.error.kode, 'JSON_TIDAK_VALID');
});

test('endpoint terlindungi tanpa token -> 401', async () => {
  for (const [metode, url] of [
    ['post', '/api/events'],
    ['get', '/api/izin'],
    ['get', '/api/dashboard/ringkasan-event'],
    ['get', '/api/tiket/saya'],
    ['get', '/api/dampak'],
  ]) {
    const res = await request(app)[metode](url);
    assert.equal(res.status, 401, `${metode} ${url}`);
  }
});

test('token palsu -> 401', async () => {
  const res = await request(app).get('/api/auth/me').set('Authorization', 'Bearer abc.def.ghi');
  assert.equal(res.status, 401);
});

test('peran salah -> 403', async () => {
  const kasus = [
    ['post', '/api/events', T.wisatawan],
    ['post', '/api/tiket', T.penyelenggara],
    ['get', '/api/dashboard/ringkasan-event', T.wisatawan],
    ['get', '/api/dashboard/ringkasan-event', T.penyelenggara],
    ['post', '/api/dampak', T.kepala],
    ['patch', '/api/izin/1/proses', T.kepala],
    ['get', '/api/izin', T.wisatawan],
  ];
  for (const [metode, url, auth] of kasus) {
    const res = await request(app)[metode](url).set('Authorization', auth).send({});
    assert.equal(res.status, 403, `${metode} ${url}`);
  }
});

test('register: peran staf/kepala ditolak, sandi pendek ditolak', async () => {
  let res = await request(app)
    .post('/api/auth/register')
    .send({ nama: 'X', email: 'x@mail.id', kata_sandi: 'panjangsekali', peran: 'staf' });
  assert.equal(res.status, 400);
  res = await request(app).post('/api/auth/register').send({ nama: 'X', email: 'x@mail.id', kata_sandi: 'pendek' });
  assert.equal(res.status, 400);
  assert.equal(panggilan.length, 0);
});

test('register sukses: tidak membocorkan hash, peran bawaan wisatawan', async () => {
  stubQuery((sql, params) => {
    assert.match(sql, /^INSERT INTO pengguna/);
    assert.notEqual(params[2], 'password123');
    return { insertId: 12 };
  });
  const res = await request(app)
    .post('/api/auth/register')
    .send({ nama: 'Budi', email: 'BUDI@Mail.id', kata_sandi: 'password123' });
  assert.equal(res.status, 201);
  assert.equal(res.body.data.pengguna.peran, 'wisatawan');
  assert.equal(res.body.data.pengguna.email, 'budi@mail.id');
  assert.ok(res.body.data.token);
  assert.equal(JSON.stringify(res.body).includes('hash'), false);
});

test('email duplikat -> 409', async () => {
  stubQuery(() => {
    throw Object.assign(new Error('dup'), { code: 'ER_DUP_ENTRY' });
  });
  const res = await request(app)
    .post('/api/auth/register')
    .send({ nama: 'Budi', email: 'budi@mail.id', kata_sandi: 'password123' });
  assert.equal(res.status, 409);
});

test('login: salah sandi / email tidak ada / hash palsu seed -> 401 sama', async () => {
  const hash = await bcrypt.hash('benar-benar', 4);
  const baris = { id_pengguna: 1, nama: 'A', email: 'a@mail.id', peran: 'wisatawan' };
  for (const rows of [[], [{ ...baris, kata_sandi_hash: hash }], [{ ...baris, kata_sandi_hash: 'hash-01' }]]) {
    stubQuery(() => rows);
    const res = await request(app)
      .post('/api/auth/login')
      .send({ email: 'a@mail.id', kata_sandi: 'salah-salah', peran: 'wisatawan' });
    assert.equal(res.status, 401);
    assert.equal(res.body.error.pesan, 'Email atau kata sandi salah');
    assert.equal(res.body.data, undefined);
  }
});

test('login sukses mengembalikan token yang dipakai di /auth/me', async () => {
  const hash = await bcrypt.hash('benar-benar', 4);
  const baris = { id_pengguna: 1, nama: 'A', email: 'a@mail.id', peran: 'wisatawan', kata_sandi_hash: hash };
  stubQuery(() => [baris]);
  const login = await request(app)
    .post('/api/auth/login')
    .send({ email: 'a@mail.id', kata_sandi: 'benar-benar', peran: 'wisatawan' });
  assert.equal(login.status, 200);
  const me = await request(app).get('/api/auth/me').set('Authorization', `Bearer ${login.body.data.token}`);
  assert.equal(me.status, 200);
  assert.equal(me.body.data.email, 'a@mail.id');
  assert.equal(JSON.stringify(me.body).includes('hash'), false);
});

// Login wajib mencocokkan portal (peran) yang dipilih dengan peran akun di database.
const PERAN_PORTAL = ['wisatawan', 'penyelenggara', 'staf', 'kepala'];

test('login: matriks 16 kombinasi akun x portal, hanya 4 yang cocok berhasil dan 12 lainnya 403 ROLE_MISMATCH', async () => {
  const hash = await bcrypt.hash('benar-benar', 4);
  let berhasil = 0;
  let ditolak = 0;
  for (const peranAkun of PERAN_PORTAL) {
    const baris = {
      id_pengguna: 10 + PERAN_PORTAL.indexOf(peranAkun),
      nama: `Akun ${peranAkun}`,
      email: `${peranAkun}@mail.id`,
      peran: peranAkun,
      kata_sandi_hash: hash,
    };
    for (const peranPortal of PERAN_PORTAL) {
      stubQuery(() => [baris]);
      const res = await request(app)
        .post('/api/auth/login')
        .send({ email: baris.email, kata_sandi: 'benar-benar', peran: peranPortal });
      const label = `akun ${peranAkun} + portal ${peranPortal}`;
      if (peranAkun === peranPortal) {
        assert.equal(res.status, 200, label);
        assert.equal(res.body.data.pengguna.peran, peranAkun, label);
        assert.ok(res.body.data.token, label);
        berhasil += 1;
      } else {
        assert.equal(res.status, 403, label);
        assert.equal(res.body.error.kode, 'ROLE_MISMATCH', label);
        assert.equal(
          res.body.error.pesan,
          'Akun Anda tidak sesuai dengan portal yang dipilih. Silakan pilih portal yang sesuai dengan peran akun Anda.',
          label,
        );
        // Login yang ditolak tidak boleh menghasilkan JWT atau data pengguna sama sekali.
        assert.equal(res.body.data, undefined, label);
        assert.equal(JSON.stringify(res.body).includes('token'), false, label);
        assert.equal(JSON.stringify(res.body).includes(peranAkun), false, `${label}: tidak membocorkan peran akun`);
        ditolak += 1;
      }
    }
  }
  assert.equal(berhasil, 4);
  assert.equal(ditolak, 12);
});

test('login: peran di JWT berasal dari database, bukan dari body request', async () => {
  const hash = await bcrypt.hash('benar-benar', 4);
  const baris = { id_pengguna: 4, nama: 'Rani', email: 'rani@dinpar.id', peran: 'staf', kata_sandi_hash: hash };
  stubQuery(() => [baris]);
  const res = await request(app)
    .post('/api/auth/login')
    .send({ email: 'rani@dinpar.id', kata_sandi: 'benar-benar', peran: 'staf', peran_db: 'kepala', id_pengguna: 6 });
  assert.equal(res.status, 200);
  const payload = JSON.parse(Buffer.from(res.body.data.token.split('.')[1], 'base64url').toString('utf8'));
  assert.equal(payload.peran, 'staf');
  assert.equal(payload.sub, '4');
});

test('login: kredensial salah dengan portal apa pun selalu 401 tanpa membocorkan peran akun', async () => {
  const hash = await bcrypt.hash('benar-benar', 4);
  const baris = { id_pengguna: 4, nama: 'Rani', email: 'rani@dinpar.id', peran: 'staf', kata_sandi_hash: hash };
  for (const peranPortal of PERAN_PORTAL) {
    stubQuery(() => [baris]);
    const salahSandi = await request(app)
      .post('/api/auth/login')
      .send({ email: 'rani@dinpar.id', kata_sandi: 'sandi-salah-1', peran: peranPortal });
    assert.equal(salahSandi.status, 401, `sandi salah + ${peranPortal}`);
    assert.equal(salahSandi.body.error.kode, 'LOGIN_GAGAL');
    assert.notEqual(salahSandi.body.error.kode, 'ROLE_MISMATCH');

    stubQuery(() => []);
    const emailSalah = await request(app)
      .post('/api/auth/login')
      .send({ email: 'tidak-ada@dinpar.id', kata_sandi: 'benar-benar', peran: peranPortal });
    assert.equal(emailSalah.status, 401, `email salah + ${peranPortal}`);
    assert.equal(emailSalah.body.error.kode, 'LOGIN_GAGAL');
  }
});

test('login: peran kosong, hilang, atau tidak valid -> 400 sebelum query database', async () => {
  const kasus = [
    { label: 'peran hilang', body: { email: 'a@mail.id', kata_sandi: 'benar-benar' } },
    { label: 'peran string kosong', body: { email: 'a@mail.id', kata_sandi: 'benar-benar', peran: '' } },
    { label: 'peran null', body: { email: 'a@mail.id', kata_sandi: 'benar-benar', peran: null } },
    { label: 'peran admin (tidak ada)', body: { email: 'a@mail.id', kata_sandi: 'benar-benar', peran: 'admin' } },
    { label: 'peran kapital', body: { email: 'a@mail.id', kata_sandi: 'benar-benar', peran: 'STAF' } },
    { label: 'peran bukan string', body: { email: 'a@mail.id', kata_sandi: 'benar-benar', peran: 123 } },
  ];
  for (const { label, body } of kasus) {
    const res = await request(app).post('/api/auth/login').send(body);
    assert.equal(res.status, 400, label);
    assert.equal(res.body.error.kode, 'VALIDASI_GAGAL', label);
    assert.equal(res.body.data, undefined, label);
  }
  assert.equal(panggilan.length, 0, 'tidak ada query database untuk request yang gagal validasi');
});

test('login yang ditolak ROLE_MISMATCH tidak menghasilkan token yang bisa dipakai ke /auth/me', async () => {
  const hash = await bcrypt.hash('benar-benar', 4);
  const baris = { id_pengguna: 6, nama: 'Hartono', email: 'hartono@dinpar.id', peran: 'kepala', kata_sandi_hash: hash };
  stubQuery(() => [baris]);
  const res = await request(app)
    .post('/api/auth/login')
    .send({ email: 'hartono@dinpar.id', kata_sandi: 'benar-benar', peran: 'staf' });
  assert.equal(res.status, 403);
  assert.equal(res.body.data?.token, undefined);
  const me = await request(app).get('/api/auth/me');
  assert.equal(me.status, 401);
});

test('buat event: tanggal selesai sebelum mulai & format salah -> 400', async () => {
  const dasar = { nama_event: 'E', lokasi: 'L', harga_tiket: 0 };
  let res = await request(app)
    .post('/api/events')
    .set('Authorization', T.penyelenggara)
    .send({ ...dasar, tanggal_mulai: '2026-12-10', tanggal_selesai: '2026-12-01' });
  assert.equal(res.status, 400);
  res = await request(app)
    .post('/api/events')
    .set('Authorization', T.penyelenggara)
    .send({ ...dasar, tanggal_mulai: '10/12/2026', tanggal_selesai: '2026-12-11' });
  assert.equal(res.status, 400);
  res = await request(app)
    .post('/api/events')
    .set('Authorization', T.penyelenggara)
    .send({ ...dasar, harga_tiket: -1, tanggal_mulai: '2026-02-30', tanggal_selesai: '2026-12-11' });
  assert.equal(res.status, 400);
  assert.equal(panggilan.length, 0);
});

test('buat event: id_penyelenggara diambil dari token, bukan body', async () => {
  const event = { id_event: 9, id_penyelenggara: 2, nama_event: 'E' };
  stubQuery((sql, params) => {
    if (sql.startsWith('INSERT INTO event')) {
      assert.equal(params[0].id_penyelenggara, 2);
      return { insertId: 9 };
    }
    return [event];
  });
  const res = await request(app)
    .post('/api/events')
    .set('Authorization', T.penyelenggara)
    .send({
      nama_event: 'E',
      lokasi: 'L',
      harga_tiket: 1000,
      tanggal_mulai: '2026-12-01',
      tanggal_selesai: '2026-12-02',
      id_penyelenggara: 99,
    });
  assert.equal(res.status, 201);
});

test('ubah event milik orang lain -> 403', async () => {
  stubQuery(() => [{ id_event: 1, id_penyelenggara: 3, tanggal_mulai: '2026-01-01', tanggal_selesai: '2026-01-02' }]);
  const res = await request(app).patch('/api/events/1').set('Authorization', T.penyelenggara).send({ lokasi: 'Baru' });
  assert.equal(res.status, 403);
});

test('ubah event: body kosong -> 400; tanggal gabungan tidak valid -> 400', async () => {
  let res = await request(app).patch('/api/events/1').set('Authorization', T.penyelenggara).send({});
  assert.equal(res.status, 400);
  stubQuery(() => [{ id_event: 1, id_penyelenggara: 2, tanggal_mulai: '2026-05-10', tanggal_selesai: '2026-05-12' }]);
  res = await request(app).patch('/api/events/1').set('Authorization', T.penyelenggara).send({ tanggal_selesai: '2026-05-01' });
  assert.equal(res.status, 400);
});

test('hapus event yang masih dirujuk -> 409', async () => {
  stubQuery((sql) => {
    if (sql.startsWith('DELETE')) throw Object.assign(new Error('fk'), { code: 'ER_ROW_IS_REFERENCED_2' });
    return [{ id_event: 1, id_penyelenggara: 2 }];
  });
  const res = await request(app).delete('/api/events/1').set('Authorization', T.penyelenggara);
  assert.equal(res.status, 409);
});

test('id bukan angka -> 400', async () => {
  const res = await request(app).get('/api/events/abc');
  assert.equal(res.status, 400);
});

test('proses izin: ditolak tanpa catatan -> 400', async () => {
  const res = await request(app).patch('/api/izin/1/proses').set('Authorization', T.staf).send({ status: 'ditolak' });
  assert.equal(res.status, 400);
});

test('proses izin yang sudah diproses -> 409', async () => {
  stubQuery((sql) => {
    if (sql.startsWith('UPDATE')) return { affectedRows: 0 };
    return [{ id_izin: 1, status: 'disetujui' }];
  });
  const res = await request(app).patch('/api/izin/1/proses').set('Authorization', T.staf).send({ status: 'disetujui' });
  assert.equal(res.status, 409);
});

test('proses izin sukses mengisi pemroses dari token', async () => {
  stubQuery((sql, params) => {
    if (sql.startsWith('UPDATE')) {
      assert.deepEqual(params.slice(0, 3), ['ditolak', 4, 'Dokumen kurang']);
      return { affectedRows: 1 };
    }
    return [{ id_izin: 1, status: 'ditolak' }];
  });
  const res = await request(app)
    .patch('/api/izin/1/proses')
    .set('Authorization', T.staf)
    .send({ status: 'ditolak', catatan: 'Dokumen kurang' });
  assert.equal(res.status, 200);
});

test('daftar izin penyelenggara dibatasi ke event miliknya; staf tidak', async () => {
  stubQuery(() => []);
  await request(app).get('/api/izin').set('Authorization', T.penyelenggara);
  assert.match(panggilan.at(-1).sql, /WHERE .*e\.id_penyelenggara = \?/);
  assert.equal(panggilan.at(-1).params[0], 2);
  await request(app).get('/api/izin').set('Authorization', T.staf);
  assert.doesNotMatch(panggilan.at(-1).sql, /WHERE .*e\.id_penyelenggara/);
});

test('ajukan izin: event milik orang lain -> 403; sudah ada yang aktif -> 409', async () => {
  stubQuery(() => [{ id_event: 1, id_penyelenggara: 3 }]);
  let res = await request(app).post('/api/events/1/izin').set('Authorization', T.penyelenggara).send({});
  assert.equal(res.status, 403);
  stubQuery((sql) => (sql.includes('FROM event e') ? [{ id_event: 1, id_penyelenggara: 2 }] : [{ id_izin: 5 }]));
  res = await request(app).post('/api/events/1/izin').set('Authorization', T.penyelenggara).send({});
  assert.equal(res.status, 409);
});

test('kerja sama: jumlah tiket harus > 0', async () => {
  const res = await request(app)
    .post('/api/events/1/kerja-sama')
    .set('Authorization', T.penyelenggara)
    .send({ jumlah_tiket_diajukan: 0 });
  assert.equal(res.status, 400);
});

function stubTransaksi(handler) {
  db.pool.getConnection = async () => ({
    beginTransaction: async () => {},
    commit: async () => {},
    rollback: async () => {},
    release: () => {},
    query: async (sql, params) => [await handler(sql.replace(/\s+/g, ' ').trim(), params), []],
  });
}

test('pesan tiket: jumlah tidak valid -> 400', async () => {
  for (const jumlah of [0, 21, 1.5, '2']) {
    const res = await request(app).post('/api/tiket').set('Authorization', T.wisatawan).send({ id_event: 1, jumlah });
    assert.equal(res.status, 400, String(jumlah));
  }
});

test('pesan tiket: event tidak ada 404, selesai 409, belum berizin 409, belum kerja sama 409, kuota habis 409', async () => {
  const kirim = () => request(app).post('/api/tiket').set('Authorization', T.wisatawan).send({ id_event: 1, jumlah: 2 });

  stubTransaksi(() => []);
  assert.equal((await kirim()).status, 404);

  stubTransaksi(() => [{ harga_tiket: 1000, masih_berlaku: 0 }]);
  assert.equal((await kirim()).status, 409);

  stubTransaksi((sql) => (sql.includes('FROM event') ? [{ harga_tiket: 1000, masih_berlaku: 1 }] : []));
  let res = await kirim();
  assert.equal(res.status, 409);
  assert.match(res.body.error.pesan, /izin/);

  stubTransaksi((sql) => {
    if (sql.includes('FROM event')) return [{ harga_tiket: 1000, masih_berlaku: 1 }];
    if (sql.includes('FROM izin_event')) return [{ 1: 1 }];
    return [];
  });
  res = await kirim();
  assert.equal(res.status, 409);
  assert.match(res.body.error.pesan, /kerja sama/);

  stubTransaksi((sql) => {
    if (sql.includes('FROM event')) return [{ harga_tiket: 1000, masih_berlaku: 1 }];
    if (sql.includes('FROM izin_event')) return [{ 1: 1 }];
    if (sql.includes('FROM kerja_sama_tiket')) return [{ id_kerja_sama: 1, jumlah_tiket_diajukan: 10 }];
    if (sql.includes('FROM tiket')) return [{ terjual: 9 }];
    return [];
  });
  res = await kirim();
  assert.equal(res.status, 409);
  assert.match(res.body.error.pesan, /Kuota tiket/);
});

test('pesan tiket sukses & idempotency mencegah duplikasi pesanan', async () => {
  let insertCount = 0;
  let insert;
  stubTransaksi((sql, params) => {
    if (sql.includes('FROM event')) return [{ harga_tiket: 50000, masih_berlaku: 1 }];
    if (sql.includes('FROM izin_event')) return [{ 1: 1 }];
    if (sql.includes('FROM kerja_sama_tiket')) return [{ id_kerja_sama: 2, jumlah_tiket_diajukan: 100 }];
    if (sql.includes('FROM tiket')) return [{ terjual: 5 }];
    insertCount += 1;
    insert = params;
    return { insertId: 77 };
  });
  stubQuery(() => [{ id_tiket: 77, kode_tiket: 'TKT-X', jumlah: 2, harga_satuan: 50000, total: 100000 }]);
  const key = 'idem-key-123456';
  const res1 = await request(app)
    .post('/api/tiket')
    .set('Authorization', T.wisatawan)
    .set('Idempotency-Key', key)
    .send({ id_event: 3, jumlah: 2, harga_satuan: 1 });
  assert.equal(res1.status, 201);
  assert.match(insert[0], /^TKT-[0-9A-F]{10}$/);
  assert.deepEqual(insert.slice(1), [3, 7, 2, 50000]);

  const res2 = await request(app)
    .post('/api/tiket')
    .set('Authorization', T.wisatawan)
    .set('Idempotency-Key', key)
    .send({ id_event: 3, jumlah: 2 });
  assert.equal(res2.status, 201);
  assert.equal(res2.body.data.id_tiket, 77);
  assert.equal(insertCount, 1);
});

test('tiket milik wisatawan lain -> 403', async () => {
  stubQuery(() => [{ id_tiket: 1, id_event: 1, id_pemesan: 8 }]);
  const res = await request(app).get('/api/tiket/1').set('Authorization', T.wisatawan);
  assert.equal(res.status, 403);
});

test('data dampak: persepsi > 100, lama tinggal negatif -> 400', async () => {
  const dasar = { id_event: 1, tanggal_catat: '2026-09-10', jumlah_pengunjung: 10, lama_tinggal_hari: 1, pengeluaran_rata_rata: 1000 };
  for (const salah of [{ persepsi_warga_persen: 101 }, { lama_tinggal_hari: -1 }, { jumlah_pengunjung: -5 }]) {
    const res = await request(app).post('/api/dampak').set('Authorization', T.staf).send({ ...dasar, ...salah });
    assert.equal(res.status, 400, JSON.stringify(salah));
  }
});

test('data dampak: PATCH tidak menimpa sumber_data bila tidak dikirim', async () => {
  stubQuery((sql, params) => {
    if (sql.startsWith('UPDATE')) {
      assert.deepEqual(params[1], { jumlah_pengunjung: 5 });
      return { affectedRows: 1 };
    }
    return [{ id_dampak: 1 }];
  });
  const res = await request(app).patch('/api/dampak/1').set('Authorization', T.staf).send({ jumlah_pengunjung: 5 });
  assert.equal(res.status, 200);
});

test('data dampak: event tidak ada (FK) -> 400', async () => {
  stubQuery(() => {
    throw Object.assign(new Error('fk'), { code: 'ER_NO_REFERENCED_ROW_2' });
  });
  const res = await request(app)
    .post('/api/dampak')
    .set('Authorization', T.staf)
    .send({ id_event: 999, tanggal_catat: '2026-09-10', jumlah_pengunjung: 10, lama_tinggal_hari: 1, pengeluaran_rata_rata: 1000 });
  assert.equal(res.status, 400);
  assert.equal(res.body.error.kode, 'REFERENSI_TIDAK_ADA');
});

test('/dampak/event-tanpa-data tidak ditangkap oleh /dampak/:id', async () => {
  stubQuery(() => [{ id_event: 5, nama_event: 'Pasar Kangen Jogja' }]);
  const res = await request(app).get('/api/dampak/event-tanpa-data').set('Authorization', T.kepala);
  assert.equal(res.status, 200);
  assert.equal(res.body.data[0].id_event, 5);
});

test('dashboard: kepala dan staf boleh; min diteruskan sebagai parameter', async () => {
  stubQuery(() => []);
  for (const auth of [T.kepala, T.staf]) {
    const res = await request(app).get('/api/dashboard/event-laris?min=3').set('Authorization', auth);
    assert.equal(res.status, 200);
    assert.deepEqual(panggilan.at(-1).params, [3]);
  }
  const res = await request(app).get('/api/dashboard/event-laris?min=0').set('Authorization', T.kepala);
  assert.equal(res.status, 400);
});

test('daftar event publik: filter pencarian memakai placeholder dan hanya event disetujui', async () => {
  stubQuery(() => []);
  const res = await request(app).get("/api/events?q=%27%3B%20DROP%20TABLE%20event%3B--&limit=5");
  assert.equal(res.status, 200);
  assert.doesNotMatch(panggilan.at(-1).sql, /DROP/);
  assert.match(panggilan.at(-1).sql, /izin_event .*status = 'disetujui'/);
  assert.equal(panggilan.at(-1).params[0], "%'; DROP TABLE event;--%");
});

test('daftar event scope internal: wisatawan ditolak 403; penyelenggara/staf sesuai haknya', async () => {
  stubQuery(() => []);
  assert.equal((await request(app).get('/api/events?scope=semua').set('Authorization', T.wisatawan)).status, 403);
  assert.equal((await request(app).get('/api/events?scope=semua').set('Authorization', T.penyelenggara)).status, 403);
  assert.equal((await request(app).get('/api/events?scope=saya').set('Authorization', T.wisatawan)).status, 403);
  assert.equal((await request(app).get('/api/events?scope=semua').set('Authorization', T.staf)).status, 200);
  const resOrg = await request(app).get('/api/events?scope=saya').set('Authorization', T.penyelenggara);
  assert.equal(resOrg.status, 200);
  assert.equal(panggilan.at(-1).params[0], 2);
});

test('detail event belum berizin: tersembunyi untuk publik/orang lain, tampil untuk pemilik dan staf', async () => {
  stubQuery(() => [{ id_event: 5, id_penyelenggara: 2, status_izin: 'diajukan', masih_berlaku: 1 }]);
  assert.equal((await request(app).get('/api/events/5')).status, 404);
  assert.equal((await request(app).get('/api/events/5').set('Authorization', T.wisatawan)).status, 404);
  assert.equal((await request(app).get('/api/events/5').set('Authorization', token(3, 'penyelenggara'))).status, 404);
  assert.equal((await request(app).get('/api/events/5').set('Authorization', T.penyelenggara)).status, 200);
  assert.equal((await request(app).get('/api/events/5').set('Authorization', T.staf)).status, 200);
});

test('PATCH /auth/me memperbarui nama dan menolak sandi lama salah', async () => {
  const hash = await bcrypt.hash('password123', 4);
  stubQuery((sql) => {
    if (sql.startsWith('SELECT * FROM pengguna')) {
      return [{ id_pengguna: 7, nama: 'Andi', email: 'andi@mail.id', peran: 'wisatawan', kata_sandi_hash: hash }];
    }
    return { affectedRows: 1 };
  });
  let res = await request(app).patch('/api/auth/me').set('Authorization', T.wisatawan).send({ nama: 'Andi Jogja' });
  assert.equal(res.status, 200);

  res = await request(app)
    .patch('/api/auth/me')
    .set('Authorization', T.wisatawan)
    .send({ kata_sandi_lama: 'salah123', kata_sandi_baru: 'passwordbaru123' });
  assert.equal(res.status, 400);
});

test('GET /penyelenggara/ringkasan hanya untuk penyelenggara dan terfilter pemilik', async () => {
  stubQuery(() => []);
  assert.equal((await request(app).get('/api/penyelenggara/ringkasan').set('Authorization', T.wisatawan)).status, 403);
  const res = await request(app).get('/api/penyelenggara/ringkasan').set('Authorization', T.penyelenggara);
  assert.equal(res.status, 200);
  assert.equal(panggilan.at(-1).params[0], 2);
  assert.equal(res.body.data.ringkasan.total_event, 0);
});

test('GET /dashboard/ringkasan-eksekutif: staf & kepala boleh, validasi periode', async () => {
  stubQuery(() => []);
  assert.equal((await request(app).get('/api/dashboard/ringkasan-eksekutif').set('Authorization', T.penyelenggara)).status, 403);
  const bad = await request(app)
    .get('/api/dashboard/ringkasan-eksekutif?dari=2026-10-10&sampai=2026-09-01')
    .set('Authorization', T.kepala);
  assert.equal(bad.status, 400);
  const ok = await request(app)
    .get('/api/dashboard/ringkasan-eksekutif?dari=2026-01-01&sampai=2026-12-31')
    .set('Authorization', T.kepala);
  assert.equal(ok.status, 200);
  assert.ok(ok.body.data.dampak_pariwisata);
});

test('rate limiter mengembalikan 429 saat batas percobaan terlampaui', async () => {
  stubQuery(() => []);
  let last;
  for (let i = 0; i < 26; i++) {
    last = await request(app)
      .post('/api/auth/login')
      .set('x-test-rate-limit', '1')
      .send({ email: 'tidakada@mail.id', kata_sandi: 'x', peran: 'wisatawan' });
  }
  assert.equal(last.status, 429);
  assert.equal(last.body.error.kode, 'TERLALU_BANYAK_PERMINTAAN');
});

test('daftar event scope saya mendukung filter status_izin=draft', async () => {
  stubQuery(() => []);
  const res = await request(app).get('/api/events?scope=saya&status_izin=draft').set('Authorization', T.penyelenggara);
  assert.equal(res.status, 200);
  assert.match(panggilan.at(-1).sql, /NOT EXISTS \(SELECT 1 FROM izin_event/);
  assert.equal(panggilan.at(-1).params[0], 2);
});

test('GET /events/:id/tiket membatasi kepemilikan penyelenggara & GET /penyelenggara/tiket terfilter pemilik', async () => {
  stubQuery(() => [{ id_event: 1, id_penyelenggara: 3, status_izin: 'disetujui' }]);
  assert.equal((await request(app).get('/api/events/1/tiket').set('Authorization', T.penyelenggara)).status, 403);

  stubQuery(() => []);
  assert.equal((await request(app).get('/api/penyelenggara/tiket').set('Authorization', T.wisatawan)).status, 403);
  const res = await request(app)
    .get('/api/penyelenggara/tiket?q=Andi&dari=2026-06-01&sort=total_desc')
    .set('Authorization', T.penyelenggara);
  assert.equal(res.status, 200);
  assert.match(panggilan.at(-1).sql, /WHERE e\.id_penyelenggara = \?/);
  assert.equal(panggilan.at(-1).params[0], 2);
  assert.equal(panggilan.at(-1).params[1], '%Andi%');
});

test('monitoring event staf mendukung filter status_evaluasi=belum dan status_kerja_sama=belum', async () => {
  stubQuery(() => []);
  const res = await request(app)
    .get('/api/events?scope=semua&status_evaluasi=belum&status_kerja_sama=belum')
    .set('Authorization', T.staf);
  assert.equal(res.status, 200);
  assert.match(panggilan.at(-1).sql, /NOT EXISTS \(SELECT 1 FROM data_dampak/);
  assert.match(panggilan.at(-1).sql, /NOT EXISTS \(SELECT 1 FROM kerja_sama_tiket/);
});

test('kepala dinas bersifat read-only: ditolak 403 saat memproses kerja sama atau mengubah/menghapus dampak', async () => {
  assert.equal(
    (await request(app).patch('/api/kerja-sama/1/proses').set('Authorization', T.kepala).send({ status: 'disetujui' })).status,
    403,
  );
  assert.equal(
    (await request(app).patch('/api/dampak/1').set('Authorization', T.kepala).send({ jumlah_pengunjung: 100 })).status,
    403,
  );
  assert.equal((await request(app).delete('/api/dampak/1').set('Authorization', T.kepala)).status, 403);
});

test('GET /api/izin mendukung filter pencarian q, periode pengajuan, dan sorting terlama', async () => {
  stubQuery(() => []);
  const res = await request(app)
    .get('/api/izin?q=ARTJOG&dari=2026-01-01&sampai=2026-12-31&sort=terlama')
    .set('Authorization', T.staf);
  assert.equal(res.status, 200);
  assert.match(panggilan.at(-1).sql, /ORDER BY t\.tanggal_pengajuan ASC/);
  assert.equal(panggilan.at(-1).params[0], '%ARTJOG%');
});

test('GET /dashboard/ringkasan-eksekutif mengembalikan tren_pemesanan dan indikator anti double-counting', async () => {
  stubQuery(() => []);
  const res = await request(app).get('/api/dashboard/ringkasan-eksekutif').set('Authorization', T.kepala);
  assert.equal(res.status, 200);
  assert.ok(Array.isArray(res.body.data.tren_pemesanan));
  assert.equal(typeof res.body.data.event.total_penyelenggara, 'number');
  assert.equal(typeof res.body.data.dampak_pariwisata.total_pengunjung_terbaru_per_event, 'number');
});

test('GET /api/geocode: validasi lokasi kosong atau terlalu pendek -> 400', async () => {
  const res1 = await request(app).get('/api/geocode');
  assert.equal(res1.status, 400);
  assert.equal(res1.body.error.kode, 'VALIDASI_GAGAL');

  const res2 = await request(app).get('/api/geocode?lokasi=A');
  assert.equal(res2.status, 400);
  assert.equal(res2.body.error.kode, 'VALIDASI_GAGAL');
});

test('GET /api/geocode: mengembalikan koordinat aktual di DIY dan memakai cache pada pemanggilan berikutnya', async () => {
  geocodeRoute.clearCache();
  let jumlahFetch = 0;
  geocodeRoute.setFetcher(async () => {
    jumlahFetch += 1;
    return {
      ok: true,
      status: 200,
      async json() {
        return [
          {
            lat: '-7.800145',
            lon: '110.367652',
            display_name: 'Taman Budaya Yogyakarta, Jalan Sriwedani, Gondomanan, Kota Yogyakarta, Daerah Istimewa Yogyakarta, Indonesia',
            addresstype: 'arts_centre',
            address: {
              city: 'Kota Yogyakarta',
              state: 'Daerah Istimewa Yogyakarta',
              country: 'Indonesia',
            },
          },
        ];
      },
    };
  });

  try {
    const first = await request(app).get('/api/geocode?lokasi=Taman%20Budaya%20Yogyakarta');
    assert.equal(first.status, 200);
    assert.equal(first.body.data.found, true);
    assert.equal(first.body.data.latitude, -7.800145);
    assert.equal(first.body.data.longitude, 110.367652);
    assert.equal(first.body.data.cached, false);
    assert.equal(jumlahFetch, 1);

    const second = await request(app).get('/api/geocode?lokasi=taman%20budaya%20yogyakarta');
    assert.equal(second.status, 200);
    assert.equal(second.body.data.found, true);
    assert.equal(second.body.data.cached, true);
    assert.equal(jumlahFetch, 1);
  } finally {
    geocodeRoute.setFetcher(null);
    geocodeRoute.clearCache();
  }
});

test('GET /api/geocode: lokasi di luar DIY atau tidak ditemukan mengembalikan found=false tanpa koordinat fiktif', async () => {
  geocodeRoute.clearCache();
  geocodeRoute.setFetcher(async () => ({
    ok: true,
    status: 200,
    async json() {
      return [
        {
          lat: '-7.5744',
          lon: '110.8281',
          display_name: 'Alun-Alun Utara, Pasar Kliwon, Surakarta, Jawa Tengah, Indonesia',
          addresstype: 'square',
          address: {
            city: 'Surakarta',
            state: 'Jawa Tengah',
            country: 'Indonesia',
          },
        },
      ];
    },
  }));

  try {
    const res = await request(app).get('/api/geocode?lokasi=Aula%20Fiktif%20Tidak%20Dikenal%20999');
    assert.equal(res.status, 200);
    assert.equal(res.body.data.found, false);
    assert.equal(res.body.data.latitude, null);
    assert.equal(res.body.data.longitude, null);
    assert.equal(res.body.data.reason, 'NOT_FOUND');
  } finally {
    geocodeRoute.setFetcher(null);
    geocodeRoute.clearCache();
  }
});
