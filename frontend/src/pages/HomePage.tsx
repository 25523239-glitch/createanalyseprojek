import React, { useEffect, useState } from 'react';
import { ArrowRight, BarChart3, CalendarCheck2, MapPin, Search, ShieldCheck, Ticket } from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { PublicLayout } from '../components/layout/PublicLayout';
import { Button } from '../components/ui/Button';
import { EventCard } from '../components/ui/EventCard';
import { CardGridSkeleton, EmptyState, ErrorState, Skeleton } from '../components/ui/FeedbackStates';
import { StatusBadge } from '../components/ui/StatusBadge';
import { useAuth } from '../context/AuthContext';
import { ApiError } from '../lib/apiClient';
import { eventService } from '../services/eventService';
import type { EventItem } from '../types/api';
import { formatRentangTanggal, getEventIllustration, getHomePathForRole, getRoleLabel } from '../utils/format';

export function HomePage() {
  const { user } = useAuth();
  const navigate = useNavigate();

  const [heroQuery, setHeroQuery] = useState('');
  const [popularEvents, setPopularEvents] = useState<EventItem[]>([]);
  const [upcomingEvents, setUpcomingEvents] = useState<EventItem[]>([]);
  const [showingFallbackArchive, setShowingFallbackArchive] = useState(false);
  const [totalPublicEvents, setTotalPublicEvents] = useState<number | null>(null);
  const [bookableCount, setBookableCount] = useState<number | null>(null);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [isNetworkErr, setIsNetworkErr] = useState(false);

  const loadData = async () => {
    setLoading(true);
    setErrorMsg(null);
    setIsNetworkErr(false);
    try {
      // Ambil daftar event publik berizin dalam satu panggilan efisien untuk menghindari duplikasi request
      const allRes = await eventService.list({ sort: 'populer', limit: 24 });
      const items = allRes.data;
      const total = allRes.meta?.total ?? items.length;

      setPopularEvents(items.slice(0, 3));
      setTotalPublicEvents(total);
      setBookableCount(items.filter((ev) => ev.bisa_dipesan).length);

      const upcomingFromBatch = [...items]
        .filter((ev) => ev.akan_datang || ev.sedang_berlangsung)
        .sort((a, b) => a.tanggal_mulai.localeCompare(b.tanggal_mulai))
        .slice(0, 4);

      if (upcomingFromBatch.length > 0) {
        setUpcomingEvents(upcomingFromBatch);
        setShowingFallbackArchive(false);
      } else {
        const archiveSorted = [...items]
          .sort((a, b) => b.tanggal_mulai.localeCompare(a.tanggal_mulai))
          .slice(0, 4);
        setUpcomingEvents(archiveSorted);
        setShowingFallbackArchive(archiveSorted.length > 0);
      }
    } catch (err) {
      if (err instanceof ApiError) {
        setErrorMsg(err.message);
        setIsNetworkErr(err.isNetworkError);
      } else {
        setErrorMsg('Gagal memuat informasi acara pariwisata.');
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    document.title = 'EventJogja | Kalender Event & Evaluasi Dampak Pariwisata Yogyakarta';
    void loadData();
  }, []);

  function handleHeroSearch(e: React.FormEvent) {
    e.preventDefault();
    const q = heroQuery.trim();
    navigate(q ? `/events?q=${encodeURIComponent(q)}` : '/events');
  }

  return (
    <PublicLayout>
      {/* 1. Hero Section sesuai Figma Landing Page UTAMA */}
      <section className="mx-auto max-w-[1152px] px-3 pt-3 sm:px-4 sm:pt-4">
        <div className="relative overflow-hidden rounded-[28px] bg-[#16261F] text-[#FAF7F2] shadow-xl sm:rounded-[32px]">
          <img
            src="/images/figma/hero-jogja.jpg"
            alt="Suasana ruang pameran seni dan pertunjukan budaya di Yogyakarta"
            width={1280}
            height={720}
            fetchPriority="high"
            decoding="async"
            className="absolute inset-0 h-full w-full object-cover"
          />
          <div
            aria-hidden="true"
            className="absolute inset-0 bg-gradient-to-r from-[#16261F]/94 via-[#16261F]/78 to-[#16261F]/45"
          />

          <div className="relative grid gap-8 px-5 py-10 sm:px-12 sm:py-16 lg:grid-cols-12 lg:items-end lg:py-20">
            <div className="lg:col-span-8">
              <h1 className="font-display-jogja text-4xl leading-[1.06] font-normal tracking-tight text-[#FAF7F2] sm:text-6xl lg:text-[72px]">
                Jelajahi Budaya Jogja.
              </h1>
              <p className="mt-4 max-w-2xl text-base leading-relaxed text-[#FAF7F2]/95 sm:text-xl">
                Temukan agenda seni dan tradisi Yogyakarta, kelola perizinan acara, serta pantau dampak pariwisata dalam satu pintu.
              </p>

              {/* Hero Search Bar */}
              <form
                onSubmit={handleHeroSearch}
                role="search"
                aria-label="Cari event pariwisata"
                className="mt-7 flex max-w-xl flex-col gap-2 rounded-2xl border border-white/25 bg-white/95 p-2 shadow-lg sm:flex-row sm:items-center sm:rounded-full"
              >
                <div className="relative flex flex-1 items-center">
                  <Search className="pointer-events-none absolute left-3.5 h-4 w-4 text-[#5A6860]" aria-hidden="true" />
                  <input
                    type="search"
                    value={heroQuery}
                    onChange={(e) => setHeroQuery(e.target.value)}
                    placeholder="Cari acara atau lokasi di Jogja..."
                    aria-label="Cari nama event atau lokasi"
                    className="min-h-[42px] w-full rounded-full bg-transparent py-2 pr-3 pl-9 text-sm text-[#16261F] placeholder:text-[#5A6860]/85 focus:outline-none sm:pr-4 sm:pl-10"
                  />
                </div>
                <Button type="submit" variant="primary" size="md" className="shrink-0">
                  Cari Event
                </Button>
              </form>

              <div className="mt-6 flex flex-wrap items-center gap-3">
                <Link to="/events">
                  <Button variant="orange" size="lg">
                    Jelajahi Event
                    <ArrowRight className="h-4 w-4" aria-hidden="true" />
                  </Button>
                </Link>
                {user ? (
                  <Link to={getHomePathForRole(user.peran)}>
                    <Button variant="heroLight" size="lg">
                      Buka Portal {getRoleLabel(user.peran)}
                    </Button>
                  </Link>
                ) : (
                  <Link to="/login">
                    <Button variant="heroLight" size="lg">
                      Masuk Akun
                    </Button>
                  </Link>
                )}
              </div>
            </div>

            {/* Kartu Ringkasan Data Aktual (tanpa angka fiktif) */}
            <div className="lg:col-span-4 lg:flex lg:justify-end">
              <div className="w-full max-w-xs rounded-[24px] border border-[#FAF7F2]/25 bg-[#FAF7F2]/95 p-5 text-[#16261F] shadow-lg backdrop-blur-md">
                <p className="text-[11px] font-bold tracking-widest text-[#8B672D] uppercase">KALENDER RESMI KOTA JOGJA</p>
                {loading ? (
                  <div className="mt-3 space-y-2">
                    <Skeleton className="h-7 w-28" />
                    <Skeleton className="h-4 w-44" />
                  </div>
                ) : (
                  <>
                    <div className="mt-2 flex items-baseline gap-2">
                      <span className="text-3xl font-bold text-[#241A14]">
                        {totalPublicEvents !== null ? totalPublicEvents : '—'}
                      </span>
                      <span className="text-sm font-semibold text-[#2D5241]">Event Berizin Resmi</span>
                    </div>
                    <p className="mt-1.5 text-xs leading-relaxed text-[#5A6860]">
                      {bookableCount && bookableCount > 0
                        ? `${bookableCount} acara membuka pemesanan e-tiket daring saat ini.`
                        : 'Seluruh acara yang tampil telah memperoleh izin resmi Dinas Pariwisata.'}
                    </p>
                  </>
                )}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 2. Sorotan Event / Acara Populer sesuai Figma */}
      <section className="mx-auto mt-14 max-w-[1152px] px-4">
        <div className="grid items-center gap-8 lg:grid-cols-12">
          <div className="overflow-hidden rounded-[28px] border border-[#E1E7DF] bg-[#EAE0D3] shadow-sm sm:rounded-[32px] lg:col-span-4">
            <img
              src="/images/figma/prambanan-jazz.jpg"
              alt="Panggung pertunjukan seni dan musik di latar cagar budaya Yogyakarta"
              width={800}
              height={640}
              loading="lazy"
              decoding="async"
              className="aspect-[5/4] h-full w-full object-cover"
            />
          </div>

          <div className="lg:col-span-4">
            <p className="text-xs font-bold tracking-widest text-[#8B672D] uppercase">SOROTAN EVENT</p>
            <h2 className="font-display-jogja mt-2 text-3xl leading-tight text-[#2D5241] sm:text-4xl">
              Jelajahi acara populer
            </h2>
            <p className="mt-3 text-base leading-relaxed text-[#5A6860]">
              Dari perayaan tradisi Keraton hingga pameran seni kontemporer yang telah terverifikasi di berbagai sudut Yogyakarta.
            </p>
            <div className="mt-6">
              <Link to="/events?sort=populer">
                <Button variant="outline" size="lg">
                  Lihat Semua Event
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Button>
              </Link>
            </div>
          </div>

          <div className="space-y-3.5 lg:col-span-4">
            {loading ? (
              <div className="space-y-3">
                <Skeleton className="h-24 w-full rounded-[28px]" />
                <Skeleton className="h-24 w-full rounded-[28px]" />
                <Skeleton className="h-24 w-full rounded-[28px]" />
              </div>
            ) : errorMsg ? (
              <ErrorState message={errorMsg} isNetwork={isNetworkErr} onRetry={loadData} />
            ) : popularEvents.length === 0 ? (
              <EmptyState
                title="Belum ada sorotan event"
                description="Acara berizin resmi yang dipublikasikan akan tampil di sini."
              />
            ) : (
              popularEvents.map((ev) => (
                <Link
                  key={ev.id_event}
                  to={`/events/${ev.id_event}`}
                  className="group flex items-center gap-4 rounded-[28px] border border-[#DCE5D6] bg-white p-3.5 shadow-xs transition-all duration-200 hover:-translate-y-0.5 hover:border-[#2D5241] hover:shadow-md"
                >
                  <img
                    src={getEventIllustration(ev.nama_event, ev.lokasi, ev.id_event)}
                    alt={`Poster acara ${ev.nama_event}`}
                    width={64}
                    height={64}
                    loading="lazy"
                    decoding="async"
                    className="h-16 w-16 shrink-0 rounded-full object-cover ring-2 ring-[#FAF7F2]"
                  />
                  <div className="min-w-0 flex-1">
                    <h3 className="truncate text-sm font-bold text-[#16261F] group-hover:text-[#2D5241]">
                      {ev.nama_event}
                    </h3>
                    <p className="mt-0.5 flex items-center gap-1 truncate text-xs text-[#5A6860]">
                      <MapPin className="h-3 w-3 shrink-0 text-[#8B672D]" aria-hidden="true" />
                      {ev.lokasi}
                    </p>
                    <p className="mt-1 text-[11px] font-semibold text-[#2D5241]">
                      {ev.tiket_terjual > 0
                        ? `${ev.tiket_terjual} tiket dipesan · ${formatRentangTanggal(ev.tanggal_mulai, ev.tanggal_selesai)}`
                        : formatRentangTanggal(ev.tanggal_mulai, ev.tanggal_selesai)}
                    </p>
                  </div>
                  <ArrowRight
                    className="h-4 w-4 shrink-0 text-[#8B672D] transition-transform duration-200 group-hover:translate-x-0.5"
                    aria-hidden="true"
                  />
                </Link>
              ))
            )}
          </div>
        </div>
      </section>

      {/* 3. Banner Ajakan Penyelenggara sesuai Figma Card cepat penyelenggara */}
      <section className="mx-auto mt-14 max-w-[1152px] px-4">
        <div className="relative overflow-hidden rounded-[28px] border border-[#C49A5A] bg-[#1F3A2E] px-6 py-10 text-[#FAF7F2] shadow-md sm:rounded-[32px] sm:px-12 sm:py-12">
          <img
            src="/images/figma/portal-banner.jpg"
            alt=""
            aria-hidden="true"
            width={1280}
            height={420}
            loading="lazy"
            decoding="async"
            className="absolute inset-0 h-full w-full object-cover opacity-20"
          />
          <div className="relative max-w-3xl">
            <p className="text-xs font-bold tracking-widest text-[#C49A5A] uppercase">PORTAL MITRA &amp; PENYELENGGARA</p>
            <h2 className="font-display-jogja mt-2 text-3xl leading-snug text-[#FAF7F2] sm:text-4xl">
              Perizinan Event Mudah. Ajukan Izin dan Kelola Tiket Secara Daring.
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-[#DCE5D6] sm:text-base">
              Layanan satu pintu bagi komunitas, promotor, dan pengelola budaya untuk mengajukan izin penyelenggaraan acara serta kemitraan e-tiket resmi di Kota Yogyakarta.
            </p>
            <div className="mt-6">
              <Link to={user?.peran === 'penyelenggara' ? '/penyelenggara' : '/login?tab=portal'}>
                <Button variant="bannerGold">
                  Masuk Penyelenggara
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Button>
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* 4. Event Mendatang & Kalender */}
      <section className="mx-auto mt-14 max-w-[1152px] px-4">
        <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-xs font-bold tracking-widest text-[#8B672D] uppercase">KALENDER &amp; TIKET</p>
            <h2 className="font-display-jogja mt-1 text-3xl text-[#2D5241] sm:text-4xl">
              {showingFallbackArchive ? 'Event Terverifikasi Terdaftar' : 'Event Mendatang'}
            </h2>
            {showingFallbackArchive && (
              <p className="mt-1 text-xs text-[#5A6860]">
                Menampilkan acara budaya dan pariwisata berizin resmi yang terdaftar pada kalender EventJogja.
              </p>
            )}
          </div>
          <Link
            to="/events?view=kalender"
            className="inline-flex min-h-[38px] items-center gap-1.5 text-sm font-bold text-[#16261F] hover:text-[#2D5241] hover:underline"
          >
            Lihat Kalender
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </div>

        {loading ? (
          <CardGridSkeleton count={4} />
        ) : errorMsg ? (
          <ErrorState
            title="Gagal Memuat Daftar Event"
            message={errorMsg}
            isNetwork={isNetworkErr}
            onRetry={loadData}
          />
        ) : upcomingEvents.length === 0 ? (
          <EmptyState
            title="Belum Ada Event Publik"
            description="Saat ini belum ada acara yang telah disetujui izinnya untuk ditampilkan ke publik."
            action={
              <Link to="/events">
                <Button variant="secondary">Jelajahi Event</Button>
              </Link>
            }
          />
        ) : (
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {upcomingEvents.map((ev) => (
              <EventCard
                key={ev.id_event}
                event={ev}
                onBookClick={(selected) => navigate(`/events/${selected.id_event}?pesan=1`)}
              />
            ))}
          </div>
        )}
      </section>

      {/* 5. Informasi Pariwisata Yogyakarta */}
      <section className="mx-auto mt-16 max-w-[1152px] px-4">
        <div className="rounded-[28px] border border-[#E1E7DF] bg-white p-6 shadow-xs sm:p-10">
          <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className="text-xs font-bold tracking-widest text-[#8B672D] uppercase">INFORMASI PARIWISATA</p>
              <h2 className="font-editorial mt-1 text-3xl font-bold text-[#16261F] sm:text-4xl">
                Ekosistem Event Pariwisata Yogyakarta
              </h2>
            </div>
            <StatusBadge tone="gold">Dinas Pariwisata Kota Yogyakarta</StatusBadge>
          </div>

          <div className="grid gap-6 md:grid-cols-3">
            <div className="rounded-2xl border border-[#E1E7DF] bg-[#FAF7F2] p-5">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#1F3A2E] text-white">
                <ShieldCheck className="h-5 w-5" aria-hidden="true" />
              </div>
              <h3 className="mt-4 text-base font-bold text-[#16261F]">Terverifikasi Perizinan</h3>
              <p className="mt-1.5 text-sm leading-relaxed text-[#5A6860]">
                Setiap acara yang tampil di kalender publik EventJogja telah memperoleh persetujuan izin resmi dari Dinas Pariwisata.
              </p>
            </div>

            <div className="rounded-2xl border border-[#E1E7DF] bg-[#FAF7F2] p-5">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#2D5241] text-white">
                <Ticket className="h-5 w-5" aria-hidden="true" />
              </div>
              <h3 className="mt-4 text-base font-bold text-[#16261F]">E-Ticket &amp; Kuota Transparan</h3>
              <p className="mt-1.5 text-sm leading-relaxed text-[#5A6860]">
                Wisatawan memperoleh kode e-tiket resmi dengan kuota pemesanan yang tercatat secara transparan untuk setiap acara mitra.
              </p>
            </div>

            <div className="rounded-2xl border border-[#E1E7DF] bg-[#FAF7F2] p-5">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#8B672D] text-white">
                <BarChart3 className="h-5 w-5" aria-hidden="true" />
              </div>
              <h3 className="mt-4 text-base font-bold text-[#16261F]">Evaluasi Dampak Berkelanjutan</h3>
              <p className="mt-1.5 text-sm leading-relaxed text-[#5A6860]">
                Pelaksanaan acara diukur dampaknya terhadap kunjungan, lama tinggal, pengeluaran wisatawan, dan persepsi warga.
              </p>
            </div>
          </div>

          <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-[#E1E7DF] pt-5 text-xs text-[#5A6860]">
            <span className="inline-flex items-center gap-1.5">
              <CalendarCheck2 className="h-4 w-4 shrink-0 text-[#2D5241]" aria-hidden="true" />
              Seluruh jadwal, lokasi, dan informasi harga tiket bersumber langsung dari penyelenggara acara terverifikasi di Yogyakarta.
            </span>
            <Link to="/events" className="font-bold text-[#183B2B] hover:underline">
              Jelajahi Event
            </Link>
          </div>
        </div>
      </section>
    </PublicLayout>
  );
}
