// Menjalankan skema dan data contoh dari docs/erd/ ke MySQL. File di docs/erd/ tidak diubah.
//   npm run db:init     -> buat database + isi data contoh (gagal bila tabel sudah ada)
//   npm run db:reset    -> HAPUS database lalu buat ulang (khusus pengembangan)
//   node scripts/init-db.js --no-data   -> hanya skema
const fs = require('fs');
const path = require('path');
const mysql = require('mysql2/promise');
const config = require('../src/config');

const folder = path.resolve(__dirname, '..', '..', 'docs', 'erd');
const berkasSkema = path.join(folder, '01_skema (1).sql');
const berkasData = path.join(folder, '02_data.sql');

function sesuaikanNamaDb(sql) {
  if (!config.db.database || config.db.database === 'event_wisata') return sql;
  const aman = config.db.database.replace(/[^a-zA-Z0-9_]/g, '');
  if (!aman) throw new Error('DB_NAME tidak valid');
  return sql.replace(/\bevent_wisata\b/g, aman);
}

async function main() {
  const reset = process.argv.includes('--reset');
  const tanpaData = process.argv.includes('--no-data');

  if (reset && config.isProduction) {
    throw new Error('--reset ditolak karena NODE_ENV=production');
  }

  const conn = await mysql.createConnection({
    host: config.db.host,
    port: config.db.port,
    user: config.db.user,
    password: config.db.password,
    multipleStatements: true,
  });

  try {
    if (reset) {
      console.log(`Menghapus database ${config.db.database} ...`);
      await conn.query('DROP DATABASE IF EXISTS ??', [config.db.database]);
    }
    console.log(`Menjalankan skema pada database ${config.db.database} ...`);
    await conn.query(sesuaikanNamaDb(fs.readFileSync(berkasSkema, 'utf8')));
    if (!tanpaData) {
      console.log('Memasukkan data contoh ...');
      await conn.query(sesuaikanNamaDb(fs.readFileSync(berkasData, 'utf8')));
    }
    console.log('Selesai.');
  } finally {
    await conn.end();
  }
}

main().catch((err) => {
  console.error('Gagal:', err.message);
  process.exit(1);
});
