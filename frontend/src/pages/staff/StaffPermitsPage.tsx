import { useCallback, useEffect, useRef, useState } from 'react';
import {
  CalendarDays,
  CheckCircle2,
  Eye,
  FileText,
  Info,
  RotateCcw,
  ShieldAlert,
  XCircle,
} from 'lucide-react';
import { useSearchParams } from 'react-router-dom';
import { DashboardLayout } from '../../components/layout/DashboardLayout';
import { DigitalPermitPreviewModal } from '../../components/permits/DigitalPermitPreviewModal';
import { Button } from '../../components/ui/Button';
import { DataTable, type ColumnDef } from '../../components/ui/DataTable';
import { Skeleton, StateAlert } from '../../components/ui/FeedbackStates';
import { TextareaField } from '../../components/ui/FormFields';
import { Modal } from '../../components/ui/Modal';
import { Pagination, SearchBar } from '../../components/ui/NavigationWidgets';
import { ApprovalBadge, StatusBadge } from '../../components/ui/StatusBadge';
import { useToast } from '../../context/ToastContext';
import { ApiError } from '../../lib/apiClient';
import { approvalService } from '../../services/approvalService';
import type { ApprovalStatus, IzinItem } from '../../types/api';
import { formatAngka, formatRentangTanggal, formatRupiah, formatTanggal } from '../../utils/format';

const PAGE_SIZE = 8;

export function StaffPermitsPage({ readOnly = false }: { readOnly?: boolean }) {
  const { showToast } = useToast();
  const [searchParams] = useSearchParams();
  const initialStatus = (searchParams.get('status') as '' | ApprovalStatus) || '';

  const [items, setItems] = useState<IzinItem[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const [q, setQ] = useState('');
  const [statusFilter, setStatusFilter] = useState<'' | ApprovalStatus>(initialStatus);
  const [dari, setDari] = useState('');
  const [sampai, setSampai] = useState('');
  const [sort, setSort] = useState<'terbaru' | 'terlama'>('terbaru');
  const [offset, setOffset] = useState(0);

  // Detail modal
  const [detailOpen, setDetailOpen] = useState(false);
  const [detailLoading, setDetailLoading] = useState(false);
  const [detailError, setDetailError] = useState<string | null>(null);
  const [detailItem, setDetailItem] = useState<IzinItem | null>(null);

  // Pratinjau Surat Izin Digital (F-12)
  const [previewPermit, setPreviewPermit] = useState<IzinItem | null>(null);

  // Approve modal
  const [approveTarget, setApproveTarget] = useState<IzinItem | null>(null);
  const [approveNote, setApproveNote] = useState('');

  // Reject modal (2-step: input alasan wajib -> konfirmasi)
  const [rejectTarget, setRejectTarget] = useState<IzinItem | null>(null);
  const [rejectNote, setRejectNote] = useState('');
  const [rejectError, setRejectError] = useState<string | null>(null);
  const [rejectStep, setRejectStep] = useState<'form' | 'confirm'>('form');

  const [processing, setProcessing] = useState(false);
  const processingRef = useRef(false);

  const loadPermits = useCallback(async () => {
    setLoading(true);
    setErrorMsg(null);
    try {
      const res = await approvalService.listPermits({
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
      setErrorMsg(err instanceof ApiError ? err.message : 'Gagal memuat daftar pengajuan izin.');
    } finally {
      setLoading(false);
    }
  }, [statusFilter, q, dari, sampai, sort, offset]);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      void loadPermits();
    }, 180);
    return () => window.clearTimeout(timer);
  }, [loadPermits]);

  function resetFilters() {
    setQ('');
    setStatusFilter('');
    setDari('');
    setSampai('');
    setSort('terbaru');
    setOffset(0);
  }

  async function openDetail(idIzin: number) {
    setDetailOpen(true);
    setDetailLoading(true);
    setDetailError(null);
    setDetailItem(null);
    try {
      const res = await approvalService.getPermit(idIzin);
      setDetailItem(res.data);
    } catch (err) {
      setDetailError(err instanceof ApiError ? err.message : 'Gagal memuat detail pengajuan izin.');
    } finally {
      setDetailLoading(false);
    }
  }

  function startApprove(item: IzinItem) {
    setApproveTarget(item);
    setApproveNote('');
  }

  function startReject(item: IzinItem) {
    setRejectTarget(item);
    setRejectNote('');
    setRejectError(null);
    setRejectStep('form');
  }

  async function handleConfirmApprove() {
    if (!approveTarget || processingRef.current) return;
    processingRef.current = true;
    setProcessing(true);
    try {
      await approvalService.processPermit(approveTarget.id_izin, {
        status: 'disetujui',
        catatan: approveNote.trim() || undefined,
      });
      showToast({
        title: 'Pengajuan izin disetujui',
        message: `Izin untuk "${approveTarget.nama_event}" telah disetujui dan memenuhi syarat publikasi.`,
        variant: 'success',
      });
      setApproveTarget(null);
      setDetailOpen(false);
      await loadPermits();
    } catch (err) {
      showToast({
        title: 'Gagal menyetujui izin',
        message: err instanceof ApiError ? err.message : 'Terjadi kesalahan pada server.',
        variant: 'error',
      });
    } finally {
      processingRef.current = false;
      setProcessing(false);
    }
  }

  function handleRejectNextStep() {
    if (!rejectNote.trim()) {
      setRejectError('Alasan penolakan wajib diisi agar penyelenggara mengetahui perbaikan yang diperlukan.');
      return;
    }
    setRejectError(null);
    setRejectStep('confirm');
  }

  async function handleConfirmReject() {
    if (!rejectTarget || !rejectNote.trim() || processingRef.current) return;
    processingRef.current = true;
    setProcessing(true);
    try {
      await approvalService.processPermit(rejectTarget.id_izin, {
        status: 'ditolak',
        catatan: rejectNote.trim(),
      });
      showToast({
        title: 'Pengajuan izin ditolak',
        message: `Catatan penolakan untuk "${rejectTarget.nama_event}" telah dikirim ke penyelenggara.`,
        variant: 'warning',
      });
      setRejectTarget(null);
      setDetailOpen(false);
      await loadPermits();
    } catch (err) {
      showToast({
        title: 'Gagal menolak izin',
        message: err instanceof ApiError ? err.message : 'Terjadi kesalahan pada server.',
        variant: 'error',
      });
    } finally {
      processingRef.current = false;
      setProcessing(false);
    }
  }

  const hasFilter = Boolean(q || statusFilter || dari || sampai || sort !== 'terbaru');

  const columns: ColumnDef<IzinItem>[] = [
    {
      key: 'event',
      header: 'Event & Penyelenggara',
      render: (item) => (
        <div className="min-w-[200px]">
          <p className="font-bold text-[#16261F]">{item.nama_event}</p>
          <p className="mt-0.5 text-xs text-[#5A6860]">{item.penyelenggara ?? 'Penyelenggara'}</p>
          <p className="font-mono-code text-[11px] text-[#585E69]">IZN-{String(item.id_izin).padStart(4, '0')}</p>
        </div>
      ),
    },
    {
      key: 'lokasi_jadwal',
      header: 'Lokasi & Pelaksanaan',
      render: (item) => (
        <div className="min-w-[160px] text-xs">
          <p className="font-semibold text-[#16261F]">{item.lokasi ?? '—'}</p>
          <p className="mt-0.5 text-[#5A6860]">
            {item.tanggal_mulai && item.tanggal_selesai
              ? formatRentangTanggal(item.tanggal_mulai, item.tanggal_selesai)
              : '—'}
          </p>
        </div>
      ),
    },
    {
      key: 'pengajuan',
      header: 'Tanggal Pengajuan',
      render: (item) => (
        <div className="whitespace-nowrap text-xs">
          <p className="font-semibold text-[#16261F]">{formatTanggal(item.tanggal_pengajuan)}</p>
          <p className="mt-0.5 text-[#5A6860]">
            {item.tanggal_diproses ? `Diproses ${formatTanggal(item.tanggal_diproses)}` : 'Belum diproses'}
          </p>
        </div>
      ),
    },
    {
      key: 'status',
      header: 'Status',
      render: (item) => (
        <div className="space-y-1.5">
          <div>
            <ApprovalBadge status={item.status} />
          </div>
          {item.status === 'disetujui' && (
            <button
              type="button"
              onClick={() => setPreviewPermit(item)}
              className="inline-flex min-h-[30px] items-center gap-1 rounded-full border border-[#23563B]/35 bg-[#F2F6F1] px-2.5 py-1 text-[11px] font-bold text-[#23563B] transition-colors duration-150 hover:bg-[#23563B] hover:text-white"
            >
              <FileText className="h-3 w-3 shrink-0" aria-hidden="true" />
              Surat Izin Terbit
            </button>
          )}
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
          <Button variant="outline" size="sm" onClick={() => void openDetail(item.id_izin)}>
            <Eye className="h-3.5 w-3.5" aria-hidden="true" />
            Detail
          </Button>
          {!readOnly && item.status === 'diajukan' && (
            <>
              <Button variant="primary" size="sm" onClick={() => startApprove(item)}>
                <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                Setujui
              </Button>
              <Button variant="danger" size="sm" onClick={() => startReject(item)}>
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
      customTitle={readOnly ? 'Monitoring Perizinan Event' : 'Manajemen Perizinan Event'}
      customSubtitle={
        readOnly
          ? 'Pantau seluruh pengajuan izin event pariwisata, status verifikasi staf, dan catatan persetujuan atau penolakan (Read-Only).'
          : 'Tinjau pengajuan izin event dari penyelenggara, berikan persetujuan, atau tolak disertai catatan perbaikan wajib.'
      }
      breadcrumbs={[
        { label: 'Beranda', to: '/' },
        { label: readOnly ? 'Dashboard Eksekutif' : 'Dashboard Staf', to: readOnly ? '/kepala-dinas' : '/staf' },
        { label: readOnly ? 'Monitoring Perizinan' : 'Manajemen Perizinan' },
      ]}
    >
      <div className="space-y-5">
        {readOnly && (
          <div className="flex items-start gap-2.5 rounded-2xl border border-[#C49A5A]/50 bg-[#FAF7F2] px-4 py-3 text-xs text-[#705218]">
            <Info className="mt-0.5 h-4 w-4 shrink-0 text-[#8B672D]" aria-hidden="true" />
            <span>
              <strong>Mode Pantauan Eksekutif (Read-Only):</strong> Kepala Dinas memantau seluruh status perizinan.
              Persetujuan dan penolakan pengajuan dilakukan oleh Staf Dinas Pariwisata sesuai otorisasi sistem.
            </span>
          </div>
        )}

        {/* Filter & Pencarian */}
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
                ariaLabel="Cari pengajuan izin"
              />
            </div>
            <div className="lg:col-span-4">
              <select
                aria-label="Filter status izin"
                value={statusFilter}
                onChange={(e) => {
                  setStatusFilter(e.target.value as '' | ApprovalStatus);
                  setOffset(0);
                }}
                className="w-full rounded-[10px] border border-[#EAE0D3] bg-white px-3 py-2.5 text-sm text-[#16261F] focus:border-[#2D5241] focus:outline-none"
              >
                <option value="">Semua Status Pengajuan</option>
                <option value="diajukan">Menunggu Verifikasi (Diajukan)</option>
                <option value="disetujui">Disetujui</option>
                <option value="ditolak">Ditolak</option>
              </select>
            </div>
            <div className="lg:col-span-3">
              <select
                aria-label="Urutkan pengajuan izin"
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
              <label htmlFor="izin-dari" className="text-xs font-semibold text-[#5A6860]">
                Diajukan Dari
              </label>
              <input
                id="izin-dari"
                type="date"
                value={dari}
                onChange={(e) => {
                  setDari(e.target.value);
                  setOffset(0);
                }}
                className="rounded-lg border border-[#EAE0D3] bg-white px-2.5 py-1.5 text-xs text-[#16261F] focus:border-[#2D5241] focus:outline-none"
              />
              <label htmlFor="izin-sampai" className="text-xs font-semibold text-[#5A6860]">
                Sampai
              </label>
              <input
                id="izin-sampai"
                type="date"
                value={sampai}
                onChange={(e) => {
                  setSampai(e.target.value);
                  setOffset(0);
                }}
                className="rounded-lg border border-[#EAE0D3] bg-white px-2.5 py-1.5 text-xs text-[#16261F] focus:border-[#2D5241] focus:outline-none"
              />
            </div>

            <span className="ml-auto text-xs font-semibold text-[#5A6860]">{formatAngka(total)} pengajuan ditemukan</span>
            {hasFilter && (
              <Button variant="ghost" size="sm" onClick={resetFilters}>
                <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                Reset
              </Button>
            )}
          </div>
        </section>

        {/* Tabel */}
        <DataTable
          columns={columns}
          data={items}
          rowKey={(item) => item.id_izin}
          loading={loading}
          error={errorMsg}
          onRetry={loadPermits}
          emptyTitle={hasFilter ? 'Tidak ada pengajuan izin yang cocok' : 'Belum ada pengajuan izin'}
          emptyDescription={
            hasFilter
              ? 'Coba ubah filter status, rentang tanggal, atau kata kunci pencarian.'
              : 'Pengajuan izin dari penyelenggara event akan tampil pada tabel ini.'
          }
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

      {/* Modal Detail Pengajuan Izin */}
      <Modal
        open={detailOpen}
        onClose={() => setDetailOpen(false)}
        overline="DETAIL PENGAJUAN IZIN EVENT"
        title={detailItem ? detailItem.nama_event : 'Memuat Detail...'}
        size="lg"
      >
        {detailLoading ? (
          <div className="space-y-3">
            <Skeleton className="h-8 w-48" />
            <Skeleton className="h-24 w-full" />
            <Skeleton className="h-20 w-full" />
          </div>
        ) : detailError ? (
          <StateAlert variant="error" title="Gagal memuat detail" message={detailError} />
        ) : detailItem ? (
          <div className="space-y-4 text-sm">
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-[#E1E7DF] bg-[#FAF7F2] p-4">
              <div>
                <p className="font-mono-code text-xs font-bold text-[#5A6860]">
                  IZN-{String(detailItem.id_izin).padStart(4, '0')}
                </p>
                <p className="mt-0.5 text-base font-bold text-[#16261F]">{detailItem.nama_event}</p>
                <p className="text-xs text-[#5A6860]">
                  Penyelenggara: <strong>{detailItem.penyelenggara ?? '—'}</strong>
                  {detailItem.email_penyelenggara ? ` (${detailItem.email_penyelenggara})` : ''}
                </p>
              </div>
              <ApprovalBadge status={detailItem.status} />
            </div>

            <div className="rounded-xl border border-[#E1E7DF] p-4 text-xs">
              <p className="font-bold text-[#8B672D] uppercase">Deskripsi Event</p>
              <p className="mt-1 whitespace-pre-line leading-relaxed text-[#16261F]">
                {detailItem.deskripsi || 'Penyelenggara belum menyertakan deskripsi tambahan.'}
              </p>
            </div>

            <dl className="grid grid-cols-1 gap-3 text-xs sm:grid-cols-2">
              <div className="rounded-xl border border-[#E1E7DF] p-3">
                <dt className="text-[#5A6860]">Lokasi Pelaksanaan</dt>
                <dd className="mt-1 font-bold text-[#16261F]">{detailItem.lokasi ?? '—'}</dd>
              </div>
              <div className="rounded-xl border border-[#E1E7DF] p-3">
                <dt className="text-[#5A6860]">Jadwal Pelaksanaan</dt>
                <dd className="mt-1 font-bold text-[#16261F]">
                  {detailItem.tanggal_mulai && detailItem.tanggal_selesai
                    ? formatRentangTanggal(detailItem.tanggal_mulai, detailItem.tanggal_selesai)
                    : '—'}
                </dd>
              </div>
              <div className="rounded-xl border border-[#E1E7DF] p-3">
                <dt className="text-[#5A6860]">Harga Tiket</dt>
                <dd className="mt-1 font-bold text-[#16261F]">
                  {detailItem.harga_tiket !== undefined ? formatRupiah(detailItem.harga_tiket) : '—'}
                </dd>
              </div>
              <div className="rounded-xl border border-[#E1E7DF] p-3">
                <dt className="text-[#5A6860]">Tanggal Pengajuan</dt>
                <dd className="mt-1 font-bold text-[#16261F]">{formatTanggal(detailItem.tanggal_pengajuan)}</dd>
              </div>
              <div className="rounded-xl border border-[#E1E7DF] p-3">
                <dt className="text-[#5A6860]">Pemroses Verifikasi</dt>
                <dd className="mt-1 font-bold text-[#16261F]">{detailItem.diproses_oleh ?? 'Belum diproses'}</dd>
              </div>
              <div className="rounded-xl border border-[#E1E7DF] p-3">
                <dt className="text-[#5A6860]">Tanggal Diproses</dt>
                <dd className="mt-1 font-bold text-[#16261F]">
                  {detailItem.tanggal_diproses ? formatTanggal(detailItem.tanggal_diproses) : '—'}
                </dd>
              </div>
            </dl>

            {detailItem.catatan && (
              <StateAlert
                variant={detailItem.status === 'ditolak' ? 'error' : 'info'}
                title={detailItem.status === 'ditolak' ? 'Catatan Penolakan' : 'Catatan Verifikasi'}
                message={detailItem.catatan}
              />
            )}

            <div className="flex flex-wrap items-center justify-end gap-2 border-t border-[#E1E7DF] pt-4">
              {detailItem.status === 'disetujui' && (
                <Button variant="secondary" size="sm" onClick={() => setPreviewPermit(detailItem)}>
                  <FileText className="h-4 w-4" aria-hidden="true" />
                  Pratinjau Surat Izin
                </Button>
              )}
              {!readOnly && detailItem.status === 'diajukan' && (
                <>
                  <Button variant="danger" size="sm" onClick={() => startReject(detailItem)}>
                    <XCircle className="h-4 w-4" aria-hidden="true" />
                    Tolak Pengajuan
                  </Button>
                  <Button variant="primary" size="sm" onClick={() => startApprove(detailItem)}>
                    <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                    Setujui Izin
                  </Button>
                </>
              )}
              {detailItem.status !== 'diajukan' && (
                <StatusBadge tone="neutral">Sudah diproses, tidak dapat diproses ulang</StatusBadge>
              )}
              <Button variant="outline" size="sm" onClick={() => setDetailOpen(false)}>
                Tutup
              </Button>
            </div>
          </div>
        ) : null}
      </Modal>

      {/* Modal Konfirmasi Persetujuan Izin */}
      {!readOnly && (
        <Modal
          open={Boolean(approveTarget)}
          onClose={() => !processing && setApproveTarget(null)}
          overline="KONFIRMASI PERSETUJUAN IZIN"
          title="Setujui Pengajuan Izin?"
          size="sm"
        >
          {approveTarget && (
            <div className="space-y-4">
              <p className="text-sm leading-relaxed text-[#5A6860]">
                Anda akan menyetujui pengajuan izin untuk event{' '}
                <strong className="text-[#16261F]">{approveTarget.nama_event}</strong> oleh{' '}
                <strong className="text-[#16261F]">{approveTarget.penyelenggara ?? 'penyelenggara'}</strong>. Setelah
                disetujui, event akan memenuhi syarat publikasi pada halaman wisatawan.
              </p>

              <TextareaField
                label="Catatan Persetujuan (Opsional)"
                name="catatan_persetujuan"
                rows={3}
                placeholder="Contoh: Berkas kelengkapan dan rencana keamanan terpenuhi."
                value={approveNote}
                onChange={(e) => setApproveNote(e.target.value)}
              />

              <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
                <Button variant="outline" disabled={processing} onClick={() => setApproveTarget(null)}>
                  Batal
                </Button>
                <Button variant="primary" loading={processing} onClick={() => void handleConfirmApprove()}>
                  <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                  Ya, Setujui Izin
                </Button>
              </div>
            </div>
          )}
        </Modal>
      )}

      {/* Modal Penolakan Izin (Alasan Wajib + Konfirmasi) */}
      {!readOnly && (
        <Modal
          open={Boolean(rejectTarget)}
          onClose={() => !processing && setRejectTarget(null)}
          overline={rejectStep === 'form' ? 'PENOLAKAN PENGAJUAN IZIN' : 'KONFIRMASI PENOLAKAN'}
          title={rejectStep === 'form' ? 'Tolak Pengajuan Izin' : 'Konfirmasi Penolakan Izin?'}
          size="sm"
        >
          {rejectTarget &&
            (rejectStep === 'form' ? (
              <div className="space-y-4">
                <p className="text-sm text-[#5A6860]">
                  Berikan alasan penolakan yang jelas untuk event{' '}
                  <strong className="text-[#16261F]">{rejectTarget.nama_event}</strong>. Catatan ini akan ditampilkan
                  langsung kepada penyelenggara agar dapat melakukan perbaikan dan pengajuan ulang.
                </p>

                <TextareaField
                  label="Alasan Penolakan"
                  name="catatan_penolakan"
                  required
                  rows={4}
                  placeholder="Jelaskan kekurangan persyaratan atau alasan penolakan secara spesifik..."
                  value={rejectNote}
                  onChange={(e) => {
                    setRejectNote(e.target.value);
                    if (rejectError) setRejectError(null);
                  }}
                  error={rejectError ?? undefined}
                />

                <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
                  <Button variant="outline" onClick={() => setRejectTarget(null)}>
                    Batal
                  </Button>
                  <Button variant="danger" onClick={handleRejectNextStep}>
                    Lanjut ke Konfirmasi
                  </Button>
                </div>
              </div>
            ) : (
              <div className="space-y-4">
                <div className="flex items-start gap-2.5 rounded-xl border border-[#F3C6C1] bg-[#FEF2F2] p-3.5 text-xs text-[#8C392F]">
                  <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                  <div>
                    <p className="font-bold">Event: {rejectTarget.nama_event}</p>
                    <p className="mt-1">Catatan penolakan: &ldquo;{rejectNote.trim()}&rdquo;</p>
                  </div>
                </div>
                <p className="text-xs text-[#5A6860]">
                  Pengajuan yang sudah ditolak tidak dapat diproses ulang; penyelenggara dapat mengirimkan pengajuan
                  baru setelah melakukan perbaikan.
                </p>
                <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
                  <Button variant="outline" disabled={processing} onClick={() => setRejectStep('form')}>
                    Kembali Ubah Catatan
                  </Button>
                  <Button variant="danger" loading={processing} onClick={() => void handleConfirmReject()}>
                    <XCircle className="h-4 w-4" aria-hidden="true" />
                    Ya, Tolak Izin
                  </Button>
                </div>
              </div>
            ))}
        </Modal>
      )}
      {/* Pratinjau Surat Izin Digital Format A4 (F-12) */}
      <DigitalPermitPreviewModal
        open={Boolean(previewPermit)}
        permit={previewPermit}
        onClose={() => setPreviewPermit(null)}
      />
    </DashboardLayout>
  );
}
