import { useCallback, useEffect, useRef, useState } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { Compass, ExternalLink, MapPin, Minus, Navigation, Plus, RefreshCw } from 'lucide-react';
import { ApiError } from '../../lib/apiClient';
import { geocodeService } from '../../services/geocodeService';
import { Button } from '../ui/Button';
import { Skeleton, StateAlert } from '../ui/FeedbackStates';

interface EventLocationMapProps {
  namaEvent: string;
  lokasi: string;
  latitude?: number | null;
  longitude?: number | null;
}

interface ResolvedCoords {
  lat: number;
  lon: number;
  displayName: string;
  sourceLabel: string;
}

function createEventMarkerIcon(): L.DivIcon {
  return L.divIcon({
    className: 'ej-leaflet-pin',
    iconSize: [36, 44],
    iconAnchor: [18, 42],
    popupAnchor: [0, -38],
    html: `<svg width="36" height="44" viewBox="0 0 36 44" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
      <path d="M18 1.5C8.887 1.5 1.5 8.887 1.5 18C1.5 29.625 16.02 41.49 17.07 42.33C17.615 42.765 18.385 42.765 18.93 42.33C19.98 41.49 34.5 29.625 34.5 18C34.5 8.887 27.113 1.5 18 1.5Z" fill="#1F3A2E" stroke="#FFFFFF" stroke-width="2.5"/>
      <circle cx="18" cy="17.5" r="6.5" fill="#FAF7F2"/>
      <circle cx="18" cy="17.5" r="3.2" fill="#B84D11"/>
    </svg>`,
  });
}

function buildPopupElement(namaEvent: string, lokasi: string, displayName: string): HTMLElement {
  const wrapper = document.createElement('div');
  wrapper.className = 'space-y-1 py-0.5 text-xs';

  const title = document.createElement('p');
  title.className = 'font-bold text-[#16261F]';
  title.textContent = namaEvent;
  wrapper.appendChild(title);

  const addr = document.createElement('p');
  addr.className = 'font-medium text-[#2D5241]';
  addr.textContent = lokasi;
  wrapper.appendChild(addr);

  if (displayName && displayName.toLowerCase() !== lokasi.toLowerCase()) {
    const detail = document.createElement('p');
    detail.className = 'text-[11px] leading-snug text-[#5A6860]';
    detail.textContent = displayName;
    wrapper.appendChild(detail);
  }

  return wrapper;
}

export function EventLocationMap({ namaEvent, lokasi, latitude, longitude }: EventLocationMapProps) {
  const hasDirectCoords =
    typeof latitude === 'number' &&
    typeof longitude === 'number' &&
    Number.isFinite(latitude) &&
    Number.isFinite(longitude);

  const [status, setStatus] = useState<'loading' | 'ready' | 'unmapped' | 'error'>(
    hasDirectCoords ? 'ready' : 'loading',
  );
  const [coords, setCoords] = useState<ResolvedCoords | null>(
    hasDirectCoords
      ? {
          lat: latitude,
          lon: longitude,
          displayName: lokasi,
          sourceLabel: 'Koordinat resmi lokasi event',
        }
      : null,
  );
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<L.Map | null>(null);

  const resolveCoords = useCallback(
    async (forceRefresh = false) => {
      if (
        typeof latitude === 'number' &&
        typeof longitude === 'number' &&
        Number.isFinite(latitude) &&
        Number.isFinite(longitude)
      ) {
        setCoords({
          lat: latitude,
          lon: longitude,
          displayName: lokasi,
          sourceLabel: 'Koordinat resmi lokasi event',
        });
        setStatus('ready');
        setErrorMessage(null);
        return;
      }

      if (!lokasi.trim()) {
        setCoords(null);
        setStatus('unmapped');
        return;
      }

      setStatus('loading');
      setErrorMessage(null);
      try {
        const res = await geocodeService.resolveLocation(lokasi, { forceRefresh });
        if (res.found && res.latitude !== null && res.longitude !== null) {
          setCoords({
            lat: res.latitude,
            lon: res.longitude,
            displayName: res.display_name || lokasi,
            sourceLabel: 'Pemetaan alamat OpenStreetMap Nominatim',
          });
          setStatus('ready');
        } else if (res.reason === 'PROVIDER_UNAVAILABLE') {
          setCoords(null);
          setErrorMessage('Layanan pemetaan OpenStreetMap sedang tidak dapat dijangkau untuk sementara.');
          setStatus('error');
        } else {
          setCoords(null);
          setStatus('unmapped');
        }
      } catch (err) {
        setCoords(null);
        setErrorMessage(
          err instanceof ApiError
            ? err.message
            : 'Gagal memuat pemetaan koordinat lokasi event.',
        );
        setStatus('error');
      }
    },
    [lokasi, latitude, longitude],
  );

  useEffect(() => {
    void resolveCoords(false);
  }, [resolveCoords]);

  useEffect(() => {
    if (status !== 'ready' || !coords || !containerRef.current) {
      return;
    }

    const map = L.map(containerRef.current, {
      center: [coords.lat, coords.lon],
      zoom: 15,
      zoomControl: false,
      scrollWheelZoom: false,
    });
    mapRef.current = map;

    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      maxZoom: 19,
      attribution:
        '&copy; <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener noreferrer">OpenStreetMap</a> contributors',
    }).addTo(map);

    const marker = L.marker([coords.lat, coords.lon], {
      icon: createEventMarkerIcon(),
      title: `${namaEvent} (${lokasi})`,
      alt: `Penanda lokasi ${namaEvent} di ${lokasi}`,
    }).addTo(map);

    const containerEl = containerRef.current;
    const isCompact = containerEl.clientWidth > 0 && containerEl.clientWidth < 380;

    marker.bindPopup(buildPopupElement(namaEvent, lokasi, coords.displayName), {
      maxWidth: isCompact ? 185 : 250,
      autoPanPaddingTopLeft: L.point(14, 14),
      autoPanPaddingBottomRight: L.point(62, 14),
      closeButton: true,
    });
    marker.openPopup();

    const recenterMap = () => {
      map.invalidateSize();
      map.setView([coords.lat, coords.lon], map.getZoom(), { animate: false });
      marker.openPopup();
    };

    const resizeTimer = window.setTimeout(recenterMap, 120);
    let observer: ResizeObserver | null = null;
    if (typeof ResizeObserver !== 'undefined') {
      observer = new ResizeObserver(() => {
        recenterMap();
      });
      observer.observe(containerEl);
    }

    return () => {
      window.clearTimeout(resizeTimer);
      observer?.disconnect();
      map.remove();
      mapRef.current = null;
    };
  }, [status, coords, namaEvent, lokasi]);

  const queryFallback = `${lokasi}, Daerah Istimewa Yogyakarta`;
  const googleMapsOpenUrl = coords
    ? `https://www.google.com/maps/search/?api=1&query=${coords.lat},${coords.lon}`
    : `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(queryFallback)}`;
  const googleMapsDirectionsUrl = coords
    ? `https://www.google.com/maps/dir/?api=1&destination=${coords.lat},${coords.lon}`
    : `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(queryFallback)}`;

  return (
    <section
      aria-labelledby="ej-event-map-heading"
      className="mt-8 rounded-2xl border border-[#E1E7DF] bg-[#FAF7F2]/75 p-5"
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="text-[11px] font-bold tracking-widest text-[#8B672D] uppercase">PETA &amp; NAVIGASI LOKASI</p>
          <h2 id="ej-event-map-heading" className="mt-0.5 font-editorial text-2xl font-bold text-[#16261F]">
            Lokasi Pelaksanaan Acara
          </h2>
          <p className="mt-1 flex items-center gap-1.5 text-sm font-semibold text-[#2D5241]">
            <MapPin className="h-4 w-4 shrink-0 text-[#8B672D]" aria-hidden="true" />
            <span>{lokasi}</span>
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <a
            href={googleMapsOpenUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex min-h-[40px] items-center gap-1.5 rounded-full border border-[#2D5241] bg-white px-4 py-2 text-xs font-semibold text-[#183B2B] transition-colors duration-200 hover:bg-[#183B2B] hover:text-white"
          >
            <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
            {coords ? 'Buka di Google Maps' : 'Cari di Google Maps'}
          </a>
          <a
            href={googleMapsDirectionsUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex min-h-[40px] items-center gap-1.5 rounded-full bg-[#2D5241] px-4 py-2 text-xs font-semibold text-[#F7F8FB] transition-colors duration-200 hover:bg-[#1F3A2E]"
          >
            <Navigation className="h-3.5 w-3.5" aria-hidden="true" />
            Petunjuk Arah
          </a>
        </div>
      </div>

      {status === 'loading' && (
        <div className="mt-4 space-y-2" role="status" aria-busy="true">
          <Skeleton className="h-64 w-full rounded-2xl sm:h-80" />
          <p className="text-xs text-[#5A6860]">Memuat peta interaktif dan memetakan alamat lokasi acara...</p>
        </div>
      )}

      {status === 'ready' && coords && (
        <div className="mt-4 space-y-2.5">
          <div className="ej-map-wrapper relative isolate z-0 overflow-hidden rounded-2xl border border-[#DCE5D6] bg-[#E9EFE7] shadow-xs">
            <div
              ref={containerRef}
              role="region"
              aria-label={`Peta lokasi ${namaEvent} di ${lokasi}`}
              className="h-64 w-full sm:h-80"
            />

            {/* Tombol Zoom Aksesibel (44x44px touch target, native button) */}
            <div
              className="pointer-events-auto absolute top-3 right-3 z-[450] flex flex-col gap-1.5"
              role="group"
              aria-label="Kontrol perbesaran peta"
            >
              <button
                type="button"
                onClick={() => mapRef.current?.zoomIn()}
                aria-label="Perbesar peta lokasi"
                title="Perbesar peta"
                className="flex h-11 w-11 items-center justify-center rounded-xl border border-[#E1E7DF] bg-white text-[#16261F] shadow-md transition-colors duration-150 hover:bg-[#1F3A2E] hover:text-white active:scale-[0.98]"
              >
                <Plus className="h-4 w-4" aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={() => mapRef.current?.zoomOut()}
                aria-label="Perkecil peta lokasi"
                title="Perkecil peta"
                className="flex h-11 w-11 items-center justify-center rounded-xl border border-[#E1E7DF] bg-white text-[#16261F] shadow-md transition-colors duration-150 hover:bg-[#1F3A2E] hover:text-white active:scale-[0.98]"
              >
                <Minus className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-[#5A6860]">
            <span className="inline-flex items-center gap-1.5">
              <Compass className="h-3.5 w-3.5 shrink-0 text-[#2D5241]" aria-hidden="true" />
              <span>
                Koordinat terpetakan: <strong className="font-mono-code text-[#16261F]">{coords.lat.toFixed(5)}, {coords.lon.toFixed(5)}</strong> ({coords.sourceLabel})
              </span>
            </span>
            <span>
              Atribusi peta:{' '}
              <a
                href="https://www.openstreetmap.org/copyright"
                target="_blank"
                rel="noopener noreferrer"
                className="font-semibold text-[#183B2B] underline"
              >
                © OpenStreetMap contributors
              </a>{' '}
              · Geocoding oleh Nominatim
            </span>
          </div>
        </div>
      )}

      {status === 'unmapped' && (
        <div className="mt-4 space-y-3 rounded-2xl border border-[#EAE0D3] bg-white p-4">
          <StateAlert
            variant="info"
            title="Titik Koordinat Spesifik Belum Terpetakan Otomatis"
            message={`Alamat "${lokasi}" ditampilkan apa adanya sesuai data penyelenggara tanpa koordinat perkiraan. Gunakan tombol Cari di Google Maps atau Petunjuk Arah untuk menelusuri lokasi secara langsung.`}
          />
        </div>
      )}

      {status === 'error' && (
        <div className="mt-4 space-y-3 rounded-2xl border border-[#F3C6C1] bg-white p-4">
          <StateAlert
            variant="warning"
            title="Peta Interaktif Belum Dapat Dimuat"
            message={
              errorMessage ||
              'Layanan peta sedang mengalami kendala jaringan. Anda tetap dapat membuka alamat lokasi melalui Google Maps.'
            }
            action={
              <Button variant="outline" size="sm" onClick={() => void resolveCoords(true)}>
                <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
                Muat Ulang Peta
              </Button>
            }
          />
        </div>
      )}
    </section>
  );
}
