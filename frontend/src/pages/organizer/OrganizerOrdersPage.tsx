import { useCallback, useEffect, useState } from 'react';
import { CalendarDays, Eye, Info, RotateCcw, Ticket, Users } from 'lucide-react';
import { Link, useSearchParams } from 'react-router-dom';
import { DashboardLayout } from '../../components/layout/DashboardLayout';
import { Button } from '../../components/ui/Button';
import { DataTable, type ColumnDef } from '../../components/ui/DataTable';
import { Skeleton, StateAlert } from '../../components/ui/FeedbackStates';
import { Modal } from '../../components/ui/Modal';
import { Pagination, SearchBar } from '../../components/ui/NavigationWidgets';
import { ApiError } from '../../lib/apiClient';
import { eventService } from '../../services/eventService';
import { ticketService } from '../../services/ticketService';
import type { EventItem, PemesanTiketItem, TiketItem } from '../../types/api';
import {
  formatAngka,
  formatDateTime,
  formatRentangTanggal,
  formatRupiahAngka,
} from '../../utils/format';

const PAGE_SIZE = 10;
type OrderSortOption = 'tanggal_desc' | 'tanggal_asc' | 'jumlah_desc' | 'total_desc';

export function OrganizerOrdersPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const initialEventId = searchParams.get('id_event') ?? '';

  const [myEvents, setMyEvents] = useState<EventItem[]>([]);
  const [selectedEventId, setSelectedEventId] = useState<string>(initialEventId);
  const [q, setQ] = useState('');
  const [dari, setDari] = useState('');
  const [sampai, setSampai] = useState('');
  const [sort, setSort] = useState<OrderSortOption>('tanggal_desc');
  const [offset, setOffset] = useState(0);

  const [orders, setOrders] = useState<PemesanTiketItem[]>([]);
  const [totalRows, setTotalRows] = useState(0);
  const [totalTickets, setTotalTickets] = useState(0);
  const [totalValue, setTotalValue] = useState(0);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Detail modal
  const [detailOpen, setDetailOpen] = useState(false);
  const [detailLoading, setDetailLoading] = useState(false);
  const [detailError, setDetailError] = useState<string | null>(null);
  const [detailTicket, setDetailTicket] = useState<TiketItem | null>(null);

  const loadMyEvents = useCallback(async () => {
    try {
      const res = await eventService.list({ scope: 'saya', sort: 'terbaru', limit: 100 });
      setMyEvents(res.data);
    } catch {
      // Ditangani oleh daftar utama bila API bermasalah
    }
  }, []);

  const loadOrders = useCallback(async () => {
    setLoading(true);
    setErrorMsg(null);
    const params = {
      q: q.trim() || undefined,
      dari: dari || undefined,
      sampai: sampai || undefined,
      sort,
      limit: PAGE_SIZE,
      offset,
    };

    try {
      const res = selectedEventId
        ? await eventService.getOrders(Number(selectedEventId), params)
        : await eventService.getOrganizerOrders(params);

      setOrders(res.data);
      setTotalRows(res.meta?.total ?? res.data.length);
      setTotalTickets(res.meta?.total_tiket ?? res.data.reduce((sum, o) => sum + Number(o.jumlah), 0));
      setTotalValue(res.meta?.nilai_pesanan ?? res.data.reduce((sum, o) => sum + Number(o.total), 0));
    } catch (err) {
      setErrorMsg(err instanceof ApiError ? err.message : 'Gagal memuat data pemesan tiket.');
    } finally {
      setLoading(false);
    }
  }, [selectedEventId, q, dari, sampai, sort, offset]);

  useEffect(() => {
    void loadMyEvents();
  }, [loadMyEvents]);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      void loadOrders();
    }, 180);
    return () => window.clearTimeout(timer);
  }, [loadOrders]);

  function handleSelectEvent(val: string) {
    setSelectedEventId(val);
    setOffset(0);
    const next = new URLSearchParams(searchParams);
    if (val) next.set('id_event', val);
    else next.delete('id_event');
    setSearchParams(next, { replace: true });
  }

  function resetFilters() {
    setQ('');
    setDari('');
    setSampai('');
    setSort('tanggal_desc');
    setOffset(0);
    handleSelectEvent('');
  }

  async function handleOpenDetail(ticketId: number) {
    setDetailOpen(true);
    setDetailLoading(true);
    setDetailError(null);
    setDetailTicket(null);
    try {
      const res = await ticketService.getById(ticketId);
      setDetailTicket(res.data);
    } catch (err) {
      setDetailError(err instanceof ApiError ? err.message : 'Gagal memuat detail pemesanan tiket.');
    } finally {
      setDetailLoading(false);
    }
  }

  const selectedEventObj = myEvents.find((ev) => String(ev.id_event) === selectedEventId) ?? null;
  const hasActiveFilter = Boolean(selectedEventId || q || dari || sampai || sort !== 'tanggal_desc');

  const columns: ColumnDef<PemesanTiketItem>[] = [
    {
      key: 'kode',
      header: 'Kode Tiket',
      render: (row) => (
        <span className="font-mono-code text-xs font-bold text-[#1F3A2E] whitespace-nowrap">{row.kode_tiket}</span>
      ),
    },
    {
      key: 'pemesan',
      header: 'Pemesan',
      render: (row) => (
        <div className="min-w-[160px]">
          <p className="font-semibold text-[#16261F]">{row.nama_pemesan}</p>
          <p className="text-xs text-[#5A6860]">{row.email_pemesan}</p>
        </div>
      ),
    },
    {
      key: 'event',
      header: 'Event',
      render: (row) => {
        const nama = row.nama_event ?? selectedEventObj?.nama_event ?? 'Event Anda';
        const evId = row.id_event ?? (selectedEventId ? Number(selectedEventId) : undefined);
        return evId ? (
          <Link
            to={`/penyelenggara/event/${evId}`}
            className="font-medium text-[#16261F] hover:text-[#2D5241] hover:underline"
          >
            {nama}
          </Link>
        ) : (
          <span className="font-medium text-[#16261F]">{nama}</span>
        );
      },
    },
    {
      key: 'jumlah',
      header: 'Jumlah',
      align: 'right',
      render: (row) => <span className="font-bold text-[#16261F] whitespace-nowrap">{formatAngka(row.jumlah)} tiket</span>,
    },
    {
      key: 'harga',
      header: 'Harga Satuan',
      align: 'right',
      render: (row) => <span className="text-xs text-[#5A6860] whitespace-nowrap">{formatRupiahAngka(row.harga_satuan)}</span>,
    },
    {
      key: 'total',
      header: 'Total Harga',
      align: 'right',
      render: (row) => (
        <span className="font-bold text-[#1F3A2E] whitespace-nowrap">{formatRupiahAngka(row.total)}</span>
      ),
    },
    {
      key: 'tanggal',
      header: 'Tanggal Pesan',
      render: (row) => <span className="text-xs text-[#5A6860] whitespace-nowrap">{formatDateTime(row.tanggal_pesan)}</span>,
    },
    {
      key: 'aksi',
      header: 'Aksi',
      align: 'right',
      render: (row) => (
        <Button variant="outline" size="sm" onClick={() => void handleOpenDetail(row.id_tiket)}>
          <Eye className="h-3.5 w-3.5" aria-hidden="true" />
          Detail
        </Button>
      ),
    },
  ];

  return (
    <DashboardLayout
      customTitle="Data Pemesan Tiket"
      customSubtitle="Pantau riwayat pemesanan tiket pada seluruh event milik Anda dengan filter event, pencarian pemesan, dan rentang tanggal."
      breadcrumbs={[
        { label: 'Beranda', to: '/' },
        { label: 'Dashboard', to: '/penyelenggara' },
        { label: 'Data Pemesan' },
      ]}
    >
      <div className="space-y-6">
        {/* Ringkasan Pemesanan */}
        <section aria-label="Ringkasan Pemesanan Tiket" className="grid gap-4 sm:grid-cols-3">
          <div className="rounded-[20px] border border-[#E1E7DF] bg-white p-5 shadow-xs">
            <p className="flex items-center gap-1.5 text-xs font-bold tracking-wide text-[#5A6860] uppercase">
              <Users className="h-4 w-4 text-[#8B672D]" aria-hidden="true" />
              Total Transaksi Pemesanan
            </p>
            <p className="mt-2 text-3xl font-bold text-[#16261F]">{formatAngka(totalRows)}</p>
            <p className="mt-1 text-xs text-[#5A6860]">sesuai filter aktif</p>
          </div>
          <div className="rounded-[20px] border border-[#2D5241] bg-[#2D5241] p-5 text-[#FAF7F2] shadow-xs">
            <p className="flex items-center gap-1.5 text-xs font-bold tracking-wide text-[#DCE5D6] uppercase">
              <Ticket className="h-4 w-4 text-[#C49A5A]" aria-hidden="true" />
              Total Tiket Dipesan
            </p>
            <p className="mt-2 text-3xl font-bold text-white">{formatAngka(totalTickets)}</p>
            <p className="mt-1 text-xs text-[#DCE5D6]">lembar tiket tercatat</p>
          </div>
          <div className="rounded-[20px] border border-[#E1E7DF] bg-white p-5 shadow-xs">
            <p className="text-xs font-bold tracking-wide text-[#5A6860] uppercase">Nilai Pemesanan (Bruto)</p>
            <p className="mt-2 text-2xl font-bold text-[#16261F] sm:text-3xl">{formatRupiahAngka(totalValue)}</p>
            <p className="mt-1 text-xs text-[#5A6860]">akumulasi harga × jumlah tiket</p>
          </div>
        </section>

        {/* Filter Panel */}
        <section
          aria-label="Filter Data Pemesan"
          className="rounded-[20px] border border-[#E1E7DF] bg-white p-4 shadow-xs sm:p-5"
        >
          <div className="grid gap-3 md:grid-cols-12">
            <div className="md:col-span-4">
              <label htmlFor="order-event-select" className="mb-1 block text-xs font-bold text-[#16261F]">
                Pilih Event
              </label>
              <select
                id="order-event-select"
                value={selectedEventId}
                onChange={(e) => handleSelectEvent(e.target.value)}
                className="w-full rounded-[10px] border border-[#EAE0D3] bg-white px-3 py-2.5 text-sm text-[#16261F] focus:border-[#2D5241] focus:outline-none"
              >
                <option value="">Semua Event Saya</option>
                {myEvents.map((ev) => (
                  <option key={ev.id_event} value={ev.id_event}>
                    {ev.nama_event} ({formatAngka(ev.tiket_terjual)} tiket)
                  </option>
                ))}
              </select>
            </div>

            <div className="md:col-span-5">
              <label className="mb-1 block text-xs font-bold text-[#16261F]">Cari Pemesan / Kode Tiket</label>
              <SearchBar
                value={q}
                onChange={(val) => {
                  setQ(val);
                  setOffset(0);
                }}
                placeholder="Nama pemesan, email, atau kode TKT-..."
                ariaLabel="Cari nama pemesan, email, atau kode tiket"
              />
            </div>

            <div className="md:col-span-3">
              <label htmlFor="order-sort-select" className="mb-1 block text-xs font-bold text-[#16261F]">
                Urutkan
              </label>
              <select
                id="order-sort-select"
                value={sort}
                onChange={(e) => {
                  setSort(e.target.value as OrderSortOption);
                  setOffset(0);
                }}
                className="w-full rounded-[10px] border border-[#EAE0D3] bg-white px-3 py-2.5 text-sm text-[#16261F] focus:border-[#2D5241] focus:outline-none"
              >
                <option value="tanggal_desc">Pemesanan Terbaru</option>
                <option value="tanggal_asc">Pemesanan Terlama</option>
                <option value="jumlah_desc">Jumlah Tiket Terbanyak</option>
                <option value="total_desc">Nilai Pemesanan Tertinggi</option>
              </select>
            </div>
          </div>

          <div className="mt-3 flex flex-wrap items-center gap-3 border-t border-[#E1E7DF] pt-3">
            <div className="flex flex-wrap items-center gap-2">
              <CalendarDays className="h-4 w-4 text-[#8B672D]" aria-hidden="true" />
              <label htmlFor="order-filter-dari" className="text-xs font-semibold text-[#5A6860]">
                Tanggal Pesan Dari
              </label>
              <input
                id="order-filter-dari"
                type="date"
                value={dari}
                onChange={(e) => {
                  setDari(e.target.value);
                  setOffset(0);
                }}
                className="rounded-lg border border-[#EAE0D3] bg-white px-2.5 py-1.5 text-xs text-[#16261F] focus:border-[#2D5241] focus:outline-none"
              />
              <label htmlFor="order-filter-sampai" className="text-xs font-semibold text-[#5A6860]">
                Sampai
              </label>
              <input
                id="order-filter-sampai"
                type="date"
                value={sampai}
                onChange={(e) => {
                  setSampai(e.target.value);
                  setOffset(0);
                }}
                className="rounded-lg border border-[#EAE0D3] bg-white px-2.5 py-1.5 text-xs text-[#16261F] focus:border-[#2D5241] focus:outline-none"
              />
            </div>

            {hasActiveFilter && (
              <Button variant="ghost" size="sm" onClick={resetFilters} className="ml-auto">
                <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                Reset Filter
              </Button>
            )}
          </div>
        </section>

        {/* Catatan Transparansi Status Pembayaran */}
        <div className="flex items-start gap-2.5 rounded-2xl border border-[#EAE0D3] bg-[#FAF7F2] px-4 py-3 text-xs text-[#5A6860]">
          <Info className="mt-0.5 h-4 w-4 shrink-0 text-[#8B672D]" aria-hidden="true" />
          <span>
            Data yang ditampilkan berasal dari transaksi pemesanan pada event milik Anda. Skema database saat ini belum
            menyimpan status verifikasi pembayaran/payment gateway maupun status check-in.
          </span>
        </div>

        {/* Tabel Pemesan */}
        <section aria-label="Daftar Pemesan Tiket">
          <DataTable
            columns={columns}
            data={orders}
            rowKey={(row) => row.id_tiket}
            loading={loading}
            error={errorMsg}
            onRetry={loadOrders}
            emptyTitle={hasActiveFilter ? 'Tidak ada pemesanan yang cocok' : 'Belum ada pemesan tiket'}
            emptyDescription={
              hasActiveFilter
                ? 'Coba ubah event yang dipilih, kata kunci pencarian, atau rentang tanggal pemesanan.'
                : 'Daftar pemesan tiket akan muncul setelah wisatawan memesan tiket pada event milik Anda.'
            }
            emptyAction={
              hasActiveFilter ? (
                <Button variant="outline" size="sm" onClick={resetFilters}>
                  Reset Filter
                </Button>
              ) : undefined
            }
          />

          {!loading && !errorMsg && (
            <Pagination limit={PAGE_SIZE} offset={offset} total={totalRows} onPageChange={setOffset} />
          )}
        </section>
      </div>

      {/* Modal Detail Pemesanan */}
      <Modal
        open={detailOpen}
        onClose={() => setDetailOpen(false)}
        overline="DETAIL PEMESANAN TIKET"
        title={detailTicket ? detailTicket.kode_tiket : 'Detail Pemesanan'}
        size="md"
      >
        {detailLoading ? (
          <div className="space-y-3">
            <Skeleton className="h-8 w-44" />
            <Skeleton className="h-24 w-full" />
            <Skeleton className="h-20 w-full" />
          </div>
        ) : detailError ? (
          <StateAlert variant="error" title="Gagal memuat detail pemesanan" message={detailError} />
        ) : detailTicket ? (
          <div className="space-y-4 text-sm">
            <div className="rounded-2xl border border-[#2D5241]/25 bg-[#F2F6F1] p-4">
              <p className="text-[11px] font-bold tracking-widest text-[#23563B] uppercase">Kode Tiket Resmi</p>
              <p className="mt-1 font-mono-code text-lg font-bold text-[#16261F]">{detailTicket.kode_tiket}</p>
              <p className="mt-1 text-xs text-[#23563B]">
                Tercatat pada {formatDateTime(detailTicket.tanggal_pesan)}
              </p>
            </div>

            <dl className="grid grid-cols-1 gap-3 text-xs sm:grid-cols-2">
              <div className="rounded-xl border border-[#E1E7DF] p-3">
                <dt className="text-[#5A6860]">Nama Pemesan</dt>
                <dd className="mt-1 font-bold text-[#16261F]">{detailTicket.nama_pemesan ?? '—'}</dd>
              </div>
              <div className="rounded-xl border border-[#E1E7DF] p-3">
                <dt className="text-[#5A6860]">Email Pemesan</dt>
                <dd className="mt-1 break-all font-bold text-[#16261F]">{detailTicket.email_pemesan ?? '—'}</dd>
              </div>
              <div className="rounded-xl border border-[#E1E7DF] p-3 sm:col-span-2">
                <dt className="text-[#5A6860]">Event &amp; Jadwal</dt>
                <dd className="mt-1 font-bold text-[#16261F]">{detailTicket.nama_event}</dd>
                <dd className="mt-0.5 text-[#5A6860]">
                  {detailTicket.lokasi} ·{' '}
                  {formatRentangTanggal(detailTicket.tanggal_mulai, detailTicket.tanggal_selesai)}
                </dd>
              </div>
              <div className="rounded-xl border border-[#E1E7DF] p-3">
                <dt className="text-[#5A6860]">Jumlah &amp; Harga Satuan</dt>
                <dd className="mt-1 font-bold text-[#16261F]">
                  {formatAngka(detailTicket.jumlah)} tiket × {formatRupiahAngka(detailTicket.harga_satuan)}
                </dd>
              </div>
              <div className="rounded-xl border border-[#E1E7DF] bg-[#FAF7F2] p-3">
                <dt className="text-[#5A6860]">Total Nilai Pemesanan</dt>
                <dd className="mt-1 text-base font-bold text-[#1F3A2E]">{formatRupiahAngka(detailTicket.total)}</dd>
              </div>
            </dl>

            <p className="text-[11px] text-[#5A6860]">
              Catatan: Harga satuan tersimpan sebagai salinan historis saat pemesanan dibuat. Status pembayaran belum
              dikelola pada sistem ini.
            </p>

            <div className="flex justify-end gap-2 border-t border-[#E1E7DF] pt-4">
              <Link to={`/penyelenggara/event/${detailTicket.id_event}`} onClick={() => setDetailOpen(false)}>
                <Button variant="outline" size="sm">
                  Lihat Event
                </Button>
              </Link>
              <Button variant="primary" size="sm" onClick={() => setDetailOpen(false)}>
                Tutup
              </Button>
            </div>
          </div>
        ) : null}
      </Modal>
    </DashboardLayout>
  );
}
