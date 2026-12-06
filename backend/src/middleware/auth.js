const jwt = require('jsonwebtoken');
const config = require('../config');
const { HttpError } = require('../utils/errors');

function authenticate(req, res, next) {
  const header = req.headers.authorization || '';
  const [skema, token] = header.split(' ');
  if (skema !== 'Bearer' || !token) {
    return next(new HttpError(401, 'Token tidak ada. Kirim header Authorization: Bearer <token>', 'TIDAK_TERAUTENTIKASI'));
  }
  try {
    const payload = jwt.verify(token, config.jwt.secret);
    req.user = { id: Number(payload.sub), peran: payload.peran };
    next();
  } catch {
    next(new HttpError(401, 'Token tidak valid atau sudah kedaluwarsa', 'TOKEN_TIDAK_VALID'));
  }
}

// Pakai setelah authenticate.
function authorize(...peranDiizinkan) {
  return (req, res, next) => {
    if (!peranDiizinkan.includes(req.user.peran)) {
      return next(
        new HttpError(403, `Peran '${req.user.peran}' tidak boleh mengakses endpoint ini`, 'DILARANG'),
      );
    }
    next();
  };
}

function signToken(pengguna) {
  return jwt.sign({ peran: pengguna.peran }, config.jwt.secret, {
    subject: String(pengguna.id_pengguna),
    expiresIn: config.jwt.expiresIn,
  });
}

module.exports = { authenticate, authorize, signToken };
