require('dotenv').config({ quiet: true });

const env = process.env;
const isTest = env.NODE_ENV === 'test';

const jwtSecret = env.JWT_SECRET || (isTest ? 'rahasia-hanya-untuk-uji' : '');
if (!jwtSecret) {
  throw new Error('JWT_SECRET wajib diisi. Salin .env.example menjadi .env lalu isi nilainya.');
}

module.exports = {
  env: env.NODE_ENV || 'development',
  isProduction: env.NODE_ENV === 'production',
  port: Number(env.PORT) || 3000,
  db: {
    host: env.DB_HOST || '127.0.0.1',
    port: Number(env.DB_PORT) || 3306,
    user: env.DB_USER || 'root',
    password: env.DB_PASSWORD || '',
    database: env.DB_NAME || 'event_wisata',
  },
  jwt: {
    secret: jwtSecret,
    expiresIn: env.JWT_EXPIRES_IN || '8h',
  },
  corsOrigins: (env.CORS_ORIGIN || '')
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean),
};
