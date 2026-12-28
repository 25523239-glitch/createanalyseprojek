import { useCallback, useEffect, useMemo, useState } from 'react';
import { ArrowRight, Calendar, MapPin, Ticket } from 'lucide-react';
import { Link } from 'react-router-dom';
import { DashboardLayout } from '../components/layout/DashboardLayout';
import { Button } from '../components/ui/Button';
import { CardGridSkeleton, EmptyState, ErrorState } from '../components/ui/FeedbackStates';
import { Breadcrumb, Pagination, SearchBar } from '../components/ui/NavigationWidgets';
import { StatusBadge } from '../components/ui/StatusBadge';
import { ApiError } from '../lib/apiClient';
import { ticketService } from '../services/ticketService';
import type { TiketItem } from '../types/api';
import { formatDateTime, formatRentangTanggal, formatRupiahAngka } from '../utils/format';

type TicketTab = 'semua' | 'mendatang' | 'selesai';
const PAGE_LIMIT = 6;

function getTodayIso(): string {
  const d = new Date();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${d.getFullYear()}-${m}-${day}`;
}

export function MyTicketsPage() {
  const [tickets, setTickets] = useState<TiketItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [isNetworkErr, setIsNetworkErr] = useState(false);

  const [tab, setTab] = useState<TicketTab>('semua');
  const [search, setSearch] = useState('');
  const [offset, setOffset] = useState(0);

  const todayIso = getTodayIso();

  const loadTickets = useCallback(async () => {
    setLoading(true);
    setErrorMsg(null);
    setIsNetworkErr(false);
    try {
      const res = await ticketService.listMine({ limit: 100, offset: 0 });
      setTickets(res.data);
    } catch (err) {
      if (err instanceof ApiError) {
        setErrorMsg(err.message);
        setIsNetworkErr(err.isNetworkError);
      } else {
        setErrorMsg('Gagal memuat riwayat tiket Anda.');
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadTickets();
  }, [loadTickets]);

  const counts = useMemo(() => {
    let mendatang = 0;
    let selesai = 0;
    for (const t of tickets) {
      if (t.tanggal_selesai.slice(0, 10) >= todayIso) mendatang += 1;
      else selesai += 1;
    }
    return { semua: tickets.length, mendatang, selesai };
  }, [tickets, todayIso]);

  const filteredTickets = useMemo(() => {
    const keyword = search.trim().toLowerCase();
    return tickets.filter((t) => {
      const isUpcoming = t.tanggal_selesai.slice(0, 10) >= todayIso;
      if (tab === 'mendatang' && !isUpcoming) return false;
      if (tab === 'selesai' && isUpcoming) return false;
      if (keyword) {
        return (
          t.kode_tiket.toLowerCase().includes(keyword) ||
          t.nama_event.toLowerCase().includes(keyword) ||
          t.lokasi.toLowerCase().includes(keyword)
        );
      }
      return true;
    });
  }, [tickets, tab, search, todayIso]);

  const pagedTickets = filteredTickets.slice(offset, offset + PAGE_LIMIT);

  return (
    <DashboardLayout
      customTitle="Tiket & Riwayat Pemesanan"
      customSubtitle="Kelola e-tiket resmi dan pantau riwayat pemesanan acara wisata Anda."
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Breadcrumb items={[{ label: 'Beranda', to: '/' }, { label: 'Tiket Saya' }]} />
        <Link to="/events" className="mb-4">
          <Button variant="secondary" size="sm">
            Jelajahi Event
            <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
          </Button>
        </Link>
      </div>

      {/* Filter Tab & Pencarian */}
      <div className="mb-6 flex flex-col gap-3 rounded-[20px] border border-[#E1E7DF] bg-white p-4 shadow-xs sm:flex-row sm:items-center sm:justify-between">
        <div role="tablist" aria-label="Filter status tiket" className="flex flex-wrap gap-2">
          {(
            [
              { id: 'semua', label: `Semua (${counts.semua})` },
              { id: 'mendatang', label: `Mendatang & Berlangsung (${counts.mendatang})` },
              { id: 'selesai', label: `Event Selesai (${counts.selesai})` },
            ] as const
          ).map((item) => (
            <button
              key={item.id}
              type="button"
              role="tab"
              aria-selected={tab === item.id}
              onClick={() => {
                setTab(item.id);
                setOffset(0);
              }}
              className={`cursor-pointer rounded-full px-3.5 py-1.5 text-xs font-semibold transition-colors duration-200 ${
                tab === item.id
                  ? 'bg-[#183B2B] text-white'
                  : 'border border-[#E1E7DF] bg-[#FAF7F2] text-[#16261F] hover:bg-[#EAE0D3]'
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>

        <SearchBar
          value={search}
          onChange={(val) => {
            setSearch(val);
            setOffset(0);
          }}
          placeholder="Cari kode tiket atau nama event..."
          ariaLabel="Cari kode tiket atau nama event"
          className="w-full sm:w-64"
        />
      </div>

      {loading ? (
        <CardGridSkeleton count={3} />
      ) : errorMsg ? (
        <ErrorState
          title="Gagal Memuat Riwayat Tiket"
          message={errorMsg}
          isNetwork={isNetworkErr}
          onRetry={() => void loadTickets()}
        />
      ) : tickets.length === 0 ? (
        <EmptyState
          title="Belum Ada E-Ticket"
          description="Anda belum pernah memesan tiket event pariwisata. Jelajahi acara menarik di Yogyakarta dan pesan tiket pertama Anda."
          action={
            <Link to="/events">
              <Button variant="primary">
                Jelajahi Event Sekarang
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Button>
            </Link>
          }
        />
      ) : filteredTickets.length === 0 ? (
        <EmptyState
          title="Tidak Ada Tiket yang Cocok"
          description="Ubah filter kategori waktu atau kata kunci pencarian untuk melihat tiket lainnya."
          action={
            <Button
              variant="outline"
              onClick={() => {
                setTab('semua');
                setSearch('');
                setOffset(0);
              }}
            >
              Tampilkan Semua Tiket
            </Button>
          }
        />
      ) : (
        <>
          <div className="grid gap-5 md:grid-cols-2">
            {pagedTickets.map((tiket) => {
              const isUpcoming = tiket.tanggal_selesai.slice(0, 10) >= todayIso;
              return (
                <article
                  key={tiket.id_tiket}
                  className="flex flex-col overflow-hidden rounded-[22px] border border-[#E1E7DF] bg-white shadow-xs transition-shadow hover:shadow-md"
                >
                  <div className="bg-[#2D5241] px-5 py-4 text-[#F7F8FB]">
                    <div className="flex items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-1.5 text-[11px] font-bold tracking-wider text-[#E8C27A] uppercase">
                        <Ticket className="h-3.5 w-3.5" aria-hidden="true" />
                        E-Tiket Resmi
                      </span>
                      <StatusBadge tone={isUpcoming ? 'success' : 'neutral'}>
                        {isUpcoming ? 'Mendatang / Aktif' : 'Event Selesai'}
                      </StatusBadge>
                    </div>
                    <h2 className="mt-2 font-editorial text-2xl font-bold text-white">{tiket.nama_event}</h2>
                    <div className="mt-2 space-y-1 text-xs text-[#DCE5D6]">
                      <p className="flex items-center gap-1.5">
                        <Calendar className="h-3.5 w-3.5 shrink-0 text-[#E8C27A]" aria-hidden="true" />
                        {formatRentangTanggal(tiket.tanggal_mulai, tiket.tanggal_selesai)}
                      </p>
                      <p className="flex items-center gap-1.5">
                        <MapPin className="h-3.5 w-3.5 shrink-0 text-[#E8C27A]" aria-hidden="true" />
                        <span className="line-clamp-1">{tiket.lokasi}</span>
                      </p>
                    </div>
                  </div>

                  <div className="ticket-perforation flex flex-1 flex-col justify-between gap-4 px-5 py-4">
                    <dl className="grid grid-cols-2 gap-3 text-xs">
                      <div className="col-span-2">
                        <dt className="text-[#585E69]">Kode Tiket</dt>
                        <dd className="font-mono-code mt-0.5 text-sm font-bold text-[#16261F]">{tiket.kode_tiket}</dd>
                      </div>
                      <div>
                        <dt className="text-[#585E69]">Jumlah</dt>
                        <dd className="mt-0.5 font-bold text-[#16261F]">{tiket.jumlah} tiket</dd>
                      </div>
                      <div>
                        <dt className="text-[#585E69]">Total Harga</dt>
                        <dd className="mt-0.5 font-bold text-[#2D5241]">
                          {tiket.total === 0 ? 'Gratis' : formatRupiahAngka(tiket.total)}
                        </dd>
                      </div>
                      <div className="col-span-2">
                        <dt className="text-[#585E69]">Tanggal Pemesanan</dt>
                        <dd className="mt-0.5 text-[#16261F]">{formatDateTime(tiket.tanggal_pesan)}</dd>
                      </div>
                    </dl>

                    <div className="flex items-center justify-between gap-2 border-t border-[#E1E7DF] pt-3">
                      <Link to={`/events/${tiket.id_event}`} className="text-xs font-semibold text-[#2D5241] hover:underline">
                        Detail Event
                      </Link>
                      <Link to={`/tiket-saya/${tiket.id_tiket}`}>
                        <Button variant="primary" size="sm">
                          Lihat E-Ticket
                          <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                        </Button>
                      </Link>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>

          <Pagination limit={PAGE_LIMIT} offset={offset} total={filteredTickets.length} onPageChange={setOffset} />
        </>
      )}
    </DashboardLayout>
  );
}
