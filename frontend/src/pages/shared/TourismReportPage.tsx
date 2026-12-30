import { useCallback, useEffect, useMemo, useState } from 'react';
import { Download, Eye, FileText, Info, Printer, RotateCcw } from 'lucide-react';
import { DashboardLayout } from '../../components/layout/DashboardLayout';
import { DigitalPermitPreviewModal } from '../../components/permits/DigitalPermitPreviewModal';
import { Button } from '../../components/ui/Button';
import { EmptyState, ErrorState, Skeleton } from '../../components/ui/FeedbackStates';
import { Modal } from '../../components/ui/Modal';
import { Tabs } from '../../components/ui/NavigationWidgets';
import { ApprovalBadge, StatusBadge } from '../../components/ui/StatusBadge';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { ApiError } from '../../lib/apiClient';
import { approvalService } from '../../services/approvalService';
import { dashboardService } from '../../services/dashboardService';
import { eventService } from '../../services/eventService';
import { impactService } from '../../services/impactService';
import type { DataDampakItem, EventItem, ExecutiveSummary, IzinItem, KerjaSamaItem } from '../../types/api';
import { downloadCsv } from '../../utils/csv';
import {
  formatAngka,
  formatDesimal,
  formatRentangTanggal,
  formatRupiahAngka,
  formatTanggal,
} from '../../utils/format';

type ReportTab = 'event' | 'perizinan' | 'kerja_sama' | 'dampak';

export function TourismReportPage() {
  const { user } = useAuth();
  const { showToast } = useToast();
  const isKepala = user?.peran === 'kepala';

  const [allEvents, setAllEvents] = useState<EventItem[]>([]);
  const [dari, setDari] = useState('');
  const [sampai, setSampai] = useState('');
  const [idEvent, setIdEvent] = useState('');
  const [activeTab, setActiveTab] = useState<ReportTab>('event');

  const [summary, setSummary] = useState<ExecutiveSummary | null>(null);
  const [permits, setPermits] = useState<IzinItem[]>([]);
  const [coops, setCoops] = useState<KerjaSamaItem[]>([]);
  const [impacts, setImpacts] = useState<DataDampakItem[]>([]);

  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const [detailEventId, setDetailEventId] = useState<number | null>(null);
  const [previewPermit, setPreviewPermit] = useState<IzinItem | null>(null);

  useEffect(() => {
    void eventService
      .list({ scope: 'semua', sort: 'tanggal_desc', limit: 100 })
      .then((res) => setAllEvents(res.data))
      .catch(() => {});
  }, []);

  const loadReport = useCallback(async () => {
    if (dari && sampai && sampai < dari) {
      setErrorMsg('Tanggal selesai periode tidak boleh mendahului tanggal mulai.');
      return;
    }
    setLoading(true);
    setErrorMsg(null);
    const evNum = idEvent ? Number(idEvent) : undefined;
    try {
      const [sumRes, izinRes, ksRes, impRes] = await Promise.all([
        dashboardService.getExecutiveSummary({
          dari: dari || undefined,
          sampai: sampai || undefined,
          id_event: evNum,
        }),
        approvalService.listPermits({
          id_event: evNum,
          dari: dari || undefined,
          sampai: sampai || undefined,
          limit: 100,
        }),
        approvalService.listCooperations({
          id_event: evNum,
          dari: dari || undefined,
          sampai: sampai || undefined,
          limit: 100,
        }),
        impactService.list({
          id_event: evNum,
          dari: dari || undefined,
          sampai: sampai || undefined,
          limit: 100,
        }),
      ]);
      setSummary(sumRes.data);
      setPermits(izinRes.data);
      setCoops(ksRes.data);
      setImpacts(impRes.data);
    } catch (err) {
      setErrorMsg(err instanceof ApiError ? err.message : 'Gagal memuat data laporan rekapitulasi.');
    } finally {
      setLoading(false);
    }
  }, [dari, sampai, idEvent]);

  useEffect(() => {
    void loadReport();
  }, [loadReport]);

  const detailEventRow = useMemo(() => {
    if (!detailEventId || !summary) return null;
    return summary.perbandingan_event.find((ev) => ev.id_event === detailEventId) ?? null;
  }, [detailEventId, summary]);

  const detailEventPermits = useMemo(
    () => (detailEventId ? permits.filter((p) => p.id_event === detailEventId) : []),
    [detailEventId, permits],
  );
  const detailEventCoops = useMemo(
    () => (detailEventId ? coops.filter((c) => c.id_event === detailEventId) : []),
    [detailEventId, coops],
  );
  const detailEventImpacts = useMemo(
    () => (detailEventId ? impacts.filter((d) => d.id_event === detailEventId) : []),
    [detailEventId, impacts],
  );

  function handleExportCsv() {
    const suffix = `${dari || 'awal'}_${sampai || 'terkini'}`;
    if (activeTab === 'event' && summary) {
      downloadCsv(
        `eventjogja-rekap-event-${suffix}.csv`,
        [
          'ID Event',
          'Nama Event',
          'Penyelenggara',
          'Lokasi',
          'Tanggal Mulai',
          'Tanggal Selesai',
          'Status Izin',
          'Status Kerja Sama',
          'Tiket Dipesan',
          'Nilai Pesanan Bruto (Rp)',
          'Pengunjung Evaluasi Terbaru',
          'Rata Lama Tinggal (Hari)',
          'Rata Pengeluaran (Rp)',
          'Rata Persepsi Warga (%)',
        ],
        summary.perbandingan_event.map((ev) => [
          ev.id_event,
          ev.nama_event,
          ev.penyelenggara,
          ev.lokasi,
          ev.tanggal_mulai.slice(0, 10),
          ev.tanggal_selesai.slice(0, 10),
          ev.status_izin ?? 'draft',
          ev.status_kerja_sama ?? 'belum',
          ev.tiket_terjual,
          ev.nilai_pesanan,
          ev.pengunjung_terbaru ?? '',
          ev.rata_lama_tinggal ?? '',
          ev.rata_pengeluaran ?? '',
          ev.rata_persepsi_warga ?? '',
        ]),
      );
    } else if (activeTab === 'perizinan') {
      downloadCsv(
        `eventjogja-rekap-perizinan-${suffix}.csv`,
        ['ID Izin', 'Event', 'Penyelenggara', 'Tanggal Pengajuan', 'Status', 'Tanggal Diproses', 'Pemroses', 'Catatan'],
        permits.map((p) => [
          p.id_izin,
          p.nama_event,
          p.penyelenggara ?? '',
          p.tanggal_pengajuan.slice(0, 10),
          p.status,
          p.tanggal_diproses ? p.tanggal_diproses.slice(0, 10) : '',
          p.diproses_oleh ?? '',
          p.catatan ?? '',
        ]),
      );
    } else if (activeTab === 'kerja_sama') {
      downloadCsv(
        `eventjogja-rekap-kerja-sama-${suffix}.csv`,
        [
          'ID Kerja Sama',
          'Event',
          'Penyelenggara',
          'Jumlah Tiket Diajukan',
          'Tanggal Pengajuan',
          'Status',
          'Tanggal Diproses',
          'Pemroses',
          'Keterangan',
        ],
        coops.map((c) => [
          c.id_kerja_sama,
          c.nama_event,
          c.penyelenggara ?? '',
          c.jumlah_tiket_diajukan,
          c.tanggal_pengajuan.slice(0, 10),
          c.status,
          c.tanggal_diproses ? c.tanggal_diproses.slice(0, 10) : '',
          c.diproses_oleh ?? '',
          c.keterangan ?? '',
        ]),
      );
    } else {
      downloadCsv(
        `eventjogja-rekap-dampak-${suffix}.csv`,
        [
          'ID Dampak',
          'Event',
          'Tanggal Catat',
          'Jumlah Pengunjung',
          'Lama Tinggal (Hari)',
          'Pengeluaran Rata-rata (Rp)',
          'Persepsi Warga (%)',
          'Sumber Data',
          'Pencatat',
        ],
        impacts.map((d) => [
          d.id_dampak,
          d.nama_event,
          d.tanggal_catat.slice(0, 10),
          d.jumlah_pengunjung,
          d.lama_tinggal_hari,
          d.pengeluaran_rata_rata,
          d.persepsi_warga_persen ?? '',
          d.sumber_data,
          d.pencatat,
        ]),
      );
    }
    showToast({
      title: 'Ekspor CSV berhasil',
      message: 'Berkas CSV aman (UTF-8) telah diunduh ke perangkat Anda.',
      variant: 'success',
    });
  }

  const hasFilter = Boolean(dari || sampai || idEvent);

  return (
    <DashboardLayout
      customTitle="Laporan dan Rekapitulasi Pariwisata"
      customSubtitle="Rekapitulasi menyeluruh event, perizinan, kerja sama tiket, pemesanan tiket, dan dampak pariwisata siap cetak serta ekspor CSV."
      breadcrumbs={[
        { label: 'Beranda', to: '/' },
        { label: isKepala ? 'Dashboard Eksekutif' : 'Dashboard Staf', to: isKepala ? '/kepala-dinas' : '/staf' },
        { label: 'Laporan & Rekapitulasi' },
      ]}
    >
      <div className="space-y-6">
        {/* Kop Cetak (hanya tampil saat print) */}
        <div className="hidden border-b-2 border-[#16261F] pb-4 print:block">
          <p className="text-[11px] font-bold tracking-widest uppercase">Pemerintah Kota Yogyakarta</p>
          <p className="text-xs font-bold tracking-widest uppercase">Dinas Pariwisata Kota Yogyakarta</p>
          <p className="text-[11px] text-[#5A6860]">
            Jl. Malioboro No. 56, Kota Yogyakarta · Pos-el: dispar@jogjakota.go.id · Laman: pariwisata.jogjakota.go.id
          </p>
          <h2 className="mt-2 font-editorial text-2xl font-bold">Laporan Rekapitulasi Event &amp; Dampak Pariwisata</h2>
          <p className="text-xs">
            Periode: {dari ? formatTanggal(dari) : 'Awal'} s.d. {sampai ? formatTanggal(sampai) : 'Terkini'} · Dicetak
            oleh: {user?.nama}
          </p>
        </div>

        {/* Filter & Aksi Cetak / Ekspor CSV */}
        <section className="rounded-[24px] border border-[#E1E7DF] bg-white p-5 shadow-xs print:hidden">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E1E7DF] pb-4">
            <div>
              <p className="text-xs font-bold tracking-widest text-[#8B672D] uppercase">Rekapitulasi Terpadu</p>
              <h2 className="font-editorial text-2xl font-bold text-[#16261F]">Filter &amp; Unduh Laporan</h2>
            </div>
            <div className="flex flex-wrap gap-2">
              <Button variant="outline" size="sm" onClick={() => window.print()} disabled={loading}>
                <Printer className="h-4 w-4" aria-hidden="true" />
                Cetak Laporan
              </Button>
              <Button variant="primary" size="sm" onClick={handleExportCsv} disabled={loading || !summary}>
                <Download className="h-4 w-4" aria-hidden="true" />
                Ekspor CSV
              </Button>
            </div>
          </div>

          <div className="mt-4 grid gap-3 sm:grid-cols-3">
            <div>
              <label htmlFor="rep-dari" className="mb-1 block text-xs font-bold text-[#16261F]">
                Periode Dari
              </label>
              <input
                id="rep-dari"
                type="date"
                value={dari}
                onChange={(e) => setDari(e.target.value)}
                className="w-full rounded-[10px] border border-[#EAE0D3] bg-white px-3 py-2 text-sm text-[#16261F] focus:border-[#2D5241] focus:outline-none"
              />
            </div>
            <div>
              <label htmlFor="rep-sampai" className="mb-1 block text-xs font-bold text-[#16261F]">
                Periode Sampai
              </label>
              <input
                id="rep-sampai"
                type="date"
                value={sampai}
                onChange={(e) => setSampai(e.target.value)}
                className="w-full rounded-[10px] border border-[#EAE0D3] bg-white px-3 py-2 text-sm text-[#16261F] focus:border-[#2D5241] focus:outline-none"
              />
            </div>
            <div>
              <label htmlFor="rep-event" className="mb-1 block text-xs font-bold text-[#16261F]">
                Filter Event
              </label>
              <select
                id="rep-event"
                value={idEvent}
                onChange={(e) => setIdEvent(e.target.value)}
                className="w-full rounded-[10px] border border-[#EAE0D3] bg-white px-3 py-2 text-sm text-[#16261F] focus:border-[#2D5241] focus:outline-none"
              >
                <option value="">Seluruh Event</option>
                {allEvents.map((ev) => (
                  <option key={ev.id_event} value={ev.id_event}>
                    {ev.nama_event}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {hasFilter && (
            <div className="mt-3 flex justify-end">
              <Button
                variant="ghost"
                size="sm"
                onClick={() => {
                  setDari('');
                  setSampai('');
                  setIdEvent('');
                }}
              >
                <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                Reset Filter
              </Button>
            </div>
          )}
        </section>

        {loading ? (
          <div className="space-y-4">
            <Skeleton className="h-28 w-full rounded-[20px]" />
            <Skeleton className="h-64 w-full rounded-[20px]" />
          </div>
        ) : errorMsg ? (
          <ErrorState message={errorMsg} onRetry={loadReport} />
        ) : summary ? (
          <>
            {/* Ringkasan 5 Domain */}
            <section className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
              <div className="rounded-2xl border border-[#E1E7DF] bg-white p-4">
                <p className="text-[11px] font-bold text-[#5A6860] uppercase">Rekap Event</p>
                <p className="mt-1 text-2xl font-bold text-[#16261F]">{formatAngka(summary.event.total_event)}</p>
                <p className="text-[11px] text-[#5A6860]">{formatAngka(summary.event.berizin_disetujui)} berizin</p>
              </div>
              <div className="rounded-2xl border border-[#E1E7DF] bg-white p-4">
                <p className="text-[11px] font-bold text-[#5A6860] uppercase">Perizinan</p>
                <p className="mt-1 text-2xl font-bold text-[#16261F]">
                  {formatAngka(summary.perizinan.total ?? permits.length)}
                </p>
                <p className="text-[11px] text-[#5A6860]">
                  {formatAngka(summary.perizinan.disetujui)} disetujui · {formatAngka(summary.perizinan.ditolak)} ditolak
                </p>
              </div>
              <div className="rounded-2xl border border-[#E1E7DF] bg-white p-4">
                <p className="text-[11px] font-bold text-[#5A6860] uppercase">Kerja Sama Tiket</p>
                <p className="mt-1 text-2xl font-bold text-[#16261F]">
                  {formatAngka(summary.kerja_sama.total ?? coops.length)}
                </p>
                <p className="text-[11px] text-[#5A6860]">
                  Kuota aktif {formatAngka(summary.kerja_sama.total_kuota_disetujui)}
                </p>
              </div>
              <div className="rounded-2xl border border-[#E1E7DF] bg-white p-4">
                <p className="text-[11px] font-bold text-[#5A6860] uppercase">Pemesanan Tiket</p>
                <p className="mt-1 text-2xl font-bold text-[#16261F]">
                  {formatAngka(summary.pemesanan_tiket.total_tiket_dipesan)}
                </p>
                <p className="text-[11px] text-[#5A6860]">
                  {formatRupiahAngka(summary.pemesanan_tiket.nilai_pesanan_bruto)} bruto
                </p>
              </div>
              <div className="rounded-2xl border border-[#2D5241] bg-[#2D5241] p-4 text-white">
                <p className="text-[11px] font-bold text-[#DCE5D6] uppercase">Pengunjung Evaluasi</p>
                <p className="mt-1 text-2xl font-bold">
                  {formatAngka(
                    summary.dampak_pariwisata.total_pengunjung_terbaru_per_event ??
                      summary.dampak_pariwisata.total_pengunjung_tercatat,
                  )}
                </p>
                <p className="text-[11px] text-[#DCE5D6]">
                  {formatAngka(summary.dampak_pariwisata.total_event_terevaluasi)} event terevaluasi
                </p>
              </div>
            </section>

            {/* Tab Selector */}
            <Tabs
              ariaLabel="Kategori Rekapitulasi"
              className="print:hidden"
              activeId={activeTab}
              onChange={setActiveTab}
              items={[
                { id: 'event', label: `Event & Pemesanan (${summary.perbandingan_event.length})` },
                { id: 'perizinan', label: `Perizinan (${permits.length})` },
                { id: 'kerja_sama', label: `Kerja Sama Tiket (${coops.length})` },
                { id: 'dampak', label: `Data Dampak (${impacts.length})` },
              ]}
            />

            {/* Tabel Rekapitulasi Aktif */}
            <section className="overflow-hidden rounded-[20px] border border-[#E1E7DF] bg-white shadow-xs">
              {activeTab === 'event' && (
                summary.perbandingan_event.length === 0 ? (
                  <div className="p-6">
                    <EmptyState title="Tidak ada data event" description="Ubah filter periode untuk melihat rekapitulasi." />
                  </div>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="min-w-full text-xs">
                      <thead className="bg-[#F1F5EF] text-left font-bold text-[#1F3A2E]">
                        <tr>
                          <th className="px-4 py-3">Event &amp; Penyelenggara</th>
                          <th className="px-4 py-3">Jadwal</th>
                          <th className="px-4 py-3">Izin</th>
                          <th className="px-4 py-3 text-right">Tiket</th>
                          <th className="px-4 py-3 text-right">Nilai Bruto</th>
                          <th className="px-4 py-3 text-right">Pengunjung Eval.</th>
                          <th className="px-4 py-3 text-right">Lama Tinggal</th>
                          <th className="px-4 py-3 text-right print:hidden">Detail</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#E1E7DF]">
                        {summary.perbandingan_event.map((ev) => (
                          <tr key={ev.id_event} className="hover:bg-[#FAF7F2]/60">
                            <td className="px-4 py-3">
                              <p className="font-bold text-[#16261F]">{ev.nama_event}</p>
                              <p className="text-[#5A6860]">{ev.penyelenggara} · {ev.lokasi}</p>
                            </td>
                            <td className="px-4 py-3 whitespace-nowrap text-[#5A6860]">
                              {formatRentangTanggal(ev.tanggal_mulai, ev.tanggal_selesai)}
                            </td>
                            <td className="px-4 py-3">
                              <ApprovalBadge status={ev.status_izin} />
                            </td>
                            <td className="px-4 py-3 text-right font-bold">{formatAngka(ev.tiket_terjual)}</td>
                            <td className="px-4 py-3 text-right">{formatRupiahAngka(ev.nilai_pesanan)}</td>
                            <td className="px-4 py-3 text-right font-semibold text-[#2D5241]">
                              {ev.pengunjung_terbaru !== null && ev.pengunjung_terbaru !== undefined
                                ? formatAngka(ev.pengunjung_terbaru)
                                : '—'}
                            </td>
                            <td className="px-4 py-3 text-right">
                              {ev.rata_lama_tinggal !== null ? `${formatDesimal(ev.rata_lama_tinggal)} hr` : '—'}
                            </td>
                            <td className="px-4 py-3 text-right print:hidden">
                              <Button variant="outline" size="sm" onClick={() => setDetailEventId(ev.id_event)}>
                                <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                                Rincian
                              </Button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )
              )}

              {activeTab === 'perizinan' && (
                permits.length === 0 ? (
                  <div className="p-6">
                    <EmptyState title="Tidak ada data perizinan" description="Tidak ada pengajuan izin pada filter ini." />
                  </div>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="min-w-full text-xs">
                      <thead className="bg-[#F1F5EF] text-left font-bold text-[#1F3A2E]">
                        <tr>
                          <th className="px-4 py-3">ID</th>
                          <th className="px-4 py-3">Event &amp; Penyelenggara</th>
                          <th className="px-4 py-3">Tgl Pengajuan</th>
                          <th className="px-4 py-3">Status</th>
                          <th className="px-4 py-3">Pemroses &amp; Tgl Proses</th>
                          <th className="px-4 py-3">Catatan</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#E1E7DF]">
                        {permits.map((p) => (
                          <tr key={p.id_izin}>
                            <td className="px-4 py-3 font-mono-code font-bold">IZN-{String(p.id_izin).padStart(4, '0')}</td>
                            <td className="px-4 py-3">
                              <p className="font-bold text-[#16261F]">{p.nama_event}</p>
                              <p className="text-[#5A6860]">{p.penyelenggara ?? '—'}</p>
                            </td>
                            <td className="px-4 py-3 whitespace-nowrap">{formatTanggal(p.tanggal_pengajuan)}</td>
                            <td className="px-4 py-3">
                              <div className="flex flex-wrap items-center gap-1.5">
                                <ApprovalBadge status={p.status} />
                                {p.status === 'disetujui' && (
                                  <button
                                    type="button"
                                    onClick={() => setPreviewPermit(p)}
                                    className="inline-flex min-h-[28px] items-center gap-1 rounded-full border border-[#23563B]/35 bg-[#F2F6F1] px-2.5 py-0.5 text-[11px] font-bold text-[#23563B] transition-colors duration-150 hover:bg-[#23563B] hover:text-white print:hidden"
                                  >
                                    <FileText className="h-3 w-3 shrink-0" aria-hidden="true" />
                                    Surat Izin Terbit
                                  </button>
                                )}
                              </div>
                            </td>
                            <td className="px-4 py-3 whitespace-nowrap">
                              {p.diproses_oleh ?? '—'} {p.tanggal_diproses ? `(${formatTanggal(p.tanggal_diproses)})` : ''}
                            </td>
                            <td className="px-4 py-3 text-[#5A6860]">{p.catatan || '—'}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )
              )}

              {activeTab === 'kerja_sama' && (
                coops.length === 0 ? (
                  <div className="p-6">
                    <EmptyState title="Tidak ada data kerja sama" description="Tidak ada pengajuan kerja sama tiket pada filter ini." />
                  </div>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="min-w-full text-xs">
                      <thead className="bg-[#F1F5EF] text-left font-bold text-[#1F3A2E]">
                        <tr>
                          <th className="px-4 py-3">ID</th>
                          <th className="px-4 py-3">Event &amp; Penyelenggara</th>
                          <th className="px-4 py-3 text-right">Tiket Diajukan</th>
                          <th className="px-4 py-3">Tgl Pengajuan</th>
                          <th className="px-4 py-3">Status</th>
                          <th className="px-4 py-3">Keterangan</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#E1E7DF]">
                        {coops.map((c) => (
                          <tr key={c.id_kerja_sama}>
                            <td className="px-4 py-3 font-mono-code font-bold">
                              KST-{String(c.id_kerja_sama).padStart(4, '0')}
                            </td>
                            <td className="px-4 py-3">
                              <p className="font-bold text-[#16261F]">{c.nama_event}</p>
                              <p className="text-[#5A6860]">{c.penyelenggara ?? '—'}</p>
                            </td>
                            <td className="px-4 py-3 text-right font-bold">{formatAngka(c.jumlah_tiket_diajukan)}</td>
                            <td className="px-4 py-3 whitespace-nowrap">{formatTanggal(c.tanggal_pengajuan)}</td>
                            <td className="px-4 py-3"><ApprovalBadge status={c.status} /></td>
                            <td className="px-4 py-3 text-[#5A6860]">{c.keterangan || '—'}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )
              )}

              {activeTab === 'dampak' && (
                impacts.length === 0 ? (
                  <div className="p-6">
                    <EmptyState title="Tidak ada data dampak" description="Belum ada catatan evaluasi dampak pada filter ini." />
                  </div>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="min-w-full text-xs">
                      <thead className="bg-[#F1F5EF] text-left font-bold text-[#1F3A2E]">
                        <tr>
                          <th className="px-4 py-3">Event</th>
                          <th className="px-4 py-3">Tgl Catat</th>
                          <th className="px-4 py-3 text-right">Pengunjung</th>
                          <th className="px-4 py-3 text-right">Lama Tinggal</th>
                          <th className="px-4 py-3 text-right">Pengeluaran Rata-rata</th>
                          <th className="px-4 py-3 text-center">Persepsi</th>
                          <th className="px-4 py-3">Sumber &amp; Pencatat</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#E1E7DF]">
                        {impacts.map((d) => (
                          <tr key={d.id_dampak}>
                            <td className="px-4 py-3 font-bold text-[#16261F]">{d.nama_event}</td>
                            <td className="px-4 py-3 whitespace-nowrap">{formatTanggal(d.tanggal_catat)}</td>
                            <td className="px-4 py-3 text-right font-bold">{formatAngka(d.jumlah_pengunjung)}</td>
                            <td className="px-4 py-3 text-right">{formatDesimal(Number(d.lama_tinggal_hari))} hr</td>
                            <td className="px-4 py-3 text-right">{formatRupiahAngka(Number(d.pengeluaran_rata_rata))}</td>
                            <td className="px-4 py-3 text-center">
                              {d.persepsi_warga_persen !== null && d.persepsi_warga_persen !== undefined ? (
                                <StatusBadge tone="success">{formatDesimal(Number(d.persepsi_warga_persen), 1)}%</StatusBadge>
                              ) : (
                                <StatusBadge tone="neutral">Belum disurvei</StatusBadge>
                              )}
                            </td>
                            <td className="px-4 py-3 text-[#5A6860]">
                              {d.sumber_data} ({d.pencatat})
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )
              )}
            </section>

            <div className="flex items-start gap-2 rounded-2xl border border-[#EAE0D3] bg-[#FAF7F2] px-4 py-3 text-xs text-[#5A6860]">
              <Info className="mt-0.5 h-4 w-4 shrink-0 text-[#8B672D]" aria-hidden="true" />
              <span>
                Gunakan tombol <strong>Cetak Laporan</strong> untuk mencetak atau menyimpan sebagai PDF melalui dialog
                cetak browser, atau <strong>Ekspor CSV</strong> untuk mengunduh tabel rekapitulasi aktif dalam format CSV
                terstandarisasi.
              </span>
            </div>
          </>
        ) : null}
      </div>

      {/* Modal Detail Laporan Per Event */}
      <Modal
        open={Boolean(detailEventRow)}
        onClose={() => setDetailEventId(null)}
        overline="DETAIL LAPORAN EVALUASI EVENT"
        title={detailEventRow?.nama_event ?? 'Detail Laporan'}
        size="lg"
      >
        {detailEventRow && (
          <div className="space-y-4 text-xs">
            <div className="rounded-2xl border border-[#E1E7DF] bg-[#FAF7F2] p-4">
              <p className="text-sm font-bold text-[#16261F]">{detailEventRow.nama_event}</p>
              <p className="mt-0.5 text-[#5A6860]">
                {detailEventRow.penyelenggara} · {detailEventRow.lokasi} ·{' '}
                {formatRentangTanggal(detailEventRow.tanggal_mulai, detailEventRow.tanggal_selesai)}
              </p>
              <div className="mt-2 flex flex-wrap gap-2">
                <ApprovalBadge status={detailEventRow.status_izin} />
                <ApprovalBadge status={detailEventRow.status_kerja_sama ?? null} />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              <div className="rounded-xl border border-[#E1E7DF] p-3">
                <p className="text-[#5A6860]">Tiket Dipesan</p>
                <p className="mt-1 text-base font-bold text-[#16261F]">{formatAngka(detailEventRow.tiket_terjual)}</p>
              </div>
              <div className="rounded-xl border border-[#E1E7DF] p-3">
                <p className="text-[#5A6860]">Nilai Bruto</p>
                <p className="mt-1 font-bold text-[#1F3A2E]">{formatRupiahAngka(detailEventRow.nilai_pesanan)}</p>
              </div>
              <div className="rounded-xl border border-[#E1E7DF] p-3">
                <p className="text-[#5A6860]">Pengunjung Terbaru</p>
                <p className="mt-1 text-base font-bold text-[#16261F]">
                  {detailEventRow.pengunjung_terbaru !== null && detailEventRow.pengunjung_terbaru !== undefined
                    ? formatAngka(detailEventRow.pengunjung_terbaru)
                    : '—'}
                </p>
              </div>
              <div className="rounded-xl border border-[#E1E7DF] p-3">
                <p className="text-[#5A6860]">Laporan Dampak</p>
                <p className="mt-1 text-base font-bold text-[#16261F]">{detailEventRow.jumlah_laporan_dampak} catatan</p>
              </div>
            </div>

            <div>
              <p className="font-bold text-[#16261F]">Riwayat Perizinan ({detailEventPermits.length})</p>
              {detailEventPermits.length === 0 ? (
                <p className="mt-1 text-[#5A6860]">Belum ada pengajuan izin.</p>
              ) : (
                <ul className="mt-1.5 space-y-1">
                  {detailEventPermits.map((p) => (
                    <li key={p.id_izin} className="flex items-center justify-between rounded-lg border border-[#E1E7DF] px-3 py-2">
                      <span>
                        {formatTanggal(p.tanggal_pengajuan)} {p.catatan ? `— ${p.catatan}` : ''}
                      </span>
                      <ApprovalBadge status={p.status} />
                    </li>
                  ))}
                </ul>
              )}
            </div>

            <div>
              <p className="font-bold text-[#16261F]">Riwayat Kerja Sama Tiket ({detailEventCoops.length})</p>
              {detailEventCoops.length === 0 ? (
                <p className="mt-1 text-[#5A6860]">Belum ada pengajuan kerja sama tiket.</p>
              ) : (
                <ul className="mt-1.5 space-y-1">
                  {detailEventCoops.map((c) => (
                    <li key={c.id_kerja_sama} className="flex items-center justify-between rounded-lg border border-[#E1E7DF] px-3 py-2">
                      <span>
                        {formatAngka(c.jumlah_tiket_diajukan)} tiket ({formatTanggal(c.tanggal_pengajuan)})
                      </span>
                      <ApprovalBadge status={c.status} />
                    </li>
                  ))}
                </ul>
              )}
            </div>

            <div>
              <p className="font-bold text-[#16261F]">Catatan Evaluasi Dampak ({detailEventImpacts.length})</p>
              {detailEventImpacts.length === 0 ? (
                <p className="mt-1 text-[#5A6860]">Event ini belum memiliki catatan evaluasi dampak.</p>
              ) : (
                <ul className="mt-1.5 space-y-1">
                  {detailEventImpacts.map((d) => (
                    <li key={d.id_dampak} className="rounded-lg border border-[#E1E7DF] px-3 py-2">
                      <strong>{formatTanggal(d.tanggal_catat)}</strong>: {formatAngka(d.jumlah_pengunjung)} pengunjung ·{' '}
                      {formatDesimal(Number(d.lama_tinggal_hari))} hari ·{' '}
                      {formatRupiahAngka(Number(d.pengeluaran_rata_rata))} · Persepsi:{' '}
                      {d.persepsi_warga_persen !== null ? `${formatDesimal(Number(d.persepsi_warga_persen), 1)}%` : 'Belum disurvei'}{' '}
                      ({d.sumber_data})
                    </li>
                  ))}
                </ul>
              )}
            </div>

            <div className="flex justify-end border-t border-[#E1E7DF] pt-4">
              <Button variant="primary" size="sm" onClick={() => setDetailEventId(null)}>
                Tutup
              </Button>
            </div>
          </div>
        )}
      </Modal>
      <DigitalPermitPreviewModal
        open={Boolean(previewPermit)}
        permit={previewPermit}
        onClose={() => setPreviewPermit(null)}
      />
    </DashboardLayout>
  );
}
