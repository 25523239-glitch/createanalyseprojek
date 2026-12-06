const { HttpError } = require('../utils/errors');

// validate({ body, query, params }) memvalidasi dengan skema zod dan menyimpan hasilnya
// di req.valid.{body,query,params}. Field yang tidak dikenal dibuang.
function validate(skema) {
  return (req, res, next) => {
    req.valid = req.valid || {};
    const detail = [];
    for (const bagian of ['params', 'query', 'body']) {
      if (!skema[bagian]) continue;
      const hasil = skema[bagian].safeParse(req[bagian] ?? {});
      if (hasil.success) {
        req.valid[bagian] = hasil.data;
      } else {
        for (const isu of hasil.error.issues) {
          detail.push({ bagian, field: isu.path.join('.') || null, pesan: isu.message });
        }
      }
    }
    if (detail.length > 0) {
      return next(new HttpError(400, 'Data yang dikirim tidak valid', 'VALIDASI_GAGAL', detail));
    }
    next();
  };
}

module.exports = { validate };
