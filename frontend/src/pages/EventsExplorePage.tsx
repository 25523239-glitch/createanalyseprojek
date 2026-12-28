import { useCallback, useEffect, useState } from 'react';
import { CalendarDays, LayoutGrid, SlidersHorizontal } from 'lucide-react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { EventCalendar } from '../components/events/EventCalendar';
import { PublicLayout } from '../components/layout/PublicLayout';
import { Button } from '../components/ui/Button';
import { EventCard } from '../components/ui/EventCard';
import { CardGridSkeleton, EmptyState, ErrorState } from '../components/ui/FeedbackStates';
import { FilterBar } from '../components/ui/FilterBar';
import { DatePickerField, InputField, SelectField } from '../components/ui/FormFields';
import { Breadcrumb, Pagination } from '../components/ui/NavigationWidgets';
import { StatusBadge } from '../components/ui/StatusBadge';
import { ApiError } from '../lib/apiClient';
import { eventService, type EventListFilters } from '../services/eventService';
import type { EventItem } from '../types/api';

const PAGE_LIMIT = 6;

type PricePreset = '' | 'gratis' | 'berbayar';
type ViewMode = 'semua' | 'daftar' | 'kalender';

export function EventsExplorePage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const navigate = useNavigate();

  const initialView: ViewMode =
    searchParams.get('view') === 'kalender'
      ? 'kalender'
      : searchParams.get('view') === 'daftar'
        ? 'daftar'
        : 'semua';

  const [viewMode, setViewMode] = useState<ViewMode>(initialView);
  const [q, setQ] = useState(searchParams.get('q') || '');
  const [lokasi, setLokasi] = useState(searchParams.get('lokasi') || '');
  const [dari, setDari] = useState(searchParams.get('dari') || '');
  const [sampai, setSampai] = useState(searchParams.get('sampai') || '');
  const [pricePreset, setPricePreset] = useState<PricePreset>((searchParams.get('harga') as PricePreset) || '');
  const [statusWaktu, setStatusWaktu] = useState<EventListFilters['status_waktu'] | ''>(
    (searchParams.get('status_waktu') as EventListFilters['status_waktu']) || '',
  );
  const [onlyBookable, setOnlyBookable] = useState(searchParams.get('bisa_dipesan') === 'true');
  const [sort, setSort] = useState<NonNullable<EventListFilters['sort']>>(
    (searchParams.get('sort') as NonNullable<EventListFilters['sort']>) || 'tanggal_asc',
  );
  const [offset, setOffset] = useState(Number(searchParams.get('offset') || 0));

  const [events, setEvents] = useState<EventItem[]>([]);
  const [total, setTotal] = useState(0);
  const [calendarEvents, setCalendarEvents] = useState<EventItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [calendarLoading, setCalendarLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [isNetworkErr, setIsNetworkErr] = useState(false);

  const hasActiveFilters = Boolean(q || lokasi || dari || sampai || pricePreset || statusWaktu || onlyBookable);

  // Sinkronisasi parameter URL agar filter dapat dibagikan / di-bookmark
  useEffect(() => {
    const next = new URLSearchParams();
    if (viewMode !== 'semua') next.set('view', viewMode);
    if (q.trim()) next.set('q', q.trim());
    if (lokasi.trim()) next.set('lokasi', lokasi.trim());
    if (dari) next.set('dari', dari);
    if (sampai) next.set('sampai', sampai);
    if (pricePreset) next.set('harga', pricePreset);
    if (statusWaktu) next.set('status_waktu', statusWaktu);
    if (onlyBookable) next.set('bisa_dipesan', 'true');
    if (sort !== 'tanggal_asc') next.set('sort', sort);
    if (offset > 0) next.set('offset', String(offset));
    setSearchParams(next, { replace: true });
  }, [viewMode, q, lokasi, dari, sampai, pricePreset, statusWaktu, onlyBookable, sort, offset, setSearchParams]);

  const fetchEvents = useCallback(async () => {
    setLoading(true);
    setErrorMsg(null);
    setIsNetworkErr(false);
    try {
      const filters: EventListFilters = {
        q: q.trim() || undefined,
        lokasi: lokasi.trim() || undefined,
        dari: dari || undefined,
        sampai: sampai || undefined,
        harga_min: pricePreset === 'berbayar' ? 1 : undefined,
        harga_maks: pricePreset === 'gratis' ? 0 : undefined,
        status_waktu: statusWaktu || undefined,
        hanya_bisa_dipesan: onlyBookable ? 'true' : undefined,
        sort,
        limit: PAGE_LIMIT,
        offset,
      };
      const res = await eventService.list(filters);
      setEvents(res.data);
      setTotal(res.meta?.total ?? res.data.length);
    } catch (err) {
      if (err instanceof ApiError) {
        setErrorMsg(err.message);
        setIsNetworkErr(err.isNetworkError);
      } else {
        setErrorMsg('Gagal memuat daftar event.');
      }
    } finally {
      setLoading(false);
    }
  }, [q, lokasi, dari, sampai, pricePreset, statusWaktu, onlyBookable, sort, offset]);

  const fetchCalendarEvents = useCallback(async () => {
    setCalendarLoading(true);
    try {
      const res = await eventService.list({ limit: 100, sort: 'tanggal_asc' });
      setCalendarEvents(res.data);
    } catch {
      // Error utama sudah ditangani pada daftar event
    } finally {
      setCalendarLoading(false);
    }
  }, []);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      void fetchEvents();
    }, 200);
    return () => window.clearTimeout(timer);
  }, [fetchEvents]);

  useEffect(() => {
    void fetchCalendarEvents();
  }, [fetchCalendarEvents]);

  function resetFilters() {
    setQ('');
    setLokasi('');
    setDari('');
    setSampai('');
    setPricePreset('');
    setStatusWaktu('');
    setOnlyBookable(false);
    setSort('tanggal_asc');
    setOffset(0);
  }

  return (
    <PublicLayout>
      {/* Hero Banner Explore sesuai Figma Layer Pesan Tiket_Wisatawan */}
      <section className="relative overflow-hidden bg-[#16261F] text-[#FAF7F2]">
        <img
          src="/images/figma/portal-banner.jpg"
          alt=""
          aria-hidden="true"
          className="absolute inset-0 h-full w-full object-cover opacity-25"
        />
        <div className="relative mx-auto max-w-[1152px] px-4 py-12 sm:px-6 sm:py-16">
          <div className="max-w-2xl">
            <p className="text-xs font-bold tracking-widest text-[#C49A5A] uppercase">EKSPLORASI &amp; KALENDER EVENT</p>
            <h1 className="mt-2 font-sans text-3xl leading-tight font-bold tracking-tight text-[#F7F8FB] sm:text-5xl">
              Rasakan Jogja lewat panggung, pasar, dan lampionnya.
            </h1>
            <p className="mt-3 text-sm leading-relaxed text-[#DCE5D6] sm:text-lg">
              Temukan acara budaya dan pariwisata terverifikasi, jelajahi tanggal kalendernya, dan pesan e-tiket resmi.
            </p>
          </div>
        </div>
      </section>

      <div className="mx-auto max-w-[1152px] px-4 py-8 sm:px-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <Breadcrumb items={[{ label: 'Beranda', to: '/' }, { label: 'Event & Tiket' }]} />

          {/* Mode Tampilan */}
          <div
            role="tablist"
            aria-label="Mode tampilan eksplorasi"
            className="mb-4 inline-flex rounded-full border border-[#E1E7DF] bg-white p-1 shadow-xs"
          >
            {(
              [
                { id: 'semua', label: 'Kalender & Daftar', icon: <SlidersHorizontal className="h-3.5 w-3.5" /> },
                { id: 'daftar', label: 'Daftar Event', icon: <LayoutGrid className="h-3.5 w-3.5" /> },
                { id: 'kalender', label: 'Kalender', icon: <CalendarDays className="h-3.5 w-3.5" /> },
              ] as const
            ).map((m) => (
              <button
                key={m.id}
                type="button"
                role="tab"
                aria-selected={viewMode === m.id}
                onClick={() => setViewMode(m.id)}
                className={`inline-flex cursor-pointer items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-semibold transition-colors duration-200 ${
                  viewMode === m.id
                    ? 'bg-[#183B2B] text-white'
                    : 'text-[#16261F] hover:bg-[#FAF7F2]'
                }`}
              >
                {m.icon}
                <span>{m.label}</span>
              </button>
            ))}
          </div>
        </div>

        {/* Bagian Kalender Interaktif */}
        {(viewMode === 'semua' || viewMode === 'kalender') && (
          <div className="mb-10">
            <EventCalendar events={calendarEvents} loading={calendarLoading} />
          </div>
        )}

        {/* Bagian Daftar Event + Filter + Sort + Pagination */}
        {(viewMode === 'semua' || viewMode === 'daftar') && (
          <section aria-label="Daftar event pariwisata">
            <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
              <div>
                <h2 className="font-display-jogja text-3xl text-[#2D5241] sm:text-4xl">Daftar Event Publik</h2>
                <p className="mt-1 text-sm text-[#5A6860]">
                  Menampilkan acara yang telah disetujui izinnya oleh Dinas Pariwisata Kota Yogyakarta.
                </p>
              </div>
              {!loading && !errorMsg && (
                <StatusBadge tone="gold">{total} event tersedia</StatusBadge>
              )}
            </div>

            <div className="mb-6 space-y-3">
              <FilterBar
                searchValue={q}
                onSearchChange={(val) => {
                  setQ(val);
                  setOffset(0);
                }}
                searchPlaceholder="Cari nama event, deskripsi, atau lokasi..."
                hasActiveFilters={hasActiveFilters}
                onReset={resetFilters}
              >
                <div className="w-full sm:w-44">
                  <InputField
                    label="Filter Lokasi"
                    placeholder="Mis. Malioboro"
                    value={lokasi}
                    onChange={(e) => {
                      setLokasi(e.target.value);
                      setOffset(0);
                    }}
                  />
                </div>
                <div className="w-full sm:w-40">
                  <SelectField
                    label="Harga Tiket"
                    value={pricePreset}
                    onChange={(e) => {
                      setPricePreset(e.target.value as PricePreset);
                      setOffset(0);
                    }}
                  >
                    <option value="">Semua Harga</option>
                    <option value="gratis">Gratis (Rp 0)</option>
                    <option value="berbayar">Berbayar</option>
                  </SelectField>
                </div>
                <div className="w-full sm:w-44">
                  <SelectField
                    label="Status Waktu"
                    value={statusWaktu}
                    onChange={(e) => {
                      setStatusWaktu(e.target.value as EventListFilters['status_waktu'] | '');
                      setOffset(0);
                    }}
                  >
                    <option value="">Semua Waktu</option>
                    <option value="akan_datang">Akan Datang</option>
                    <option value="berlangsung">Sedang Berlangsung</option>
                    <option value="selesai">Sudah Selesai</option>
                  </SelectField>
                </div>
                <div className="w-full sm:w-44">
                  <SelectField
                    label="Urutkan"
                    value={sort}
                    onChange={(e) => {
                      setSort(e.target.value as NonNullable<EventListFilters['sort']>);
                      setOffset(0);
                    }}
                  >
                    <option value="tanggal_asc">Tanggal Terdekat</option>
                    <option value="tanggal_desc">Tanggal Terbaru</option>
                    <option value="populer">Tiket Terbanyak</option>
                    <option value="harga_asc">Harga Termurah</option>
                    <option value="harga_desc">Harga Termahal</option>
                  </SelectField>
                </div>
              </FilterBar>

              {/* Baris Filter Tanggal & Ketersediaan Tiket */}
              <div className="flex flex-wrap items-end justify-between gap-4 rounded-[18px] border border-[#E1E7DF] bg-white px-4 py-3">
                <div className="flex flex-wrap items-end gap-3">
                  <div className="w-40">
                    <DatePickerField
                      label="Dari Tanggal"
                      value={dari}
                      onChange={(e) => {
                        setDari(e.target.value);
                        setOffset(0);
                      }}
                    />
                  </div>
                  <div className="w-40">
                    <DatePickerField
                      label="Sampai Tanggal"
                      value={sampai}
                      onChange={(e) => {
                        setSampai(e.target.value);
                        setOffset(0);
                      }}
                    />
                  </div>
                </div>

                <label className="inline-flex cursor-pointer items-center gap-2.5 pb-2 text-xs font-semibold text-[#16261F]">
                  <input
                    type="checkbox"
                    checked={onlyBookable}
                    onChange={(e) => {
                      setOnlyBookable(e.target.checked);
                      setOffset(0);
                    }}
                    className="h-4 w-4 rounded border-[#E1E7DF] accent-[#183B2B]"
                  />
                  <span>Hanya event yang tiketnya bisa dipesan sekarang</span>
                </label>
              </div>
            </div>

            {loading ? (
              <CardGridSkeleton count={6} />
            ) : errorMsg ? (
              <ErrorState
                title="Gagal Memuat Daftar Event"
                message={errorMsg}
                isNetwork={isNetworkErr}
                onRetry={() => void fetchEvents()}
              />
            ) : events.length === 0 ? (
              <EmptyState
                title="Event Tidak Ditemukan"
                description="Tidak ada event terverifikasi yang cocok dengan kata kunci atau filter yang dipilih."
                action={
                  hasActiveFilters ? (
                    <Button variant="primary" onClick={resetFilters}>
                      Tampilkan Semua Event
                    </Button>
                  ) : undefined
                }
              />
            ) : (
              <>
                <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
                  {events.map((ev) => (
                    <EventCard
                      key={ev.id_event}
                      event={ev}
                      onBookClick={(selected) => navigate(`/events/${selected.id_event}?pesan=1`)}
                    />
                  ))}
                </div>

                <Pagination limit={PAGE_LIMIT} offset={offset} total={total} onPageChange={setOffset} />
              </>
            )}
          </section>
        )}
      </div>
    </PublicLayout>
  );
}
