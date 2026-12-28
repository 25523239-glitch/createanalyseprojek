import { useCallback, useEffect, useState } from 'react';
import { CalendarDays, Edit3, Eye, Plus, RotateCcw, Trash2 } from 'lucide-react';
import { Link } from 'react-router-dom';
import { DashboardLayout } from '../../components/layout/DashboardLayout';
import { Button } from '../../components/ui/Button';
import { DataTable, type ColumnDef } from '../../components/ui/DataTable';
import { StateAlert } from '../../components/ui/FeedbackStates';
import { ConfirmDialog, Modal } from '../../components/ui/Modal';
import { Pagination, SearchBar } from '../../components/ui/NavigationWidgets';
import { ApprovalBadge, LifecycleBadge } from '../../components/ui/StatusBadge';
import { useToast } from '../../context/ToastContext';
import { ApiError } from '../../lib/apiClient';
import { eventService } from '../../services/eventService';
import type { ApprovalStatus, EventItem } from '../../types/api';
import { formatAngka, formatRentangTanggal, formatRupiah } from '../../utils/format';

const PAGE_SIZE = 8;

type StatusIzinFilter = '' | 'draft' | ApprovalStatus;
type StatusWaktuFilter = '' | 'akan_datang' | 'berlangsung' | 'selesai';
type SortOption = 'terbaru' | 'tanggal_asc' | 'tanggal_desc' | 'populer' | 'harga_asc' | 'harga_desc';

export function OrganizerEventsPage() {
  const { showToast } = useToast();

  const [events, setEvents] = useState<EventItem[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const [q, setQ] = useState('');
  const [statusIzin, setStatusIzin] = useState<StatusIzinFilter>('');
  const [statusWaktu, setStatusWaktu] = useState<StatusWaktuFilter>('');
  const [dari, setDari] = useState('');
  const [sampai, setSampai] = useState('');
  const [sort, setSort] = useState<SortOption>('terbaru');
  const [offset, setOffset] = useState(0);

  // Hapus event state
  const [deleteTarget, setDeleteTarget] = useState<EventItem | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [deleteBlockedReason, setDeleteBlockedReason] = useState<{ eventName: string; message: string } | null>(null);

  const loadEvents = useCallback(async () => {
    setLoading(true);
    setErrorMsg(null);
    try {
      const res = await eventService.list({
        scope: 'saya',
        q: q.trim() || undefined,
        status_izin: statusIzin || undefined,
        status_waktu: statusWaktu || undefined,
        dari: dari || undefined,
        sampai: sampai || undefined,
        sort,
        limit: PAGE_SIZE,
        offset,
      });
      setEvents(res.data);
      setTotal(res.meta?.total ?? res.data.length);
    } catch (err) {
      if (err instanceof ApiError) {
        setErrorMsg(err.message);
      } else {
        setErrorMsg('Gagal memuat daftar event milik Anda.');
      }
    } finally {
      setLoading(false);
    }
  }, [q, statusIzin, statusWaktu, dari, sampai, sort, offset]);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      void loadEvents();
    }, 180);
    return () => window.clearTimeout(timer);
  }, [loadEvents]);

  function resetFilters() {
    setQ('');
    setStatusIzin('');
    setStatusWaktu('');
    setDari('');
    setSampai('');
    setSort('terbaru');
    setOffset(0);
  }

  async function handleConfirmDelete() {
    if (!deleteTarget || deleting) return;
    setDeleting(true);
    try {
      await eventService.remove(deleteTarget.id_event);
      showToast({
        title: 'Event berhasil dihapus',
        message: `Event "${deleteTarget.nama_event}" telah dihapus dari daftar Anda.`,
        variant: 'success',
      });
      setDeleteTarget(null);
      if (events.length === 1 && offset > 0) {
        setOffset(Math.max(0, offset - PAGE_SIZE));
      } else {
        void loadEvents();
      }
    } catch (err) {
      const targetName = deleteTarget.nama_event;
      setDeleteTarget(null);
      if (err instanceof ApiError && err.status === 409) {
        setDeleteBlockedReason({
          eventName: targetName,
          message:
            err.message ||
            'Event masih dirujuk oleh data pengajuan izin, kerja sama tiket, pemesanan tiket, atau data dampak.',
        });
      } else if (err instanceof ApiError) {
        showToast({ title: 'Gagal menghapus event', message: err.message, variant: 'error' });
      } else {
        showToast({ title: 'Gagal menghapus event', message: 'Terjadi kesalahan pada server.', variant: 'error' });
      }
    } finally {
      setDeleting(false);
    }
  }

  const hasActiveFilter = Boolean(q || statusIzin || statusWaktu || dari || sampai || sort !== 'terbaru');

  const columns: ColumnDef<EventItem>[] = [
    {
      key: 'event',
      header: 'Event & Lokasi',
      render: (ev) => (
        <div className="min-w-[200px]">
          <Link
            to={`/penyelenggara/event/${ev.id_event}`}
            className="font-bold text-[#16261F] hover:text-[#2D5241] hover:underline"
          >
            {ev.nama_event}
          </Link>
          <p className="mt-0.5 text-xs text-[#5A6860]">{ev.lokasi}</p>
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
        <div className="whitespace-nowrap">
          <p className="font-medium text-[#16261F]">{formatRentangTanggal(ev.tanggal_mulai, ev.tanggal_selesai)}</p>
          <p className="mt-0.5 text-xs font-semibold text-[#2D5241]">{formatRupiah(ev.harga_tiket)}</p>
        </div>
      ),
    },
    {
      key: 'izin',
      header: 'Status Izin',
      render: (ev) => (
        <div className="space-y-1">
          <ApprovalBadge status={ev.status_izin} />
          {ev.status_izin === 'ditolak' && ev.catatan_izin && (
            <p className="max-w-[180px] truncate text-[11px] text-[#8C392F]" title={ev.catatan_izin}>
              Catatan: {ev.catatan_izin}
            </p>
          )}
        </div>
      ),
    },
    {
      key: 'kerja_sama',
      header: 'Kerja Sama & Tiket',
      render: (ev) => (
        <div className="space-y-1">
          <ApprovalBadge status={ev.status_kerja_sama} />
          <p className="text-[11px] text-[#5A6860]">
            {formatAngka(ev.tiket_terjual)} dipesan
            {ev.kuota_tiket !== null ? ` / ${formatAngka(ev.kuota_tiket)}` : ''}
          </p>
        </div>
      ),
    },
    {
      key: 'aksi',
      header: 'Aksi',
      align: 'right',
      render: (ev) => (
        <div className="flex flex-wrap justify-end gap-1.5">
          <Link to={`/penyelenggara/event/${ev.id_event}`}>
            <Button variant="outline" size="sm" aria-label={`Lihat detail ${ev.nama_event}`}>
              <Eye className="h-3.5 w-3.5" aria-hidden="true" />
              Detail
            </Button>
          </Link>
          <Link to={`/penyelenggara/event/${ev.id_event}/edit`}>
            <Button variant="ghost" size="sm" aria-label={`Edit ${ev.nama_event}`}>
              <Edit3 className="h-3.5 w-3.5" aria-hidden="true" />
              Edit
            </Button>
          </Link>
          <Button
            variant="danger"
            size="sm"
            onClick={() => setDeleteTarget(ev)}
            aria-label={`Hapus ${ev.nama_event}`}
          >
            <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
            Hapus
          </Button>
        </div>
      ),
    },
  ];

  return (
    <DashboardLayout
      customTitle="Event Saya"
      customSubtitle="Kelola seluruh event milik Anda termasuk draft, menunggu persetujuan izin, ditolak, maupun yang sudah dipublikasikan."
      breadcrumbs={[
        { label: 'Beranda', to: '/' },
        { label: 'Dashboard', to: '/penyelenggara' },
        { label: 'Event Saya' },
      ]}
    >
      <div className="space-y-5">
        {/* Header Bar */}
        <div className="flex flex-col gap-3 rounded-[20px] border border-[#E1E7DF] bg-white p-5 shadow-xs sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="text-xs font-bold tracking-widest text-[#8B672D] uppercase">Manajemen Event</p>
            <h2 className="font-editorial text-2xl font-bold text-[#16261F]">
              Daftar Event Milik Anda ({formatAngka(total)})
            </h2>
          </div>
          <Link to="/penyelenggara/event/baru">
            <Button variant="primary" size="md">
              <Plus className="h-4 w-4" aria-hidden="true" />
              Tambah Event Baru
            </Button>
          </Link>
        </div>

        {/* Filter & Search Panel */}
        <section
          aria-label="Filter dan Pencarian Event Saya"
          className="rounded-[20px] border border-[#E1E7DF] bg-white p-4 shadow-xs sm:p-5"
        >
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-12">
            <div className="sm:col-span-2 lg:col-span-4">
              <SearchBar
                value={q}
                onChange={(val) => {
                  setQ(val);
                  setOffset(0);
                }}
                placeholder="Cari nama event, lokasi, atau deskripsi..."
                ariaLabel="Cari event milik Anda"
              />
            </div>

            <div className="lg:col-span-3">
              <select
                aria-label="Filter status izin"
                value={statusIzin}
                onChange={(e) => {
                  setStatusIzin(e.target.value as StatusIzinFilter);
                  setOffset(0);
                }}
                className="w-full rounded-[10px] border border-[#EAE0D3] bg-white px-3 py-2.5 text-sm text-[#16261F] focus:border-[#2D5241] focus:outline-none"
              >
                <option value="">Semua Status Izin</option>
                <option value="draft">Draft (Belum Diajukan)</option>
                <option value="diajukan">Menunggu (Diajukan)</option>
                <option value="disetujui">Disetujui</option>
                <option value="ditolak">Ditolak</option>
              </select>
            </div>

            <div className="lg:col-span-2">
              <select
                aria-label="Filter status waktu"
                value={statusWaktu}
                onChange={(e) => {
                  setStatusWaktu(e.target.value as StatusWaktuFilter);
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

            <div className="sm:col-span-2 lg:col-span-3">
              <select
                aria-label="Urutkan event"
                value={sort}
                onChange={(e) => {
                  setSort(e.target.value as SortOption);
                  setOffset(0);
                }}
                className="w-full rounded-[10px] border border-[#EAE0D3] bg-white px-3 py-2.5 text-sm text-[#16261F] focus:border-[#2D5241] focus:outline-none"
              >
                <option value="terbaru">Terbaru Dibuat</option>
                <option value="tanggal_asc">Tanggal Terdekat</option>
                <option value="tanggal_desc">Tanggal Terjauh</option>
                <option value="populer">Tiket Terbanyak</option>
                <option value="harga_asc">Harga Terendah</option>
                <option value="harga_desc">Harga Tertinggi</option>
              </select>
            </div>
          </div>

          <div className="mt-3 flex flex-wrap items-end gap-3 border-t border-[#E1E7DF] pt-3">
            <div className="flex flex-wrap items-center gap-2">
              <CalendarDays className="h-4 w-4 text-[#8B672D]" aria-hidden="true" />
              <label className="text-xs font-semibold text-[#5A6860]" htmlFor="org-filter-dari">
                Dari
              </label>
              <input
                id="org-filter-dari"
                type="date"
                value={dari}
                onChange={(e) => {
                  setDari(e.target.value);
                  setOffset(0);
                }}
                className="rounded-lg border border-[#EAE0D3] bg-white px-2.5 py-1.5 text-xs text-[#16261F] focus:border-[#2D5241] focus:outline-none"
              />
              <label className="text-xs font-semibold text-[#5A6860]" htmlFor="org-filter-sampai">
                Sampai
              </label>
              <input
                id="org-filter-sampai"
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

        {/* Data Table */}
        <section aria-label="Tabel Event Milik Penyelenggara">
          <DataTable
            columns={columns}
            data={events}
            rowKey={(ev) => ev.id_event}
            loading={loading}
            error={errorMsg}
            onRetry={loadEvents}
            emptyTitle={hasActiveFilter ? 'Tidak ada event yang cocok dengan filter' : 'Anda belum membuat event'}
            emptyDescription={
              hasActiveFilter
                ? 'Coba ubah kata kunci pencarian, status izin, atau rentang tanggal.'
                : 'Mulai dengan menambahkan event baru, lalu ajukan izin pelaksanaan ke Dinas Pariwisata.'
            }
            emptyAction={
              hasActiveFilter ? (
                <Button variant="outline" size="sm" onClick={resetFilters}>
                  Reset Filter
                </Button>
              ) : (
                <Link to="/penyelenggara/event/baru">
                  <Button variant="primary" size="sm">
                    Tambah Event Baru
                  </Button>
                </Link>
              )
            }
          />
          {!loading && !errorMsg && (
            <Pagination limit={PAGE_SIZE} offset={offset} total={total} onPageChange={setOffset} />
          )}
        </section>
      </div>

      {/* Confirmation Dialog Hapus Event */}
      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => !deleting && setDeleteTarget(null)}
        onConfirm={handleConfirmDelete}
        title="Hapus Event?"
        description={
          deleteTarget
            ? `Anda akan menghapus event "${deleteTarget.nama_event}" (${deleteTarget.lokasi}). Tindakan ini bersifat permanen. Event yang sudah memiliki pengajuan izin, kerja sama tiket, pesanan tiket, atau data dampak tidak dapat dihapus sesuai aturan database.`
            : ''
        }
        confirmLabel="Ya, Hapus Event"
        cancelLabel="Batal"
        variant="danger"
        loading={deleting}
      />

      {/* Modal Alasan Penolakan Hapus (HTTP 409 ON DELETE RESTRICT) */}
      <Modal
        open={Boolean(deleteBlockedReason)}
        onClose={() => setDeleteBlockedReason(null)}
        overline="ATURAN INTEGRITAS DATA (HTTP 409)"
        title="Event Tidak Dapat Dihapus"
        size="sm"
      >
        <div className="space-y-4">
          <StateAlert
            variant="warning"
            title={`"${deleteBlockedReason?.eventName ?? ''}" masih memiliki data terkait`}
            message={
              deleteBlockedReason?.message ??
              'Event masih dirujuk oleh data perizinan, kerja sama tiket, pemesanan tiket, atau data dampak.'
            }
          />
          <p className="text-xs leading-relaxed text-[#5A6860]">
            Sistem menjaga konsistensi jejak audit perizinan, transaksi tiket, dan evaluasi dampak pariwisata dengan
            aturan <strong>ON DELETE RESTRICT</strong>. Penghapusan paksa tidak diizinkan. Anda tetap dapat memperbarui
            informasi event melalui menu <strong>Edit</strong> apabila diperlukan.
          </p>
          <div className="flex justify-end">
            <Button variant="primary" size="sm" onClick={() => setDeleteBlockedReason(null)}>
              Mengerti
            </Button>
          </div>
        </div>
      </Modal>
    </DashboardLayout>
  );
}
