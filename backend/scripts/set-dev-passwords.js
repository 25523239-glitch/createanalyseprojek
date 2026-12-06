// Data contoh di docs/erd/02_data.sql memakai kata sandi palsu ('hash-01', ...), jadi akun contoh
// tidak bisa login. Skrip ini mengganti semuanya dengan hash bcrypt dari satu kata sandi uji.
// Khusus pengembangan.
const bcrypt = require('bcryptjs');
const config = require('../src/config');
const { pool } = require('../src/db');

async function main() {
  if (config.isProduction) throw new Error('Ditolak: NODE_ENV=production');
  const sandi = process.env.DEV_PASSWORD || 'password123';
  const hash = await bcrypt.hash(sandi, 10);
  const [hasil] = await pool.query('UPDATE pengguna SET kata_sandi_hash = ?', [hash]);
  console.log(`${hasil.affectedRows} akun diperbarui. Kata sandi uji: ${sandi}`);
}

main()
  .catch((err) => {
    console.error('Gagal:', err.message);
    process.exitCode = 1;
  })
  .finally(() => pool.end());
