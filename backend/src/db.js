const mysql = require('mysql2/promise');
const config = require('./config');

// Pool dibuat malas: koneksi baru dibuka saat query pertama dijalankan.
const pool = mysql.createPool({
  ...config.db,
  waitForConnections: true,
  connectionLimit: 10,
  dateStrings: true, // DATE/DATETIME kembali sebagai string, bukan objek Date
  decimalNumbers: true, // DECIMAL dan hasil SUM/AVG kembali sebagai number
});

async function query(sql, params) {
  const [rows] = await pool.query(sql, params);
  return rows;
}

async function withTransaction(fn) {
  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();
    const result = await fn(conn);
    await conn.commit();
    return result;
  } catch (err) {
    await conn.rollback();
    throw err;
  } finally {
    conn.release();
  }
}

module.exports = { pool, query, withTransaction };
