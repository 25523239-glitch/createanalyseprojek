const { HttpError } = require('../utils/errors');

// Memetakan galat MySQL ke respons HTTP. Kendala di database tetap jadi pagar terakhir.
const GALAT_MYSQL = {
  ER_DUP_ENTRY: [409, 'DATA_DUPLIKAT', 'Data duplikat: nilai tersebut sudah dipakai'],
  ER_ROW_IS_REFERENCED_2: [409, 'MASIH_DIRUJUK', 'Data tidak bisa dihapus atau diubah karena masih dirujuk data lain'],
  ER_NO_REFERENCED_ROW_2: [400, 'REFERENSI_TIDAK_ADA', 'Data yang dirujuk tidak ditemukan'],
  ER_CHECK_CONSTRAINT_VIOLATED: [400, 'KENDALA_DILANGGAR', 'Data melanggar aturan kendala di database'],
  ER_BAD_NULL_ERROR: [400, 'KOLOM_WAJIB', 'Ada kolom wajib yang kosong'],
};

function notFoundHandler(req, res, next) {
  next(new HttpError(404, `Rute ${req.method} ${req.originalUrl} tidak ada`, 'RUTE_TIDAK_ADA'));
}

// eslint-disable-next-line no-unused-vars
function errorHandler(err, req, res, next) {
  if (err instanceof HttpError) {
    return res.status(err.status).json({ error: { kode: err.kode, pesan: err.message, detail: err.detail } });
  }
  if (err.type === 'entity.parse.failed') {
    return res.status(400).json({ error: { kode: 'JSON_TIDAK_VALID', pesan: 'Body bukan JSON yang valid' } });
  }
  if (err.type === 'entity.too.large') {
    return res.status(413).json({ error: { kode: 'BODY_TERLALU_BESAR', pesan: 'Body terlalu besar' } });
  }
  const pemetaan = err.code && GALAT_MYSQL[err.code];
  if (pemetaan) {
    const [status, kode, pesan] = pemetaan;
    return res.status(status).json({ error: { kode, pesan } });
  }
  console.error(err);
  res.status(500).json({ error: { kode: 'GALAT_SERVER', pesan: 'Terjadi kesalahan pada server' } });
}

module.exports = { notFoundHandler, errorHandler };
