import { useCallback, useEffect, useState } from 'react';
import { CalendarDays, Edit3, Eye, Plus, RotateCcw, Trash2 } from 'lucide-react';
import { useSearchParams } from 'react-router-dom';
import { ImpactFormModal } from '../../components/impact/ImpactFormModal';
import { DashboardLayout } from '../../components/layout/DashboardLayout';
import { Button } from '../../components/ui/Button';
import { DataTable, type ColumnDef } from '../../components/ui/DataTable';
import { Skeleton, StateAlert } from '../../components/ui/FeedbackStates';
import { ConfirmDialog, Modal } from '../../components/ui/Modal';
import { Pagination, SearchBar } from '../../components/ui/NavigationWidgets';
import { StatusBadge } from '../../components/ui/StatusBadge';
import { useToast } from '../../context/ToastContext';
import { ApiError } from '../../lib/apiClient';
import { eventService } from '../../services/eventService';
import { impactService } from '../../services/impactService';
import type { DataDampakItem, EventItem } from '../../types/api';
import { formatAngka, formatDesimal, formatRentangTanggal, formatRupiahAngka, formatTanggal } from '../../utils/format';

const PAGE_SIZE = 8;

export function StaffImpactPage() {
  const { showToast } = useToast();
  const [searchParams, setSearchParams] = useSearchParams();

  const [allEvents, setAllEvents] = useState<EventItem[]>([]);
  const [items, setItems] = useState<DataDampakItem[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const [q, setQ] = useState('');
  const [eventFilter, setEventFilter] = useState('');
  const [dari, setDari] = useState('');
  const [sampai, setSampai] = useState('');
  const [offset, setOffset] = useState(0);

  // Create / Edit modal
  const [formOpen, setFormOpen] = useState(false);
  const [editItem, setEditItem] = useState<DataDampakItem | null>(null);
  const [initialEventId, setInitialEventId] = useState<number | undefined>(undefined);

  // Detail modal
  const [detailOpen, setDetailOpen] = useState(false);
  const [detailLoading, setDetailLoading] = useState(false);
  const [detailError, setDetailError] = useState<string | null>(null);
  const [detailItem, setDetailItem] = useState<DataDampakItem | null>(null);

  // Delete dialog
  const [deleteTarget, setDeleteTarget] = useState<DataDampakItem | null>(null);
  const [deleting, setDeleting] = useState(false);

  const loadEvents = useCallback(async () => {
    try {
      const res = await eventService.list({ scope: 'semua', sort: 'tanggal_desc', limit: 100 });
      setAllEvents(res.data);
    } catch {
      // Ditangani oleh daftar utama
    }
  }, []);

  const loadImpacts = useCallback(async () => {
    setLoading(true);
    setErrorMsg(null);
    try {
      const res = await impactService.list({
        id_event: eventFilter ? Number(eventFilter) : undefined,
        q: q.trim() || undefined,
        dari: dari || undefined,
        sampai: sampai || undefined,
        limit: PAGE_SIZE,
        offset,
      });
      setItems(res.data);
      setTotal(res.meta?.total ?? res.data.length);
    } catch (err) {
      setErrorMsg(err instanceof ApiError ? err.message : 'Gagal memuat daftar data dampak pariwisata.');
    } finally {
      setLoading(false);
    }
  }, [eventFilter, q, dari, sampai, offset]);

  useEffect(() => {
    void loadEvents();
  }, [loadEvents]);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      void loadImpacts();
    }, 180);
    return () => window.clearTimeout(timer);
  }, [loadImpacts]);

  // Buka modal otomatis bila datang dari quick action / halaman Event Belum Dievaluasi
  useEffect(() => {
    if (searchParams.get('action') === 'new') {
      const evId = searchParams.get('id_event');
      setEditItem(null);
      setInitialEventId(evId ? Number(evId) : undefined);
      setFormOpen(true);
      const next = new URLSearchParams(searchParams);
      next.delete('action');
      next.delete('id_event');
      setSearchParams(next, { replace: true });
    }
  }, [searchParams, setSearchParams]);

  function openCreate(evId?: number) {
    setEditItem(null);
    setInitialEventId(evId);
    setFormOpen(true);
  }

  function openEdit(item: DataDampakItem) {
    setEditItem(item);
    setInitialEventId(item.id_event);
    setFormOpen(true);
  }

  async function openDetail(idDampak: number) {
    setDetailOpen(true);
    setDetailLoading(true);
    setDetailError(null);
    setDetailItem(null);
    try {
      const res = await impactService.getById(idDampak);
      setDetailItem(res.data);
    } catch (err) {
      setDetailError(err instanceof ApiError ? err.message : 'Gagal memuat detail data dampak.');
    } finally {
      setDetailLoading(false);
    }
  }

  async function handleConfirmDelete() {
    if (!deleteTarget || deleting) return;
    setDeleting(true);
    try {
      await impactService.remove(deleteTarget.id_dampak);
      showToast({
        title: 'Data dampak dihapus',
        message: `Pencatatan "${deleteTarget.nama_event}" tanggal ${formatTanggal(deleteTarget.tanggal_catat)} telah dihapus.`,
        variant: 'success',
      });
      setDeleteTarget(null);
      if (items.length === 1 && offset > 0) setOffset(Math.max(0, offset - PAGE_SIZE));
      else await loadImpacts();
    } catch (err) {
      showToast({
        title: 'Gagal menghapus data dampak',
        message: err instanceof ApiError ? err.message : 'Terjadi kesalahan pada server.',
        variant: 'error',
      });
    } finally {
      setDeleting(false);
    }
  }

  function resetFilters() {
    setQ('');
    setEventFilter('');
    setDari('');
    setSampai('');
    setOffset(0);
  }

  const hasFilter = Boolean(q || eventFilter || dari || sampai);

  const columns: ColumnDef<DataDampakItem>[] = [
    {
      key: 'event',
      header: 'Event & Pencatatan',
      render: (row) => (
        <div className="min-w-[180px]">
          <p className="font-bold text-[#16261F]">{row.nama_event}</p>
          <p className="mt-0.5 text-xs text-[#5A6860]">
            Catat: {formatTanggal(row.tanggal_catat)} · Pencatat: {row.pencatat}
          </p>
          <p className="text-[11px] text-[#8B672D]">Sumber: {row.sumber_data}</p>
        </div>
      ),
    },
    {
      key: 'pengunjung',
      header: 'Pengunjung',
      align: 'right',
      render: (row) => <span className="font-bold text-[#16261F] whitespace-nowrap">{formatAngka(row.jumlah_pengunjung)} org</span>,
    },
    {
      key: 'lama_tinggal',
      header: 'Lama Tinggal',
      align: 'right',
      render: (row) => <span className="whitespace-nowrap">{formatDesimal(Number(row.lama_tinggal_hari))} hari</span>,
    },
    {
      key: 'pengeluaran',
      header: 'Pengeluaran Rata-rata',
      align: 'right',
      render: (row) => (
        <span className="font-semibold text-[#1F3A2E] whitespace-nowrap">
          {formatRupiahAngka(Number(row.pengeluaran_rata_rata))}
        </span>
      ),
    },
    {
      key: 'persepsi',
      header: 'Persepsi Warga',
      align: 'center',
      render: (row) =>
        row.persepsi_warga_persen !== null && row.persepsi_warga_persen !== undefined ? (
          <StatusBadge tone={Number(row.persepsi_warga_persen) >= 60 ? 'success' : 'warning'}>
            {formatDesimal(Number(row.persepsi_warga_persen), 1)}%
          </StatusBadge>
        ) : (
          <StatusBadge tone="neutral">Belum disurvei</StatusBadge>
        ),
    },
    {
      key: 'aksi',
      header: 'Aksi',
      align: 'right',
      render: (row) => (
        <div className="flex flex-wrap justify-end gap-1.5">
          <Button variant="outline" size="sm" onClick={() => void openDetail(row.id_dampak)}>
            <Eye className="h-3.5 w-3.5" aria-hidden="true" />
            Detail
          </Button>
          <Button variant="ghost" size="sm" onClick={() => openEdit(row)}>
            <Edit3 className="h-3.5 w-3.5" aria-hidden="true" />
            Edit
          </Button>
          <Button variant="danger" size="sm" onClick={() => setDeleteTarget(row)}>
            <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
            Hapus
          </Button>
        </div>
      ),
    },
  ];

  return (
    <DashboardLayout
      customTitle="Data Dampak Pariwisata"
      customSubtitle="Kelola pencatatan jumlah pengunjung, lama tinggal wisatawan, pengeluaran rata-rata, dan persepsi masyarakat untuk setiap event."
      breadcrumbs={[
        { label: 'Beranda', to: '/' },
        { label: 'Dashboard Staf', to: '/staf' },
        { label: 'Data Dampak Pariwisata' },
      ]}
    >
      <div className="space-y-5">
        {/* Header Bar */}
        <div className="flex flex-col gap-3 rounded-[20px] border border-[#E1E7DF] bg-white p-5 shadow-xs sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="text-xs font-bold tracking-widest text-[#8B672D] uppercase">Evaluasi Dampak Wisata</p>
            <h2 className="font-editorial text-2xl font-bold text-[#16261F]">
              Riwayat Pencatatan Data Dampak ({formatAngka(total)})
            </h2>
          </div>
          <Button variant="primary" size="md" onClick={() => openCreate()}>
            <Plus className="h-4 w-4" aria-hidden="true" />
            Catat Data Dampak
          </Button>
        </div>

        {/* Filter */}
        <section className="rounded-[20px] border border-[#E1E7DF] bg-white p-4 shadow-xs sm:p-5">
          <div className="grid gap-3 md:grid-cols-12">
            <div className="md:col-span-6">
              <SearchBar
                value={q}
                onChange={(val) => {
                  setQ(val);
                  setOffset(0);
                }}
                placeholder="Cari event, lokasi, sumber data, atau nama pencatat..."
                ariaLabel="Cari data dampak"
              />
            </div>
            <div className="md:col-span-6">
              <select
                aria-label="Filter data dampak berdasarkan event"
                value={eventFilter}
                onChange={(e) => {
                  setEventFilter(e.target.value);
                  setOffset(0);
                }}
                className="w-full rounded-[10px] border border-[#EAE0D3] bg-white px-3 py-2.5 text-sm text-[#16261F] focus:border-[#2D5241] focus:outline-none"
              >
                <option value="">Semua Event</option>
                {allEvents.map((ev) => (
                  <option key={ev.id_event} value={ev.id_event}>
                    {ev.nama_event}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="mt-3 flex flex-wrap items-center gap-3 border-t border-[#E1E7DF] pt-3">
            <div className="flex flex-wrap items-center gap-2">
              <CalendarDays className="h-4 w-4 text-[#8B672D]" aria-hidden="true" />
              <label htmlFor="dampak-dari" className="text-xs font-semibold text-[#5A6860]">
                Tanggal Catat Dari
              </label>
              <input
                id="dampak-dari"
                type="date"
                value={dari}
                onChange={(e) => {
                  setDari(e.target.value);
                  setOffset(0);
                }}
                className="rounded-lg border border-[#EAE0D3] bg-white px-2.5 py-1.5 text-xs text-[#16261F] focus:border-[#2D5241] focus:outline-none"
              />
              <label htmlFor="dampak-sampai" className="text-xs font-semibold text-[#5A6860]">
                Sampai
              </label>
              <input
                id="dampak-sampai"
                type="date"
                value={sampai}
                onChange={(e) => {
                  setSampai(e.target.value);
                  setOffset(0);
                }}
                className="rounded-lg border border-[#EAE0D3] bg-white px-2.5 py-1.5 text-xs text-[#16261F] focus:border-[#2D5241] focus:outline-none"
              />
            </div>

            {hasFilter && (
              <Button variant="ghost" size="sm" onClick={resetFilters} className="ml-auto">
                <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                Reset Filter
              </Button>
            )}
          </div>
        </section>

        <DataTable
          columns={columns}
          data={items}
          rowKey={(row) => row.id_dampak}
          loading={loading}
          error={errorMsg}
          onRetry={loadImpacts}
          emptyTitle="Belum ada data dampak tercatat"
          emptyDescription="Tambahkan pencatatan evaluasi dampak pariwisata untuk mulai menampilkan analisis di dashboard eksekutif."
          emptyAction={
            <Button variant="primary" size="sm" onClick={() => openCreate()}>
              Catat Data Dampak
            </Button>
          }
        />

        {!loading && !errorMsg && (
          <Pagination limit={PAGE_SIZE} offset={offset} total={total} onPageChange={setOffset} />
        )}
      </div>

      {/* Modal Tambah / Edit Data Dampak */}
      <ImpactFormModal
        open={formOpen}
        onClose={() => setFormOpen(false)}
        events={allEvents}
        initialEventId={initialEventId}
        editItem={editItem}
        onSaved={async () => {
          showToast({
            title: editItem ? 'Data dampak diperbarui' : 'Data dampak tersimpan',
            message: 'Indikator dampak pariwisata telah tersimpan ke database dan dashboard diperbarui.',
            variant: 'success',
          });
          await loadImpacts();
        }}
      />

      {/* Modal Detail Data Dampak */}
      <Modal
        open={detailOpen}
        onClose={() => setDetailOpen(false)}
        overline="DETAIL EVALUASI DAMPAK PARIWISATA"
        title={detailItem ? detailItem.nama_event : 'Memuat Detail...'}
        size="lg"
      >
        {detailLoading ? (
          <div className="space-y-3">
            <Skeleton className="h-10 w-52" />
            <Skeleton className="h-32 w-full" />
          </div>
        ) : detailError ? (
          <StateAlert variant="error" title="Gagal memuat detail" message={detailError} />
        ) : detailItem ? (
          <div className="space-y-5 text-sm">
            <div className="rounded-2xl border border-[#E1E7DF] bg-[#FAF7F2] p-4">
              <p className="text-base font-bold text-[#16261F]">{detailItem.nama_event}</p>
              <p className="mt-0.5 text-xs text-[#5A6860]">
                {detailItem.penyelenggara ? `Penyelenggara: ${detailItem.penyelenggara} · ` : ''}
                {detailItem.lokasi ?? 'Yogyakarta'}
                {detailItem.tanggal_mulai && detailItem.tanggal_selesai
                  ? ` · ${formatRentangTanggal(detailItem.tanggal_mulai, detailItem.tanggal_selesai)}`
                  : ''}
              </p>
              <p className="mt-1 text-xs text-[#585E69]">
                Dicatat pada <strong>{formatTanggal(detailItem.tanggal_catat)}</strong> oleh{' '}
                <strong>{detailItem.pencatat}</strong> · Sumber data: <strong>{detailItem.sumber_data}</strong>
              </p>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="rounded-2xl border border-[#2D5241] bg-[#2D5241] p-4 text-white">
                <p className="text-[11px] font-bold tracking-wide text-[#DCE5D6] uppercase">Jumlah Pengunjung</p>
                <p className="mt-1 text-2xl font-bold">{formatAngka(detailItem.jumlah_pengunjung)}</p>
                <p className="text-[11px] text-[#DCE5D6]">orang tercatat</p>
              </div>
              <div className="rounded-2xl border border-[#E1E7DF] bg-white p-4">
                <p className="text-[11px] font-bold tracking-wide text-[#5A6860] uppercase">Rata-rata Lama Tinggal</p>
                <p className="mt-1 text-2xl font-bold text-[#16261F]">
                  {formatDesimal(Number(detailItem.lama_tinggal_hari))} hari
                </p>
                <p className="text-[11px] text-[#5A6860]">durasi kunjungan wisatawan</p>
              </div>
              <div className="rounded-2xl border border-[#E1E7DF] bg-white p-4">
                <p className="text-[11px] font-bold tracking-wide text-[#5A6860] uppercase">Pengeluaran Rata-rata</p>
                <p className="mt-1 text-xl font-bold text-[#1F3A2E]">
                  {formatRupiahAngka(Number(detailItem.pengeluaran_rata_rata))}
                </p>
                <p className="text-[11px] text-[#5A6860]">indikator asli (Rupiah)</p>
              </div>
              <div className="rounded-2xl border border-[#E1E7DF] bg-white p-4">
                <p className="text-[11px] font-bold tracking-wide text-[#5A6860] uppercase">Persepsi Masyarakat</p>
                <p className="mt-1 text-2xl font-bold text-[#16261F]">
                  {detailItem.persepsi_warga_persen !== null && detailItem.persepsi_warga_persen !== undefined
                    ? `${formatDesimal(Number(detailItem.persepsi_warga_persen), 1)}%`
                    : 'Belum disurvei'}
                </p>
                {detailItem.persepsi_warga_persen !== null && detailItem.persepsi_warga_persen !== undefined && (
                  <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-[#E1E7DF]">
                    <div
                      className="h-full rounded-full bg-[#2D5241]"
                      style={{ width: `${Math.min(100, Math.max(0, Number(detailItem.persepsi_warga_persen)))}%` }}
                    />
                  </div>
                )}
              </div>
            </div>

            <div className="flex justify-end gap-2 border-t border-[#E1E7DF] pt-4">
              <Button
                variant="outline"
                size="sm"
                onClick={() => {
                  setDetailOpen(false);
                  openEdit(detailItem);
                }}
              >
                Edit Data Ini
              </Button>
              <Button variant="primary" size="sm" onClick={() => setDetailOpen(false)}>
                Tutup
              </Button>
            </div>
          </div>
        ) : null}
      </Modal>

      {/* Dialog Konfirmasi Hapus Data Dampak */}
      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => !deleting && setDeleteTarget(null)}
        onConfirm={handleConfirmDelete}
        title="Hapus Data Dampak?"
        description={
          deleteTarget
            ? `Anda akan menghapus pencatatan data dampak untuk event "${deleteTarget.nama_event}" pada tanggal pencatatan ${formatTanggal(deleteTarget.tanggal_catat)} (${formatAngka(deleteTarget.jumlah_pengunjung)} pengunjung). Tindakan ini tidak dapat dibatalkan.`
            : ''
        }
        confirmLabel="Ya, Hapus Data"
        cancelLabel="Batal"
        variant="danger"
        loading={deleting}
      />
    </DashboardLayout>
  );
}
