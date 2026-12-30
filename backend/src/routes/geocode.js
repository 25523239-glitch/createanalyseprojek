const express = require('express');
const { z } = require('zod');
const { validate } = require('../middleware/validate');

const router = express.Router();

const geocodeQuerySchema = z.object({
  lokasi: z.string().trim().min(2, 'Nama lokasi minimal 2 karakter').max(150, 'Nama lokasi maksimal 150 karakter'),
});

// Batas geografis Daerah Istimewa Yogyakarta (Kulon Progo, Sleman, Kota Yogyakarta, Bantul, Gunungkidul)
const DIY_BOUNDS = {
  minLat: -8.25,
  maxLat: -7.5,
  minLon: 110.0,
  maxLon: 110.85,
};

const CACHE_TTL_MS = 24 * 60 * 60 * 1000;
const MAX_CACHE_ENTRIES = 300;
const NOMINATIM_MIN_INTERVAL_MS = 1100;
const NOMINATIM_TIMEOUT_MS = 4500;
const NOMINATIM_ENDPOINT = 'https://nominatim.openstreetmap.org/search';
const NOMINATIM_USER_AGENT = 'EventJogja-AcademicTourismApp/1.0 (dispar@jogjakota.go.id)';

const geocodeCache = new Map();
let customFetcher = null;
let lastRequestAt = 0;
let throttleChain = Promise.resolve();

function normalizeKey(lokasi) {
  return lokasi.trim().toLowerCase().replace(/\s+/g, ' ');
}

function getCachedResult(key) {
  const entry = geocodeCache.get(key);
  if (!entry) return null;
  if (Date.now() > entry.expiresAt) {
    geocodeCache.delete(key);
    return null;
  }
  return entry.value;
}

function setCachedResult(key, value, ttlMs = CACHE_TTL_MS) {
  if (geocodeCache.size >= MAX_CACHE_ENTRIES && !geocodeCache.has(key)) {
    const oldestKey = geocodeCache.keys().next().value;
    if (oldestKey !== undefined) geocodeCache.delete(oldestKey);
  }
  geocodeCache.set(key, {
    value,
    expiresAt: Date.now() + ttlMs,
  });
}

function buildSearchCandidates(lokasi) {
  const clean = lokasi.trim().replace(/\s+/g, ' ');
  const candidates = [];
  const pushUnique = (q) => {
    if (q && !candidates.includes(q)) candidates.push(q);
  };

  // Padanan nama populer Bahasa Indonesia <-> nama POI OpenStreetMap di Kota Yogyakarta (tetap di-geocode aktual ke OSM)
  if (/museum\s+nasional\s+jogja/i.test(clean)) {
    pushUnique('Jogja National Museum, Kota Yogyakarta, Daerah Istimewa Yogyakarta');
  }

  const alreadyHasRegion = /yogyakarta|daerah istimewa yogyakarta|\bdiy\b/i.test(clean);
  if (alreadyHasRegion) {
    pushUnique(`${clean}, Indonesia`);
  } else {
    pushUnique(`${clean}, Kota Yogyakarta, Daerah Istimewa Yogyakarta`);
    pushUnique(`${clean}, Daerah Istimewa Yogyakarta`);
  }

  if (/\bjogja\b/i.test(clean)) {
    const replaced = clean.replace(/\bjogja\b/gi, 'Yogyakarta');
    pushUnique(`${replaced}, Daerah Istimewa Yogyakarta`);
  }

  return candidates.slice(0, 3);
}

function isValidDiyMatch(item, originalLokasi) {
  if (!item || typeof item !== 'object') return false;
  const lat = Number(item.lat);
  const lon = Number(item.lon);
  if (!Number.isFinite(lat) || !Number.isFinite(lon)) return false;

  if (
    lat < DIY_BOUNDS.minLat ||
    lat > DIY_BOUNDS.maxLat ||
    lon < DIY_BOUNDS.minLon ||
    lon > DIY_BOUNDS.maxLon
  ) {
    return false;
  }

  const state = String(item.address?.state || '');
  const displayName = String(item.display_name || '');
  if (/jawa tengah|surakarta|klaten|magelang|purworejo/i.test(state)) {
    return false;
  }
  if (state && !/daerah istimewa yogyakarta|yogyakarta/i.test(state)) {
    return false;
  }
  if (!state && !/daerah istimewa yogyakarta|yogyakarta/i.test(displayName)) {
    return false;
  }

  // Tolak hasil level provinsi generik bila input pengguna adalah nama venue spesifik
  const addrType = String(item.addresstype || item.type || '').toLowerCase();
  const isProvinceQuery = /^(yogyakarta|jogja|diy|daerah istimewa yogyakarta)$/i.test(originalLokasi.trim());
  if (!isProvinceQuery && (addrType === 'state' || addrType === 'country')) {
    return false;
  }

  return true;
}

function scheduleThrottled(task) {
  if (customFetcher) {
    return task();
  }
  const next = throttleChain.then(async () => {
    const elapsed = Date.now() - lastRequestAt;
    if (elapsed < NOMINATIM_MIN_INTERVAL_MS) {
      await new Promise((resolve) => setTimeout(resolve, NOMINATIM_MIN_INTERVAL_MS - elapsed));
    }
    lastRequestAt = Date.now();
    return task();
  });
  throttleChain = next.catch(() => {});
  return next;
}

async function queryNominatim(queryText) {
  const fetchFn = customFetcher || global.fetch;
  const params = new URLSearchParams({
    q: queryText,
    format: 'jsonv2',
    limit: '3',
    countrycodes: 'id',
    addressdetails: '1',
    viewbox: `${DIY_BOUNDS.minLon},${DIY_BOUNDS.maxLat},${DIY_BOUNDS.maxLon},${DIY_BOUNDS.minLat}`,
    bounded: '1',
  });

  return scheduleThrottled(async () => {
    const signal = AbortSignal.timeout ? AbortSignal.timeout(NOMINATIM_TIMEOUT_MS) : undefined;
    const response = await fetchFn(`${NOMINATIM_ENDPOINT}?${params.toString()}`, {
      method: 'GET',
      headers: {
        'User-Agent': NOMINATIM_USER_AGENT,
        'Accept-Language': 'id,en;q=0.8',
        Accept: 'application/json',
      },
      signal,
    });
    if (!response.ok) {
      throw new Error(`NOMINATIM_HTTP_${response.status}`);
    }
    return response.json();
  });
}

router.get('/geocode', validate({ query: geocodeQuerySchema }), async (req, res) => {
  const { lokasi } = req.valid.query;
  const cacheKey = normalizeKey(lokasi);

  const cached = getCachedResult(cacheKey);
  if (cached) {
    return res.json({
      data: {
        ...cached,
        lokasi,
        cached: true,
      },
    });
  }

  const candidates = buildSearchCandidates(lokasi);
  try {
    for (const queryText of candidates) {
      const items = await queryNominatim(queryText);
      if (!Array.isArray(items)) continue;
      const match = items.find((item) => isValidDiyMatch(item, lokasi));
      if (match) {
        const result = {
          found: true,
          lokasi,
          latitude: Number(Number(match.lat).toFixed(6)),
          longitude: Number(Number(match.lon).toFixed(6)),
          display_name: String(match.display_name || lokasi),
          reason: null,
          provider: 'OpenStreetMap Nominatim',
          attribution: '© OpenStreetMap contributors',
        };
        setCachedResult(cacheKey, result);
        return res.json({ data: { ...result, cached: false } });
      }
    }

    const notFoundResult = {
      found: false,
      lokasi,
      latitude: null,
      longitude: null,
      display_name: null,
      reason: 'NOT_FOUND',
      provider: 'OpenStreetMap Nominatim',
      attribution: '© OpenStreetMap contributors',
    };
    // Cache hasil tidak ditemukan selama 30 menit agar tidak membebani penyedia geocoding berulang
    setCachedResult(cacheKey, notFoundResult, 30 * 60 * 1000);
    return res.json({ data: { ...notFoundResult, cached: false } });
  } catch {
    // Jika layanan geocoding eksternal tidak terjangkau, jangan kembalikan koordinat fiktif dan jangan simpan di cache permanen
    return res.json({
      data: {
        found: false,
        lokasi,
        latitude: null,
        longitude: null,
        display_name: null,
        reason: 'PROVIDER_UNAVAILABLE',
        provider: 'OpenStreetMap Nominatim',
        attribution: '© OpenStreetMap contributors',
        cached: false,
      },
    });
  }
});

router.setFetcher = (fn) => {
  customFetcher = fn;
};

router.clearCache = () => {
  geocodeCache.clear();
};

module.exports = router;
