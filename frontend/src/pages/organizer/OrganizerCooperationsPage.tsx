import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { CheckCircle2, Clock3, Eye, Handshake, Info, Send, XCircle } from 'lucide-react';
import { Link, useSearchParams } from 'react-router-dom';
import { DashboardLayout } from '../../components/layout/DashboardLayout';
import { Button } from '../../components/ui/Button';
import { DataTable, type ColumnDef } from '../../components/ui/DataTable';
import { Skeleton, StateAlert } from '../../components/ui/FeedbackStates';
import { InputField, SelectField, TextareaField } from '../../components/ui/FormFields';
import { Modal } from '../../components/ui/Modal';
import { Pagination } from '../../components/ui/NavigationWidgets';
import { ApprovalBadge } from '../../components/ui/StatusBadge';
import { useToast } from '../../context/ToastContext';
import { ApiError } from '../../lib/apiClient';
import { approvalService } from '../../services/approvalService';
import { eventService } from '../../services/eventService';
import type { ApprovalStatus, EventItem, KerjaSamaItem } from '../../types/api';
import { formatAngka, formatRentangTanggal, formatRupiah, formatTanggal } from '../../utils/format';

const PAGE_SIZE = 8;

export function OrganizerCooperationsPage() {
  const { showToast } = useToast();
  const [searchParams] = useSearchParams();
  const initialEventParam = searchParams.get('id_event') ?? '';

  const [myEvents, setMyEvents] = useState<EventItem[]>([]);
  const [eventsLoading, setEventsLoading] = useState(true);

  const [items, setItems] = useState<KerjaSamaItem[]>([]);
  const [total, setTotal] = useState(0);
  const [listLoading, setListLoading] = useState(true);
  const [listError, setListError] = useState<string | null>(null);

  // Filter daftar riwayat
  const [statusFilter, setStatusFilter] = useState<'' | ApprovalStatus>('');
  const [eventFilter, setEventFilter] = useState<string>('');
  const [offset, setOffset] = useState(0);

  // Form pengajuan kerja sama
  const [selectedEventId, setSelectedEventId] = useState<string>(initialEventParam);
  const [jumlahTiket, setJumlahTiket] = useState<string>('');
  const [keterangan, setKeterangan] = useState<string>('');
  const [fieldErrors, setFieldErrors] = useState<{ id_event?: string; jumlah_tiket_diajukan?: string }>({});
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const submittingRef = useRef(false);

  // Modal detail
  const [detailOpen, setDetailOpen] = useState(false);
  const [detailLoading, setDetailLoading] = useState(false);
  const [detailError, setDetailError] = useState<string | null>(null);
  const [detailItem, setDetailItem] = useState<KerjaSamaItem | null>(null);

  const loadMyEvents = useCallback(async () => {
    setEventsLoading(true);
    try {
      const res = await eventService.list({ scope: 'saya', sort: 'terbaru', limit: 100 });
      setMyEvents(res.data);
    } catch {
      // Ditangani via error daftar
    } finally {
      setEventsLoading(false);
    }
  }, []);

  const loadCooperations = useCallback(async () => {
    setListLoading(true);
    setListError(null);
    try {
      const res = await approvalService.listCooperations({
        status: statusFilter || undefined,
        id_event: eventFilter ? Number(eventFilter) : undefined,
        limit: PAGE_SIZE,
        offset,
      });
      setItems(res.data);
      setTotal(res.meta?.total ?? res.data.length);
    } catch (err) {
      setListError(err instanceof ApiError ? err.message : 'Gagal memuat riwayat kerja sama tiket.');
    } finally {
      setListLoading(false);
    }
  }, [statusFilter, eventFilter, offset]);

  useEffect(() => {
    void loadMyEvents();
  }, [loadMyEvents]);

  useEffect(() => {
    void loadCooperations();
  }, [loadCooperations]);

  const selectedEvent = useMemo(
    () => myEvents.find((ev) => String(ev.id_event) === selectedEventId) ?? null,
    [myEvents, selectedEventId],
  );

  const isSelectedBlocked =
    selectedEvent !== null &&
    (selectedEvent.status_kerja_sama === 'diajukan' || selectedEvent.status_kerja_sama === 'disetujui');

  const stats = useMemo(() => {
    let disetujui = 0;
    let diajukan = 0;
    let ditolak = 0;
    let totalKuota = 0;
    for (const ev of myEvents) {
      if (ev.status_kerja_sama === 'disetujui') {
        disetujui += 1;
        totalKuota += ev.kuota_tiket ?? 0;
      } else if (ev.status_kerja_sama === 'diajukan') {
        diajukan += 1;
      } else if (ev.status_kerja_sama === 'ditolak') {
        ditolak += 1;
      }
    }
    return { disetujui, diajukan, ditolak, totalKuota };
  }, [myEvents]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (submittingRef.current) return;

    const errs: { id_event?: string; jumlah_tiket_diajukan?: string } = {};
    if (!selectedEvent) {
      errs.id_event = 'Pilih event milik Anda terlebih dahulu.';
    }

    const parsedQty = Number(jumlahTiket.trim());
    if (!jumlahTiket.trim()) {
      errs.jumlah_tiket_diajukan = 'Jumlah tiket yang diajukan wajib diisi.';
    } else if (!Number.isFinite(parsedQty) || !Number.isInteger(parsedQty) || parsedQty <= 0) {
      errs.jumlah_tiket_diajukan = 'Jumlah tiket harus berupa angka bulat lebih dari 0.';
    } else if (parsedQty > 4294967295) {
      errs.jumlah_tiket_diajukan = 'Jumlah tiket melebihi batas maksimum.';
    }

    if (Object.keys(errs).length > 0) {
      setFieldErrors(errs);
      return;
    }

    if (!selectedEvent || isSelectedBlocked) {
      setSubmitError('Event ini sudah memiliki pengajuan kerja sama tiket yang aktif atau disetujui.');
      return;
    }

    submittingRef.current = true;
    setSubmitting(true);
    setFieldErrors({});
    setSubmitError(null);

    try {
      await approvalService.submitCooperation(selectedEvent.id_event, {
        jumlah_tiket_diajukan: parsedQty,
        keterangan: keterangan.trim() || undefined,
      });
      showToast({
        title: 'Pengajuan kerja sama terkirim',
        message: `Permohonan kuota ${formatAngka(parsedQty)} tiket untuk "${selectedEvent.nama_event}" menunggu verifikasi staf.`,
        variant: 'success',
      });
      setSelectedEventId('');
      setJumlahTiket('');
      setKeterangan('');
      await Promise.all([loadMyEvents(), loadCooperations()]);
    } catch (err) {
      const msg = err instanceof ApiError ? err.message : 'Gagal mengirim pengajuan kerja sama tiket.';
      setSubmitError(msg);
      showToast({ title: 'Pengajuan kerja sama gagal', message: msg, variant: 'error' });
    } finally {
      submittingRef.current = false;
      setSubmitting(false);
    }
  }

  async function handleOpenDetail(id: number) {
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

  const columns: ColumnDef<KerjaSamaItem>[] = [
    {
      key: 'event',
      header: 'ID & Event',
      render: (item) => (
        <div className="min-w-[180px]">
          <Link
            to={`/penyelenggara/event/${item.id_event}`}
            className="font-bold text-[#16261F] hover:text-[#2D5241] hover:underline"
          >
            {item.nama_event}
          </Link>
          <p className="mt-0.5 font-mono-code text-[11px] text-[#5A6860]">
            KST-{String(item.id_kerja_sama).padStart(4, '0')}
          </p>
        </div>
      ),
    },
    {
      key: 'kuota',
      header: 'Kuota Diajukan',
      align: 'right',
      render: (item) => (
        <span className="font-bold text-[#16261F] whitespace-nowrap">{formatAngka(item.jumlah_tiket_diajukan)} tiket</span>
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
      render: (item) => <ApprovalBadge status={item.status} />,
    },
    {
      key: 'keterangan',
      header: 'Keterangan & Verifikator',
      render: (item) => (
        <div className="max-w-[220px] text-xs">
          <p className="font-medium text-[#16261F]">{item.diproses_oleh ? `Staf: ${item.diproses_oleh}` : 'Belum diproses'}</p>
          <p className="mt-0.5 line-clamp-2 text-[#5A6860]" title={item.keterangan ?? undefined}>
            {item.keterangan || 'Tidak ada keterangan tambahan.'}
          </p>
        </div>
      ),
    },
    {
      key: 'aksi',
      header: 'Aksi',
      align: 'right',
      render: (item) => (
        <Button variant="outline" size="sm" onClick={() => void handleOpenDetail(item.id_kerja_sama)}>
          <Eye className="h-3.5 w-3.5" aria-hidden="true" />
          Detail
        </Button>
      ),
    },
  ];

  return (
    <DashboardLayout
      customTitle="Kerja Sama Penjualan Tiket"
      customSubtitle="Ajukan kuota penjualan tiket melalui platform EventJogja dan pantau status persetujuan dari Dinas Pariwisata."
      breadcrumbs={[
        { label: 'Beranda', to: '/' },
        { label: 'Dashboard', to: '/penyelenggara' },
        { label: 'Kerja Sama Tiket' },
      ]}
    >
      <div className="space-y-6">
        {/* Ringkasan */}
        <section aria-label="Ringkasan Kerja Sama Tiket" className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <div className="rounded-2xl border border-[#C9DEC5] bg-[#F2F6F1] p-4">
            <p className="flex items-center gap-1.5 text-xs font-bold text-[#23563B]">
              <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
              Disetujui
            </p>
            <p className="mt-1.5 text-2xl font-bold text-[#23563B]">{formatAngka(stats.disetujui)}</p>
            <p className="text-[11px] text-[#23563B]/80">event aktif jual tiket</p>
          </div>
          <div className="rounded-2xl border border-[#EAD4A5] bg-[#FDF6E9] p-4">
            <p className="flex items-center gap-1.5 text-xs font-bold text-[#705218]">
              <Clock3 className="h-4 w-4" aria-hidden="true" />
              Menunggu
            </p>
            <p className="mt-1.5 text-2xl font-bold text-[#705218]">{formatAngka(stats.diajukan)}</p>
            <p className="text-[11px] text-[#705218]/80">menunggu persetujuan</p>
          </div>
          <div className="rounded-2xl border border-[#F3C6C1] bg-[#FEF2F2] p-4">
            <p className="flex items-center gap-1.5 text-xs font-bold text-[#8C392F]">
              <XCircle className="h-4 w-4" aria-hidden="true" />
              Ditolak
            </p>
            <p className="mt-1.5 text-2xl font-bold text-[#8C392F]">{formatAngka(stats.ditolak)}</p>
            <p className="text-[11px] text-[#8C392F]/80">dapat diajukan kembali</p>
          </div>
          <div className="rounded-2xl border border-[#E1E7DF] bg-white p-4">
            <p className="flex items-center gap-1.5 text-xs font-bold text-[#1F3A2E]">
              <Handshake className="h-4 w-4 text-[#8B672D]" aria-hidden="true" />
              Total Kuota Aktif
            </p>
            <p className="mt-1.5 text-2xl font-bold text-[#16261F]">{formatAngka(stats.totalKuota)}</p>
            <p className="text-[11px] text-[#5A6860]">tiket disetujui</p>
          </div>
        </section>

        {/* Form Pengajuan Kerja Sama */}
        <section className="rounded-[24px] border border-[#E1E7DF] bg-white p-6 shadow-xs sm:p-7">
          <div className="border-b border-[#E1E7DF] pb-4">
            <p className="text-xs font-bold tracking-widest text-[#8B672D] uppercase">Pengajuan Kuota Platform</p>
            <h2 className="mt-1 font-editorial text-2xl font-bold text-[#16261F]">
              Form Pengajuan Kerja Sama Tiket
            </h2>
            <p className="mt-1 text-sm text-[#5A6860]">
              Tentukan jumlah tiket yang akan dipasarkan melalui EventJogja untuk event milik Anda.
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
              <Skeleton className="h-10 w-full" />
            </div>
          ) : myEvents.length === 0 ? (
            <div className="mt-5">
              <StateAlert
                variant="info"
                title="Belum ada event milik Anda"
                message="Buat event terlebih dahulu sebelum mengajukan kerja sama penjualan tiket."
              />
            </div>
          ) : (
            <form onSubmit={handleSubmit} noValidate className="mt-5 space-y-4">
              <SelectField
                label="Pilih Event Milik Anda"
                name="id_event"
                required
                value={selectedEventId}
                onChange={(e) => {
                  setSelectedEventId(e.target.value);
                  setFieldErrors((prev) => ({ ...prev, id_event: undefined }));
                  setSubmitError(null);
                }}
                error={fieldErrors.id_event}
              >
                <option value="">-- Pilih event --</option>
                {myEvents.map((ev) => {
                  const statusLabel =
                    ev.status_kerja_sama === 'disetujui'
                      ? 'Kerja Sama Disetujui'
                      : ev.status_kerja_sama === 'diajukan'
                        ? 'Kerja Sama Menunggu'
                        : ev.status_kerja_sama === 'ditolak'
                          ? 'Ditolak (Bisa Ajukan Ulang)'
                          : 'Belum Ada Kerja Sama';
                  return (
                    <option key={ev.id_event} value={ev.id_event}>
                      {ev.nama_event} — {statusLabel}
                    </option>
                  );
                })}
              </SelectField>

              {selectedEvent && (
                <div className="rounded-2xl border border-[#E1E7DF] bg-[#FAF7F2] p-4 text-xs">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="text-sm font-bold text-[#16261F]">{selectedEvent.nama_event}</p>
                    <div className="flex items-center gap-2">
                      <span className="text-[#5A6860]">Izin:</span>
                      <ApprovalBadge status={selectedEvent.status_izin} />
                      <span className="text-[#5A6860]">Kerja Sama:</span>
                      <ApprovalBadge status={selectedEvent.status_kerja_sama} />
                    </div>
                  </div>
                  <p className="mt-1 text-[#5A6860]">
                    {selectedEvent.lokasi} ·{' '}
                    {formatRentangTanggal(selectedEvent.tanggal_mulai, selectedEvent.tanggal_selesai)} · Harga tiket:{' '}
                    <strong className="text-[#16261F]">{formatRupiah(selectedEvent.harga_tiket)}</strong>
                  </p>
                  {isSelectedBlocked && (
                    <div className="mt-3">
                      <StateAlert
                        variant="warning"
                        title={
                          selectedEvent.status_kerja_sama === 'disetujui'
                            ? 'Kerja sama tiket sudah disetujui'
                            : 'Pengajuan kerja sama sedang diproses'
                        }
                        message="Event yang sudah memiliki kerja sama berstatus diajukan atau disetujui tidak dapat diajukan kembali."
                      />
                    </div>
                  )}
                </div>
              )}

              <InputField
                label="Jumlah Tiket yang Diajukan"
                name="jumlah_tiket_diajukan"
                type="number"
                inputMode="numeric"
                min={1}
                step={1}
                required
                placeholder="Contoh: 500"
                hint="Harus lebih dari 0. Angka ini menjadi batas kuota pemesanan tiket pada platform setelah disetujui."
                value={jumlahTiket}
                onChange={(e) => {
                  setJumlahTiket(e.target.value);
                  setFieldErrors((prev) => ({ ...prev, jumlah_tiket_diajukan: undefined }));
                  setSubmitError(null);
                }}
                error={fieldErrors.jumlah_tiket_diajukan}
              />

              <TextareaField
                label="Keterangan Tambahan"
                name="keterangan"
                rows={3}
                placeholder="Contoh: Alokasi kuota tiket promosi bersama Dinas Pariwisata..."
                hint="Opsional. Sertakan catatan skema distribusi atau kategori pengunjung bila perlu."
                value={keterangan}
                onChange={(e) => setKeterangan(e.target.value)}
              />

              <div className="flex items-start gap-2.5 rounded-xl border border-[#EAE0D3] bg-[#FAF7F2]/80 px-4 py-3 text-xs text-[#5A6860]">
                <Info className="mt-0.5 h-4 w-4 shrink-0 text-[#8B672D]" aria-hidden="true" />
                <span>
                  Pemesanan tiket oleh wisatawan baru akan aktif apabila <strong>izin pelaksanaan event</strong> dan{' '}
                  <strong>kerja sama tiket</strong> keduanya telah berstatus <strong>Disetujui</strong>, serta tanggal
                  event masih berlaku.
                </span>
              </div>

              <div className="flex justify-end">
                <Button type="submit" variant="primary" disabled={isSelectedBlocked} loading={submitting}>
                  <Send className="h-4 w-4" aria-hidden="true" />
                  Kirim Pengajuan Kerja Sama
                </Button>
              </div>
            </form>
          )}
        </section>

        {/* Daftar Riwayat Kerja Sama */}
        <section className="space-y-4">
          <div className="flex flex-col gap-3 rounded-[20px] border border-[#E1E7DF] bg-white p-4 shadow-xs sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h2 className="font-editorial text-2xl font-bold text-[#16261F]">
                Riwayat Kerja Sama Tiket ({formatAngka(total)})
              </h2>
              <p className="text-xs text-[#5A6860]">Filter berdasarkan status persetujuan atau event tertentu.</p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <select
                aria-label="Filter status kerja sama"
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
                aria-label="Filter kerja sama berdasarkan event"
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
            data={items}
            rowKey={(item) => item.id_kerja_sama}
            loading={listLoading}
            error={listError}
            onRetry={loadCooperations}
            emptyTitle="Belum ada pengajuan kerja sama tiket"
            emptyDescription="Isi formulir di atas untuk mengajukan alokasi kuota penjualan tiket."
          />

          {!listLoading && !listError && (
            <Pagination limit={PAGE_SIZE} offset={offset} total={total} onPageChange={setOffset} />
          )}
        </section>
      </div>

      {/* Modal Detail Kerja Sama */}
      <Modal
        open={detailOpen}
        onClose={() => setDetailOpen(false)}
        overline="DETAIL KERJA SAMA TIKET"
        title={detailItem ? detailItem.nama_event : 'Detail Kerja Sama'}
        size="md"
      >
        {detailLoading ? (
          <div className="space-y-3">
            <Skeleton className="h-6 w-40" />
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
              </div>
              <ApprovalBadge status={detailItem.status} />
            </div>

            <dl className="grid grid-cols-2 gap-3 text-xs">
              <div className="rounded-xl border border-[#E1E7DF] p-3">
                <dt className="text-[#5A6860]">Jumlah Tiket Diajukan</dt>
                <dd className="mt-1 text-base font-bold text-[#16261F]">
                  {formatAngka(detailItem.jumlah_tiket_diajukan)} tiket
                </dd>
              </div>
              <div className="rounded-xl border border-[#E1E7DF] p-3">
                <dt className="text-[#5A6860]">Tanggal Pengajuan</dt>
                <dd className="mt-1 font-bold text-[#16261F]">{formatTanggal(detailItem.tanggal_pengajuan)}</dd>
              </div>
              <div className="rounded-xl border border-[#E1E7DF] p-3">
                <dt className="text-[#5A6860]">Tanggal Diproses</dt>
                <dd className="mt-1 font-bold text-[#16261F]">
                  {detailItem.tanggal_diproses ? formatTanggal(detailItem.tanggal_diproses) : 'Belum diproses'}
                </dd>
              </div>
              <div className="rounded-xl border border-[#E1E7DF] p-3">
                <dt className="text-[#5A6860]">Verifikator Staf</dt>
                <dd className="mt-1 font-bold text-[#16261F]">{detailItem.diproses_oleh ?? 'Menunggu verifikasi'}</dd>
              </div>
            </dl>

            <div className="rounded-xl border border-[#E1E7DF] bg-[#FAF7F2]/60 p-3.5 text-xs">
              <p className="font-bold text-[#16261F]">Keterangan Pengajuan</p>
              <p className="mt-1 text-[#5A6860]">{detailItem.keterangan || 'Tidak ada keterangan tambahan.'}</p>
            </div>

            <div className="flex justify-end gap-2 border-t border-[#E1E7DF] pt-4">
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
    </DashboardLayout>
  );
}
