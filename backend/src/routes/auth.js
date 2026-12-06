const express = require('express');
const bcrypt = require('bcryptjs');
const { z } = require('zod');
const db = require('../db');
const { HttpError } = require('../utils/errors');
const { authenticate, signToken } = require('../middleware/auth');
const { validate } = require('../middleware/validate');

const router = express.Router();

// Staf dan kepala dinas dibuat oleh admin lewat database, tidak bisa mendaftar sendiri.
const registerSchema = z.object({
  nama: z.string().trim().min(1).max(100),
  email: z.string().trim().toLowerCase().email().max(100),
  kata_sandi: z.string().min(8, 'Kata sandi minimal 8 karakter').max(72, 'Kata sandi maksimal 72 karakter'),
  peran: z.enum(['penyelenggara', 'wisatawan']).default('wisatawan'),
});

const loginSchema = z.object({
  email: z.string().trim().toLowerCase().email(),
  kata_sandi: z.string().min(1).max(72),
});

const publik = (p) => ({ id_pengguna: p.id_pengguna, nama: p.nama, email: p.email, peran: p.peran });

router.post('/auth/register', validate({ body: registerSchema }), async (req, res) => {
  const { nama, email, kata_sandi, peran } = req.valid.body;
  const hash = await bcrypt.hash(kata_sandi, 10);
  const [hasil] = await db.pool.query(
    'INSERT INTO pengguna (nama, email, kata_sandi_hash, peran) VALUES (?, ?, ?, ?)',
    [nama, email, hash, peran],
  );
  const pengguna = { id_pengguna: hasil.insertId, nama, email, peran };
  res.status(201).json({ data: { pengguna, token: signToken(pengguna) } });
});

router.post('/auth/login', validate({ body: loginSchema }), async (req, res) => {
  const { email, kata_sandi } = req.valid.body;
  const [pengguna] = await db.query('SELECT * FROM pengguna WHERE email = ?', [email]);
  let cocok = false;
  if (pengguna) {
    try {
      cocok = await bcrypt.compare(kata_sandi, pengguna.kata_sandi_hash);
    } catch {
      cocok = false;
    }
  }
  if (!cocok) throw new HttpError(401, 'Email atau kata sandi salah', 'LOGIN_GAGAL');
  res.json({ data: { pengguna: publik(pengguna), token: signToken(pengguna) } });
});

router.get('/auth/me', authenticate, async (req, res) => {
  const [pengguna] = await db.query('SELECT * FROM pengguna WHERE id_pengguna = ?', [req.user.id]);
  if (!pengguna) throw new HttpError(401, 'Pengguna tidak ditemukan', 'TOKEN_TIDAK_VALID');
  res.json({ data: publik(pengguna) });
});

module.exports = router;
