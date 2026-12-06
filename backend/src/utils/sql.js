// Bantuan kecil untuk query. Nama tabel dan kolom hanya berasal dari konstanta di kode,
// nilai selalu lewat placeholder.

async function updateById(conn, table, pk, id, data) {
  const keys = Object.keys(data);
  if (keys.length === 0) return 0;
  const [result] = await conn.query(`UPDATE ?? SET ? WHERE ?? = ?`, [table, data, pk, id]);
  return result.affectedRows;
}

module.exports = { updateById };
