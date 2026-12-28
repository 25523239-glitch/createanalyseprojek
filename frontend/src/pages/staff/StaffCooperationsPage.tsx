import { useCallback, useEffect, useRef, useState } from 'react';
import { CalendarDays, CheckCircle2, Eye, Info, RotateCcw, XCircle } from 'lucide-react';
import { DashboardLayout } from '../../components/layout/DashboardLayout';
import { Button } from '../../components/ui/Button';
import { DataTable, type ColumnDef } from '../../components/ui/DataTable';
import { Skeleton, StateAlert } from '../../components/ui/FeedbackStates';
import { ConfirmDialog, Modal } from '../../components/ui/Modal';
import { Pagination, SearchBar } from '../../components/ui/NavigationWidgets';
import { ApprovalBadge, StatusBadge } from '../../components/ui/StatusBadge';
import { useToast } from '../../context/ToastContext';
import { ApiError } from '../../lib/apiClient';
import { approvalService } from '../../services/approvalService';
import type { ApprovalStatus, KerjaSamaItem } from '../../types/api';
import { formatAngka, formatRentangTanggal, formatRupiah, formatTanggal } from '../../utils/format';

const PAGE_SIZE = 8;

export function StaffCooperationsPage({ readOnly = false }: { readOnly?: boolean }) {
  const { showToast } = useToast();

  const [items, setItems] = useState<KerjaSamaItem[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const [q, setQ] = useState('');
  const [statusFilter, setStatusFilter] = useState<'' | ApprovalStatus>('');
  const [dari, setDari] = useState('');
  const [sampai, setSampai] = useState('');
  const [sort, setSort] = useState<'terbaru' | 'terlama'>('terbaru');
  const [offset, setOffset] = useState(0);

  // Detail modal
  const [detailOpen, setDetailOpen] = useState(false);
  const [detailLoading, setDetailLoading] = useState(false);
  const [detailError, setDetailError] = useState<string | null>(null);
  const [detailItem, setDetailItem] = useState<KerjaSamaItem | null>(null);

  // Confirm process dialog
  const [actionTarget, setActionTarget] = useState<{ item: KerjaSamaItem; decision: 'disetujui' | 'ditolak' } | null>(
    null,
  );
  const [processing, setProcessing] = useState(false);
  const processingRef = useRef(false);

  const loadItems = useCallback(async () => {
    setLoading(true);
    setErrorMsg(null);
    try {
      const res = await approvalService.listCooperations({
        status: statusFilter || undefined,
        q: q.trim() || undefined,
        dari: dari || undefined,
        sampai: sampai || undefined,
        sort,
        limit: PAGE_SIZE,
        offset,
      });
      setItems(res.data);
      setTotal(res.meta?.total ?? res.data.length);
    } catch (err) {
      setErrorMsg(err instanceof ApiError ? err.message : 'Gagal memuat daftar kerja sama tiket.');
    } finally {
      setLoading(false);
    }
  }, [statusFilter, q, dari, sampai, sort, offset]);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      void loadItems();
    }, 180);
    return () => window.clearTimeout(timer);
  }, [loadItems]);

  function resetFilters() {
    setQ('');
    setStatusFilter('');
    setDari('');
    setSampai('');
    setSort('terbaru');
    setOffset(0);
  }

  async function openDetail(id: number) {
    setDetailOpen(true);
    setDetailLoading(true);
    setDetailError(null);
    setDetailItem(null);
    try {
      const res = await approvalService.getCooperation(id);
      setDetailItem(res.data);
    } catch (err) {
      setDetailError(err instanceof ApiError ? err.message : 'Gagal memuat detail pengajuan kerja sama.');
    } finally {
      setDetailLoading(false);
    }
  }

  async function handleConfirmProcess() {
    if (!actionTarget || processingRef.current) return;
    processingRef.current = true;
    setProcessing(true);
    try {
      await approvalService.processCooperation(actionTarget.item.id_kerja_sama, {
        status: actionTarget.decision,
      });
      showToast({
        title:
          actionTarget.decision === 'disetujui'
            ? 'Kerja sama tiket disetujui'
            : 'Pengajuan kerja sama tiket ditolak',
        message: `Pengajuan untuk "${actionTarget.item.nama_event}" (${formatAngka(actionTarget.item.jumlah_tiket_diajukan)} tiket) telah diperbarui.`,
        variant: actionTarget.decision === 'disetujui' ? 'success' : 'warning',
      });
      setActionTarget(null);
      setDetailOpen(false);
      await loadItems();
    } catch (err) {
      showToast({
        title: 'Gagal memproses kerja sama',
        message: err instanceof ApiError ? err.message : 'Terjadi kesalahan pada server.',
        variant: 'error',
      });
    } finally {
      processingRef.current = false;
      setProcessing(false);
    }
  }

  const hasFilter = Boolean(q || statusFilter || dari || sampai || sort !== 'terbaru');

  const columns: ColumnDef<KerjaSamaItem>[] = [
    {
      key: 'event',
      header: 'Event & Penyelenggara',
      render: (item) => (
        <div className="min-w-[190px]">
          <p className="font-bold text-[#16261F]">{item.nama_event}</p>
          <p className="mt-0.5 text-xs text-[#5A6860]">{item.penyelenggara ?? 'Penyelenggara'}</p>
          <p className="font-mono-code text-[11px] text-[#585E69]">KST-{String(item.id_kerja_sama).padStart(4, '0')}</p>
        </div>
      ),
    },
    {
      key: 'kuota',
      header: 'Tiket Diajukan',
      align: 'right',
      render: (item) => (
        <span className="font-bold text-[#16261F] whitespace-nowrap">{formatAngka(item.jumlah_tiket_diajukan)} tiket</span>
      ),
    },
    {
      key: 'keterangan',
      header: 'Keterangan',
      render: (item) => (
        <p className="max-w-[200px] line-clamp-2 text-xs text-[#5A6860]" title={item.keterangan ?? undefined}>
          {item.keterangan || 'Tidak ada keterangan.'}
        </p>
      ),
    },
    {
      key: 'tanggal',
      header: 'Tanggal Pengajuan',
      render: (item) => (
        <div className="whitespace-nowrap text-xs">
          <p className="font-semibold text-[#16261F]">{formatTanggal(item.tanggal_pengajuan)}</p>
          <p className="mt-0.5 text-[#5A6860]">
            {item.tanggal_diproses ? `Diproses ${formatTanggal(item.tanggal_diproses)}` : 'Menunggu'}
          </p>
        </div>
      ),
    },
    {
      key: 'status',
      header: 'Status',
      render: (item) => (
        <div className="space-y-1">
          <ApprovalBadge status={item.status} />
          {item.diproses_oleh && <p className="text-[11px] text-[#5A6860]">Oleh {item.diproses_oleh}</p>}
        </div>
      ),
    },
    {
      key: 'aksi',
      header: 'Aksi',
      align: 'right',
      render: (item) => (
        <div className="flex flex-wrap justify-end gap-1.5">
          <Button variant="outline" size="sm" onClick={() => void openDetail(item.id_kerja_sama)}>
            <Eye className="h-3.5 w-3.5" aria-hidden="true" />
            Detail
          </Button>
          {!readOnly && item.status === 'diajukan' && (
            <>
              <Button variant="primary" size="sm" onClick={() => setActionTarget({ item, decision: 'disetujui' })}>
                <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                Setujui
              </Button>
              <Button variant="danger" size="sm" onClick={() => setActionTarget({ item, decision: 'ditolak' })}>
                <XCircle className="h-3.5 w-3.5" aria-hidden="true" />
                Tolak
              </Button>
            </>
          )}
        </div>
      ),
    },
  ];

  return (
    <DashboardLayout
      customTitle={readOnly ? 'Monitoring Kerja Sama Tiket' : 'Verifikasi Kerja Sama Tiket'}
      customSubtitle={
        readOnly
          ? 'Pantau seluruh pengajuan alokasi kerja sama penjualan tiket event dari penyelenggara (Read-Only).'
          : 'Periksa pengajuan kerja sama penjualan tiket dari penyelenggara lalu berikan keputusan persetujuan atau penolakan.'
      }
      breadcrumbs={[
        { label: 'Beranda', to: '/' },
        { label: readOnly ? 'Dashboard Eksekutif' : 'Dashboard Staf', to: readOnly ? '/kepala-dinas' : '/staf' },
        { label: readOnly ? 'Monitoring Kerja Sama Tiket' : 'Kerja Sama Tiket' },
      ]}
    >
      <div className="space-y-5">
        <div className="flex items-start gap-2.5 rounded-2xl border border-[#EAE0D3] bg-[#FAF7F2] px-4 py-3 text-xs text-[#5A6860]">
          <Info className="mt-0.5 h-4 w-4 shrink-0 text-[#8B672D]" aria-hidden="true" />
          <span>
            {readOnly
              ? 'Mode Pantauan Eksekutif (Read-Only): persetujuan atau penolakan pengajuan kerja sama tiket hanya dilakukan oleh Staf Dinas Pariwisata. '
              : 'Sesuai skema tabel kerja_sama_tiket dan endpoint PATCH /api/kerja-sama/:id/proses, keputusan verifikasi mencatat status disetujui/ditolak tanpa kolom catatan penolakan terpisah. '}
            Alokasi tiket pada pengajuan yang disetujui digunakan sebagai batas pemesanan platform setelah izin event juga disetujui.
          </span>
        </div>

        {/* Filter */}
        <section className="rounded-[20px] border border-[#E1E7DF] bg-white p-4 shadow-xs sm:p-5">
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-12">
            <div className="sm:col-span-2 lg:col-span-5">
              <SearchBar
                value={q}
                onChange={(val) => {
                  setQ(val);
                  setOffset(0);
                }}
                placeholder="Cari nama event, penyelenggara, atau lokasi..."
                ariaLabel="Cari pengajuan kerja sama tiket"
              />
            </div>
            <div className="lg:col-span-4">
              <select
                aria-label="Filter status kerja sama"
                value={statusFilter}
                onChange={(e) => {
                  setStatusFilter(e.target.value as '' | ApprovalStatus);
                  setOffset(0);
                }}
                className="w-full rounded-[10px] border border-[#EAE0D3] bg-white px-3 py-2.5 text-sm text-[#16261F] focus:border-[#2D5241] focus:outline-none"
              >
                <option value="">Semua Status</option>
                <option value="diajukan">Menunggu (Diajukan)</option>
                <option value="disetujui">Disetujui</option>
                <option value="ditolak">Ditolak</option>
              </select>
            </div>
            <div className="lg:col-span-3">
              <select
                aria-label="Urutkan kerja sama"
                value={sort}
                onChange={(e) => {
                  setSort(e.target.value as 'terbaru' | 'terlama');
                  setOffset(0);
                }}
                className="w-full rounded-[10px] border border-[#EAE0D3] bg-white px-3 py-2.5 text-sm text-[#16261F] focus:border-[#2D5241] focus:outline-none"
              >
                <option value="terbaru">Pengajuan Terbaru</option>
                <option value="terlama">Pengajuan Terlama</option>
              </select>
            </div>
          </div>

          <div className="mt-3 flex flex-wrap items-center gap-3 border-t border-[#E1E7DF] pt-3">
            <div className="flex flex-wrap items-center gap-2">
              <CalendarDays className="h-4 w-4 text-[#8B672D]" aria-hidden="true" />
              <label htmlFor="ks-dari" className="text-xs font-semibold text-[#5A6860]">
                Diajukan Dari
              </label>
              <input
                id="ks-dari"
                type="date"
                value={dari}
                onChange={(e) => {
                  setDari(e.target.value);
                  setOffset(0);
                }}
                className="rounded-lg border border-[#EAE0D3] bg-white px-2.5 py-1.5 text-xs text-[#16261F] focus:border-[#2D5241] focus:outline-none"
              />
              <label htmlFor="ks-sampai" className="text-xs font-semibold text-[#5A6860]">
                Sampai
              </label>
              <input
                id="ks-sampai"
                type="date"
                value={sampai}
                onChange={(e) => {
                  setSampai(e.target.value);
                  setOffset(0);
                }}
                className="rounded-lg border border-[#EAE0D3] bg-white px-2.5 py-1.5 text-xs text-[#16261F] focus:border-[#2D5241] focus:outline-none"
              />
            </div>

            <span className="ml-auto text-xs font-semibold text-[#5A6860]">{formatAngka(total)} pengajuan</span>
            {hasFilter && (
              <Button variant="ghost" size="sm" onClick={resetFilters}>
                <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                Reset
              </Button>
            )}
          </div>
        </section>

        <DataTable
          columns={columns}
          data={items}
          rowKey={(item) => item.id_kerja_sama}
          loading={loading}
          error={errorMsg}
          onRetry={loadItems}
          emptyTitle={hasFilter ? 'Tidak ada pengajuan kerja sama yang cocok' : 'Belum ada pengajuan kerja sama tiket'}
          emptyDescription="Pengajuan kerja sama tiket dari penyelenggara akan muncul di sini."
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

      {/* Modal Detail Kerja Sama */}
      <Modal
        open={detailOpen}
        onClose={() => setDetailOpen(false)}
        overline="DETAIL PENGAJUAN KERJA SAMA TIKET"
        title={detailItem ? detailItem.nama_event : 'Memuat Detail...'}
        size="md"
      >
        {detailLoading ? (
          <div className="space-y-3">
            <Skeleton className="h-8 w-44" />
            <Skeleton className="h-24 w-full" />
          </div>
        ) : detailError ? (
          <StateAlert variant="error" title="Gagal memuat detail" message={detailError} />
        ) : detailItem ? (
          <div className="space-y-4 text-sm">
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-[#E1E7DF] bg-[#FAF7F2] p-4">
              <div>
                <p className="font-mono-code text-xs font-bold text-[#5A6860]">
                  KST-{String(detailItem.id_kerja_sama).padStart(4, '0')}
                </p>
                <p className="mt-0.5 font-bold text-[#16261F]">{detailItem.nama_event}</p>
                <p className="text-xs text-[#5A6860]">
                  Penyelenggara: <strong>{detailItem.penyelenggara ?? '—'}</strong>
                  {detailItem.email_penyelenggara ? ` (${detailItem.email_penyelenggara})` : ''}
                </p>
              </div>
              <ApprovalBadge status={detailItem.status} />
            </div>

            <dl className="grid grid-cols-1 gap-3 text-xs sm:grid-cols-2">
              <div className="rounded-xl border border-[#E1E7DF] p-3">
                <dt className="text-[#5A6860]">Jumlah Tiket Diajukan</dt>
                <dd className="mt-1 text-base font-bold text-[#1F3A2E]">
                  {formatAngka(detailItem.jumlah_tiket_diajukan)} tiket
                </dd>
              </div>
              <div className="rounded-xl border border-[#E1E7DF] p-3">
                <dt className="text-[#5A6860]">Harga Tiket Event</dt>
                <dd className="mt-1 font-bold text-[#16261F]">
                  {detailItem.harga_tiket !== undefined ? formatRupiah(detailItem.harga_tiket) : '—'}
                </dd>
              </div>
              <div className="rounded-xl border border-[#E1E7DF] p-3">
                <dt className="text-[#5A6860]">Lokasi &amp; Jadwal</dt>
                <dd className="mt-1 font-bold text-[#16261F]">{detailItem.lokasi ?? '—'}</dd>
                <dd className="text-[#5A6860]">
                  {detailItem.tanggal_mulai && detailItem.tanggal_selesai
                    ? formatRentangTanggal(detailItem.tanggal_mulai, detailItem.tanggal_selesai)
                    : '—'}
                </dd>
              </div>
              <div className="rounded-xl border border-[#E1E7DF] p-3">
                <dt className="text-[#5A6860]">Tanggal Pengajuan / Proses</dt>
                <dd className="mt-1 font-bold text-[#16261F]">{formatTanggal(detailItem.tanggal_pengajuan)}</dd>
                <dd className="text-[#5A6860]">
                  {detailItem.tanggal_diproses
                    ? `Diproses ${formatTanggal(detailItem.tanggal_diproses)} (${detailItem.diproses_oleh ?? 'Staf'})`
                    : 'Menunggu verifikasi staf'}
                </dd>
              </div>
            </dl>

            <div className="rounded-xl border border-[#E1E7DF] bg-[#FAF7F2]/60 p-3.5 text-xs">
              <p className="font-bold text-[#16261F]">Keterangan Pengajuan</p>
              <p className="mt-1 text-[#5A6860]">{detailItem.keterangan || 'Tidak ada keterangan tambahan.'}</p>
            </div>

            <div className="flex flex-wrap items-center justify-end gap-2 border-t border-[#E1E7DF] pt-4">
              {!readOnly && detailItem.status === 'diajukan' && (
                <>
                  <Button
                    variant="danger"
                    size="sm"
                    onClick={() => setActionTarget({ item: detailItem, decision: 'ditolak' })}
                  >
                    Tolak
                  </Button>
                  <Button
                    variant="primary"
                    size="sm"
                    onClick={() => setActionTarget({ item: detailItem, decision: 'disetujui' })}
                  >
                    Setujui Kerja Sama
                  </Button>
                </>
              )}
              {detailItem.status !== 'diajukan' && <StatusBadge tone="neutral">Sudah diproses</StatusBadge>}
              <Button variant="outline" size="sm" onClick={() => setDetailOpen(false)}>
                Tutup
              </Button>
            </div>
          </div>
        ) : null}
      </Modal>

      {/* Dialog Konfirmasi Setujui / Tolak Kerja Sama */}
      {!readOnly && (
        <ConfirmDialog
          open={Boolean(actionTarget)}
          onClose={() => !processing && setActionTarget(null)}
          onConfirm={handleConfirmProcess}
          title={
            actionTarget?.decision === 'disetujui' ? 'Setujui Kerja Sama Tiket?' : 'Tolak Pengajuan Kerja Sama Tiket?'
          }
          description={
            actionTarget
              ? actionTarget.decision === 'disetujui'
                ? `Anda akan menyetujui kerja sama penjualan ${formatAngka(actionTarget.item.jumlah_tiket_diajukan)} tiket untuk event "${actionTarget.item.nama_event}" (${actionTarget.item.penyelenggara ?? 'penyelenggara'}).`
                : `Anda akan menolak pengajuan kerja sama tiket untuk event "${actionTarget.item.nama_event}". Penyelenggara dapat mengajukan ulang permohonan baru setelah ditolak.`
              : ''
          }
          confirmLabel={actionTarget?.decision === 'disetujui' ? 'Ya, Setujui' : 'Ya, Tolak'}
          cancelLabel="Batal"
          variant={actionTarget?.decision === 'disetujui' ? 'primary' : 'danger'}
          loading={processing}
        />
      )}
    </DashboardLayout>
  );
}
