import { useCallback, useEffect, useState } from 'react';
import { Award, Info, RotateCcw, TrendingUp, Users } from 'lucide-react';
import { DashboardLayout } from '../../components/layout/DashboardLayout';
import { Button } from '../../components/ui/Button';
import { EmptyState, ErrorState, Skeleton } from '../../components/ui/FeedbackStates';
import { StatusBadge } from '../../components/ui/StatusBadge';
import { ApiError } from '../../lib/apiClient';
import { dashboardService } from '../../services/dashboardService';
import { formatAngka, formatDesimal, formatJumlahPengguna, formatRentangTanggal, formatRupiahAngka } from '../../utils/format';

export function ExecutiveRankingPage() {
  const [dari, setDari] = useState('');
  const [sampai, setSampai] = useState('');
  const [minTiket, setMinTiket] = useState(5);

  const [ranking, setRanking] = useState<
    Array<{ id_pengguna: number; penyelenggara: string; jumlah_event: number; tiket_terjual: number; nilai_pesanan: number }>
  >([]);
  const [eventSummary, setEventSummary] = useState<
    Array<{
      id_event: number;
      nama_event: string;
      lokasi: string;
      tanggal_mulai: string;
      tanggal_selesai: string;
      tiket_terjual: number;
      pendapatan: number;
    }>
  >([]);
  const [topEvents, setTopEvents] = useState<Array<{ id_event: number; nama_event: string; tiket_terjual: number }>>([]);
  const [aboveAvgStay, setAboveAvgStay] = useState<
    Array<{ id_event: number; nama_event: string; rata_lama_tinggal: number }>
  >([]);
  const [unbookedTourists, setUnbookedTourists] = useState<
    Array<{ id_pengguna: number; nama: string; email: string }>
  >([]);

  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const loadData = useCallback(async () => {
    if (dari && sampai && sampai < dari) {
      setErrorMsg('Tanggal selesai periode tidak boleh mendahului tanggal mulai.');
      return;
    }
    setLoading(true);
    setErrorMsg(null);
    const filter = { dari: dari || undefined, sampai: sampai || undefined };
    try {
      const [rankRes, sumRes, topRes, stayRes, unbookedRes] = await Promise.all([
        dashboardService.getOrganizerRanking(filter),
        dashboardService.getEventSummary(filter),
        dashboardService.getTopEvents(Math.max(1, minTiket), filter),
        dashboardService.getAboveAverageStay(filter),
        dashboardService.getUnbookedTourists(),
      ]);
      setRanking(rankRes.data);
      setEventSummary(sumRes.data);
      setTopEvents(topRes.data);
      setAboveAvgStay(stayRes.data);
      setUnbookedTourists(unbookedRes.data);
    } catch (err) {
      setErrorMsg(err instanceof ApiError ? err.message : 'Gagal memuat data peringkat & ringkasan eksekutif.');
    } finally {
      setLoading(false);
    }
  }, [dari, sampai, minTiket]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const hasFilter = Boolean(dari || sampai || minTiket !== 5);

  return (
    <DashboardLayout
      customTitle="Peringkat Penyelenggara & Sorotan Event"
      customSubtitle="Pemeringkatan penyelenggara berdasarkan tiket dipesan, ringkasan performa event, serta jangkauan akun wisatawan terdaftar."
      breadcrumbs={[
        { label: 'Beranda', to: '/' },
        { label: 'Dashboard Eksekutif', to: '/kepala-dinas' },
        { label: 'Peringkat Penyelenggara' },
      ]}
    >
      <div className="space-y-6">
        {/* Filter */}
        <section className="rounded-[20px] border border-[#E1E7DF] bg-white p-4 shadow-xs sm:p-5">
          <div className="grid gap-3 sm:grid-cols-3">
            <div>
              <label htmlFor="rank-dari" className="mb-1 block text-xs font-bold text-[#16261F]">
                Periode Dari
              </label>
              <input
                id="rank-dari"
                type="date"
                value={dari}
                onChange={(e) => setDari(e.target.value)}
                className="w-full rounded-[10px] border border-[#EAE0D3] bg-white px-3 py-2 text-sm text-[#16261F] focus:border-[#2D5241] focus:outline-none"
              />
            </div>
            <div>
              <label htmlFor="rank-sampai" className="mb-1 block text-xs font-bold text-[#16261F]">
                Periode Sampai
              </label>
              <input
                id="rank-sampai"
                type="date"
                value={sampai}
                onChange={(e) => setSampai(e.target.value)}
                className="w-full rounded-[10px] border border-[#EAE0D3] bg-white px-3 py-2 text-sm text-[#16261F] focus:border-[#2D5241] focus:outline-none"
              />
            </div>
            <div>
              <label htmlFor="rank-min" className="mb-1 block text-xs font-bold text-[#16261F]">
                Ambang Event Laris (min tiket)
              </label>
              <input
                id="rank-min"
                type="number"
                min={1}
                step={1}
                value={minTiket}
                onChange={(e) => setMinTiket(Math.max(1, Number(e.target.value) || 1))}
                className="w-full rounded-[10px] border border-[#EAE0D3] bg-white px-3 py-2 text-sm text-[#16261F] focus:border-[#2D5241] focus:outline-none"
              />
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
                  setMinTiket(5);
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
            <Skeleton className="h-56 w-full rounded-[24px]" />
            <Skeleton className="h-56 w-full rounded-[24px]" />
          </div>
        ) : errorMsg ? (
          <ErrorState message={errorMsg} onRetry={loadData} />
        ) : (
          <>
            {/* Q9 Peringkat Penyelenggara */}
            <section className="rounded-[24px] border border-[#E1E7DF] bg-white p-6 shadow-xs">
              <div className="flex items-center gap-2 border-b border-[#E1E7DF] pb-4">
                <Award className="h-5 w-5 text-[#8B672D]" aria-hidden="true" />
                <div>
                  <p className="text-xs font-bold tracking-widest text-[#8B672D] uppercase">Peringkat Mitra Penyelenggara</p>
                  <h2 className="font-editorial text-2xl font-bold text-[#16261F]">
                    Peringkat Penyelenggara Berdasarkan Tiket Dipesan
                  </h2>
                </div>
              </div>
              {ranking.length === 0 ? (
                <div className="mt-4">
                  <EmptyState
                    title="Belum ada data peringkat penyelenggara"
                    description="Peringkat muncul berdasarkan penyelenggara yang memiliki transaksi pemesanan tiket."
                  />
                </div>
              ) : (
                <div className="mt-4 overflow-x-auto">
                  <table className="min-w-full text-sm">
                    <thead className="bg-[#F1F5EF] text-left text-xs font-bold text-[#1F3A2E]">
                      <tr>
                        <th className="px-4 py-3">Peringkat</th>
                        <th className="px-4 py-3">Nama Penyelenggara</th>
                        <th className="px-4 py-3 text-right">Event Bertransaksi</th>
                        <th className="px-4 py-3 text-right">Total Tiket Dipesan</th>
                        <th className="px-4 py-3 text-right">Nilai Pemesanan (Bruto)</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#E1E7DF]">
                      {ranking.map((r, idx) => (
                        <tr key={r.id_pengguna} className="hover:bg-[#FAF7F2]/70">
                          <td className="px-4 py-3 font-bold text-[#8B672D]">#{idx + 1}</td>
                          <td className="px-4 py-3 font-semibold text-[#16261F]">{r.penyelenggara}</td>
                          <td className="px-4 py-3 text-right">{formatAngka(r.jumlah_event)} event</td>
                          <td className="px-4 py-3 text-right font-bold text-[#2D5241]">
                            {formatAngka(r.tiket_terjual)} tiket
                          </td>
                          <td className="px-4 py-3 text-right font-semibold">{formatRupiahAngka(r.nilai_pesanan)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
              <p className="mt-3 flex items-center gap-1.5 text-xs text-[#5A6860]">
                <Info className="h-3.5 w-3.5 shrink-0 text-[#8B672D]" aria-hidden="true" />
                Menampilkan penyelenggara yang telah memiliki transaksi pemesanan tiket aktif. Nilai pesanan merupakan
                nilai bruto sebelum verifikasi pembayaran.
              </p>
            </section>

            {/* Q5 Event Laris & Q6 Lama Tinggal Di Atas Rata-rata */}
            <div className="grid gap-6 xl:grid-cols-2">
              <section className="min-w-0 rounded-[24px] border border-[#E1E7DF] bg-white p-5 shadow-xs sm:p-6">
                <div className="flex items-center gap-2 border-b border-[#E1E7DF] pb-3">
                  <TrendingUp className="h-5 w-5 text-[#2D5241]" aria-hidden="true" />
                  <div>
                    <p className="text-xs font-bold tracking-widest text-[#8B672D] uppercase">Minat Pemesanan</p>
                    <h3 className="font-editorial text-2xl font-bold text-[#16261F]">
                      Event Laris (≥ {formatAngka(minTiket)} Tiket)
                    </h3>
                  </div>
                </div>
                {topEvents.length === 0 ? (
                  <div className="mt-4">
                    <EmptyState
                      title={`Tidak ada event dengan ≥ ${minTiket} tiket`}
                      description="Turunkan nilai ambang batas minimal tiket untuk melihat lebih banyak event."
                    />
                  </div>
                ) : (
                  <ul className="mt-4 space-y-2.5 text-sm">
                    {topEvents.map((ev, idx) => (
                      <li
                        key={ev.id_event}
                        className="flex items-center justify-between rounded-xl border border-[#E1E7DF] bg-[#FAF7F2]/60 px-4 py-3"
                      >
                        <span className="font-semibold text-[#16261F]">
                          {idx + 1}. {ev.nama_event}
                        </span>
                        <StatusBadge tone="gold">{formatAngka(ev.tiket_terjual)} tiket</StatusBadge>
                      </li>
                    ))}
                  </ul>
                )}
              </section>

              <section className="min-w-0 rounded-[24px] border border-[#E1E7DF] bg-white p-5 shadow-xs sm:p-6">
                <div className="flex items-center gap-2 border-b border-[#E1E7DF] pb-3">
                  <Award className="h-5 w-5 text-[#8B672D]" aria-hidden="true" />
                  <div>
                    <p className="text-xs font-bold tracking-widest text-[#8B672D] uppercase">Durasi Kunjungan</p>
                    <h3 className="font-editorial text-2xl font-bold text-[#16261F]">
                      Event dengan Lama Tinggal di Atas Rata-rata
                    </h3>
                  </div>
                </div>
                {aboveAvgStay.length === 0 ? (
                  <div className="mt-4">
                    <EmptyState
                      title="Belum ada event di atas rata-rata"
                      description="Hasil dihitung dari perbandingan rata-rata lama tinggal tiap event terhadap rata-rata seluruh data dampak."
                    />
                  </div>
                ) : (
                  <ul className="mt-4 space-y-2.5 text-sm">
                    {aboveAvgStay.map((ev) => (
                      <li
                        key={ev.id_event}
                        className="flex items-center justify-between rounded-xl border border-[#C9DEC5] bg-[#F2F6F1] px-4 py-3"
                      >
                        <span className="font-semibold text-[#16261F]">{ev.nama_event}</span>
                        <StatusBadge tone="success">{formatDesimal(Number(ev.rata_lama_tinggal))} hari</StatusBadge>
                      </li>
                    ))}
                  </ul>
                )}
              </section>
            </div>

            {/* Q4 Ringkasan Pemesanan Per Event */}
            <section className="rounded-[24px] border border-[#E1E7DF] bg-white p-6 shadow-xs">
              <div className="border-b border-[#E1E7DF] pb-4">
                <p className="text-xs font-bold tracking-widest text-[#8B672D] uppercase">Rekap Per Event</p>
                <h3 className="font-editorial text-2xl font-bold text-[#16261F]">
                  Ringkasan Pemesanan Tiket Seluruh Event
                </h3>
                <p className="text-xs text-[#5A6860]">
                  Event tanpa transaksi tetap ditampilkan dengan nilai 0 untuk gambaran menyeluruh.
                </p>
              </div>
              {eventSummary.length === 0 ? (
                <div className="mt-4">
                  <EmptyState title="Belum ada event" description="Tidak ada event pada periode yang dipilih." />
                </div>
              ) : (
                <div className="mt-4 overflow-x-auto">
                  <table className="min-w-full text-xs">
                    <thead className="bg-[#F1F5EF] text-left font-bold text-[#1F3A2E]">
                      <tr>
                        <th className="px-3 py-2.5">Event</th>
                        <th className="px-3 py-2.5">Lokasi</th>
                        <th className="px-3 py-2.5">Jadwal</th>
                        <th className="px-3 py-2.5 text-right">Tiket Dipesan</th>
                        <th className="px-3 py-2.5 text-right">Nilai Pesanan (Bruto)</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#E1E7DF]">
                      {eventSummary.map((ev) => (
                        <tr key={ev.id_event} className="hover:bg-[#FAF7F2]/60">
                          <td className="px-3 py-2.5 font-semibold text-[#16261F]">{ev.nama_event}</td>
                          <td className="px-3 py-2.5 text-[#5A6860]">{ev.lokasi}</td>
                          <td className="px-3 py-2.5 whitespace-nowrap text-[#5A6860]">
                            {formatRentangTanggal(ev.tanggal_mulai, ev.tanggal_selesai)}
                          </td>
                          <td className="px-3 py-2.5 text-right font-bold">{formatAngka(Number(ev.tiket_terjual))}</td>
                          <td className="px-3 py-2.5 text-right font-semibold text-[#1F3A2E]">
                            {formatRupiahAngka(Number(ev.pendapatan))}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </section>

            {/* Q7 Wisatawan Belum Pernah Memesan (Target Promosi) */}
            <section className="rounded-[24px] border border-[#E1E7DF] bg-white p-6 shadow-xs">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E1E7DF] pb-4">
                <div className="flex items-center gap-2">
                  <Users className="h-5 w-5 text-[#2D5241]" aria-hidden="true" />
                  <div>
                    <p className="text-xs font-bold tracking-widest text-[#8B672D] uppercase">Jangkauan Pengguna</p>
                    <h3 className="font-editorial text-2xl font-bold text-[#16261F]">
                      Wisatawan Terdaftar yang Belum Pernah Memesan Tiket
                    </h3>
                  </div>
                </div>
                <StatusBadge tone="neutral">{formatJumlahPengguna(unbookedTourists.length)}</StatusBadge>
              </div>
              {unbookedTourists.length === 0 ? (
                <div className="mt-4">
                  <EmptyState
                    title="Seluruh akun wisatawan sudah pernah memesan tiket"
                    description="Tidak ada akun wisatawan yang belum melakukan transaksi pemesanan."
                  />
                </div>
              ) : (
                <div className="mt-4 grid gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
                  {unbookedTourists.map((w) => (
                    <div key={w.id_pengguna} className="rounded-xl border border-[#E1E7DF] bg-[#FAF7F2]/60 px-3.5 py-2.5 text-xs">
                      <p className="font-bold text-[#16261F]">{w.nama}</p>
                      <p className="truncate text-[#5A6860]">{w.email}</p>
                    </div>
                  ))}
                </div>
              )}
            </section>
          </>
        )}
      </div>
    </DashboardLayout>
  );
}
