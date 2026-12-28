import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Award,
  BarChart3,
  CalendarDays,
  ClipboardCheck,
  Info,
  RotateCcw,
  Ticket,
  TrendingUp,
  Users,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Line,
  LineChart,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip as RechartsTooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { DashboardLayout } from '../../components/layout/DashboardLayout';
import { Button } from '../../components/ui/Button';
import { EmptyState, ErrorState, Skeleton } from '../../components/ui/FeedbackStates';
import { StatCard } from '../../components/ui/StatCard';
import { StatusBadge } from '../../components/ui/StatusBadge';
import { ApiError } from '../../lib/apiClient';
import { dashboardService } from '../../services/dashboardService';
import { eventService } from '../../services/eventService';
import type { EventItem, ExecutiveSummary } from '../../types/api';
import { formatAngka, formatDesimal, formatRupiahAngka, formatTanggal } from '../../utils/format';

const PIE_STATUS_COLORS = ['#C49A5A', '#2D5241', '#C03D31'];
const PIE_EVAL_COLORS = ['#1F3A2E', '#DCE5D6'];

function shortLabel(text: string, max = 18): string {
  return text.length > max ? `${text.slice(0, max - 1)}…` : text;
}

function formatRupiahAxis(val: number): string {
  if (val >= 1_000_000) {
    const jt = val / 1_000_000;
    return `Rp ${Number.isInteger(jt) ? jt : jt.toFixed(1).replace('.', ',')} jt`;
  }
  if (val >= 1_000) {
    return `Rp ${Math.round(val / 1_000)} rb`;
  }
  return `Rp ${val}`;
}

export function ExecutiveDashboardPage() {
  const [allEvents, setAllEvents] = useState<EventItem[]>([]);
  const [dari, setDari] = useState('');
  const [sampai, setSampai] = useState('');
  const [idEvent, setIdEvent] = useState('');
  const [periodError, setPeriodError] = useState<string | null>(null);

  const [summary, setSummary] = useState<ExecutiveSummary | null>(null);
  const [topEvents, setTopEvents] = useState<Array<{ id_event: number; nama_event: string; tiket_terjual: number }>>([]);
  const [aboveAvgStay, setAboveAvgStay] = useState<
    Array<{ id_event: number; nama_event: string; rata_lama_tinggal: number }>
  >([]);
  const [ranking, setRanking] = useState<
    Array<{ id_pengguna: number; penyelenggara: string; jumlah_event: number; tiket_terjual: number; nilai_pesanan: number }>
  >([]);

  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [isNetworkErr, setIsNetworkErr] = useState(false);

  useEffect(() => {
    void eventService
      .list({ scope: 'semua', sort: 'tanggal_desc', limit: 100 })
      .then((res) => setAllEvents(res.data))
      .catch(() => {});
  }, []);

  const loadExecutive = useCallback(async () => {
    if (dari && sampai && sampai < dari) {
      setPeriodError('Tanggal selesai periode tidak boleh mendahului tanggal mulai.');
      return;
    }
    setPeriodError(null);
    setLoading(true);
    setErrorMsg(null);
    setIsNetworkErr(false);

    const filter = {
      dari: dari || undefined,
      sampai: sampai || undefined,
      id_event: idEvent ? Number(idEvent) : undefined,
    };

    try {
      const [execRes, topRes, stayRes, rankRes] = await Promise.all([
        dashboardService.getExecutiveSummary(filter),
        dashboardService.getTopEvents(1, filter),
        dashboardService.getAboveAverageStay(filter),
        dashboardService.getOrganizerRanking(filter),
      ]);
      setSummary(execRes.data);
      setTopEvents(topRes.data);
      setAboveAvgStay(stayRes.data);
      setRanking(rankRes.data);
    } catch (err) {
      if (err instanceof ApiError) {
        setErrorMsg(err.message);
        setIsNetworkErr(err.isNetworkError);
      } else {
        setErrorMsg('Gagal memuat data dashboard eksekutif.');
      }
    } finally {
      setLoading(false);
    }
  }, [dari, sampai, idEvent]);

  useEffect(() => {
    void loadExecutive();
  }, [loadExecutive]);

  const visitorBarData = useMemo(() => {
    if (!summary) return [];
    return summary.perbandingan_event
      .filter((ev) => ev.jumlah_laporan_dampak > 0)
      .map((ev) => ({
        name: shortLabel(ev.nama_event),
        fullName: ev.nama_event,
        pengunjung: ev.pengunjung_terbaru ?? 0,
        laporanCount: ev.jumlah_laporan_dampak,
      }));
  }, [summary]);

  const ticketBarData = useMemo(() => {
    if (!summary) return [];
    return summary.perbandingan_event.map((ev) => ({
      name: shortLabel(ev.nama_event),
      fullName: ev.nama_event,
      tiket: ev.tiket_terjual,
      nilai: ev.nilai_pesanan,
    }));
  }, [summary]);

  const spendBarData = useMemo(() => {
    if (!summary) return [];
    return summary.perbandingan_event
      .filter((ev) => ev.rata_pengeluaran !== null)
      .map((ev) => ({
        name: shortLabel(ev.nama_event),
        fullName: ev.nama_event,
        pengeluaran: ev.rata_pengeluaran ?? 0,
        lamaTinggal: ev.rata_lama_tinggal ?? 0,
      }));
  }, [summary]);

  const impactTrendData = useMemo(() => {
    if (!summary) return [];
    return summary.tren_dampak.map((d) => ({
      tanggalLabel: formatTanggal(d.tanggal_catat),
      namaEvent: d.nama_event,
      pengunjung: Number(d.jumlah_pengunjung),
      lamaTinggal: Number(d.lama_tinggal_hari),
      pengeluaran: Number(d.pengeluaran_rata_rata),
      persepsi: d.persepsi_warga_persen !== null ? Number(d.persepsi_warga_persen) : null,
      sumber: d.sumber_data,
    }));
  }, [summary]);

  const bookingTrendData = useMemo(() => {
    if (!summary?.tren_pemesanan) return [];
    return summary.tren_pemesanan.map((t) => ({
      tanggalLabel: formatTanggal(t.tanggal),
      tiket: t.tiket_dipesan,
      transaksi: t.jumlah_transaksi,
      nilai: t.nilai_pesanan,
    }));
  }, [summary]);

  const permitPieData = useMemo(() => {
    if (!summary) return [];
    return [
      { name: 'Menunggu', value: summary.perizinan.diajukan },
      { name: 'Disetujui', value: summary.perizinan.disetujui },
      { name: 'Ditolak', value: summary.perizinan.ditolak },
    ].filter((d) => d.value > 0);
  }, [summary]);

  const coopPieData = useMemo(() => {
    if (!summary) return [];
    return [
      { name: 'Menunggu', value: summary.kerja_sama.diajukan },
      { name: 'Disetujui', value: summary.kerja_sama.disetujui },
      { name: 'Ditolak', value: summary.kerja_sama.ditolak },
    ].filter((d) => d.value > 0);
  }, [summary]);

  const evalPieData = useMemo(() => {
    if (!summary) return [];
    const sudah = summary.event.sudah_dievaluasi ?? summary.dampak_pariwisata.total_event_terevaluasi;
    const belum = summary.event.belum_dievaluasi;
    return [
      { name: 'Sudah Dievaluasi', value: sudah },
      { name: 'Belum Dievaluasi', value: belum },
    ].filter((d) => d.value > 0);
  }, [summary]);

  const hasFilter = Boolean(dari || sampai || idEvent);
  const sudahEval = summary?.event.sudah_dievaluasi ?? summary?.dampak_pariwisata.total_event_terevaluasi ?? 0;
  const totalPengunjungUtama =
    summary?.dampak_pariwisata.total_pengunjung_terbaru_per_event ?? summary?.dampak_pariwisata.total_pengunjung_tercatat ?? 0;

  return (
    <DashboardLayout
      customTitle="Dashboard Eksekutif Evaluasi Dampak"
      customSubtitle="Ringkasan strategis perizinan, pemesanan tiket, dan evaluasi dampak pariwisata Kota Yogyakarta berbasis data aktual database (Read-Only)."
      breadcrumbs={[{ label: 'Beranda', to: '/' }, { label: 'Dashboard Eksekutif Kepala Dinas' }]}
    >
      <div className="space-y-6">
        {/* Read-Only Notice & Period Filter */}
        <section className="rounded-[24px] border border-[#E1E7DF] bg-white p-5 shadow-xs sm:p-6">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E1E7DF] pb-4">
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <p className="text-xs font-bold tracking-widest text-[#8B672D] uppercase">Filter Periode &amp; Event</p>
                <StatusBadge tone="gold">Akses Eksekutif Read-Only</StatusBadge>
              </div>
              <h2 className="mt-1 font-editorial text-2xl font-bold text-[#16261F]">
                Analisis Kinerja Pariwisata EventJogja
              </h2>
            </div>
            <div className="flex flex-wrap gap-2">
              <Link to="/kepala-dinas/rekap">
                <Button variant="primary" size="sm">
                  Buka Laporan &amp; CSV
                </Button>
              </Link>
              {hasFilter && (
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => {
                    setDari('');
                    setSampai('');
                    setIdEvent('');
                    setPeriodError(null);
                  }}
                >
                  <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                  Reset
                </Button>
              )}
            </div>
          </div>

          <div className="mt-4 grid gap-3 sm:grid-cols-3">
            <div>
              <label htmlFor="exec-dari" className="mb-1 block text-xs font-bold text-[#16261F]">
                Periode Dari
              </label>
              <input
                id="exec-dari"
                type="date"
                value={dari}
                onChange={(e) => setDari(e.target.value)}
                className="w-full rounded-[10px] border border-[#EAE0D3] bg-white px-3 py-2 text-sm text-[#16261F] focus:border-[#2D5241] focus:outline-none"
              />
            </div>
            <div>
              <label htmlFor="exec-sampai" className="mb-1 block text-xs font-bold text-[#16261F]">
                Periode Sampai
              </label>
              <input
                id="exec-sampai"
                type="date"
                value={sampai}
                onChange={(e) => setSampai(e.target.value)}
                className="w-full rounded-[10px] border border-[#EAE0D3] bg-white px-3 py-2 text-sm text-[#16261F] focus:border-[#2D5241] focus:outline-none"
              />
            </div>
            <div>
              <label htmlFor="exec-event" className="mb-1 block text-xs font-bold text-[#16261F]">
                Fokus Event
              </label>
              <select
                id="exec-event"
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

          {periodError && (
            <p role="alert" className="mt-2 text-xs font-semibold text-[#C03D31]">
              {periodError}
            </p>
          )}
        </section>

        {loading ? (
          <div className="space-y-6">
            <div className="grid gap-4 sm:grid-cols-2">
              {Array.from({ length: 4 }).map((_, i) => (
                <Skeleton key={i} className="h-36 w-full rounded-[28px]" />
              ))}
            </div>
            <Skeleton className="h-72 w-full rounded-[24px]" />
          </div>
        ) : errorMsg ? (
          <ErrorState message={errorMsg} isNetwork={isNetworkErr} onRetry={loadExecutive} />
        ) : summary ? (
          <>
            {/* 4 KPI Sorotan Eksekutif */}
            <section aria-label="KPI Utama Eksekutif" className="grid gap-4 sm:grid-cols-2">
              <StatCard
                label="Total Pengunjung (Evaluasi Dampak)"
                value={formatAngka(totalPengunjungUtama)}
                unit="orang"
                subtitle={
                  (summary.dampak_pariwisata.jumlah_event_multi_evaluasi ?? 0) > 0
                    ? `Snapshot terbaru per event dari ${formatAngka(summary.dampak_pariwisata.total_event_terevaluasi)} event terevaluasi (mencegah double counting pada ${summary.dampak_pariwisata.jumlah_event_multi_evaluasi} event multi-catatan).`
                    : `Berdasarkan data evaluasi aktual dari ${formatAngka(summary.dampak_pariwisata.total_event_terevaluasi)} event (terpisah dari data pemesanan tiket).`
                }
                variant="highlight"
                badge={<Users className="h-5 w-5 text-[#C49A5A]" aria-hidden="true" />}
              />
              <StatCard
                label="Rata-rata Lama Tinggal Wisatawan"
                value={
                  summary.dampak_pariwisata.rata_lama_tinggal_hari !== null
                    ? formatDesimal(summary.dampak_pariwisata.rata_lama_tinggal_hari)
                    : '—'
                }
                unit={summary.dampak_pariwisata.rata_lama_tinggal_hari !== null ? 'hari' : undefined}
                subtitle={
                  summary.dampak_pariwisata.rata_lama_tinggal_hari !== null
                    ? `Rata-rata dari ${formatAngka(summary.dampak_pariwisata.jumlah_laporan_dampak)} catatan dampak yang tersedia.`
                    : 'Belum tersedia data evaluasi lama tinggal pada periode ini.'
                }
                badge={<TrendingUp className="h-5 w-5 text-[#8B672D]" aria-hidden="true" />}
              />
              <StatCard
                label="Rata-rata Pengeluaran Wisatawan"
                value={
                  summary.dampak_pariwisata.rata_pengeluaran_rupiah !== null
                    ? formatRupiahAngka(summary.dampak_pariwisata.rata_pengeluaran_rupiah)
                    : '—'
                }
                subtitle="Indikator asli pengeluaran_rata_rata (Rp) tanpa dikalikan lama tinggal — definisi per-hari vs per-kunjungan perlu klarifikasi kebijakan."
                badge={<BarChart3 className="h-5 w-5 text-[#2D5241]" aria-hidden="true" />}
              />
              <StatCard
                label="Rata-rata Persepsi Masyarakat"
                value={
                  summary.dampak_pariwisata.rata_persepsi_warga_persen !== null
                    ? `${formatDesimal(summary.dampak_pariwisata.rata_persepsi_warga_persen, 1)}%`
                    : '—'
                }
                subtitle={
                  summary.dampak_pariwisata.jumlah_survei_persepsi > 0
                    ? `Dihitung dari ${formatAngka(summary.dampak_pariwisata.jumlah_survei_persepsi)} dari ${formatAngka(summary.dampak_pariwisata.jumlah_laporan_dampak)} catatan bersurvei (nilai kosong tidak dihitung nol).`
                    : 'Belum ada hasil survei persepsi masyarakat (nilai kosong tidak dihitung nol).'
                }
                badge={<Award className="h-5 w-5 text-[#8B672D]" aria-hidden="true" />}
              />
            </section>

            {/* 6 KPI Operasional & Evaluasi Tambahan */}
            <section
              aria-label="Ringkasan Event, Penyelenggara, dan Pemesanan"
              className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6"
            >
              <div className="rounded-2xl border border-[#E1E7DF] bg-white p-4">
                <p className="flex items-center gap-1 text-[11px] font-bold text-[#5A6860] uppercase">
                  <CalendarDays className="h-3.5 w-3.5 text-[#8B672D]" aria-hidden="true" />
                  Total Event
                </p>
                <p className="mt-1.5 text-2xl font-bold text-[#16261F]">{formatAngka(summary.event.total_event)}</p>
                <p className="text-[11px] text-[#5A6860]">{formatAngka(summary.event.berizin_disetujui)} berizin</p>
              </div>
              <div className="rounded-2xl border border-[#E1E7DF] bg-white p-4">
                <p className="text-[11px] font-bold text-[#5A6860] uppercase">Penyelenggara</p>
                <p className="mt-1.5 text-2xl font-bold text-[#16261F]">
                  {formatAngka(summary.event.total_penyelenggara ?? summary.event.penyelenggara_aktif ?? 0)}
                </p>
                <p className="text-[11px] text-[#5A6860]">
                  {formatAngka(summary.event.penyelenggara_aktif ?? 0)} aktif di periode
                </p>
              </div>
              <div className="rounded-2xl border border-[#E1E7DF] bg-white p-4">
                <p className="flex items-center gap-1 text-[11px] font-bold text-[#5A6860] uppercase">
                  <Ticket className="h-3.5 w-3.5 text-[#2D5241]" aria-hidden="true" />
                  Tiket Dipesan
                </p>
                <p className="mt-1.5 text-2xl font-bold text-[#16261F]">
                  {formatAngka(summary.pemesanan_tiket.total_tiket_dipesan)}
                </p>
                <p className="text-[11px] text-[#5A6860]">
                  {formatAngka(summary.pemesanan_tiket.total_transaksi)} transaksi
                </p>
              </div>
              <div className="rounded-2xl border border-[#E1E7DF] bg-white p-4">
                <p className="text-[11px] font-bold text-[#5A6860] uppercase">Nilai Pesanan (Bruto)</p>
                <p className="mt-1.5 text-lg font-bold text-[#1F3A2E]">
                  {formatRupiahAngka(summary.pemesanan_tiket.nilai_pesanan_bruto)}
                </p>
                <p className="text-[11px] text-[#5A6860]">belum verifikasi bayar</p>
              </div>
              <div className="rounded-2xl border border-[#C9DEC5] bg-[#F2F6F1] p-4">
                <p className="flex items-center gap-1 text-[11px] font-bold text-[#23563B] uppercase">
                  <ClipboardCheck className="h-3.5 w-3.5" aria-hidden="true" />
                  Sudah Dievaluasi
                </p>
                <p className="mt-1.5 text-2xl font-bold text-[#23563B]">{formatAngka(sudahEval)}</p>
                <p className="text-[11px] text-[#23563B]/80">event memiliki dampak</p>
              </div>
              <div className="rounded-2xl border border-[#EAD4A5] bg-[#FDF6E9] p-4">
                <p className="text-[11px] font-bold text-[#705218] uppercase">Belum Dievaluasi</p>
                <p className="mt-1.5 text-2xl font-bold text-[#705218]">{formatAngka(summary.event.belum_dievaluasi)}</p>
                <p className="text-[11px] text-[#705218]/80">menunggu input staf</p>
              </div>
            </section>

            {/* A. BAR CHARTS: Pengunjung per Event & Tiket per Event */}
            <div className="grid gap-6 xl:grid-cols-2">
              <section className="min-w-0 rounded-[24px] border border-[#E1E7DF] bg-white p-5 shadow-xs sm:p-6">
                <p className="text-xs font-bold tracking-widest text-[#8B672D] uppercase">Bar Chart · Dampak Kunjungan</p>
                <h3 className="mt-1 font-editorial text-2xl font-bold text-[#16261F]">Jumlah Pengunjung per Event</h3>
                <p className="mt-1 text-xs text-[#5A6860]">Satuan: orang (snapshot evaluasi dampak terbaru per event).</p>
                {visitorBarData.length === 0 ? (
                  <div className="mt-4">
                    <EmptyState title="Belum ada data pengunjung" description="Data evaluasi dampak belum tersedia untuk filter ini." />
                  </div>
                ) : (
                  <div className="mt-5 h-72 w-full">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={visitorBarData} margin={{ top: 8, right: 12, left: 4, bottom: 16 }}>
                        <CartesianGrid strokeDasharray="3 3" stroke="#E1E7DF" vertical={false} />
                        <XAxis dataKey="name" tick={{ fontSize: 11, fill: '#5A6860' }} axisLine={{ stroke: '#E1E7DF' }} tickLine={false} />
                        <YAxis tick={{ fontSize: 11, fill: '#5A6860' }} axisLine={false} tickLine={false} tickFormatter={(v) => formatAngka(Number(v))} />
                        <RechartsTooltip
                          cursor={{ fill: '#FAF7F2' }}
                          content={({ active, payload }) => {
                            if (!active || !payload?.length) return null;
                            const r = payload[0].payload as { fullName: string; pengunjung: number; laporanCount: number };
                            return (
                              <div className="rounded-xl border border-[#E1E7DF] bg-white px-3 py-2 text-xs shadow-md">
                                <p className="font-bold text-[#16261F]">{r.fullName}</p>
                                <p className="mt-1 text-[#2D5241]">
                                  Pengunjung terbaru: <strong>{formatAngka(r.pengunjung)} orang</strong>
                                </p>
                                <p className="text-[#5A6860]">Total pencatatan dampak: {r.laporanCount} laporan</p>
                              </div>
                            );
                          }}
                        />
                        <Bar dataKey="pengunjung" name="Pengunjung (orang)" fill="#1F3A2E" radius={[8, 8, 0, 0]} maxBarSize={48} />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                )}
              </section>

              <section className="min-w-0 rounded-[24px] border border-[#E1E7DF] bg-white p-5 shadow-xs sm:p-6">
                <p className="text-xs font-bold tracking-widest text-[#8B672D] uppercase">Bar Chart · Pemesanan Platform</p>
                <h3 className="mt-1 font-editorial text-2xl font-bold text-[#16261F]">Jumlah Tiket Dipesan per Event</h3>
                <p className="mt-1 text-xs text-[#5A6860]">Satuan: lembar tiket (bukan jumlah pengunjung aktual).</p>
                {ticketBarData.length === 0 ? (
                  <div className="mt-4">
                    <EmptyState title="Belum ada data event" description="Tidak ada event pada periode yang dipilih." />
                  </div>
                ) : (
                  <div className="mt-5 h-72 w-full">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={ticketBarData} margin={{ top: 8, right: 12, left: 0, bottom: 16 }}>
                        <CartesianGrid strokeDasharray="3 3" stroke="#E1E7DF" vertical={false} />
                        <XAxis dataKey="name" tick={{ fontSize: 11, fill: '#5A6860' }} axisLine={{ stroke: '#E1E7DF' }} tickLine={false} />
                        <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: '#5A6860' }} axisLine={false} tickLine={false} />
                        <RechartsTooltip
                          cursor={{ fill: '#FAF7F2' }}
                          content={({ active, payload }) => {
                            if (!active || !payload?.length) return null;
                            const r = payload[0].payload as { fullName: string; tiket: number; nilai: number };
                            return (
                              <div className="rounded-xl border border-[#E1E7DF] bg-white px-3 py-2 text-xs shadow-md">
                                <p className="font-bold text-[#16261F]">{r.fullName}</p>
                                <p className="mt-1 text-[#2D5241]">
                                  Tiket dipesan: <strong>{formatAngka(r.tiket)} tiket</strong>
                                </p>
                                <p className="text-[#5A6860]">Nilai bruto: {formatRupiahAngka(r.nilai)}</p>
                              </div>
                            );
                          }}
                        />
                        <Bar dataKey="tiket" name="Tiket Dipesan" fill="#C49A5A" radius={[8, 8, 0, 0]} maxBarSize={48} />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                )}
              </section>
            </div>

            {/* Bar Chart Pengeluaran Rata-Rata + Line Charts Tren */}
            <section className="min-w-0 rounded-[24px] border border-[#E1E7DF] bg-white p-5 shadow-xs sm:p-6">
              <p className="text-xs font-bold tracking-widest text-[#8B672D] uppercase">Bar Chart · Dampak Ekonomi</p>
              <h3 className="mt-1 font-editorial text-2xl font-bold text-[#16261F]">
                Perbandingan Pengeluaran Rata-rata Antar-Event
              </h3>
              <p className="mt-1 text-xs text-[#5A6860]">
                Satuan: Rupiah (IDR) sesuai nilai asli kolom <code className="font-mono-code">pengeluaran_rata_rata</code>.
              </p>
              {spendBarData.length === 0 ? (
                <div className="mt-4">
                  <EmptyState title="Belum ada data pengeluaran" description="Tambahkan data evaluasi dampak untuk melihat perbandingan pengeluaran wisatawan." />
                </div>
              ) : (
                <div className="mt-5 h-72 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={spendBarData} margin={{ top: 8, right: 12, left: 4, bottom: 16 }}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#E1E7DF" vertical={false} />
                      <XAxis dataKey="name" tick={{ fontSize: 11, fill: '#5A6860' }} axisLine={{ stroke: '#E1E7DF' }} tickLine={false} />
                      <YAxis tick={{ fontSize: 11, fill: '#5A6860' }} axisLine={false} tickLine={false} tickFormatter={(v) => formatRupiahAxis(Number(v))} width={74} />
                      <RechartsTooltip
                        cursor={{ fill: '#FAF7F2' }}
                        content={({ active, payload }) => {
                          if (!active || !payload?.length) return null;
                          const r = payload[0].payload as { fullName: string; pengeluaran: number; lamaTinggal: number };
                          return (
                            <div className="rounded-xl border border-[#E1E7DF] bg-white px-3 py-2 text-xs shadow-md">
                              <p className="font-bold text-[#16261F]">{r.fullName}</p>
                              <p className="mt-1 text-[#2D5241]">
                                Pengeluaran rata-rata: <strong>{formatRupiahAngka(r.pengeluaran)}</strong>
                              </p>
                              <p className="text-[#5A6860]">Lama tinggal: {formatDesimal(r.lamaTinggal)} hari</p>
                            </div>
                          );
                        }}
                      />
                      <Bar dataKey="pengeluaran" name="Pengeluaran Rata-rata (Rp)" fill="#2D5241" radius={[8, 8, 0, 0]} maxBarSize={52} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              )}
            </section>

            {/* B. LINE CHARTS: Tren Pengunjung & Indikator Dampak + Tren Pemesanan Tiket */}
            <div className="grid gap-6 xl:grid-cols-2">
              <section className="min-w-0 rounded-[24px] border border-[#E1E7DF] bg-white p-5 shadow-xs sm:p-6">
                <p className="text-xs font-bold tracking-widest text-[#8B672D] uppercase">Line Chart · Tren Evaluasi</p>
                <h3 className="mt-1 font-editorial text-2xl font-bold text-[#16261F]">
                  Tren Pengunjung &amp; Lama Tinggal
                </h3>
                <p className="mt-1 text-xs text-[#5A6860]">
                  Berdasarkan urutan kronologis <code className="font-mono-code">tanggal_catat</code> (orang &amp; hari).
                </p>
                {impactTrendData.length === 0 ? (
                  <div className="mt-4">
                    <EmptyState title="Belum ada tren evaluasi" description="Data tren akan tampil setelah pencatatan dampak tersedia." />
                  </div>
                ) : (
                  <div className="mt-5 h-72 w-full">
                    <ResponsiveContainer width="100%" height="100%">
                      <LineChart data={impactTrendData} margin={{ top: 8, right: 16, left: 4, bottom: 12 }}>
                        <CartesianGrid strokeDasharray="3 3" stroke="#E1E7DF" vertical={false} />
                        <XAxis dataKey="tanggalLabel" tick={{ fontSize: 11, fill: '#5A6860' }} axisLine={{ stroke: '#E1E7DF' }} tickLine={false} />
                        <YAxis yAxisId="left" tick={{ fontSize: 11, fill: '#1F3A2E' }} axisLine={false} tickLine={false} tickFormatter={(v) => formatAngka(Number(v))} />
                        <YAxis yAxisId="right" orientation="right" tick={{ fontSize: 11, fill: '#8B672D' }} axisLine={false} tickLine={false} unit=" hr" />
                        <Legend wrapperStyle={{ fontSize: '12px' }} />
                        <RechartsTooltip
                          content={({ active, payload }) => {
                            if (!active || !payload?.length) return null;
                            const r = payload[0].payload as {
                              tanggalLabel: string;
                              namaEvent: string;
                              pengunjung: number;
                              lamaTinggal: number;
                              persepsi: number | null;
                              sumber: string;
                            };
                            return (
                              <div className="rounded-xl border border-[#E1E7DF] bg-white px-3 py-2 text-xs shadow-md">
                                <p className="font-bold text-[#16261F]">{r.namaEvent}</p>
                                <p className="text-[#5A6860]">Catat: {r.tanggalLabel} · {r.sumber}</p>
                                <p className="mt-1 text-[#1F3A2E]">Pengunjung: <strong>{formatAngka(r.pengunjung)} orang</strong></p>
                                <p className="text-[#8B672D]">Lama tinggal: <strong>{formatDesimal(r.lamaTinggal)} hari</strong></p>
                                <p className="text-[#5A6860]">
                                  Persepsi: {r.persepsi !== null ? `${formatDesimal(r.persepsi, 1)}%` : 'Belum disurvei'}
                                </p>
                              </div>
                            );
                          }}
                        />
                        <Line yAxisId="left" type="monotone" dataKey="pengunjung" name="Pengunjung (orang)" stroke="#1F3A2E" strokeWidth={2.5} dot={{ r: 4 }} />
                        <Line yAxisId="right" type="monotone" dataKey="lamaTinggal" name="Lama Tinggal (hari)" stroke="#C49A5A" strokeWidth={2.5} dot={{ r: 4 }} />
                      </LineChart>
                    </ResponsiveContainer>
                  </div>
                )}
              </section>

              <section className="min-w-0 rounded-[24px] border border-[#E1E7DF] bg-white p-5 shadow-xs sm:p-6">
                <p className="text-xs font-bold tracking-widest text-[#8B672D] uppercase">Line Chart · Tren Tiket</p>
                <h3 className="mt-1 font-editorial text-2xl font-bold text-[#16261F]">Tren Pemesanan Tiket</h3>
                <p className="mt-1 text-xs text-[#5A6860]">
                  Satuan: lembar tiket dipesan per tanggal transaksi <code className="font-mono-code">tanggal_pesan</code>.
                </p>
                {bookingTrendData.length === 0 ? (
                  <div className="mt-4">
                    <EmptyState title="Belum ada tren pemesanan" description="Belum terdapat transaksi pemesanan tiket pada periode ini." />
                  </div>
                ) : (
                  <div className="mt-5 h-72 w-full">
                    <ResponsiveContainer width="100%" height="100%">
                      <LineChart data={bookingTrendData} margin={{ top: 8, right: 16, left: 0, bottom: 12 }}>
                        <CartesianGrid strokeDasharray="3 3" stroke="#E1E7DF" vertical={false} />
                        <XAxis dataKey="tanggalLabel" tick={{ fontSize: 11, fill: '#5A6860' }} axisLine={{ stroke: '#E1E7DF' }} tickLine={false} />
                        <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: '#5A6860' }} axisLine={false} tickLine={false} />
                        <Legend wrapperStyle={{ fontSize: '12px' }} />
                        <RechartsTooltip
                          content={({ active, payload }) => {
                            if (!active || !payload?.length) return null;
                            const r = payload[0].payload as { tanggalLabel: string; tiket: number; transaksi: number; nilai: number };
                            return (
                              <div className="rounded-xl border border-[#E1E7DF] bg-white px-3 py-2 text-xs shadow-md">
                                <p className="font-bold text-[#16261F]">{r.tanggalLabel}</p>
                                <p className="mt-1 text-[#2D5241]">Tiket dipesan: <strong>{formatAngka(r.tiket)} tiket</strong></p>
                                <p className="text-[#5A6860]">Transaksi: {formatAngka(r.transaksi)} · Bruto: {formatRupiahAngka(r.nilai)}</p>
                              </div>
                            );
                          }}
                        />
                        <Line type="monotone" dataKey="tiket" name="Tiket Dipesan" stroke="#2D5241" strokeWidth={2.5} dot={{ r: 4 }} />
                      </LineChart>
                    </ResponsiveContainer>
                  </div>
                )}
              </section>
            </div>

            {/* C. DONUT CHARTS: Status Izin, Status Kerja Sama, Cakupan Evaluasi */}
            <section className="grid gap-6 md:grid-cols-3">
              {[
                { title: 'Distribusi Status Izin', subtitle: 'Pengajuan izin_event', data: permitPieData, colors: PIE_STATUS_COLORS },
                { title: 'Distribusi Kerja Sama Tiket', subtitle: 'Pengajuan kerja_sama_tiket', data: coopPieData, colors: PIE_STATUS_COLORS },
                { title: 'Persentase Event Dievaluasi', subtitle: 'Cakupan data_dampak', data: evalPieData, colors: PIE_EVAL_COLORS },
              ].map((pie) => (
                <div key={pie.title} className="min-w-0 rounded-[24px] border border-[#E1E7DF] bg-white p-5 shadow-xs">
                  <p className="text-[11px] font-bold tracking-widest text-[#8B672D] uppercase">Donut Chart</p>
                  <h3 className="mt-0.5 font-editorial text-xl font-bold text-[#16261F]">{pie.title}</h3>
                  <p className="text-xs text-[#5A6860]">{pie.subtitle}</p>
                  {pie.data.length === 0 ? (
                    <div className="mt-4">
                      <EmptyState title="Belum ada data" description="Tidak ada data untuk filter ini." />
                    </div>
                  ) : (
                    <div className="mt-3 h-56 w-full">
                      <ResponsiveContainer width="100%" height="100%">
                        <PieChart>
                          <Pie
                            data={pie.data}
                            dataKey="value"
                            nameKey="name"
                            cx="50%"
                            cy="48%"
                            innerRadius={44}
                            outerRadius={72}
                            paddingAngle={3}
                          >
                            {pie.data.map((entry, idx) => (
                              <Cell key={entry.name} fill={pie.colors[idx % pie.colors.length]} />
                            ))}
                          </Pie>
                          <Legend wrapperStyle={{ fontSize: '11px' }} />
                          <RechartsTooltip
                            formatter={(val: number, name: string) => [`${formatAngka(val)}`, name]}
                          />
                        </PieChart>
                      </ResponsiveContainer>
                    </div>
                  )}
                </div>
              ))}
            </section>

            {/* D. RANKING TABLES */}
            <div className="grid gap-6 xl:grid-cols-2">
              <section className="min-w-0 rounded-[24px] border border-[#E1E7DF] bg-white p-5 shadow-xs sm:p-6">
                <div className="flex items-center justify-between gap-2 border-b border-[#E1E7DF] pb-3">
                  <div>
                    <p className="text-xs font-bold tracking-widest text-[#8B672D] uppercase">Peringkat Penyelenggara</p>
                    <h3 className="font-editorial text-2xl font-bold text-[#16261F]">Top Penyelenggara (Tiket Dipesan)</h3>
                  </div>
                  <Link to="/kepala-dinas/peringkat" className="text-xs font-semibold text-[#2D5241] hover:underline">
                    Lihat Lengkap
                  </Link>
                </div>
                {ranking.length === 0 ? (
                  <div className="mt-4">
                    <EmptyState title="Belum ada peringkat" description="Belum ada transaksi tiket yang dapat diperingkatkan." />
                  </div>
                ) : (
                  <div className="mt-4 overflow-x-auto">
                    <table className="min-w-full text-xs">
                      <thead className="bg-[#F1F5EF] text-left text-[#1F3A2E]">
                        <tr>
                          <th className="px-3 py-2">#</th>
                          <th className="px-3 py-2">Penyelenggara</th>
                          <th className="px-3 py-2 text-right">Event</th>
                          <th className="px-3 py-2 text-right">Tiket</th>
                          <th className="px-3 py-2 text-right">Nilai Bruto</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#E1E7DF]">
                        {ranking.map((r, i) => (
                          <tr key={r.id_pengguna}>
                            <td className="px-3 py-2.5 font-bold text-[#8B672D]">{i + 1}</td>
                            <td className="px-3 py-2.5 font-semibold text-[#16261F]">{r.penyelenggara}</td>
                            <td className="px-3 py-2.5 text-right">{formatAngka(r.jumlah_event)}</td>
                            <td className="px-3 py-2.5 text-right font-bold">{formatAngka(r.tiket_terjual)}</td>
                            <td className="px-3 py-2.5 text-right">{formatRupiahAngka(r.nilai_pesanan)}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </section>

              <section className="min-w-0 rounded-[24px] border border-[#E1E7DF] bg-white p-5 shadow-xs sm:p-6">
                <div className="flex items-center justify-between gap-2 border-b border-[#E1E7DF] pb-3">
                  <div>
                    <p className="text-xs font-bold tracking-widest text-[#8B672D] uppercase">Sorotan Dampak &amp; Laris</p>
                    <h3 className="font-editorial text-2xl font-bold text-[#16261F]">
                      Lama Tinggal di Atas Rata-rata &amp; Event Laris
                    </h3>
                  </div>
                  <Link to="/kepala-dinas/dampak" className="text-xs font-semibold text-[#2D5241] hover:underline">
                    Analisis Dampak
                  </Link>
                </div>

                <div className="mt-4 space-y-4">
                  <div>
                    <p className="mb-2 text-xs font-bold text-[#1F3A2E]">Event Lama Tinggal di Atas Rata-rata (Q6)</p>
                    {aboveAvgStay.length === 0 ? (
                      <p className="text-xs text-[#5A6860]">Belum ada event di atas rata-rata pada filter ini.</p>
                    ) : (
                      <ul className="space-y-1.5 text-xs">
                        {aboveAvgStay.map((ev) => (
                          <li
                            key={ev.id_event}
                            className="flex items-center justify-between rounded-xl border border-[#E1E7DF] bg-[#FAF7F2]/70 px-3 py-2"
                          >
                            <span className="font-semibold text-[#16261F]">{ev.nama_event}</span>
                            <StatusBadge tone="success">{formatDesimal(Number(ev.rata_lama_tinggal))} hari</StatusBadge>
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>

                  <div>
                    <p className="mb-2 text-xs font-bold text-[#1F3A2E]">Event dengan Tiket Terbanyak (Q5)</p>
                    {topEvents.length === 0 ? (
                      <p className="text-xs text-[#5A6860]">Belum ada pemesanan tiket pada filter ini.</p>
                    ) : (
                      <ul className="space-y-1.5 text-xs">
                        {topEvents.slice(0, 5).map((ev) => (
                          <li
                            key={ev.id_event}
                            className="flex items-center justify-between rounded-xl border border-[#E1E7DF] bg-white px-3 py-2"
                          >
                            <span className="font-semibold text-[#16261F]">{ev.nama_event}</span>
                            <span className="font-bold text-[#2D5241]">{formatAngka(ev.tiket_terjual)} tiket</span>
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>
                </div>
              </section>
            </div>

            {/* Metodologi & Transparansi KPI (Bagian 11) */}
            <section className="rounded-[20px] border border-[#EAE0D3] bg-[#FAF7F2] p-5 text-xs leading-relaxed text-[#5A6860]">
              <div className="flex items-start gap-2.5">
                <Info className="mt-0.5 h-4 w-4 shrink-0 text-[#8B672D]" aria-hidden="true" />
                <div className="space-y-1.5">
                  <p className="font-bold text-[#16261F]">Catatan Metodologi &amp; Integritas Perhitungan KPI</p>
                  <ul className="list-disc space-y-1 pl-4">
                    <li>
                      <strong>Anti Double-Counting Pengunjung:</strong> Apabila satu event memiliki beberapa baris
                      pencatatan berkala di <code className="font-mono-code">data_dampak</code> (misalnya pencatatan
                      tengah acara dan pasca acara), KPI <em>Total Pengunjung</em> mengambil snapshot pencatatan{' '}
                      <strong>terbaru per event</strong> ({formatAngka(totalPengunjungUtama)} orang), terpisah dari
                      akumulasi mentah semua baris ({formatAngka(summary.dampak_pariwisata.total_pengunjung_tercatat)}{' '}
                      orang).
                    </li>
                    <li>
                      <strong>Pemisahan Pengunjung vs Tiket:</strong> Jumlah pemesanan tiket ({formatAngka(summary.pemesanan_tiket.total_tiket_dipesan)} tiket) tidak pernah dianggap sebagai jumlah pengunjung aktual, dan nilai pemesanan tiket ({formatRupiahAngka(summary.pemesanan_tiket.nilai_pesanan_bruto)}) adalah nilai transaksi bruto sebelum verifikasi pembayaran.
                    </li>
                    <li>
                      <strong>Data Kosong Tidak Dihitung Nol:</strong> Kolom opsional seperti{' '}
                      <code className="font-mono-code">persepsi_warga_persen</code> yang bernilai{' '}
                      <code className="font-mono-code">NULL</code> diabaikan oleh <code className="font-mono-code">AVG()</code>{' '}
                      dan tidak dianggap 0%.
                    </li>
                    <li>
                      <strong>Definisi Pengeluaran Wisatawan:</strong> Skema database menyimpan kolom{' '}
                      <code className="font-mono-code">pengeluaran_rata_rata</code> dalam Rupiah tanpa membedakan
                      secara eksplisit satuan <em>per hari</em> vs <em>per kunjungan</em>. Indikator ditampilkan dalam
                      nilai aslinya tanpa dikalikan lama tinggal.
                    </li>
                  </ul>
                </div>
              </div>
            </section>
          </>
        ) : null}
      </div>
    </DashboardLayout>
  );
}
