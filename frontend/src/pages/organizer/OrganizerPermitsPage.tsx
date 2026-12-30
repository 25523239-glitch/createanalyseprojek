import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  CheckCircle2,
  Clock3,
  Eye,
  FileCheck2,
  FileText,
  Info,
  RefreshCw,
  Send,
  XCircle,
} from 'lucide-react';
import { Link, useSearchParams } from 'react-router-dom';
import { DashboardLayout } from '../../components/layout/DashboardLayout';
import { DigitalPermitPreviewModal } from '../../components/permits/DigitalPermitPreviewModal';
import { Button } from '../../components/ui/Button';
import { DataTable, type ColumnDef } from '../../components/ui/DataTable';
import { Skeleton, StateAlert } from '../../components/ui/FeedbackStates';
import { SelectField } from '../../components/ui/FormFields';
import { Modal } from '../../components/ui/Modal';
import { Pagination } from '../../components/ui/NavigationWidgets';
import { ApprovalBadge } from '../../components/ui/StatusBadge';
import { useToast } from '../../context/ToastContext';
import { ApiError } from '../../lib/apiClient';
import { approvalService } from '../../services/approvalService';
import { eventService } from '../../services/eventService';
import type { ApprovalStatus, EventItem, IzinItem } from '../../types/api';
import { formatAngka, formatRentangTanggal, formatTanggal } from '../../utils/format';

const PAGE_SIZE = 8;

export function OrganizerPermitsPage() {
  const { showToast } = useToast();
  const [searchParams] = useSearchParams();

  const [myEvents, setMyEvents] = useState<EventItem[]>([]);
  const [eventsLoading, setEventsLoading] = useState(true);

  const [permits, setPermits] = useState<IzinItem[]>([]);
  const [total, setTotal] = useState(0);
  const [listLoading, setListLoading] = useState(true);
  const [listError, setListError] = useState<string | null>(null);

  // Filter daftar riwayat
  const [statusFilter, setStatusFilter] = useState<'' | ApprovalStatus>('');
  const [eventFilter, setEventFilter] = useState<string>('');
  const [offset, setOffset] = useState(0);

  // Form pengajuan baru / ulang
  const [selectedEventId, setSelectedEventId] = useState<string>(() => searchParams.get('id_event') || '');
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const submittingRef = useRef(false);

  // Modal detail pengajuan
  const [detailOpen, setDetailOpen] = useState(false);
  const [detailLoading, setDetailLoading] = useState(false);
  const [detailError, setDetailError] = useState<string | null>(null);
  const [detailItem, setDetailItem] = useState<IzinItem | null>(null);

  // Pratinjau Surat Izin Digital (F-12)
  const [previewPermit, setPreviewPermit] = useState<IzinItem | null>(null);

  const loadMyEvents = useCallback(async () => {
    setEventsLoading(true);
    try {
      const res = await eventService.list({ scope: 'saya', sort: 'terbaru', limit: 100 });
      setMyEvents(res.data);
    } catch {
      // Ditangani bersama listError atau toast jika diperlukan
    } finally {
      setEventsLoading(false);
    }
  }, []);

  const loadPermits = useCallback(async () => {
    setListLoading(true);
    setListError(null);
    try {
      const res = await approvalService.listPermits({
        status: statusFilter || undefined,
        id_event: eventFilter ? Number(eventFilter) : undefined,
        limit: PAGE_SIZE,
        offset,
      });
      setPermits(res.data);
      setTotal(res.meta?.total ?? res.data.length);
    } catch (err) {
      setListError(err instanceof ApiError ? err.message : 'Gagal memuat riwayat pengajuan izin.');
    } finally {
      setListLoading(false);
    }
  }, [statusFilter, eventFilter, offset]);

  useEffect(() => {
    void loadMyEvents();
  }, [loadMyEvents]);

  useEffect(() => {
    void loadPermits();
  }, [loadPermits]);

  const selectedEvent = useMemo(
    () => myEvents.find((ev) => String(ev.id_event) === selectedEventId) ?? null,
    [myEvents, selectedEventId],
  );

  const eventMap = useMemo(() => {
    const map = new Map<number, EventItem>();
    for (const ev of myEvents) map.set(ev.id_event, ev);
    return map;
  }, [myEvents]);

  const isSelectedBlocked =
    selectedEvent !== null && (selectedEvent.status_izin === 'diajukan' || selectedEvent.status_izin === 'disetujui');

  const stats = useMemo(() => {
    let disetujui = 0;
    let diajukan = 0;
    let ditolak = 0;
    let draft = 0;
    for (const ev of myEvents) {
      if (ev.status_izin === 'disetujui') disetujui += 1;
      else if (ev.status_izin === 'diajukan') diajukan += 1;
      else if (ev.status_izin === 'ditolak') ditolak += 1;
      else draft += 1;
    }
    return { disetujui, diajukan, ditolak, draft };
  }, [myEvents]);

  async function submitForEvent(eventId: number, eventName: string) {
    if (submittingRef.current) return;
    submittingRef.current = true;
    setSubmitting(true);
    setSubmitError(null);
    try {
      await approvalService.submitPermit(eventId);
      showToast({
        title: 'Pengajuan izin terkirim',
        message: `Pengajuan izin untuk "${eventName}" berhasil dikirim dan menunggu verifikasi Staf Dinas.`,
        variant: 'success',
      });
      setSelectedEventId('');
      await Promise.all([loadMyEvents(), loadPermits()]);
    } catch (err) {
      const msg = err instanceof ApiError ? err.message : 'Gagal mengirim pengajuan izin.';
      setSubmitError(msg);
      showToast({ title: 'Pengajuan izin gagal', message: msg, variant: 'error' });
    } finally {
      submittingRef.current = false;
      setSubmitting(false);
    }
  }

  async function handleFormSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!selectedEvent) {
      setSubmitError('Pilih event milik Anda terlebih dahulu sebelum mengajukan izin.');
      return;
    }
    if (isSelectedBlocked) {
      setSubmitError('Event ini sudah memiliki pengajuan izin aktif atau telah disetujui.');
      return;
    }
    await submitForEvent(selectedEvent.id_event, selectedEvent.nama_event);
  }

  async function handleOpenDetail(izinId: number) {
    setDetailOpen(true);
    setDetailLoading(true);
    setDetailError(null);
    setDetailItem(null);
    try {
      const res = await approvalService.getPermit(izinId);
      setDetailItem(res.data);
    } catch (err) {
      setDetailError(err instanceof ApiError ? err.message : 'Gagal memuat detail pengajuan izin.');
    } finally {
      setDetailLoading(false);
    }
  }

  const columns: ColumnDef<IzinItem>[] = [
    {
      key: 'id',
      header: 'ID & Event',
      render: (item) => (
        <div className="min-w-[180px]">
          <Link
            to={`/penyelenggara/event/${item.id_event}`}
            className="font-bold text-[#16261F] hover:text-[#2D5241] hover:underline"
          >
            {item.nama_event}
          </Link>
          <p className="mt-0.5 font-mono-code text-[11px] text-[#5A6860]">IZN-{String(item.id_izin).padStart(4, '0')}</p>
        </div>
      ),
    },
    {
      key: 'tanggal',
      header: 'Tanggal Pengajuan',
      render: (item) => (
        <div className="whitespace-nowrap text-xs">
          <p className="font-semibold text-[#16261F]">{formatTanggal(item.tanggal_pengajuan)}</p>
          <p className="mt-0.5 text-[#5A6860]">
            {item.tanggal_diproses ? `Diproses ${formatTanggal(item.tanggal_diproses)}` : 'Menunggu verifikasi'}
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
        </div>
      ),
    },
    {
      key: 'verifikasi',
      header: 'Hasil Verifikasi & Catatan',
      render: (item) => (
        <div className="max-w-[240px] text-xs">
          <p className="font-medium text-[#16261F]">
            {item.diproses_oleh ? `Staf: ${item.diproses_oleh}` : 'Belum diproses staf'}
          </p>
          {item.catatan ? (
            <p
              className={`mt-0.5 line-clamp-2 ${item.status === 'ditolak' ? 'font-medium text-[#8C392F]' : 'text-[#5A6860]'}`}
              title={item.catatan}
            >
              {item.catatan}
            </p>
          ) : (
            <p className="mt-0.5 text-[#5A6860]">Tidak ada catatan tambahan.</p>
          )}
        </div>
      ),
    },
    {
      key: 'aksi',
      header: 'Aksi',
      align: 'right',
      render: (item) => {
        const latestEvent = eventMap.get(item.id_event);
        const bolehAjukanUlang = item.status === 'ditolak' && latestEvent?.status_izin === 'ditolak';
        return (
          <div className="flex flex-wrap justify-end gap-1.5">
            <Button variant="outline" size="sm" onClick={() => void handleOpenDetail(item.id_izin)}>
              <Eye className="h-3.5 w-3.5" aria-hidden="true" />
              Detail
            </Button>
            {bolehAjukanUlang && (
              <Button
                variant="accent"
                size="sm"
                loading={submitting}
                onClick={() => void submitForEvent(item.id_event, item.nama_event)}
              >
                <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
                Ajukan Ulang
              </Button>
            )}
          </div>
        );
      },
    },
  ];

  return (
    <DashboardLayout
      customTitle="Pengajuan Izin Event"
      customSubtitle="Ajukan izin pelaksanaan event pariwisata, pantau status verifikasi Dinas Pariwisata, dan baca catatan penolakan untuk pengajuan ulang."
      breadcrumbs={[
        { label: 'Beranda', to: '/' },
        { label: 'Dashboard', to: '/penyelenggara' },
        { label: 'Pengajuan Izin' },
      ]}
    >
      <div className="space-y-6">
        {/* Ringkasan Status Izin Event */}
        <section aria-label="Ringkasan Status Izin" className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <div className="rounded-2xl border border-[#C9DEC5] bg-[#F2F6F1] p-4">
            <p className="flex items-center gap-1.5 text-xs font-bold text-[#23563B]">
              <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
              Disetujui
            </p>
            <p className="mt-1.5 text-2xl font-bold text-[#23563B]">{formatAngka(stats.disetujui)}</p>
            <p className="text-[11px] text-[#23563B]/80">event berizin aktif</p>
          </div>
          <div className="rounded-2xl border border-[#EAD4A5] bg-[#FDF6E9] p-4">
            <p className="flex items-center gap-1.5 text-xs font-bold text-[#705218]">
              <Clock3 className="h-4 w-4" aria-hidden="true" />
              Menunggu (Diajukan)
            </p>
            <p className="mt-1.5 text-2xl font-bold text-[#705218]">{formatAngka(stats.diajukan)}</p>
            <p className="text-[11px] text-[#705218]/80">dalam antrean verifikasi</p>
          </div>
          <div className="rounded-2xl border border-[#F3C6C1] bg-[#FEF2F2] p-4">
            <p className="flex items-center gap-1.5 text-xs font-bold text-[#8C392F]">
              <XCircle className="h-4 w-4" aria-hidden="true" />
              Ditolak
            </p>
            <p className="mt-1.5 text-2xl font-bold text-[#8C392F]">{formatAngka(stats.ditolak)}</p>
            <p className="text-[11px] text-[#8C392F]/80">perlu revisi / ajukan ulang</p>
          </div>
          <div className="rounded-2xl border border-[#E1E7DF] bg-white p-4">
            <p className="flex items-center gap-1.5 text-xs font-bold text-[#585E69]">
              <FileCheck2 className="h-4 w-4" aria-hidden="true" />
              Draft
            </p>
            <p className="mt-1.5 text-2xl font-bold text-[#16261F]">{formatAngka(stats.draft)}</p>
            <p className="text-[11px] text-[#5A6860]">belum pernah diajukan</p>
          </div>
        </section>

        {/* Form Pengajuan Izin Baru / Pengajuan Ulang */}
        <section className="rounded-[24px] border border-[#E1E7DF] bg-white p-6 shadow-xs sm:p-7">
          <div className="border-b border-[#E1E7DF] pb-4">
            <p className="text-xs font-bold tracking-widest text-[#8B672D] uppercase">Formulir Perizinan</p>
            <h2 className="mt-1 font-editorial text-2xl font-bold text-[#16261F]">
              Ajukan Izin Pelaksanaan Event
            </h2>
            <p className="mt-1 text-sm text-[#5A6860]">
              Pilih event milik Anda yang berstatus <strong>Draft</strong> atau <strong>Ditolak</strong> untuk mengirim
              pengajuan izin ke Staf Dinas Pariwisata.
            </p>
          </div>

          {submitError && (
            <div className="mt-4">
              <StateAlert variant="error" title="Pengajuan tidak dapat diproses" message={submitError} />
            </div>
          )}

          {eventsLoading ? (
            <div className="mt-5 space-y-3">
              <Skeleton className="h-10 w-full" />
              <Skeleton className="h-16 w-full" />
            </div>
          ) : myEvents.length === 0 ? (
            <div className="mt-5">
              <StateAlert
                variant="info"
                title="Belum ada event milik Anda"
                message="Buat event terlebih dahulu pada menu Tambah Event sebelum mengajukan izin pelaksanaan."
              />
              <div className="mt-3">
                <Link to="/penyelenggara/event/baru">
                  <Button variant="primary" size="sm">
                    Buat Event Baru
                  </Button>
                </Link>
              </div>
            </div>
          ) : (
            <form onSubmit={handleFormSubmit} className="mt-5 space-y-4">
              <SelectField
                label="Pilih Event Milik Anda"
                name="id_event"
                required
                value={selectedEventId}
                onChange={(e) => {
                  setSelectedEventId(e.target.value);
                  setSubmitError(null);
                }}
              >
                <option value="">-- Pilih event yang akan diajukan izinnya --</option>
                {myEvents.map((ev) => {
                  const statusText =
                    ev.status_izin === 'disetujui'
                      ? 'Sudah Disetujui'
                      : ev.status_izin === 'diajukan'
                        ? 'Menunggu Verifikasi'
                        : ev.status_izin === 'ditolak'
                          ? 'Ditolak (Dapat Diajukan Ulang)'
                          : 'Draft (Belum Diajukan)';
                  return (
                    <option key={ev.id_event} value={ev.id_event}>
                      {ev.nama_event} — {statusText}
                    </option>
                  );
                })}
              </SelectField>

              {selectedEvent && (
                <div className="rounded-2xl border border-[#E1E7DF] bg-[#FAF7F2] p-4 text-sm">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="font-bold text-[#16261F]">{selectedEvent.nama_event}</p>
                    <ApprovalBadge status={selectedEvent.status_izin} />
                  </div>
                  <p className="mt-1 text-xs text-[#5A6860]">
                    {selectedEvent.lokasi} ·{' '}
                    {formatRentangTanggal(selectedEvent.tanggal_mulai, selectedEvent.tanggal_selesai)}
                  </p>

                  {selectedEvent.status_izin === 'ditolak' && (
                    <div className="mt-3">
                      <StateAlert
                        variant="error"
                        title="Alasan penolakan sebelumnya"
                        message={
                          selectedEvent.catatan_izin
                            ? `${selectedEvent.catatan_izin} — Pengajuan ulang akan membuat catatan pengajuan izin baru.`
                            : 'Pengajuan sebelumnya ditolak. Pengajuan ulang akan membuat permohonan izin baru.'
                        }
                      />
                    </div>
                  )}

                  {isSelectedBlocked && (
                    <div className="mt-3">
                      <StateAlert
                        variant="warning"
                        title={
                          selectedEvent.status_izin === 'disetujui'
                            ? 'Izin event sudah disetujui'
                            : 'Pengajuan izin sedang dalam verifikasi'
                        }
                        message={
                          selectedEvent.status_izin === 'disetujui'
                            ? 'Event yang izinnya telah disetujui tidak dapat diajukan kembali.'
                            : 'Event yang memiliki pengajuan aktif tidak dapat diajukan dua kali hingga staf selesai memproses.'
                        }
                      />
                    </div>
                  )}
                </div>
              )}

              <div className="flex items-start gap-2.5 rounded-xl border border-[#EAE0D3] bg-[#FAF7F2]/80 px-4 py-3 text-xs text-[#5A6860]">
                <Info className="mt-0.5 h-4 w-4 shrink-0 text-[#8B672D]" aria-hidden="true" />
                <span>
                  Pengajuan izin dikirimkan secara daring kepada Dinas Pariwisata tanpa unggah lampiran berkas pada
                  tahap ini. Pastikan seluruh detail jadwal, lokasi, dan deskripsi acara telah lengkap sebelum mengirim
                  permohonan.
                </span>
              </div>

              <div className="flex justify-end">
                <Button
                  type="submit"
                  variant={selectedEvent?.status_izin === 'ditolak' ? 'accent' : 'primary'}
                  disabled={!selectedEvent || isSelectedBlocked}
                  loading={submitting}
                >
                  {selectedEvent?.status_izin === 'ditolak' ? (
                    <>
                      <RefreshCw className="h-4 w-4" aria-hidden="true" />
                      Ajukan Ulang Izin
                    </>
                  ) : (
                    <>
                      <Send className="h-4 w-4" aria-hidden="true" />
                      Kirim Pengajuan Izin
                    </>
                  )}
                </Button>
              </div>
            </form>
          )}
        </section>

        {/* Riwayat & Daftar Pengajuan Izin */}
        <section className="space-y-4">
          <div className="flex flex-col gap-3 rounded-[20px] border border-[#E1E7DF] bg-white p-4 shadow-xs sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h2 className="font-editorial text-2xl font-bold text-[#16261F]">
                Riwayat Pengajuan Izin ({formatAngka(total)})
              </h2>
              <p className="text-xs text-[#5A6860]">Lacak status, tanggal diproses, verifikator, dan catatan staf.</p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <select
                aria-label="Filter status pengajuan izin"
                value={statusFilter}
                onChange={(e) => {
                  setStatusFilter(e.target.value as '' | ApprovalStatus);
                  setOffset(0);
                }}
                className="rounded-lg border border-[#EAE0D3] bg-white px-3 py-2 text-xs font-medium text-[#16261F] focus:border-[#2D5241] focus:outline-none"
              >
                <option value="">Semua Status</option>
                <option value="diajukan">Menunggu (Diajukan)</option>
                <option value="disetujui">Disetujui</option>
                <option value="ditolak">Ditolak</option>
              </select>

              <select
                aria-label="Filter berdasarkan event"
                value={eventFilter}
                onChange={(e) => {
                  setEventFilter(e.target.value);
                  setOffset(0);
                }}
                className="rounded-lg border border-[#EAE0D3] bg-white px-3 py-2 text-xs font-medium text-[#16261F] focus:border-[#2D5241] focus:outline-none"
              >
                <option value="">Semua Event Saya</option>
                {myEvents.map((ev) => (
                  <option key={ev.id_event} value={ev.id_event}>
                    {ev.nama_event}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <DataTable
            columns={columns}
            data={permits}
            rowKey={(item) => item.id_izin}
            loading={listLoading}
            error={listError}
            onRetry={loadPermits}
            emptyTitle="Belum ada riwayat pengajuan izin"
            emptyDescription="Pilih event pada formulir di atas untuk mengirimkan pengajuan izin pertama Anda."
          />

          {!listLoading && !listError && (
            <Pagination limit={PAGE_SIZE} offset={offset} total={total} onPageChange={setOffset} />
          )}
        </section>
      </div>

      {/* Modal Detail & Tracking Pengajuan Izin */}
      <Modal
        open={detailOpen}
        onClose={() => setDetailOpen(false)}
        overline="TRACKING PENGAJUAN IZIN"
        title={detailItem ? detailItem.nama_event : 'Detail Pengajuan Izin'}
        size="md"
      >
        {detailLoading ? (
          <div className="space-y-3">
            <Skeleton className="h-6 w-40" />
            <Skeleton className="h-20 w-full" />
            <Skeleton className="h-16 w-full" />
          </div>
        ) : detailError ? (
          <StateAlert variant="error" title="Gagal memuat detail" message={detailError} />
        ) : detailItem ? (
          <div className="space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-[#E1E7DF] bg-[#FAF7F2] p-4">
              <div>
                <p className="font-mono-code text-xs font-bold text-[#5A6860]">
                  IZN-{String(detailItem.id_izin).padStart(4, '0')}
                </p>
                <p className="mt-0.5 text-sm font-bold text-[#16261F]">{detailItem.nama_event}</p>
              </div>
              <ApprovalBadge status={detailItem.status} />
            </div>

            {/* Stepper Tracking Status */}
            <ol className="space-y-3 border-l-2 border-[#E1E7DF] pl-4 text-xs">
              <li className="relative">
                <span className="absolute -left-[22px] top-0.5 h-3 w-3 rounded-full bg-[#2D5241]" />
                <p className="font-bold text-[#16261F]">1. Pengajuan Diterima Sistem</p>
                <p className="text-[#5A6860]">Tanggal pengajuan: {formatTanggal(detailItem.tanggal_pengajuan)}</p>
              </li>
              <li className="relative">
                <span
                  className={`absolute -left-[22px] top-0.5 h-3 w-3 rounded-full ${
                    detailItem.status === 'diajukan' ? 'bg-[#C49A5A]' : 'bg-[#2D5241]'
                  }`}
                />
                <p className="font-bold text-[#16261F]">2. Verifikasi Staf Dinas Pariwisata</p>
                <p className="text-[#5A6860]">
                  {detailItem.diproses_oleh
                    ? `Diverifikasi oleh ${detailItem.diproses_oleh}`
                    : 'Sedang menunggu giliran verifikasi staf dinas.'}
                </p>
              </li>
              <li className="relative">
                <span
                  className={`absolute -left-[22px] top-0.5 h-3 w-3 rounded-full ${
                    detailItem.status === 'disetujui'
                      ? 'bg-[#23563B]'
                      : detailItem.status === 'ditolak'
                        ? 'bg-[#C03D31]'
                        : 'bg-[#E1E7DF]'
                  }`}
                />
                <p className="font-bold text-[#16261F]">3. Keputusan Akhir</p>
                <p className="text-[#5A6860]">
                  {detailItem.status === 'disetujui'
                    ? `Disetujui pada ${formatTanggal(detailItem.tanggal_diproses)}. Event telah layak dipublikasikan.`
                    : detailItem.status === 'ditolak'
                      ? `Ditolak pada ${formatTanggal(detailItem.tanggal_diproses)}. Silakan tinjau catatan di bawah.`
                      : 'Belum ada keputusan akhir.'}
                </p>
              </li>
            </ol>

            {detailItem.catatan && (
              <StateAlert
                variant={detailItem.status === 'ditolak' ? 'error' : 'info'}
                title={detailItem.status === 'ditolak' ? 'Catatan Penolakan Staf' : 'Catatan Hasil Verifikasi'}
                message={detailItem.catatan}
              />
            )}

            <div className="flex flex-wrap justify-end gap-2 border-t border-[#E1E7DF] pt-4">
              {detailItem.status === 'disetujui' && (
                <Button variant="secondary" size="sm" onClick={() => setPreviewPermit(detailItem)}>
                  <FileText className="h-4 w-4" aria-hidden="true" />
                  Pratinjau Surat Izin
                </Button>
              )}
              <Link to={`/penyelenggara/event/${detailItem.id_event}`} onClick={() => setDetailOpen(false)}>
                <Button variant="outline" size="sm">
                  Buka Detail Event
                </Button>
              </Link>
              <Button variant="primary" size="sm" onClick={() => setDetailOpen(false)}>
                Tutup
              </Button>
            </div>
          </div>
        ) : null}
      </Modal>
      <DigitalPermitPreviewModal
        open={Boolean(previewPermit)}
        permit={previewPermit}
        onClose={() => setPreviewPermit(null)}
      />
    </DashboardLayout>
  );
}
