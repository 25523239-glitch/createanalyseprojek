import { useCallback, useEffect, useState } from 'react';
import { ClipboardCheck, Eye, Info, RotateCcw } from 'lucide-react';
import { Link } from 'react-router-dom';
import { DashboardLayout } from '../../components/layout/DashboardLayout';
import { Button } from '../../components/ui/Button';
import { DataTable, type ColumnDef } from '../../components/ui/DataTable';
import { Skeleton, StateAlert } from '../../components/ui/FeedbackStates';
import { Modal } from '../../components/ui/Modal';
import { Pagination, SearchBar } from '../../components/ui/NavigationWidgets';
import { ApprovalBadge, LifecycleBadge, StatusBadge } from '../../components/ui/StatusBadge';
import { ApiError } from '../../lib/apiClient';
import { eventService } from '../../services/eventService';
import type { ApprovalStatus, EventItem, PemesanTiketItem } from '../../types/api';
import {
  formatAngka,
  formatDateTime,
  formatRentangTanggal,
  formatRupiah,
  formatRupiahAngka,
} from '../../utils/format';

const PAGE_SIZE = 10;

export function StaffEventMonitoringPage({ readOnly = false }: { readOnly?: boolean }) {
  const [events, setEvents] = useState<EventItem[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const [q, setQ] = useState('');
  const [statusWaktu, setStatusWaktu] = useState<'' | 'akan_datang' | 'berlangsung' | 'selesai'>('');
  const [statusIzin, setStatusIzin] = useState<'' | 'draft' | ApprovalStatus>('');
  const [statusEvaluasi, setStatusEvaluasi] = useState<'' | 'belum' | 'sudah'>('');
  const [sort, setSort] = useState<'tanggal_desc' | 'tanggal_asc' | 'populer' | 'terbaru'>('tanggal_desc');
  const [offset, setOffset] = useState(0);

  // Detail modal
  const [detailOpen, setDetailOpen] = useState(false);
  const [detailLoading, setDetailLoading] = useState(false);
  const [detailError, setDetailError] = useState<string | null>(null);
  const [detailEvent, setDetailEvent] = useState<EventItem | null>(null);
  const [detailOrders, setDetailOrders] = useState<PemesanTiketItem[]>([]);

  const loadEvents = useCallback(async () => {
    setLoading(true);
    setErrorMsg(null);
    try {
      const res = await eventService.list({
        scope: 'semua',
        q: q.trim() || undefined,
        status_waktu: statusWaktu || undefined,
        status_izin: statusIzin || undefined,
        status_evaluasi: statusEvaluasi || undefined,
        sort,
        limit: PAGE_SIZE,
        offset,
      });
      setEvents(res.data);
      setTotal(res.meta?.total ?? res.data.length);
    } catch (err) {
      setErrorMsg(err instanceof ApiError ? err.message : 'Gagal memuat data monitoring event.');
    } finally {
      setLoading(false);
    }
  }, [q, statusWaktu, statusIzin, statusEvaluasi, sort, offset]);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      void loadEvents();
    }, 180);
    return () => window.clearTimeout(timer);
  }, [loadEvents]);

  function resetFilters() {
    setQ('');
    setStatusWaktu('');
    setStatusIzin('');
    setStatusEvaluasi('');
    setSort('tanggal_desc');
    setOffset(0);
  }

  async function openDetail(idEvent: number) {
    setDetailOpen(true);
    setDetailLoading(true);
    setDetailError(null);
    setDetailEvent(null);
    setDetailOrders([]);
    try {
      const [evRes, ordRes] = await Promise.all([
        eventService.getById(idEvent),
        eventService.getOrders(idEvent, { limit: 5 }),
      ]);
      setDetailEvent(evRes.data);
      setDetailOrders(ordRes.data);
    } catch (err) {
      setDetailError(err instanceof ApiError ? err.message : 'Gagal memuat detail event.');
    } finally {
      setDetailLoading(false);
    }
  }

  const hasFilter = Boolean(q || statusWaktu || statusIzin || statusEvaluasi || sort !== 'tanggal_desc');

  const columns: ColumnDef<EventItem>[] = [
    {
      key: 'event',
      header: 'Event & Penyelenggara',
      render: (ev) => (
        <div className="min-w-[200px]">
          <p className="font-bold text-[#16261F]">{ev.nama_event}</p>
          <p className="mt-0.5 text-xs text-[#5A6860]">
            {ev.penyelenggara} · {ev.lokasi}
          </p>
          <div className="mt-1.5">
            <LifecycleBadge status={ev.status_siklus} />
          </div>
        </div>
      ),
    },
    {
      key: 'jadwal',
      header: 'Jadwal & Harga',
      render: (ev) => (
        <div className="whitespace-nowrap text-xs">
          <p className="font-semibold text-[#16261F]">{formatRentangTanggal(ev.tanggal_mulai, ev.tanggal_selesai)}</p>
          <p className="mt-0.5 font-semibold text-[#2D5241]">{formatRupiah(ev.harga_tiket)}</p>
        </div>
      ),
    },
    {
      key: 'perizinan',
      header: 'Izin & Kerja Sama',
      render: (ev) => (
        <div className="space-y-1 text-xs">
          <div className="flex items-center gap-1.5">
            <span className="text-[#5A6860]">Izin:</span>
            <ApprovalBadge status={ev.status_izin} />
          </div>
          <div className="flex items-center gap-1.5">
            <span className="text-[#5A6860]">Tiket:</span>
            <ApprovalBadge status={ev.status_kerja_sama} />
          </div>
        </div>
      ),
    },
    {
      key: 'tiket',
      header: 'Tiket Dipesan',
      align: 'right',
      render: (ev) => (
        <div className="whitespace-nowrap text-xs">
          <p className="font-bold text-[#16261F]">{formatAngka(ev.tiket_terjual)} tiket</p>
          <p className="text-[#5A6860]">
            {ev.kuota_tiket !== null ? `Kuota ${formatAngka(ev.kuota_tiket)}` : 'Belum ada kuota'}
          </p>
        </div>
      ),
    },
    {
      key: 'evaluasi',
      header: 'Evaluasi Dampak',
      render: (ev) =>
        ev.jumlah_dampak > 0 ? (
          <StatusBadge tone="success">Sudah ({ev.jumlah_dampak} data)</StatusBadge>
        ) : (
          <StatusBadge tone="warning">Belum Dievaluasi</StatusBadge>
        ),
    },
    {
      key: 'aksi',
      header: 'Aksi',
      align: 'right',
      render: (ev) => (
        <div className="flex flex-wrap justify-end gap-1.5">
          <Button variant="outline" size="sm" onClick={() => void openDetail(ev.id_event)}>
            <Eye className="h-3.5 w-3.5" aria-hidden="true" />
            Detail
          </Button>
          {!readOnly && ev.jumlah_dampak === 0 && (
            <Link to={`/staf/dampak?id_event=${ev.id_event}&action=new`}>
              <Button variant="accent" size="sm">
                <ClipboardCheck className="h-3.5 w-3.5" aria-hidden="true" />
                Evaluasi
              </Button>
            </Link>
          )}
        </div>
      ),
    },
  ];

  return (
    <DashboardLayout
      customTitle={readOnly ? 'Statistik & Daftar Seluruh Event' : 'Monitoring Event Terdaftar'}
      customSubtitle={
        readOnly
          ? 'Pantau seluruh event pariwisata terdaftar beserta status perizinan, pemesanan tiket, dan cakupan evaluasi dampak.'
          : 'Pantau seluruh event internal (termasuk yang belum berizin, menunggu verifikasi, berlangsung, selesai, hingga evaluasi dampak).'
      }
      breadcrumbs={[
        { label: 'Beranda', to: '/' },
        { label: readOnly ? 'Dashboard Eksekutif' : 'Dashboard Staf', to: readOnly ? '/kepala-dinas' : '/staf' },
        { label: readOnly ? 'Statistik Event' : 'Monitoring Event' },
      ]}
    >
      <div className="space-y-5">
        <div className="flex items-start gap-2.5 rounded-2xl border border-[#EAE0D3] bg-[#FAF7F2] px-4 py-3 text-xs text-[#5A6860]">
          <Info className="mt-0.5 h-4 w-4 shrink-0 text-[#8B672D]" aria-hidden="true" />
          <span>
            Halaman ini menggunakan scope internal (<code className="font-mono-code">GET /api/events?scope=semua</code>)
            sehingga seluruh event — termasuk yang belum disetujui izinnya — tetap dapat dipantau oleh Dinas Pariwisata
            tanpa mengeksposnya ke halaman publik.
          </span>
        </div>

        {/* Filter Panel */}
        <section className="rounded-[20px] border border-[#E1E7DF] bg-white p-4 shadow-xs sm:p-5">
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-12">
            <div className="sm:col-span-2 lg:col-span-4">
              <SearchBar
                value={q}
                onChange={(val) => {
                  setQ(val);
                  setOffset(0);
                }}
                placeholder="Cari nama event, lokasi, atau deskripsi..."
                ariaLabel="Cari event terdaftar"
              />
            </div>

            <div className="lg:col-span-2">
              <select
                aria-label="Filter status waktu pelaksanaan"
                value={statusWaktu}
                onChange={(e) => {
                  setStatusWaktu(e.target.value as '' | 'akan_datang' | 'berlangsung' | 'selesai');
                  setOffset(0);
                }}
                className="w-full rounded-[10px] border border-[#EAE0D3] bg-white px-3 py-2.5 text-sm text-[#16261F] focus:border-[#2D5241] focus:outline-none"
              >
                <option value="">Waktu: Semua</option>
                <option value="akan_datang">Akan Datang</option>
                <option value="berlangsung">Berlangsung</option>
                <option value="selesai">Selesai</option>
              </select>
            </div>

            <div className="lg:col-span-2">
              <select
                aria-label="Filter status izin event"
                value={statusIzin}
                onChange={(e) => {
                  setStatusIzin(e.target.value as '' | 'draft' | ApprovalStatus);
                  setOffset(0);
                }}
                className="w-full rounded-[10px] border border-[#EAE0D3] bg-white px-3 py-2.5 text-sm text-[#16261F] focus:border-[#2D5241] focus:outline-none"
              >
                <option value="">Izin: Semua</option>
                <option value="draft">Belum Memiliki Izin</option>
                <option value="diajukan">Menunggu Verifikasi</option>
                <option value="disetujui">Sudah Disetujui</option>
                <option value="ditolak">Ditolak</option>
              </select>
            </div>

            <div className="lg:col-span-2">
              <select
                aria-label="Filter status evaluasi dampak"
                value={statusEvaluasi}
                onChange={(e) => {
                  setStatusEvaluasi(e.target.value as '' | 'belum' | 'sudah');
                  setOffset(0);
                }}
                className="w-full rounded-[10px] border border-[#EAE0D3] bg-white px-3 py-2.5 text-sm text-[#16261F] focus:border-[#2D5241] focus:outline-none"
              >
                <option value="">Evaluasi: Semua</option>
                <option value="belum">Belum Dievaluasi</option>
                <option value="sudah">Sudah Dievaluasi</option>
              </select>
            </div>

            <div className="lg:col-span-2">
              <select
                aria-label="Urutkan event"
                value={sort}
                onChange={(e) => {
                  setSort(e.target.value as 'tanggal_desc' | 'tanggal_asc' | 'populer' | 'terbaru');
                  setOffset(0);
                }}
                className="w-full rounded-[10px] border border-[#EAE0D3] bg-white px-3 py-2.5 text-sm text-[#16261F] focus:border-[#2D5241] focus:outline-none"
              >
                <option value="tanggal_desc">Jadwal Terbaru</option>
                <option value="tanggal_asc">Jadwal Terdekat</option>
                <option value="populer">Tiket Terbanyak</option>
                <option value="terbaru">ID Terbaru</option>
              </select>
            </div>
          </div>

          <div className="mt-3 flex items-center justify-between border-t border-[#E1E7DF] pt-3 text-xs text-[#5A6860]">
            <span>
              Total terdaftar sesuai filter: <strong className="text-[#16261F]">{formatAngka(total)} event</strong>
            </span>
            {hasFilter && (
              <Button variant="ghost" size="sm" onClick={resetFilters}>
                <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                Reset Filter
              </Button>
            )}
          </div>
        </section>

        <DataTable
          columns={columns}
          data={events}
          rowKey={(ev) => ev.id_event}
          loading={loading}
          error={errorMsg}
          onRetry={loadEvents}
          emptyTitle="Tidak ada event ditemukan"
          emptyDescription="Ubah kombinasi filter di atas untuk melihat daftar event terdaftar lainnya."
          emptyAction={
            hasFilter ? (
              <Button variant="outline" size="sm" onClick={resetFilters}>
                Reset Filter
              </Button>
            ) : undefined
          }
        />

        {!loading && !errorMsg && (
          <Pagination limit={PAGE_SIZE} offset={offset} total={total} onPageChange={setOffset} />
        )}
      </div>

      {/* Modal Detail Monitoring Event */}
      <Modal
        open={detailOpen}
        onClose={() => setDetailOpen(false)}
        overline="DETAIL MONITORING EVENT"
        title={detailEvent ? detailEvent.nama_event : 'Memuat Detail Event...'}
        size="lg"
      >
        {detailLoading ? (
          <div className="space-y-3">
            <Skeleton className="h-8 w-52" />
            <Skeleton className="h-24 w-full" />
            <Skeleton className="h-28 w-full" />
          </div>
        ) : detailError ? (
          <StateAlert variant="error" title="Gagal memuat detail" message={detailError} />
        ) : detailEvent ? (
          <div className="space-y-5 text-sm">
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-[#E1E7DF] bg-[#FAF7F2] p-4">
              <div>
                <p className="text-base font-bold text-[#16261F]">{detailEvent.nama_event}</p>
                <p className="text-xs text-[#5A6860]">
                  Penyelenggara: <strong>{detailEvent.penyelenggara}</strong>
                  {detailEvent.email_penyelenggara ? ` (${detailEvent.email_penyelenggara})` : ''}
                </p>
              </div>
              <LifecycleBadge status={detailEvent.status_siklus} />
            </div>

            <dl className="grid grid-cols-1 gap-3 text-xs sm:grid-cols-2">
              <div className="rounded-xl border border-[#E1E7DF] p-3">
                <dt className="text-[#5A6860]">Lokasi &amp; Jadwal</dt>
                <dd className="mt-1 font-bold text-[#16261F]">{detailEvent.lokasi}</dd>
                <dd className="text-[#5A6860]">
                  {formatRentangTanggal(detailEvent.tanggal_mulai, detailEvent.tanggal_selesai)}
                </dd>
              </div>
              <div className="rounded-xl border border-[#E1E7DF] p-3">
                <dt className="text-[#5A6860]">Harga &amp; Pemesanan Tiket</dt>
                <dd className="mt-1 font-bold text-[#16261F]">{formatRupiah(detailEvent.harga_tiket)}</dd>
                <dd className="text-[#5A6860]">
                  {formatAngka(detailEvent.tiket_terjual)} tiket dipesan
                  {detailEvent.kuota_tiket !== null ? ` / kuota ${formatAngka(detailEvent.kuota_tiket)}` : ''}
                </dd>
              </div>
              <div className="rounded-xl border border-[#E1E7DF] p-3">
                <dt className="text-[#5A6860]">Status Izin &amp; Kerja Sama</dt>
                <dd className="mt-1.5 flex flex-wrap gap-2">
                  <ApprovalBadge status={detailEvent.status_izin} />
                  <ApprovalBadge status={detailEvent.status_kerja_sama} />
                </dd>
              </div>
              <div className="rounded-xl border border-[#E1E7DF] p-3">
                <dt className="text-[#5A6860]">Status Evaluasi Dampak</dt>
                <dd className="mt-1.5">
                  {detailEvent.jumlah_dampak > 0 ? (
                    <StatusBadge tone="success">Sudah Dievaluasi ({detailEvent.jumlah_dampak} pencatatan)</StatusBadge>
                  ) : (
                    <StatusBadge tone="warning">Belum Dievaluasi</StatusBadge>
                  )}
                </dd>
              </div>
            </dl>

            <div className="rounded-xl border border-[#E1E7DF] p-3.5 text-xs">
              <p className="font-bold text-[#16261F]">Deskripsi Event</p>
              <p className="mt-1 whitespace-pre-line text-[#5A6860]">
                {detailEvent.deskripsi || 'Tidak ada deskripsi tambahan.'}
              </p>
            </div>

            {detailOrders.length > 0 && (
              <div>
                <p className="mb-2 text-xs font-bold tracking-wide text-[#8B672D] uppercase">
                  Pemesanan Tiket Terbaru ({detailOrders.length} ditampilkan)
                </p>
                <div className="overflow-x-auto rounded-xl border border-[#E1E7DF]">
                  <table className="min-w-full text-xs">
                    <thead className="bg-[#F1F5EF] text-left text-[#1F3A2E]">
                      <tr>
                        <th className="px-3 py-2">Kode</th>
                        <th className="px-3 py-2">Pemesan</th>
                        <th className="px-3 py-2 text-right">Jml</th>
                        <th className="px-3 py-2 text-right">Total</th>
                        <th className="px-3 py-2">Waktu</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#E1E7DF]">
                      {detailOrders.map((o) => (
                        <tr key={o.id_tiket}>
                          <td className="px-3 py-2 font-mono-code font-bold">{o.kode_tiket}</td>
                          <td className="px-3 py-2">{o.nama_pemesan}</td>
                          <td className="px-3 py-2 text-right">{o.jumlah}</td>
                          <td className="px-3 py-2 text-right font-semibold">{formatRupiahAngka(o.total)}</td>
                          <td className="px-3 py-2 text-[#5A6860]">{formatDateTime(o.tanggal_pesan)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            <div className="flex flex-wrap justify-end gap-2 border-t border-[#E1E7DF] pt-4">
              {!readOnly && detailEvent.jumlah_dampak === 0 && (
                <Link
                  to={`/staf/dampak?id_event=${detailEvent.id_event}&action=new`}
                  onClick={() => setDetailOpen(false)}
                >
                  <Button variant="accent" size="sm">
                    Input Data Dampak
                  </Button>
                </Link>
              )}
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
