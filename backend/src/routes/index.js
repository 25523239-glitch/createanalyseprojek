const express = require('express');
const auth = require('./auth');
const events = require('./events');
const izin = require('./izin');
const kerjaSama = require('./kerjaSama');
const tiket = require('./tiket');
const dampak = require('./dampak');
const dashboard = require('./dashboard');
const geocode = require('./geocode');

const router = express.Router();

router.get('/health', (req, res) => res.json({ data: { status: 'ok' } }));

for (const sub of [auth, events, izin, kerjaSama, tiket, dampak, dashboard, geocode]) {
  router.use(sub);
}

module.exports = router;
