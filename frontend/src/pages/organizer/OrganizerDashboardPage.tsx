import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ArrowRight,
  CalendarDays,
  CheckCircle2,
  Clock3,
  FileCheck2,
  Handshake,
  Info,
  Plus,
  Ticket,
  Users,
  XCircle,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip as RechartsTooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { DashboardLayout } from '../../components/layout/DashboardLayout';
import { Button } from '../../components/ui/Button';
import { EmptyState, ErrorState, Skeleton } from '../../components/ui/FeedbackStates';
import { StatCard } from '../../components/ui/StatCard';
import { ApprovalBadge, LifecycleBadge, StatusBadge } from '../../components/ui/StatusBadge';
import { useAuth } from '../../context/AuthContext';
import { ApiError } from '../../lib/apiClient';
import { approvalService } from '../../services/approvalService';
import { eventService } from '../../services/eventService';
import type { IzinItem, KerjaSamaItem, OrganizerSummary } from '../../types/api';
import {
  formatAngka,
  formatRentangTanggal,
  formatRupiah,
  formatRupiahAngka,
  formatTanggal,
} from '../../utils/format';

interface SubmissionActivity {
  key: string;
  jenis: 'izin' | 'kerja_sama';
  id: number;
  id_event: number;
  nama_event: string;
  status: 'diajukan' | 'disetujui' | 'ditolak';
  tanggal_pengajuan: string;
  tanggal_diproses: string | null;
  diproses_oleh: string | null;
  detail: string;
}

export function OrganizerDashboardPage() {
  const { user } = useAuth();
  const [summary, setSummary] = useState<OrganizerSummary | null>(null);
  const [permits, setPermits] = useState<IzinItem[]>([]);
  const [cooperations, setCooperations] = useState<KerjaSamaItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [isNetworkErr, setIsNetworkErr] = useState(false);

  const loadDashboard = useCallback(async () => {
    setLoading(true);
    setErrorMsg(null);
    setIsNetworkErr(false);
    try {
      const [sumRes, izinRes, ksRes] = await Promise.all([
        eventService.getOrganizerSummary(),
        approvalService.listPermits({ limit: 8 }),
        approvalService.listCooperations({ limit: 8 }),
      ]);
      setSummary(sumRes.data);
      setPermits(izinRes.data);
      setCooperations(ksRes.data);
    } catch (err) {
      if (err instanceof ApiError) {
        setErrorMsg(err.message);
        setIsNetworkErr(err.isNetworkError);
      } else {
        setErrorMsg('Gagal memuat data dashboard penyelenggara.');
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadDashboard();
  }, [loadDashboard]);

  const activities = useMemo<SubmissionActivity[]>(() => {
    const izinAct: SubmissionActivity[] = permits.map((p) => ({
      key: `izin-${p.id_izin}`,
      jenis: 'izin',
      id: p.id_izin,
      id_event: p.id_event,
      nama_event: p.nama_event,
      status: p.status,
      tanggal_pengajuan: p.tanggal_pengajuan,
      tanggal_diproses: p.tanggal_diproses,
      diproses_oleh: p.diproses_oleh,
      detail: p.catatan ? `Catatan: ${p.catatan}` : 'Pengajuan izin pelaksanaan event',
    }));

    const ksAct: SubmissionActivity[] = cooperations.map((k) => ({
      key: `ks-${k.id_kerja_sama}`,
      jenis: 'kerja_sama',
      id: k.id_kerja_sama,
      id_event: k.id_event,
      nama_event: k.nama_event,
      status: k.status,
      tanggal_pengajuan: k.tanggal_pengajuan,
      tanggal_diproses: k.tanggal_diproses,
      diproses_oleh: k.diproses_oleh,
      detail: `Kuota diajukan: ${formatAngka(k.jumlah_tiket_diajukan)} tiket${k.keterangan ? ` · ${k.keterangan}` : ''}`,
    }));

    return [...izinAct, ...ksAct]
      .sort((a, b) => b.tanggal_pengajuan.localeCompare(a.tanggal_pengajuan) || b.id - a.id)
      .slice(0, 6);
  }, [permits, cooperations]);

  const chartData = useMemo(() => {
    if (!summary) return [];
    return summary.per_event.slice(0, 8).map((ev) => ({
      name: ev.nama_event.length > 22 ? `${ev.nama_event.slice(0, 20)}…` : ev.nama_event,
      fullName: ev.nama_event,
      tiketDipesan: ev.tiket_terjual,
      kuota: ev.kuota_tiket ?? 0,
      nilaiPesanan: ev.nilai_pesanan,
    }));
  }, [summary]);

  const ring = summary?.ringkasan;
  const totalPengajuanIzin = ring?.total_pengajuan_izin ?? permits.length;
  const izinDisetujui = ring?.izin_disetujui ?? ring?.event_disetujui ?? 0;
  const izinDiajukan = ring?.izin_diajukan ?? ring?.event_diajukan ?? 0;
  const izinDitolak = ring?.izin_ditolak ?? ring?.event_ditolak ?? 0;

  return (
    <DashboardLayout
      customTitle="Dashboard Penyelenggara"
      customSubtitle="Pantau performa event milik Anda, progres verifikasi izin, kerja sama tiket, dan aktivitas pemesanan secara real-time."
      breadcrumbs={[{ label: 'Beranda', to: '/' }, { label: 'Dashboard Penyelenggara' }]}
    >
      <div className="space-y-6">
        {/* Welcome & Quick Action Banner */}
        <section className="rounded-[24px] border border-[#E1E7DF] bg-white p-6 shadow-xs sm:p-7">
          <div className="flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <p className="text-xs font-bold tracking-widest text-[#8B672D] uppercase">Selamat Datang Kembali</p>
              <h2 className="mt-1 font-editorial text-2xl font-bold text-[#16261F] sm:text-3xl">
                Halo, {user?.nama ?? 'Penyelenggara'}
              </h2>
              <p className="mt-1.5 text-sm text-[#5A6860]">
                Kelola seluruh event Anda — termasuk event draft, menunggu verifikasi, hingga yang sudah dipublikasikan.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2.5">
              <Link to="/penyelenggara/event/baru">
                <Button variant="primary" size="md">
                  <Plus className="h-4 w-4" aria-hidden="true" />
                  Tambah Event
                </Button>
              </Link>
              <Link to="/penyelenggara/izin">
                <Button variant="outline" size="md">
                  <FileCheck2 className="h-4 w-4" aria-hidden="true" />
                  Ajukan Izin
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
                  <Skeleton className="h-4 w-32" />
                  <Skeleton className="mt-4 h-10 w-24" />
                  <Skeleton className="mt-4 h-3 w-48" />
                </div>
              ))}
            </div>
            <div className="rounded-[24px] border border-[#E1E7DF] bg-white p-6">
              <Skeleton className="h-6 w-56" />
              <Skeleton className="mt-4 h-60 w-full rounded-xl" />
            </div>
          </div>
        ) : errorMsg ? (
          <ErrorState message={errorMsg} isNetwork={isNetworkErr} onRetry={loadDashboard} />
        ) : summary && ring ? (
          <>
            {/* KPI Utama (4 kartu) */}
            <section aria-label="Ringkasan Statistik Penyelenggara" className="grid gap-4 sm:grid-cols-2">
              <StatCard
                label="Total Event Milik Anda"
                value={formatAngka(ring.total_event)}
                unit="event"
                subtitle={`${formatAngka(ring.event_mendatang ?? 0)} mendatang · ${formatAngka(ring.event_berlangsung ?? 0)} berlangsung · ${formatAngka(ring.event_selesai ?? 0)} selesai`}
                variant="highlight"
                badge={<CalendarDays className="h-5 w-5 text-[#C49A5A]" aria-hidden="true" />}
              />
              <StatCard
                label="Total Pengajuan Izin"
                value={formatAngka(totalPengajuanIzin)}
                unit="pengajuan"
                subtitle={`${formatAngka(izinDisetujui)} disetujui · ${formatAngka(izinDiajukan)} menunggu · ${formatAngka(izinDitolak)} ditolak`}
                badge={<FileCheck2 className="h-5 w-5 text-[#8B672D]" aria-hidden="true" />}
              />
              <StatCard
                label="Total Tiket Dipesan"
                value={formatAngka(ring.total_tiket_terjual)}
                unit="tiket"
                subtitle={`Tercatat dari ${formatAngka(ring.total_pesanan)} transaksi pemesanan pada event milik Anda`}
                badge={<Ticket className="h-5 w-5 text-[#2D5241]" aria-hidden="true" />}
              />
              <StatCard
                label="Nilai Pemesanan Tiket (Bruto)"
                value={formatRupiahAngka(ring.nilai_pesanan_total)}
                subtitle="Akumulasi harga × jumlah tiket dipesan (bukan pendapatan terverifikasi pembayaran)"
                badge={<Users className="h-5 w-5 text-[#8B672D]" aria-hidden="true" />}
              />
            </section>

            {/* Rincian Status Event & Perizinan */}
            <section
              aria-label="Rincian Status Event dan Izin"
              className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6"
            >
              <div className="rounded-2xl border border-[#E1E7DF] bg-white p-4">
                <p className="text-[11px] font-bold tracking-wide text-[#5A6860] uppercase">Event Mendatang</p>
                <p className="mt-1.5 text-2xl font-bold text-[#16261F]">{formatAngka(ring.event_mendatang ?? 0)}</p>
              </div>
              <div className="rounded-2xl border border-[#E1E7DF] bg-white p-4">
                <p className="text-[11px] font-bold tracking-wide text-[#5A6860] uppercase">Event Selesai</p>
                <p className="mt-1.5 text-2xl font-bold text-[#16261F]">{formatAngka(ring.event_selesai ?? 0)}</p>
              </div>
              <div className="rounded-2xl border border-[#C9DEC5] bg-[#F2F6F1] p-4">
                <p className="flex items-center gap-1 text-[11px] font-bold tracking-wide text-[#23563B] uppercase">
                  <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                  Izin Disetujui
                </p>
                <p className="mt-1.5 text-2xl font-bold text-[#23563B]">{formatAngka(izinDisetujui)}</p>
              </div>
              <div className="rounded-2xl border border-[#EAD4A5] bg-[#FDF6E9] p-4">
                <p className="flex items-center gap-1 text-[11px] font-bold tracking-wide text-[#705218] uppercase">
                  <Clock3 className="h-3.5 w-3.5" aria-hidden="true" />
                  Menunggu
                </p>
                <p className="mt-1.5 text-2xl font-bold text-[#705218]">{formatAngka(izinDiajukan)}</p>
              </div>
              <div className="rounded-2xl border border-[#F3C6C1] bg-[#FEF2F2] p-4">
                <p className="flex items-center gap-1 text-[11px] font-bold tracking-wide text-[#8C392F] uppercase">
                  <XCircle className="h-3.5 w-3.5" aria-hidden="true" />
                  Izin Ditolak
                </p>
                <p className="mt-1.5 text-2xl font-bold text-[#8C392F]">{formatAngka(izinDitolak)}</p>
              </div>
              <div className="rounded-2xl border border-[#E1E7DF] bg-[#F3F5F8] p-4">
                <p className="text-[11px] font-bold tracking-wide text-[#585E69] uppercase">Event Draft</p>
                <p className="mt-1.5 text-2xl font-bold text-[#16261F]">{formatAngka(ring.event_draft)}</p>
              </div>
            </section>

            {/* Grafik Statistik Pemesanan per Event */}
            <section className="rounded-[24px] border border-[#E1E7DF] bg-white p-6 shadow-xs">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <p className="text-xs font-bold tracking-widest text-[#8B672D] uppercase">Statistik Pemesanan Aktual</p>
                  <h3 className="mt-1 font-editorial text-2xl font-bold text-[#16261F]">
                    Jumlah Tiket Dipesan per Event
                  </h3>
                  <p className="mt-1 text-xs text-[#5A6860]">
                    Satuan: lembar tiket dipesan berdasarkan tabel <code className="font-mono-code">tiket</code> (bukan
                    jumlah pengunjung aktual lapangan).
                  </p>
                </div>
                <Link to="/penyelenggara/pemesan">
                  <Button variant="outline" size="sm">
                    Lihat Data Pemesan
                    <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </Button>
                </Link>
              </div>

              {chartData.length === 0 ? (
                <div className="mt-5">
                  <EmptyState
                    title="Belum ada data event untuk grafik"
                    description="Buat event pertama Anda untuk mulai memantau statistik pemesanan tiket."
                    action={
                      <Link to="/penyelenggara/event/baru">
                        <Button variant="primary" size="sm">
                          Tambah Event Baru
                        </Button>
                      </Link>
                    }
                  />
                </div>
              ) : (
                <div className="mt-6 h-72 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={chartData} margin={{ top: 8, right: 16, left: 0, bottom: 16 }}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#E1E7DF" vertical={false} />
                      <XAxis
                        dataKey="name"
                        tick={{ fontSize: 12, fill: '#5A6860' }}
                        axisLine={{ stroke: '#E1E7DF' }}
                        tickLine={false}
                      />
                      <YAxis
                        allowDecimals={false}
                        tick={{ fontSize: 12, fill: '#5A6860' }}
                        axisLine={false}
                        tickLine={false}
                      />
                      <RechartsTooltip
                        cursor={{ fill: '#FAF7F2' }}
                        content={({ active, payload }) => {
                          if (!active || !payload || payload.length === 0) return null;
                          const row = payload[0]?.payload as
                            | { fullName: string; tiketDipesan: number; kuota: number; nilaiPesanan: number }
                            | undefined;
                          if (!row) return null;
                          return (
                            <div className="rounded-xl border border-[#E1E7DF] bg-white px-3.5 py-2.5 text-xs shadow-md">
                              <p className="font-bold text-[#16261F]">{row.fullName}</p>
                              <p className="mt-1 text-[#2D5241]">
                                Tiket dipesan: <span className="font-bold">{formatAngka(row.tiketDipesan)} tiket</span>
                              </p>
                              <p className="text-[#5A6860]">
                                Kuota aktif:{' '}
                                <span className="font-semibold">
                                  {row.kuota > 0 ? `${formatAngka(row.kuota)} tiket` : 'Belum ada kuota disetujui'}
                                </span>
                              </p>
                              <p className="text-[#5A6860]">
                                Nilai pesanan bruto:{' '}
                                <span className="font-semibold">{formatRupiahAngka(row.nilaiPesanan)}</span>
                              </p>
                            </div>
                          );
                        }}
                      />
                      <Bar dataKey="tiketDipesan" name="tiketDipesan" fill="#2D5241" radius={[8, 8, 0, 0]} maxBarSize={52} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              )}

              <div className="mt-3 flex items-start gap-2 rounded-xl border border-[#EAE0D3] bg-[#FAF7F2] px-3.5 py-2.5 text-xs text-[#5A6860]">
                <Info className="mt-0.5 h-4 w-4 shrink-0 text-[#8B672D]" aria-hidden="true" />
                <span>
                  Catatan integritas data: Nilai pemesanan tiket merupakan akumulasi bruto transaksi pemesanan pada
                  sistem, bukan pendapatan terverifikasi payment gateway.
                </span>
              </div>
            </section>

            {/* Daftar Event Terbaru & Aktivitas Pengajuan Terbaru */}
            <div className="grid gap-6 xl:grid-cols-12">
              <section className="rounded-[24px] border border-[#E1E7DF] bg-white p-6 shadow-xs xl:col-span-7">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E1E7DF] pb-4">
                  <div>
                    <p className="text-xs font-bold tracking-widest text-[#8B672D] uppercase">Portofolio Event</p>
                    <h3 className="font-editorial text-2xl font-bold text-[#16261F]">Daftar Event Terbaru</h3>
                  </div>
                  <Link
                    to="/penyelenggara/event"
                    className="inline-flex items-center gap-1 text-xs font-semibold text-[#2D5241] hover:underline"
                  >
                    Kelola Semua Event
                    <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </Link>
                </div>

                {summary.per_event.length === 0 ? (
                  <div className="mt-4">
                    <EmptyState
                      title="Belum ada event terdaftar"
                      description="Tambahkan event pertama Anda lalu ajukan izin pelaksanaan ke Dinas Pariwisata."
                      action={
                        <Link to="/penyelenggara/event/baru">
                          <Button variant="primary" size="sm">
                            Tambah Event Pertama
                          </Button>
                        </Link>
                      }
                    />
                  </div>
                ) : (
                  <ul className="mt-4 divide-y divide-[#E1E7DF]">
                    {summary.per_event.slice(0, 5).map((ev) => (
                      <li key={ev.id_event} className="flex flex-col gap-3 py-4 first:pt-1 last:pb-1 sm:flex-row sm:items-center sm:justify-between">
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-2">
                            <Link
                              to={`/penyelenggara/event/${ev.id_event}`}
                              className="truncate text-sm font-bold text-[#16261F] hover:text-[#2D5241] hover:underline"
                            >
                              {ev.nama_event}
                            </Link>
                            {ev.status_siklus && <LifecycleBadge status={ev.status_siklus} />}
                          </div>
                          <p className="mt-1 text-xs text-[#5A6860]">
                            {ev.lokasi} · {formatRentangTanggal(ev.tanggal_mulai, ev.tanggal_selesai)} ·{' '}
                            {formatRupiah(ev.harga_tiket)}
                          </p>
                          <div className="mt-2 flex flex-wrap items-center gap-2 text-xs">
                            <span className="text-[#5A6860]">Izin:</span>
                            <ApprovalBadge status={ev.status_izin} />
                            <span className="text-[#5A6860]">Kerja Sama:</span>
                            <ApprovalBadge status={ev.status_kerja_sama} />
                          </div>
                        </div>

                        <div className="flex shrink-0 items-center justify-between gap-3 sm:flex-col sm:items-end">
                          <div className="text-left sm:text-right">
                            <p className="text-xs font-bold text-[#16261F]">
                              {formatAngka(ev.tiket_terjual)} tiket dipesan
                            </p>
                            <p className="text-[11px] text-[#5A6860]">
                              {ev.kuota_tiket !== null ? `Kuota ${formatAngka(ev.kuota_tiket)}` : 'Belum ada kuota aktif'}
                            </p>
                          </div>
                          <Link to={`/penyelenggara/event/${ev.id_event}`}>
                            <Button variant="outline" size="sm">
                              Detail
                            </Button>
                          </Link>
                        </div>
                      </li>
                    ))}
                  </ul>
                )}
              </section>

              <section className="rounded-[24px] border border-[#E1E7DF] bg-white p-6 shadow-xs xl:col-span-5">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E1E7DF] pb-4">
                  <div>
                    <p className="text-xs font-bold tracking-widest text-[#8B672D] uppercase">Tracking Verifikasi</p>
                    <h3 className="font-editorial text-2xl font-bold text-[#16261F]">Aktivitas Pengajuan Terbaru</h3>
                  </div>
                  <Link
                    to="/penyelenggara/izin"
                    className="inline-flex items-center gap-1 text-xs font-semibold text-[#2D5241] hover:underline"
                  >
                    Riwayat
                    <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </Link>
                </div>

                {activities.length === 0 ? (
                  <div className="mt-4">
                    <EmptyState
                      title="Belum ada aktivitas pengajuan"
                      description="Ajukan izin pelaksanaan atau kerja sama tiket agar event Anda dapat diverifikasi Dinas Pariwisata."
                    />
                  </div>
                ) : (
                  <ul className="mt-4 space-y-3">
                    {activities.map((act) => (
                      <li
                        key={act.key}
                        className="rounded-2xl border border-[#E1E7DF] bg-[#FAF7F2]/60 p-3.5 transition-colors hover:bg-[#FAF7F2]"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div className="flex items-center gap-2">
                            {act.jenis === 'izin' ? (
                              <FileCheck2 className="h-4 w-4 shrink-0 text-[#2D5241]" aria-hidden="true" />
                            ) : (
                              <Handshake className="h-4 w-4 shrink-0 text-[#8B672D]" aria-hidden="true" />
                            )}
                            <StatusBadge tone={act.jenis === 'izin' ? 'gold' : 'neutral'}>
                              {act.jenis === 'izin' ? 'Izin Event' : 'Kerja Sama Tiket'}
                            </StatusBadge>
                          </div>
                          <ApprovalBadge status={act.status} />
                        </div>
                        <Link
                          to={act.jenis === 'izin' ? '/penyelenggara/izin' : '/penyelenggara/kerja-sama'}
                          className="mt-2 block text-sm font-bold text-[#16261F] hover:text-[#2D5241] hover:underline"
                        >
                          {act.nama_event}
                        </Link>
                        <p className="mt-1 text-xs text-[#5A6860]">{act.detail}</p>
                        <p className="mt-2 text-[11px] text-[#585E69]">
                          Diajukan {formatTanggal(act.tanggal_pengajuan)}
                          {act.tanggal_diproses ? ` · Diproses ${formatTanggal(act.tanggal_diproses)}` : ''}
                          {act.diproses_oleh ? ` oleh ${act.diproses_oleh}` : ''}
                        </p>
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
