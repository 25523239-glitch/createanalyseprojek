import { Suspense, lazy, useCallback, useEffect, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Building2,
  Calendar,
  Clock3,
  Mail,
  MapPin,
  Share2,
  ShieldCheck,
  Tag,
  Ticket,
} from 'lucide-react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { PublicLayout } from '../components/layout/PublicLayout';
import { TicketBookingModal } from '../components/tickets/TicketBookingModal';
import { Button } from '../components/ui/Button';
import { EventCard } from '../components/ui/EventCard';
import { ErrorState, NotFoundView, Skeleton, StateAlert } from '../components/ui/FeedbackStates';
import { Breadcrumb } from '../components/ui/NavigationWidgets';
import { ApprovalBadge, LifecycleBadge } from '../components/ui/StatusBadge';
import { useAuth } from '../context/AuthContext';

const EventLocationMap = lazy(() =>
  import('../components/events/EventLocationMap').then((m) => ({ default: m.EventLocationMap })),
);
import { useToast } from '../context/ToastContext';
import { ApiError } from '../lib/apiClient';
import { eventService } from '../services/eventService';
import type { EventItem } from '../types/api';
import { formatRentangTanggal, formatRupiah, getEventIllustration, getRoleLabel } from '../utils/format';

function getUnavailableReason(event: EventItem): { title: string; message: string } | null {
  if (event.bisa_dipesan) return null;
  if (!event.masih_berlaku) {
    return {
      title: 'Event Sudah Selesai',
      message: 'Periode pelaksanaan event ini telah berakhir sehingga pemesanan tiket tidak lagi dibuka.',
    };
  }
  if (event.status_izin !== 'disetujui') {
    return {
      title: 'Izin Event Belum Disetujui',
      message: 'Tiket hanya dapat dipesan untuk event yang telah memperoleh persetujuan izin dari Dinas Pariwisata.',
    };
  }
  if (event.status_kerja_sama !== 'disetujui') {
    return {
      title: 'Kerja Sama Tiket Daring Belum Aktif',
      message: 'Penyelenggara belum mengaktifkan kerja sama penjualan tiket platform yang disetujui untuk acara ini.',
    };
  }
  if (event.sisa_tiket !== null && event.sisa_tiket <= 0) {
    return {
      title: 'Kuota Tiket Habis',
      message: 'Seluruh kuota tiket yang dialokasikan untuk platform EventJogja telah habis dipesan.',
    };
  }
  return {
    title: 'Tiket Tidak Tersedia',
    message: 'Pemesanan tiket untuk event ini belum tersedia saat ini.',
  };
}

export function EventDetailPage() {
  const { id } = useParams<{ id: string }>();
  const [searchParams, setSearchParams] = useSearchParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const { showToast } = useToast();

  const [event, setEvent] = useState<EventItem | null>(null);
  const [relatedEvents, setRelatedEvents] = useState<EventItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [isNetworkErr, setIsNetworkErr] = useState(false);
  const [bookingOpen, setBookingOpen] = useState(false);

  const loadEvent = useCallback(async () => {
    if (!id) return;
    setLoading(true);
    setNotFound(false);
    setErrorMsg(null);
    setIsNetworkErr(false);
    try {
      const [detailOutcome, listOutcome] = await Promise.allSettled([
        eventService.getById(id),
        eventService.list({ limit: 4, sort: 'tanggal_asc' }),
      ]);

      if (detailOutcome.status === 'rejected') {
        throw detailOutcome.reason;
      }

      const detailData = detailOutcome.value.data;
      setEvent(detailData);
      document.title = `${detailData.nama_event} | EventJogja`;

      if (listOutcome.status === 'fulfilled') {
        setRelatedEvents(listOutcome.value.data.filter((item) => item.id_event !== detailData.id_event).slice(0, 3));
      } else {
        setRelatedEvents([]);
      }
    } catch (err) {
      if (err instanceof ApiError) {
        if (err.status === 404 || err.status === 400) {
          setNotFound(true);
        } else {
          setErrorMsg(err.message);
          setIsNetworkErr(err.isNetworkError);
        }
      } else {
        setErrorMsg('Gagal memuat detail event.');
      }
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    void loadEvent();
  }, [loadEvent]);

  // Buka modal pemesanan otomatis bila datang dari tombol "Pesan Tiket" (?pesan=1) dan memenuhi syarat
  useEffect(() => {
    if (!loading && event && searchParams.get('pesan') === '1') {
      if (event.bisa_dipesan && user?.peran === 'wisatawan') {
        setBookingOpen(true);
      }
      const next = new URLSearchParams(searchParams);
      next.delete('pesan');
      setSearchParams(next, { replace: true });
    }
  }, [loading, event, user, searchParams, setSearchParams]);

  async function handleShare() {
    if (!event) return;
    const shareUrl = window.location.href;
    try {
      if (navigator.share) {
        await navigator.share({
          title: `${event.nama_event} — EventJogja`,
          text: `Temukan ${event.nama_event} di ${event.lokasi} (${formatRentangTanggal(event.tanggal_mulai, event.tanggal_selesai)})`,
          url: shareUrl,
        });
        return;
      }
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(shareUrl);
        showToast({
          title: 'Tautan event disalin',
          message: 'Anda dapat membagikan tautan acara ini kepada teman.',
          variant: 'success',
        });
        return;
      }
    } catch {
      // Pengguna membatalkan share sheet atau clipboard tidak diizinkan
    }
    showToast({
      title: 'Bagikan Event',
      message: `Salin tautan dari bilah alamat: ${shareUrl}`,
      variant: 'info',
    });
  }

  if (loading) {
    return (
      <PublicLayout>
        <div className="mx-auto max-w-[1152px] space-y-6 px-4 py-8 sm:px-6" aria-busy="true">
          <Skeleton className="h-5 w-48" />
          <div className="grid gap-8 lg:grid-cols-12">
            <div className="space-y-4 lg:col-span-8">
              <Skeleton className="aspect-[16/9] w-full rounded-[28px]" />
              <Skeleton className="h-10 w-2/3" />
              <Skeleton className="h-24 w-full" />
            </div>
            <div className="lg:col-span-4">
              <Skeleton className="h-80 w-full rounded-[24px]" />
            </div>
          </div>
        </div>
      </PublicLayout>
    );
  }

  if (notFound) {
    return (
      <PublicLayout>
        <div className="px-4 py-6">
          <NotFoundView
            title="Event Tidak Ditemukan"
            description="Event yang Anda cari tidak tersedia, telah dihapus, atau belum memperoleh persetujuan izin publikasi."
            backTo="/events"
          />
        </div>
      </PublicLayout>
    );
  }

  if (errorMsg || !event) {
    return (
      <PublicLayout>
        <div className="mx-auto max-w-[1152px] px-4 py-10 sm:px-6">
          <ErrorState
            title="Gagal Memuat Detail Event"
            message={errorMsg || 'Terjadi kendala saat mengambil data event.'}
            isNetwork={isNetworkErr}
            onRetry={() => void loadEvent()}
          />
        </div>
      </PublicLayout>
    );
  }

  const posterSrc = getEventIllustration(event.nama_event, event.lokasi, event.id_event);
  const unavailable = getUnavailableReason(event);

  return (
    <PublicLayout>
      <div className="mx-auto max-w-[1152px] px-4 py-8 sm:px-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <Breadcrumb
            items={[
              { label: 'Beranda', to: '/' },
              { label: 'Event & Tiket', to: '/events' },
              { label: event.nama_event },
            ]}
          />
          <Link
            to="/events"
            className="mb-4 inline-flex min-h-[40px] items-center gap-1.5 text-xs font-bold text-[#2D5241] hover:underline"
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            Kembali ke Daftar Event
          </Link>
        </div>

        <div className="grid gap-8 lg:grid-cols-12">
          {/* Kolom Utama: Poster, Deskripsi, Penyelenggara */}
          <div className="space-y-6 lg:col-span-8">
            <div className="relative overflow-hidden rounded-[28px] border border-[#E1E7DF] bg-[#EAE0D3] shadow-sm">
              <img
                src={posterSrc}
                alt={`Poster ilustratif ${event.nama_event}`}
                width={960}
                height={540}
                fetchPriority="high"
                decoding="async"
                className="aspect-[16/9] w-full object-cover"
              />
              <div className="absolute top-4 left-4 flex flex-wrap gap-2">
                <LifecycleBadge status={event.status_siklus} />
                <ApprovalBadge status={event.status_izin} />
                {event.nama_kategori && (
                  <span className="inline-flex items-center gap-1 rounded-full border border-[#E1E7DF] bg-white/95 px-3 py-1 text-xs font-semibold text-[#16261F] shadow-xs">
                    <Tag className="h-3 w-3 text-[#8B672D]" aria-hidden="true" />
                    {event.nama_kategori}
                  </span>
                )}
              </div>
            </div>

            <div className="rounded-[24px] border border-[#E1E7DF] bg-white p-6 shadow-xs sm:p-8">
              <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[#E1E7DF] pb-5">
                <div>
                  <p className="text-[11px] font-bold tracking-widest text-[#8B672D] uppercase">
                    EVENT TERVERIFIKASI DINAS PARIWISATA KOTA YOGYAKARTA
                  </p>
                  <h1 className="mt-1 font-editorial text-3xl font-bold text-[#16261F] sm:text-5xl">
                    {event.nama_event}
                  </h1>
                </div>
                <Button variant="outline" size="sm" onClick={() => void handleShare()}>
                  <Share2 className="h-3.5 w-3.5" aria-hidden="true" />
                  Bagikan Event
                </Button>
              </div>

              <div className="mt-5 grid gap-4 sm:grid-cols-2">
                <div className="flex items-start gap-3 rounded-2xl border border-[#E1E7DF] bg-[#FAF7F2] p-4">
                  <Calendar className="mt-0.5 h-5 w-5 shrink-0 text-[#2D5241]" aria-hidden="true" />
                  <div>
                    <p className="text-[11px] font-bold tracking-wider text-[#5A6860] uppercase">Tanggal Pelaksanaan</p>
                    <p className="mt-0.5 text-sm font-bold text-[#16261F]">
                      {formatRentangTanggal(event.tanggal_mulai, event.tanggal_selesai)}
                    </p>
                    {event.jam_pelaksanaan && (
                      <p className="mt-1 inline-flex items-center gap-1 text-xs font-medium text-[#5A6860]">
                        <Clock3 className="h-3.5 w-3.5 text-[#8B672D]" aria-hidden="true" />
                        {event.jam_pelaksanaan}
                      </p>
                    )}
                  </div>
                </div>
                <div className="flex items-start gap-3 rounded-2xl border border-[#E1E7DF] bg-[#FAF7F2] p-4">
                  <MapPin className="mt-0.5 h-5 w-5 shrink-0 text-[#2D5241]" aria-hidden="true" />
                  <div>
                    <p className="text-[11px] font-bold tracking-wider text-[#5A6860] uppercase">Lokasi Acara</p>
                    <p className="mt-0.5 text-sm font-bold text-[#16261F]">{event.lokasi}</p>
                  </div>
                </div>
              </div>

              <div className="mt-6">
                <h2 className="font-editorial text-2xl font-bold text-[#16261F]">Tentang Acara</h2>
                <p className="mt-2 text-sm leading-relaxed whitespace-pre-line text-[#16261F]/90 sm:text-base">
                  {event.deskripsi || 'Penyelenggara belum menambahkan deskripsi rinci untuk acara ini.'}
                </p>
              </div>

              {/* Peta Lokasi Interaktif (Leaflet + OpenStreetMap) */}
              <Suspense
                fallback={
                  <div className="mt-8 space-y-2" aria-busy="true">
                    <Skeleton className="h-72 w-full rounded-2xl" />
                  </div>
                }
              >
                <EventLocationMap
                  namaEvent={event.nama_event}
                  lokasi={event.lokasi}
                  latitude={event.latitude}
                  longitude={event.longitude}
                />
              </Suspense>

              {/* Informasi Penyelenggara */}
              <div className="mt-8 rounded-2xl border border-[#DCE5D6] bg-[#F2F6F1]/70 p-5">
                <p className="text-[11px] font-bold tracking-widest text-[#8B672D] uppercase">
                  INFORMASI PENYELENGGARA
                </p>
                <div className="mt-3 flex flex-wrap items-center justify-between gap-4">
                  <div className="flex items-center gap-3">
                    <div className="flex h-11 w-11 items-center justify-center rounded-full bg-[#1F3A2E] text-white">
                      <Building2 className="h-5 w-5" aria-hidden="true" />
                    </div>
                    <div>
                      <p className="text-base font-bold text-[#16261F]">{event.penyelenggara}</p>
                      {event.email_penyelenggara && (
                        <p className="mt-0.5 flex items-center gap-1.5 text-xs text-[#5A6860]">
                          <Mail className="h-3.5 w-3.5" aria-hidden="true" />
                          {event.email_penyelenggara}
                        </p>
                      )}
                    </div>
                  </div>
                  <div className="flex items-center gap-1.5 text-xs font-semibold text-[#23563B]">
                    <ShieldCheck className="h-4 w-4" aria-hidden="true" />
                    Izin Event Terverifikasi
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Kolom Samping: Kartu Ketersediaan & Pemesanan Tiket */}
          <aside className="lg:col-span-4">
            <div className="sticky top-24 rounded-[24px] border border-[#E1E7DF] bg-white p-6 shadow-md">
              <p className="text-[11px] font-bold tracking-widest text-[#8B672D] uppercase">PEMESANAN TIKET</p>
              <div className="mt-2 flex items-baseline justify-between gap-2 border-b border-[#E1E7DF] pb-4">
                <span className="text-sm text-[#5A6860]">Harga Tiket</span>
                <span className="text-2xl font-bold text-[#16261F]">{formatRupiah(event.harga_tiket)}</span>
              </div>

              <dl className="mt-4 space-y-2.5 text-xs">
                <div className="flex items-center justify-between gap-2">
                  <dt className="text-[#5A6860]">Status Perizinan</dt>
                  <dd>
                    <ApprovalBadge status={event.status_izin} />
                  </dd>
                </div>
                <div className="flex items-center justify-between gap-2">
                  <dt className="text-[#5A6860]">Kerja Sama Tiket</dt>
                  <dd>
                    <ApprovalBadge status={event.status_kerja_sama} />
                  </dd>
                </div>
                <div className="flex items-center justify-between gap-2">
                  <dt className="text-[#5A6860]">Kuota Platform</dt>
                  <dd className="font-bold text-[#16261F]">
                    {event.kuota_tiket !== null ? `${event.kuota_tiket} tiket` : 'Belum ditetapkan'}
                  </dd>
                </div>
                {event.kuota_tiket !== null && (
                  <div className="flex items-center justify-between gap-2">
                    <dt className="text-[#5A6860]">Sisa Kuota Tersedia</dt>
                    <dd className="font-bold text-[#2D5241]">
                      {event.masih_berlaku ? `${event.sisa_tiket ?? 0} tiket` : 'Ditutup (selesai)'}
                    </dd>
                  </div>
                )}
              </dl>

              <div className="mt-5 space-y-3">
                {unavailable ? (
                  <>
                    <StateAlert variant="warning" title={unavailable.title} message={unavailable.message} />
                    <Button variant="secondary" size="lg" fullWidth disabled>
                      <Ticket className="h-4 w-4" aria-hidden="true" />
                      Pemesanan Tidak Tersedia
                    </Button>
                  </>
                ) : !user ? (
                  <>
                    <StateAlert
                      variant="info"
                      title="Masuk Diperlukan"
                      message="Silakan masuk dengan akun Wisatawan untuk memesan tiket dan memperoleh kode e-tiket."
                    />
                    <Link to={`/login?redirect=${encodeURIComponent(`/events/${event.id_event}?pesan=1`)}`} className="block">
                      <Button variant="secondary" size="lg" fullWidth>
                        <Ticket className="h-4 w-4" aria-hidden="true" />
                        Masuk untuk Pesan Tiket
                      </Button>
                    </Link>
                  </>
                ) : user.peran !== 'wisatawan' ? (
                  <>
                    <StateAlert
                      variant="info"
                      title="Khusus Akun Wisatawan"
                      message={`Anda sedang masuk sebagai ${getRoleLabel(user.peran)}. Pemesanan tiket hanya dapat dilakukan oleh akun Wisatawan.`}
                    />
                    <Button variant="secondary" size="lg" fullWidth disabled>
                      <Ticket className="h-4 w-4" aria-hidden="true" />
                      Pesan Tiket (Khusus Wisatawan)
                    </Button>
                  </>
                ) : (
                  <Button variant="secondary" size="lg" fullWidth onClick={() => setBookingOpen(true)}>
                    <Ticket className="h-4 w-4" aria-hidden="true" />
                    Pesan Tiket Sekarang
                  </Button>
                )}
              </div>
            </div>
          </aside>
        </div>

        {/* Event Terkait */}
        {relatedEvents.length > 0 && (
          <section className="mt-14" aria-label="Event terkait lainnya">
            <div className="mb-5 flex items-end justify-between gap-3">
              <div>
                <p className="text-xs font-bold tracking-widest text-[#8B672D] uppercase">JELAJAHI LAINNYA</p>
                <h2 className="font-display-jogja mt-1 text-3xl text-[#2D5241]">Event Terkait di Yogyakarta</h2>
              </div>
              <Link
                to="/events"
                className="inline-flex min-h-[40px] items-center gap-1.5 text-sm font-bold text-[#183B2B] hover:underline"
              >
                Lihat Semua
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
            </div>
            <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {relatedEvents.map((rel) => (
                <EventCard
                  key={rel.id_event}
                  event={rel}
                  onBookClick={(selected) => navigate(`/events/${selected.id_event}?pesan=1`)}
                />
              ))}
            </div>
          </section>
        )}
      </div>

      {/* Modal Pemesanan Tiket */}
      <TicketBookingModal
        open={bookingOpen}
        event={event}
        onClose={() => setBookingOpen(false)}
        onSuccess={(createdTiket) => {
          setBookingOpen(false);
          navigate(`/tiket-saya/${createdTiket.id_tiket}?berhasil=1`, { replace: false });
        }}
      />
    </PublicLayout>
  );
}
