const jwt = require('jsonwebtoken');
const config = require('../config');
const { HttpError } = require('../utils/errors');

function verifyBearer(req) {
  const header = req.headers.authorization || '';
  if (!header) return null;
  const [skema, token] = header.split(' ');
  if (skema !== 'Bearer' || !token) {
    throw new HttpError(401, 'Token tidak ada. Kirim header Authorization: Bearer <token>', 'TIDAK_TERAUTENTIKASI');
  }
  try {
    const payload = jwt.verify(token, config.jwt.secret);
    return { id: Number(payload.sub), peran: payload.peran };
  } catch {
    throw new HttpError(401, 'Token tidak valid atau sudah kedaluwarsa', 'TOKEN_TIDAK_VALID');
  }
}

function authenticate(req, res, next) {
  try {
    const user = verifyBearer(req);
    if (!user) {
      return next(new HttpError(401, 'Token tidak ada. Kirim header Authorization: Bearer <token>', 'TIDAK_TERAUTENTIKASI'));
    }
    req.user = user;
    next();
  } catch (err) {
    next(err);
  }
}

// Memungkinkan endpoint publik mengenali peran pengguna bila token dikirim.
function authenticateOptional(req, res, next) {
  try {
    req.user = verifyBearer(req);
    next();
  } catch (err) {
    next(err);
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

module.exports = { authenticate, authenticateOptional, authorize, signToken };
