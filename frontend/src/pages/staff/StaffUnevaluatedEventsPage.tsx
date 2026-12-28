import { useCallback, useEffect, useState } from 'react';
import { AlertTriangle, ClipboardCheck, Eye } from 'lucide-react';
import { ImpactFormModal } from '../../components/impact/ImpactFormModal';
import { DashboardLayout } from '../../components/layout/DashboardLayout';
import { Button } from '../../components/ui/Button';
import { DataTable, type ColumnDef } from '../../components/ui/DataTable';
import { Skeleton, StateAlert } from '../../components/ui/FeedbackStates';
import { Modal } from '../../components/ui/Modal';
import { ApprovalBadge, LifecycleBadge, StatusBadge } from '../../components/ui/StatusBadge';
import { useToast } from '../../context/ToastContext';
import { ApiError } from '../../lib/apiClient';
import { eventService } from '../../services/eventService';
import { impactService } from '../../services/impactService';
import type { EventItem, EventWithoutImpactItem } from '../../types/api';
import { formatAngka, formatRentangTanggal, formatRupiah, formatTanggal } from '../../utils/format';

export function StaffUnevaluatedEventsPage() {
  const { showToast } = useToast();

  const [events, setEvents] = useState<EventWithoutImpactItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Input impact modal
  const [impactModalEventId, setImpactModalEventId] = useState<number | null>(null);

  // Event detail modal
  const [detailOpen, setDetailOpen] = useState(false);
  const [detailLoading, setDetailLoading] = useState(false);
  const [detailError, setDetailError] = useState<string | null>(null);
  const [detailEvent, setDetailEvent] = useState<EventItem | null>(null);

  const loadList = useCallback(async () => {
    setLoading(true);
    setErrorMsg(null);
    try {
      const res = await impactService.listEventsWithoutData();
      setEvents(res.data);
    } catch (err) {
      setErrorMsg(err instanceof ApiError ? err.message : 'Gagal memuat daftar event belum dievaluasi.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadList();
  }, [loadList]);

  async function openEventDetail(idEvent: number) {
    setDetailOpen(true);
    setDetailLoading(true);
    setDetailError(null);
    setDetailEvent(null);
    try {
      const res = await eventService.getById(idEvent);
      setDetailEvent(res.data);
    } catch (err) {
      setDetailError(err instanceof ApiError ? err.message : 'Gagal memuat detail event.');
    } finally {
      setDetailLoading(false);
    }
  }

  const finishedCount = events.filter((ev) => ev.sudah_selesai).length;

  const columns: ColumnDef<EventWithoutImpactItem>[] = [
    {
      key: 'event',
      header: 'Event & Penyelenggara',
      render: (ev) => (
        <div className="min-w-[190px]">
          <p className="font-bold text-[#16261F]">{ev.nama_event}</p>
          <p className="mt-0.5 text-xs text-[#5A6860]">{ev.penyelenggara ?? 'Penyelenggara'}</p>
        </div>
      ),
    },
    {
      key: 'lokasi',
      header: 'Lokasi',
      render: (ev) => <span className="text-xs text-[#16261F]">{ev.lokasi ?? '—'}</span>,
    },
    {
      key: 'selesai',
      header: 'Tanggal Selesai',
      render: (ev) => (
        <span className="whitespace-nowrap text-xs font-semibold text-[#16261F]">
          {ev.tanggal_selesai ? formatTanggal(ev.tanggal_selesai) : '—'}
        </span>
      ),
    },
    {
      key: 'pelaksanaan',
      header: 'Status Pelaksanaan',
      render: (ev) =>
        ev.sudah_selesai ? (
          <StatusBadge tone="danger">Prioritas: Sudah Selesai</StatusBadge>
        ) : ev.sedang_berlangsung ? (
          <StatusBadge tone="success">Sedang Berlangsung</StatusBadge>
        ) : (
          <StatusBadge tone="neutral">Akan Datang</StatusBadge>
        ),
    },
    {
      key: 'evaluasi',
      header: 'Status Evaluasi',
      render: () => <StatusBadge tone="warning">Belum Dievaluasi</StatusBadge>,
    },
    {
      key: 'aksi',
      header: 'Aksi',
      align: 'right',
      render: (ev) => (
        <div className="flex flex-wrap justify-end gap-1.5">
          <Button variant="outline" size="sm" onClick={() => void openEventDetail(ev.id_event)}>
            <Eye className="h-3.5 w-3.5" aria-hidden="true" />
            Detail Event
          </Button>
          <Button variant="primary" size="sm" onClick={() => setImpactModalEventId(ev.id_event)}>
            <ClipboardCheck className="h-3.5 w-3.5" aria-hidden="true" />
            Input Data Dampak
          </Button>
        </div>
      ),
    },
  ];

  return (
    <DashboardLayout
      customTitle="Event Belum Dievaluasi"
      customSubtitle="Daftar event yang belum memiliki catatan data dampak pariwisata (GET /api/dampak/event-tanpa-data). Event yang telah selesai diprioritaskan paling atas."
      breadcrumbs={[
        { label: 'Beranda', to: '/' },
        { label: 'Dashboard Staf', to: '/staf' },
        { label: 'Event Belum Dievaluasi' },
      ]}
    >
      <div className="space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-4 rounded-[20px] border border-[#E1E7DF] bg-white p-5 shadow-xs">
          <div>
            <p className="text-xs font-bold tracking-widest text-[#8B672D] uppercase">Antrean Evaluasi Dampak</p>
            <h2 className="font-editorial text-2xl font-bold text-[#16261F]">
              {formatAngka(events.length)} Event Menunggu Pencatatan Dampak
            </h2>
            <p className="mt-0.5 text-xs text-[#5A6860]">
              {finishedCount > 0
                ? `${formatAngka(finishedCount)} di antaranya telah selesai dilaksanakan dan diprioritaskan untuk segera dievaluasi.`
                : 'Tidak ada event selesai yang tertunda evaluasinya.'}
            </p>
          </div>
          {finishedCount > 0 && (
            <div className="inline-flex items-center gap-2 rounded-xl border border-[#F3C6C1] bg-[#FEF2F2] px-3.5 py-2 text-xs font-bold text-[#8C392F]">
              <AlertTriangle className="h-4 w-4" aria-hidden="true" />
              {formatAngka(finishedCount)} Prioritas Selesai
            </div>
          )}
        </div>

        <DataTable
          columns={columns}
          data={events}
          rowKey={(ev) => ev.id_event}
          loading={loading}
          error={errorMsg}
          onRetry={loadList}
          emptyTitle="Semua event sudah memiliki data dampak"
          emptyDescription="Seluruh event terdaftar telah dilengkapi pencatatan evaluasi dampak pariwisata."
        />
      </div>

      {/* Inline Input Impact Modal -> refresh otomatis daftar setelah tersimpan */}
      <ImpactFormModal
        open={impactModalEventId !== null}
        onClose={() => setImpactModalEventId(null)}
        initialEventId={impactModalEventId ?? undefined}
        events={events.map((ev) => ({
          id_event: ev.id_event,
          nama_event: ev.nama_event,
          lokasi: ev.lokasi ?? 'Yogyakarta',
          tanggal_selesai: ev.tanggal_selesai ?? '',
        }))}
        onSaved={async () => {
          showToast({
            title: 'Evaluasi dampak tersimpan',
            message: 'Daftar event belum dievaluasi telah diperbarui otomatis.',
            variant: 'success',
          });
          await loadList();
        }}
      />

      {/* Detail Event Modal */}
      <Modal
        open={detailOpen}
        onClose={() => setDetailOpen(false)}
        overline="DETAIL EVENT"
        title={detailEvent ? detailEvent.nama_event : 'Memuat Detail Event...'}
        size="md"
      >
        {detailLoading ? (
          <div className="space-y-3">
            <Skeleton className="h-8 w-44" />
            <Skeleton className="h-24 w-full" />
          </div>
        ) : detailError ? (
          <StateAlert variant="error" title="Gagal memuat detail event" message={detailError} />
        ) : detailEvent ? (
          <div className="space-y-4 text-sm">
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-[#E1E7DF] bg-[#FAF7F2] p-4">
              <div>
                <p className="font-bold text-[#16261F]">{detailEvent.nama_event}</p>
                <p className="text-xs text-[#5A6860]">{detailEvent.penyelenggara}</p>
              </div>
              <LifecycleBadge status={detailEvent.status_siklus} />
            </div>
            <dl className="grid grid-cols-2 gap-3 text-xs">
              <div className="rounded-xl border border-[#E1E7DF] p-3">
                <dt className="text-[#5A6860]">Lokasi</dt>
                <dd className="mt-1 font-bold text-[#16261F]">{detailEvent.lokasi}</dd>
              </div>
              <div className="rounded-xl border border-[#E1E7DF] p-3">
                <dt className="text-[#5A6860]">Jadwal</dt>
                <dd className="mt-1 font-bold text-[#16261F]">
                  {formatRentangTanggal(detailEvent.tanggal_mulai, detailEvent.tanggal_selesai)}
                </dd>
              </div>
              <div className="rounded-xl border border-[#E1E7DF] p-3">
                <dt className="text-[#5A6860]">Harga &amp; Tiket Dipesan</dt>
                <dd className="mt-1 font-bold text-[#16261F]">
                  {formatRupiah(detailEvent.harga_tiket)} · {formatAngka(detailEvent.tiket_terjual)} tiket
                </dd>
              </div>
              <div className="rounded-xl border border-[#E1E7DF] p-3">
                <dt className="text-[#5A6860]">Status Izin</dt>
                <dd className="mt-1">
                  <ApprovalBadge status={detailEvent.status_izin} />
                </dd>
              </div>
            </dl>
            <div className="flex justify-end gap-2 border-t border-[#E1E7DF] pt-4">
              <Button
                variant="primary"
                size="sm"
                onClick={() => {
                  setDetailOpen(false);
                  setImpactModalEventId(detailEvent.id_event);
                }}
              >
                Input Data Dampak
              </Button>
              <Button variant="outline" size="sm" onClick={() => setDetailOpen(false)}>
                Tutup
              </Button>
            </div>
          </div>
        ) : null}
      </Modal>
    </DashboardLayout>
  );
}
