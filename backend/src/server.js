const config = require('./config');
const { createApp } = require('./app');
const { pool } = require('./db');

const server = createApp().listen(config.port, () => {
  console.log(`API berjalan di http://localhost:${config.port}/api (${config.env})`);
});

function matikan() {
  server.close(() => pool.end().finally(() => process.exit(0)));
}
process.on('SIGINT', matikan);
process.on('SIGTERM', matikan);
