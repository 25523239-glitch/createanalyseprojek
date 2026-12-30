import { apiRequest } from '../lib/apiClient';
import type { ApiResponse, GeocodeResult } from '../types/api';

const SESSION_CACHE_PREFIX = 'ej_geocode_v1:';
const memoryGeocodeCache = new Map<string, GeocodeResult>();

function normalizeLocationKey(lokasi: string): string {
  return lokasi.trim().toLowerCase().replace(/\s+/g, ' ');
}

function readSessionCache(key: string): GeocodeResult | null {
  const inMem = memoryGeocodeCache.get(key);
  if (inMem) return inMem;
  try {
    const raw = window.sessionStorage.getItem(`${SESSION_CACHE_PREFIX}${key}`);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as GeocodeResult;
    if (typeof parsed?.found === 'boolean') {
      memoryGeocodeCache.set(key, parsed);
      return parsed;
    }
  } catch {
    // Abaikan bila sessionStorage tidak tersedia
  }
  return null;
}

function writeSessionCache(key: string, value: GeocodeResult): void {
  if (value.reason === 'PROVIDER_UNAVAILABLE') return;
  memoryGeocodeCache.set(key, value);
  try {
    window.sessionStorage.setItem(`${SESSION_CACHE_PREFIX}${key}`, JSON.stringify(value));
  } catch {
    // Abaikan bila kuota sessionStorage penuh
  }
}

export const geocodeService = {
  async resolveLocation(lokasi: string, options: { forceRefresh?: boolean } = {}): Promise<GeocodeResult> {
    const key = normalizeLocationKey(lokasi);
    if (!options.forceRefresh) {
      const cached = readSessionCache(key);
      if (cached) {
        return { ...cached, lokasi, cached: true };
      }
    }

    const res = await apiRequest<ApiResponse<GeocodeResult>>('/geocode', {
      query: { lokasi: lokasi.trim() },
    });
    writeSessionCache(key, res.data);
    return res.data;
  },

  clearClientCache() {
    memoryGeocodeCache.clear();
  },
};
