import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  CalendarDays,
  CheckCircle2,
  ClipboardCheck,
  Clock3,
  FileCheck2,
  Handshake,
  XCircle,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip as RechartsTooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { DashboardLayout } from '../../components/layout/DashboardLayout';
import { Button } from '../../components/ui/Button';
import { EmptyState, ErrorState, Skeleton } from '../../components/ui/FeedbackStates';
import { StatCard } from '../../components/ui/StatCard';
import { ApprovalBadge, StatusBadge } from '../../components/ui/StatusBadge';
import { useAuth } from '../../context/AuthContext';
import { ApiError } from '../../lib/apiClient';
import { approvalService } from '../../services/approvalService';
import { dashboardService } from '../../services/dashboardService';
import { impactService } from '../../services/impactService';
import type { EventWithoutImpactItem, ExecutiveSummary, IzinItem, KerjaSamaItem } from '../../types/api';
import { formatAngka, formatTanggal } from '../../utils/format';

interface RecentSubmission {
  key: string;
  jenis: 'izin' | 'kerja_sama';
  id: number;
  nama_event: string;
  penyelenggara: string;
  status: 'diajukan' | 'disetujui' | 'ditolak';
  tanggal_pengajuan: string;
  detail: string;
  linkTo: string;
}

export function StaffDashboardPage() {
  const { user } = useAuth();
  const [summary, setSummary] = useState<ExecutiveSummary | null>(null);
  const [recentPermits, setRecentPermits] = useState<IzinItem[]>([]);
  const [recentCoops, setRecentCoops] = useState<KerjaSamaItem[]>([]);
  const [unevaluated, setUnevaluated] = useState<EventWithoutImpactItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [isNetworkErr, setIsNetworkErr] = useState(false);

  const loadData = useCallback(async () => {
    setLoading(true);
    setErrorMsg(null);
    setIsNetworkErr(false);
    try {
      const [sumRes, izinRes, ksRes, noImpactRes] = await Promise.all([
        dashboardService.getExecutiveSummary(),
        approvalService.listPermits({ limit: 8 }),
        approvalService.listCooperations({ limit: 8 }),
        impactService.listEventsWithoutData(),
      ]);
      setSummary(sumRes.data);
      setRecentPermits(izinRes.data);
      setRecentCoops(ksRes.data);
      setUnevaluated(noImpactRes.data);
    } catch (err) {
      if (err instanceof ApiError) {
        setErrorMsg(err.message);
        setIsNetworkErr(err.isNetworkError);
      } else {
        setErrorMsg('Gagal memuat data dashboard Staf Dinas Pariwisata.');
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const submissionsFeed = useMemo<RecentSubmission[]>(() => {
    const izinList: RecentSubmission[] = recentPermits.map((p) => ({
      key: `izin-${p.id_izin}`,
      jenis: 'izin',
      id: p.id_izin,
      nama_event: p.nama_event,
      penyelenggara: p.penyelenggara ?? 'Penyelenggara',
      status: p.status,
      tanggal_pengajuan: p.tanggal_pengajuan,
      detail: p.catatan ? `Catatan: ${p.catatan}` : 'Pengajuan izin pelaksanaan event',
      linkTo: '/staf/izin',
    }));

    const ksList: RecentSubmission[] = recentCoops.map((k) => ({
      key: `ks-${k.id_kerja_sama}`,
      jenis: 'kerja_sama',
      id: k.id_kerja_sama,
      nama_event: k.nama_event,
      penyelenggara: k.penyelenggara ?? 'Penyelenggara',
      status: k.status,
      tanggal_pengajuan: k.tanggal_pengajuan,
      detail: `Pengajuan kuota ${formatAngka(k.jumlah_tiket_diajukan)} tiket`,
      linkTo: '/staf/kerja-sama',
    }));

    return [...izinList, ...ksList]
      .sort((a, b) => b.tanggal_pengajuan.localeCompare(a.tanggal_pengajuan) || b.id - a.id)
      .slice(0, 6);
  }, [recentPermits, recentCoops]);

  const chartData = useMemo(() => {
    if (!summary) return [];
    return [
      {
        status: 'Menunggu (Diajukan)',
        izin: summary.perizinan.diajukan,
        kerjaSama: summary.kerja_sama.diajukan,
      },
      {
        status: 'Disetujui',
        izin: summary.perizinan.disetujui,
        kerjaSama: summary.kerja_sama.disetujui,
      },
      {
        status: 'Ditolak',
        izin: summary.perizinan.ditolak,
        kerjaSama: summary.kerja_sama.ditolak,
      },
    ];
  }, [summary]);

  const totalIzin =
    summary?.perizinan.total ??
    (summary ? summary.perizinan.diajukan + summary.perizinan.disetujui + summary.perizinan.ditolak : 0);
  const totalKerjaSama =
    summary?.kerja_sama.total ??
    (summary ? summary.kerja_sama.diajukan + summary.kerja_sama.disetujui + summary.kerja_sama.ditolak : 0);
  const sudahDievaluasi = summary?.event.sudah_dievaluasi ?? summary?.dampak_pariwisata.total_event_terevaluasi ?? 0;

  return (
    <DashboardLayout
      customTitle="Dashboard Staf Dinas Pariwisata"
      customSubtitle="Kelola antrean verifikasi perizinan event, kerja sama penjualan tiket, monitoring pelaksanaan, serta pencatatan data dampak pariwisata."
      breadcrumbs={[{ label: 'Beranda', to: '/' }, { label: 'Dashboard Staf Dinas' }]}
    >
      <div className="space-y-6">
        {/* Welcome & Quick Actions */}
        <section className="rounded-[24px] border border-[#E1E7DF] bg-white p-6 shadow-xs sm:p-7">
          <div className="flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <p className="text-xs font-bold tracking-widest text-[#8B672D] uppercase">Panel Operasional Dinas</p>
              <h2 className="mt-1 font-editorial text-2xl font-bold text-[#16261F] sm:text-3xl">
                Selamat bertugas, {user?.nama ?? 'Staf Dinas'}
              </h2>
              <p className="mt-1 text-sm text-[#5A6860]">
                {user?.email} · Seluruh angka statistik dihitung langsung dari total data database aktual.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2.5">
              <Link to="/staf/izin">
                <Button variant="primary" size="md">
                  <FileCheck2 className="h-4 w-4" aria-hidden="true" />
                  Verifikasi Izin
                </Button>
              </Link>
              <Link to="/staf/dampak?action=new">
                <Button variant="accent" size="md">
                  <ClipboardCheck className="h-4 w-4" aria-hidden="true" />
                  Input Data Dampak
                </Button>
              </Link>
            </div>
          </div>
        </section>

        {loading ? (
          <div className="space-y-6">
            <div className="grid gap-4 sm:grid-cols-2">
              {Array.from({ length: 4 }).map((_, i) => (
                <div key={i} className="rounded-[28px] border border-[#E1E7DF] bg-white p-6">
                  <Skeleton className="h-4 w-36" />
                  <Skeleton className="mt-4 h-10 w-24" />
                  <Skeleton className="mt-4 h-3 w-48" />
                </div>
              ))}
            </div>
            <Skeleton className="h-72 w-full rounded-[24px]" />
          </div>
        ) : errorMsg ? (
          <ErrorState message={errorMsg} isNetwork={isNetworkErr} onRetry={loadData} />
        ) : summary ? (
          <>
            {/* KPI Utama (4 kartu) */}
            <section aria-label="Ringkasan Operasional Staf Dinas" className="grid gap-4 sm:grid-cols-2">
              <StatCard
                label="Total Event Terdaftar"
                value={formatAngka(summary.event.total_event)}
                unit="event"
                subtitle={`${formatAngka(summary.event.berizin_disetujui)} berizin disetujui · ${formatAngka(summary.event.sedang_berlangsung)} berlangsung · ${formatAngka(summary.event.sudah_selesai)} selesai`}
                variant="highlight"
                badge={<CalendarDays className="h-5 w-5 text-[#C49A5A]" aria-hidden="true" />}
              />
              <StatCard
                label="Total Pengajuan Izin"
                value={formatAngka(totalIzin)}
                unit="pengajuan"
                subtitle={`${formatAngka(summary.perizinan.diajukan)} menunggu · ${formatAngka(summary.perizinan.disetujui)} disetujui · ${formatAngka(summary.perizinan.ditolak)} ditolak`}
                badge={<FileCheck2 className="h-5 w-5 text-[#8B672D]" aria-hidden="true" />}
              />
              <StatCard
                label="Pengajuan Kerja Sama Tiket"
                value={formatAngka(totalKerjaSama)}
                unit="pengajuan"
                subtitle={`${formatAngka(summary.kerja_sama.diajukan)} menunggu · ${formatAngka(summary.kerja_sama.disetujui)} disetujui · ${formatAngka(summary.kerja_sama.ditolak)} ditolak`}
                badge={<Handshake className="h-5 w-5 text-[#2D5241]" aria-hidden="true" />}
              />
              <StatCard
                label="Cakupan Evaluasi Dampak"
                value={`${formatAngka(sudahDievaluasi)} / ${formatAngka(summary.event.total_event)}`}
                unit="event"
                subtitle={`${formatAngka(summary.event.belum_dievaluasi)} event belum dievaluasi · ${formatAngka(summary.dampak_pariwisata.jumlah_laporan_dampak)} laporan dampak tercatat`}
                badge={<ClipboardCheck className="h-5 w-5 text-[#8B672D]" aria-hidden="true" />}
              />
            </section>

            {/* Strip Status Rinci */}
            <section
              aria-label="Rincian Status Pengajuan dan Evaluasi"
              className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5"
            >
              <Link
                to="/staf/izin?status=diajukan"
                className="rounded-2xl border border-[#EAD4A5] bg-[#FDF6E9] p-4 transition-colors hover:bg-[#F9EED7]"
              >
                <p className="flex items-center gap-1 text-[11px] font-bold tracking-wide text-[#705218] uppercase">
                  <Clock3 className="h-3.5 w-3.5" aria-hidden="true" />
                  Izin Menunggu
                </p>
                <p className="mt-1.5 text-2xl font-bold text-[#705218]">{formatAngka(summary.perizinan.diajukan)}</p>
              </Link>
              <Link
                to="/staf/izin?status=disetujui"
                className="rounded-2xl border border-[#C9DEC5] bg-[#F2F6F1] p-4 transition-colors hover:bg-[#E7F0E5]"
              >
                <p className="flex items-center gap-1 text-[11px] font-bold tracking-wide text-[#23563B] uppercase">
                  <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                  Izin Disetujui
                </p>
                <p className="mt-1.5 text-2xl font-bold text-[#23563B]">{formatAngka(summary.perizinan.disetujui)}</p>
              </Link>
              <Link
                to="/staf/izin?status=ditolak"
                className="rounded-2xl border border-[#F3C6C1] bg-[#FEF2F2] p-4 transition-colors hover:bg-[#FCE3E3]"
              >
                <p className="flex items-center gap-1 text-[11px] font-bold tracking-wide text-[#8C392F] uppercase">
                  <XCircle className="h-3.5 w-3.5" aria-hidden="true" />
                  Izin Ditolak
                </p>
                <p className="mt-1.5 text-2xl font-bold text-[#8C392F]">{formatAngka(summary.perizinan.ditolak)}</p>
              </Link>
              <Link
                to="/staf/dampak"
                className="rounded-2xl border border-[#E1E7DF] bg-white p-4 transition-colors hover:bg-[#FAF7F2]"
              >
                <p className="text-[11px] font-bold tracking-wide text-[#2D5241] uppercase">Sudah Dievaluasi</p>
                <p className="mt-1.5 text-2xl font-bold text-[#16261F]">{formatAngka(sudahDievaluasi)}</p>
              </Link>
              <Link
                to="/staf/belum-dievaluasi"
                className="rounded-2xl border border-[#EAD4A5] bg-white p-4 transition-colors hover:bg-[#FAF7F2]"
              >
                <p className="flex items-center gap-1 text-[11px] font-bold tracking-wide text-[#8B672D] uppercase">
                  <AlertTriangle className="h-3.5 w-3.5" aria-hidden="true" />
                  Belum Dievaluasi
                </p>
                <p className="mt-1.5 text-2xl font-bold text-[#16261F]">{formatAngka(summary.event.belum_dievaluasi)}</p>
              </Link>
            </section>

            {/* Grafik Statistik Pengajuan */}
            <section className="rounded-[24px] border border-[#E1E7DF] bg-white p-6 shadow-xs">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <p className="text-xs font-bold tracking-widest text-[#8B672D] uppercase">Statistik Verifikasi</p>
                  <h3 className="mt-1 font-editorial text-2xl font-bold text-[#16261F]">
                    Distribusi Status Pengajuan Izin &amp; Kerja Sama Tiket
                  </h3>
                  <p className="mt-1 text-xs text-[#5A6860]">
                    Satuan: jumlah pengajuan tercatat pada seluruh tabel <code className="font-mono-code">izin_event</code>{' '}
                    dan <code className="font-mono-code">kerja_sama_tiket</code>.
                  </p>
                </div>
                <Link to="/staf/laporan">
                  <Button variant="outline" size="sm">
                    Lihat Laporan Lengkap
                    <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </Button>
                </Link>
              </div>

              {totalIzin === 0 && totalKerjaSama === 0 ? (
                <div className="mt-5">
                  <EmptyState
                    title="Belum ada pengajuan tercatat"
                    description="Grafik statistik pengajuan akan muncul setelah penyelenggara mengirimkan permohonan izin atau kerja sama."
                  />
                </div>
              ) : (
                <div className="mt-6 h-72 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={chartData} margin={{ top: 8, right: 16, left: 0, bottom: 8 }}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#E1E7DF" vertical={false} />
                      <XAxis dataKey="status" tick={{ fontSize: 12, fill: '#5A6860' }} axisLine={{ stroke: '#E1E7DF' }} tickLine={false} />
                      <YAxis allowDecimals={false} tick={{ fontSize: 12, fill: '#5A6860' }} axisLine={false} tickLine={false} />
                      <Legend wrapperStyle={{ fontSize: '12px' }} />
                      <RechartsTooltip
                        cursor={{ fill: '#FAF7F2' }}
                        content={({ active, payload, label }) => {
                          if (!active || !payload || payload.length === 0) return null;
                          return (
                            <div className="rounded-xl border border-[#E1E7DF] bg-white px-3.5 py-2.5 text-xs shadow-md">
                              <p className="font-bold text-[#16261F]">{label}</p>
                              {payload.map((entry) => (
                                <p key={entry.dataKey} className="mt-1 text-[#5A6860]">
                                  {entry.name}: <strong className="text-[#16261F]">{formatAngka(Number(entry.value ?? 0))} pengajuan</strong>
                                </p>
                              ))}
                            </div>
                          );
                        }}
                      />
                      <Bar dataKey="izin" name="Izin Event" fill="#1F3A2E" radius={[8, 8, 0, 0]} maxBarSize={48} />
                      <Bar dataKey="kerjaSama" name="Kerja Sama Tiket" fill="#C49A5A" radius={[8, 8, 0, 0]} maxBarSize={48} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              )}
            </section>

            {/* Daftar Pengajuan Terbaru & Event Membutuhkan Tindakan */}
            <div className="grid gap-6 xl:grid-cols-12">
              <section className="min-w-0 rounded-[24px] border border-[#E1E7DF] bg-white p-5 shadow-xs sm:p-6 xl:col-span-7">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E1E7DF] pb-4">
                  <div>
                    <p className="text-xs font-bold tracking-widest text-[#8B672D] uppercase">Antrean &amp; Riwayat</p>
                    <h3 className="font-editorial text-2xl font-bold text-[#16261F]">Daftar Pengajuan Terbaru</h3>
                  </div>
                  <Link to="/staf/izin" className="inline-flex items-center gap-1 text-xs font-semibold text-[#2D5241] hover:underline">
                    Semua Pengajuan
                    <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </Link>
                </div>

                {submissionsFeed.length === 0 ? (
                  <div className="mt-4">
                    <EmptyState
                      title="Belum ada pengajuan terbaru"
                      description="Seluruh pengajuan izin dan kerja sama tiket yang masuk akan tampil di sini."
                    />
                  </div>
                ) : (
                  <ul className="mt-4 divide-y divide-[#E1E7DF]">
                    {submissionsFeed.map((sub) => (
                      <li key={sub.key} className="flex flex-col gap-3 py-3.5 first:pt-1 last:pb-1 sm:flex-row sm:items-center sm:justify-between">
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-2">
                            <StatusBadge tone={sub.jenis === 'izin' ? 'gold' : 'neutral'}>
                              {sub.jenis === 'izin' ? 'Izin Event' : 'Kerja Sama'}
                            </StatusBadge>
                            <ApprovalBadge status={sub.status} />
                          </div>
                          <p className="mt-1.5 truncate text-sm font-bold text-[#16261F]">{sub.nama_event}</p>
                          <p className="text-xs text-[#5A6860]">
                            {sub.penyelenggara} · Diajukan {formatTanggal(sub.tanggal_pengajuan)} · {sub.detail}
                          </p>
                        </div>
                        <Link to={sub.linkTo} className="shrink-0">
                          <Button variant={sub.status === 'diajukan' ? 'primary' : 'outline'} size="sm">
                            {sub.status === 'diajukan' ? 'Verifikasi' : 'Lihat'}
                          </Button>
                        </Link>
                      </li>
                    ))}
                  </ul>
                )}
              </section>

              <section className="min-w-0 rounded-[24px] border border-[#E1E7DF] bg-white p-5 shadow-xs sm:p-6 xl:col-span-5">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E1E7DF] pb-4">
                  <div>
                    <p className="text-xs font-bold tracking-widest text-[#8B672D] uppercase">Prioritas Tindakan</p>
                    <h3 className="font-editorial text-2xl font-bold text-[#16261F]">Event Membutuhkan Evaluasi</h3>
                  </div>
                  <Link
                    to="/staf/belum-dievaluasi"
                    className="inline-flex items-center gap-1 text-xs font-semibold text-[#2D5241] hover:underline"
                  >
                    Lihat Semua
                    <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </Link>
                </div>

                {unevaluated.length === 0 ? (
                  <div className="mt-4">
                    <EmptyState
                      title="Semua event sudah memiliki data dampak"
                      description="Tidak ada event yang menunggu evaluasi dampak pariwisata saat ini."
                    />
                  </div>
                ) : (
                  <ul className="mt-4 space-y-3">
                    {unevaluated.slice(0, 5).map((ev) => (
                      <li
                        key={ev.id_event}
                        className="rounded-2xl border border-[#E1E7DF] bg-[#FAF7F2]/70 p-4 transition-colors hover:bg-[#FAF7F2]"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <p className="text-sm font-bold text-[#16261F]">{ev.nama_event}</p>
                          <StatusBadge tone={ev.sudah_selesai ? 'danger' : ev.sedang_berlangsung ? 'success' : 'warning'}>
                            {ev.sudah_selesai ? 'Prioritas: Selesai' : ev.sedang_berlangsung ? 'Berlangsung' : 'Akan Datang'}
                          </StatusBadge>
                        </div>
                        <p className="mt-1 text-xs text-[#5A6860]">
                          {ev.penyelenggara ?? 'Penyelenggara'} · {ev.lokasi ?? 'Yogyakarta'}
                          {ev.tanggal_selesai ? ` · Selesai ${formatTanggal(ev.tanggal_selesai)}` : ''}
                        </p>
                        <div className="mt-3 flex justify-end">
                          <Link to={`/staf/dampak?id_event=${ev.id_event}&action=new`}>
                            <Button variant="outline" size="sm">
                              Input Data Dampak
                            </Button>
                          </Link>
                        </div>
                      </li>
                    ))}
                  </ul>
                )}
              </section>
            </div>
          </>
        ) : null}
      </div>
    </DashboardLayout>
  );
}
