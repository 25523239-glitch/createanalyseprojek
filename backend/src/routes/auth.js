const express = require('express');
const bcrypt = require('bcryptjs');
const { z } = require('zod');
const db = require('../db');
const { HttpError } = require('../utils/errors');
const { updateById } = require('../utils/sql');
const { authenticate, signToken } = require('../middleware/auth');
const { validate } = require('../middleware/validate');
const { createRateLimiter } = require('../middleware/rateLimit');

const router = express.Router();

const authLimiter = createRateLimiter({
  windowMs: 15 * 60 * 1000,
  max: 25,
  pesan: 'Terlalu banyak percobaan autentikasi. Silakan tunggu beberapa menit.',
});

// Staf dan kepala dinas dibuat oleh admin lewat database, tidak bisa mendaftar sendiri.
const registerSchema = z.object({
  nama: z.string().trim().min(1).max(100),
  email: z.string().trim().toLowerCase().email().max(100),
  kata_sandi: z.string().min(8, 'Kata sandi minimal 8 karakter').max(72, 'Kata sandi maksimal 72 karakter'),
  peran: z.enum(['penyelenggara', 'wisatawan']).default('wisatawan'),
});

// Portal yang dipilih di halaman login wajib dikirim. Nilai ini HANYA dipakai untuk mencocokkan
// akun dengan portal; hak akses tetap diambil dari kolom pengguna.peran di database.
const PERAN_LOGIN = ['wisatawan', 'penyelenggara', 'staf', 'kepala'];
const loginSchema = z.object({
  email: z.string().trim().toLowerCase().email(),
  kata_sandi: z.string().min(1).max(72),
  peran: z.enum(PERAN_LOGIN, {
    error: 'Peran portal wajib diisi: wisatawan, penyelenggara, staf, atau kepala',
  }),
});

const updateProfileSchema = z
  .object({
    nama: z.string().trim().min(1, 'Nama tidak boleh kosong').max(100).optional(),
    kata_sandi_lama: z.string().min(1).max(72).optional(),
    kata_sandi_baru: z.string().min(8, 'Kata sandi baru minimal 8 karakter').max(72).optional(),
  })
  .refine((d) => d.nama !== undefined || d.kata_sandi_baru !== undefined, {
    message: 'Kirim minimal nama atau kata_sandi_baru',
  })
  .refine((d) => !d.kata_sandi_baru || Boolean(d.kata_sandi_lama), {
    message: 'kata_sandi_lama wajib diisi saat mengubah kata sandi',
    path: ['kata_sandi_lama'],
  });

const publik = (p) => ({ id_pengguna: p.id_pengguna, nama: p.nama, email: p.email, peran: p.peran });

router.post('/auth/register', authLimiter, validate({ body: registerSchema }), async (req, res) => {
  const { nama, email, kata_sandi, peran } = req.valid.body;
  const hash = await bcrypt.hash(kata_sandi, 10);
  const [hasil] = await db.pool.query(
    'INSERT INTO pengguna (nama, email, kata_sandi_hash, peran) VALUES (?, ?, ?, ?)',
    [nama, email, hash, peran],
  );
  const pengguna = { id_pengguna: hasil.insertId, nama, email, peran };
  res.status(201).json({ data: { pengguna, token: signToken(pengguna) } });
});

router.post('/auth/login', authLimiter, validate({ body: loginSchema }), async (req, res) => {
  const { email, kata_sandi, peran } = req.valid.body;
  const [pengguna] = await db.query('SELECT * FROM pengguna WHERE email = ?', [email]);
  let cocok = false;
  if (pengguna) {
    try {
      cocok = await bcrypt.compare(kata_sandi, pengguna.kata_sandi_hash);
    } catch {
      cocok = false;
    }
  }
  // 1) Kredensial dulu. Peran akun tidak boleh terungkap sebelum email dan kata sandi terverifikasi.
  if (!cocok) throw new HttpError(401, 'Email atau kata sandi salah', 'LOGIN_GAGAL');

  // 2) Portal yang dipilih harus sama dengan peran akun di database. Token belum dibuat pada titik ini.
  if (pengguna.peran !== peran) {
    throw new HttpError(
      403,
      'Akun Anda tidak sesuai dengan portal yang dipilih. Silakan pilih portal yang sesuai dengan peran akun Anda.',
      'ROLE_MISMATCH',
    );
  }

  // 3) Peran pada JWT selalu berasal dari baris database, bukan dari body request.
  res.json({ data: { pengguna: publik(pengguna), token: signToken(pengguna) } });
});

router.get('/auth/me', authenticate, async (req, res) => {
  const [pengguna] = await db.query('SELECT * FROM pengguna WHERE id_pengguna = ?', [req.user.id]);
  if (!pengguna) throw new HttpError(401, 'Pengguna tidak ditemukan', 'TOKEN_TIDAK_VALID');
  res.json({ data: publik(pengguna) });
});

router.patch('/auth/me', authenticate, validate({ body: updateProfileSchema }), async (req, res) => {
  const [pengguna] = await db.query('SELECT * FROM pengguna WHERE id_pengguna = ?', [req.user.id]);
  if (!pengguna) throw new HttpError(401, 'Pengguna tidak ditemukan', 'TOKEN_TIDAK_VALID');

  const updates = {};
  if (req.valid.body.nama !== undefined) {
    updates.nama = req.valid.body.nama;
  }
  if (req.valid.body.kata_sandi_baru !== undefined) {
    let cocok = false;
    try {
      cocok = await bcrypt.compare(req.valid.body.kata_sandi_lama, pengguna.kata_sandi_hash);
    } catch {
      cocok = false;
    }
    if (!cocok) throw new HttpError(400, 'Kata sandi lama tidak sesuai', 'SANDI_LAMA_SALAH');
    updates.kata_sandi_hash = await bcrypt.hash(req.valid.body.kata_sandi_baru, 10);
  }

  await updateById(db.pool, 'pengguna', 'id_pengguna', req.user.id, updates);
  const [terbaru] = await db.query('SELECT * FROM pengguna WHERE id_pengguna = ?', [req.user.id]);
  res.json({ data: publik(terbaru || { ...pengguna, ...updates }) });
});

module.exports = router;
