import { useCallback, useEffect, useMemo, useState } from 'react';
import { Eye, Info, RotateCcw } from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip as RechartsTooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { DashboardLayout } from '../../components/layout/DashboardLayout';
import { Button } from '../../components/ui/Button';
import { DataTable, type ColumnDef } from '../../components/ui/DataTable';
import { EmptyState, ErrorState, Skeleton, StateAlert } from '../../components/ui/FeedbackStates';
import { Modal } from '../../components/ui/Modal';
import { Pagination } from '../../components/ui/NavigationWidgets';
import { StatusBadge } from '../../components/ui/StatusBadge';
import { ApiError } from '../../lib/apiClient';
import { dashboardService } from '../../services/dashboardService';
import { eventService } from '../../services/eventService';
import { impactService } from '../../services/impactService';
import type { DataDampakItem, EventItem, ExecutiveSummary } from '../../types/api';
import { formatAngka, formatDesimal, formatRentangTanggal, formatRupiahAngka, formatTanggal } from '../../utils/format';

const PAGE_SIZE = 8;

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

export function ExecutiveAnalyticsPage() {
  const [allEvents, setAllEvents] = useState<EventItem[]>([]);
  const [dari, setDari] = useState('');
  const [sampai, setSampai] = useState('');
  const [idEvent, setIdEvent] = useState('');
  const [offset, setOffset] = useState(0);

  const [summary, setSummary] = useState<ExecutiveSummary | null>(null);
  const [impacts, setImpacts] = useState<DataDampakItem[]>([]);
  const [totalImpacts, setTotalImpacts] = useState(0);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const [detailOpen, setDetailOpen] = useState(false);
  const [detailLoading, setDetailLoading] = useState(false);
  const [detailError, setDetailError] = useState<string | null>(null);
  const [detailItem, setDetailItem] = useState<DataDampakItem | null>(null);

  useEffect(() => {
    void eventService
      .list({ scope: 'semua', sort: 'tanggal_desc', limit: 100 })
      .then((res) => setAllEvents(res.data))
      .catch(() => {});
  }, []);

  const loadData = useCallback(async () => {
    if (dari && sampai && sampai < dari) {
      setErrorMsg('Tanggal selesai periode tidak boleh mendahului tanggal mulai.');
      return;
    }
    setLoading(true);
    setErrorMsg(null);
    const evNum = idEvent ? Number(idEvent) : undefined;
    try {
      const [execRes, impRes] = await Promise.all([
        dashboardService.getExecutiveSummary({
          dari: dari || undefined,
          sampai: sampai || undefined,
          id_event: evNum,
        }),
        impactService.list({
          id_event: evNum,
          dari: dari || undefined,
          sampai: sampai || undefined,
          limit: PAGE_SIZE,
          offset,
        }),
      ]);
      setSummary(execRes.data);
      setImpacts(impRes.data);
      setTotalImpacts(impRes.meta?.total ?? impRes.data.length);
    } catch (err) {
      setErrorMsg(err instanceof ApiError ? err.message : 'Gagal memuat data analisis dampak pariwisata.');
    } finally {
      setLoading(false);
    }
  }, [dari, sampai, idEvent, offset]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  async function openDetail(idDampak: number) {
    setDetailOpen(true);
    setDetailLoading(true);
    setDetailError(null);
    setDetailItem(null);
    try {
      const res = await impactService.getById(idDampak);
      setDetailItem(res.data);
    } catch (err) {
      setDetailError(err instanceof ApiError ? err.message : 'Gagal memuat detail laporan dampak.');
    } finally {
      setDetailLoading(false);
    }
  }

  const perceptionData = useMemo(() => {
    if (!summary) return [];
    return summary.perbandingan_event
      .filter((ev) => ev.rata_persepsi_warga !== null)
      .map((ev) => ({
        name: ev.nama_event.length > 18 ? `${ev.nama_event.slice(0, 17)}…` : ev.nama_event,
        fullName: ev.nama_event,
        persepsi: ev.rata_persepsi_warga ?? 0,
        lamaTinggal: ev.rata_lama_tinggal ?? 0,
      }));
  }, [summary]);

  const stayTrendData = useMemo(() => {
    if (!summary) return [];
    return summary.tren_dampak.map((d) => ({
      tanggalLabel: formatTanggal(d.tanggal_catat),
      namaEvent: d.nama_event,
      lamaTinggal: Number(d.lama_tinggal_hari),
      pengeluaran: Number(d.pengeluaran_rata_rata),
      persepsi: d.persepsi_warga_persen !== null ? Number(d.persepsi_warga_persen) : null,
    }));
  }, [summary]);

  const hasFilter = Boolean(dari || sampai || idEvent);

  const columns: ColumnDef<DataDampakItem>[] = [
    {
      key: 'event',
      header: 'Event & Pencatat',
      render: (row) => (
        <div className="min-w-[180px]">
          <p className="font-bold text-[#16261F]">{row.nama_event}</p>
          <p className="text-xs text-[#5A6860]">
            {formatTanggal(row.tanggal_catat)} · Pencatat: {row.pencatat}
          </p>
          <p className="text-[11px] text-[#8B672D]">Sumber: {row.sumber_data}</p>
        </div>
      ),
    },
    {
      key: 'pengunjung',
      header: 'Pengunjung',
      align: 'right',
      render: (row) => <span className="font-bold whitespace-nowrap">{formatAngka(row.jumlah_pengunjung)} org</span>,
    },
    {
      key: 'lama',
      header: 'Lama Tinggal',
      align: 'right',
      render: (row) => <span className="whitespace-nowrap">{formatDesimal(Number(row.lama_tinggal_hari))} hari</span>,
    },
    {
      key: 'pengeluaran',
      header: 'Pengeluaran Rata-rata',
      align: 'right',
      render: (row) => (
        <span className="font-semibold text-[#1F3A2E] whitespace-nowrap">
          {formatRupiahAngka(Number(row.pengeluaran_rata_rata))}
        </span>
      ),
    },
    {
      key: 'persepsi',
      header: 'Persepsi Warga',
      align: 'center',
      render: (row) =>
        row.persepsi_warga_persen !== null && row.persepsi_warga_persen !== undefined ? (
          <StatusBadge tone={Number(row.persepsi_warga_persen) >= 60 ? 'success' : 'warning'}>
            {formatDesimal(Number(row.persepsi_warga_persen), 1)}%
          </StatusBadge>
        ) : (
          <StatusBadge tone="neutral">Belum disurvei</StatusBadge>
        ),
    },
    {
      key: 'aksi',
      header: 'Detail',
      align: 'right',
      render: (row) => (
        <Button variant="outline" size="sm" onClick={() => void openDetail(row.id_dampak)}>
          <Eye className="h-3.5 w-3.5" aria-hidden="true" />
          Detail
        </Button>
      ),
    },
  ];

  return (
    <DashboardLayout
      customTitle="Analisis Dampak Pariwisata"
      customSubtitle="Visualisasi persepsi masyarakat, tren indikator dampak, serta seluruh riwayat pencatatan evaluasi pariwisata (Read-Only)."
      breadcrumbs={[
        { label: 'Beranda', to: '/' },
        { label: 'Dashboard Eksekutif', to: '/kepala-dinas' },
        { label: 'Analisis Dampak Pariwisata' },
      ]}
    >
      <div className="space-y-6">
        <div className="flex items-start gap-2.5 rounded-2xl border border-[#C49A5A]/50 bg-[#FAF7F2] px-4 py-3 text-xs text-[#705218]">
          <Info className="mt-0.5 h-4 w-4 shrink-0 text-[#8B672D]" aria-hidden="true" />
          <span>
            <strong>Akses Read-Only:</strong> Seluruh indikator ditampilkan sesuai data aktual{' '}
            <code className="font-mono-code">data_dampak</code>. Penambahan, perubahan, dan penghapusan pencatatan hanya
            dapat dilakukan oleh Staf Dinas Pariwisata.
          </span>
        </div>

        {/* Filter */}
        <section className="rounded-[20px] border border-[#E1E7DF] bg-white p-4 shadow-xs sm:p-5">
          <div className="grid gap-3 sm:grid-cols-3">
            <div>
              <label htmlFor="anl-dari" className="mb-1 block text-xs font-bold text-[#16261F]">
                Dari Tanggal
              </label>
              <input
                id="anl-dari"
                type="date"
                value={dari}
                onChange={(e) => {
                  setDari(e.target.value);
                  setOffset(0);
                }}
                className="w-full rounded-[10px] border border-[#EAE0D3] bg-white px-3 py-2 text-sm text-[#16261F] focus:border-[#2D5241] focus:outline-none"
              />
            </div>
            <div>
              <label htmlFor="anl-sampai" className="mb-1 block text-xs font-bold text-[#16261F]">
                Sampai Tanggal
              </label>
              <input
                id="anl-sampai"
                type="date"
                value={sampai}
                onChange={(e) => {
                  setSampai(e.target.value);
                  setOffset(0);
                }}
                className="w-full rounded-[10px] border border-[#EAE0D3] bg-white px-3 py-2 text-sm text-[#16261F] focus:border-[#2D5241] focus:outline-none"
              />
            </div>
            <div>
              <label htmlFor="anl-event" className="mb-1 block text-xs font-bold text-[#16261F]">
                Filter Event
              </label>
              <select
                id="anl-event"
                value={idEvent}
                onChange={(e) => {
                  setIdEvent(e.target.value);
                  setOffset(0);
                }}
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
                  setOffset(0);
                }}
              >
                <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                Reset Filter
              </Button>
            </div>
          )}
        </section>

        {loading ? (
          <div className="grid gap-6 xl:grid-cols-2">
            <Skeleton className="h-72 w-full rounded-[24px]" />
            <Skeleton className="h-72 w-full rounded-[24px]" />
          </div>
        ) : errorMsg ? (
          <ErrorState message={errorMsg} onRetry={loadData} />
        ) : (
          <>
            <div className="grid gap-6 xl:grid-cols-2">
              <section className="min-w-0 rounded-[24px] border border-[#E1E7DF] bg-white p-5 shadow-xs sm:p-6">
                <p className="text-xs font-bold tracking-widest text-[#8B672D] uppercase">Visualisasi Persepsi Masyarakat</p>
                <h3 className="mt-1 font-editorial text-2xl font-bold text-[#16261F]">
                  Persentase Persepsi Positif Warga per Event
                </h3>
                <p className="mt-1 text-xs text-[#5A6860]">
                  Satuan: persen (0–100%). Event tanpa hasil survei (<code className="font-mono-code">NULL</code>) tidak
                  ditampilkan sebagai nol.
                </p>
                {perceptionData.length === 0 ? (
                  <div className="mt-4">
                    <EmptyState
                      title="Belum ada data survei persepsi"
                      description="Belum ada pencatatan evaluasi yang menyertakan nilai survei persepsi masyarakat."
                    />
                  </div>
                ) : (
                  <div className="mt-5 h-72 w-full">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={perceptionData} margin={{ top: 8, right: 16, left: 0, bottom: 16 }}>
                        <CartesianGrid strokeDasharray="3 3" stroke="#E1E7DF" vertical={false} />
                        <XAxis dataKey="name" tick={{ fontSize: 11, fill: '#5A6860' }} axisLine={{ stroke: '#E1E7DF' }} tickLine={false} />
                        <YAxis domain={[0, 100]} unit="%" tick={{ fontSize: 11, fill: '#5A6860' }} axisLine={false} tickLine={false} />
                        <RechartsTooltip
                          cursor={{ fill: '#FAF7F2' }}
                          content={({ active, payload }) => {
                            if (!active || !payload?.length) return null;
                            const r = payload[0].payload as { fullName: string; persepsi: number; lamaTinggal: number };
                            return (
                              <div className="rounded-xl border border-[#E1E7DF] bg-white px-3 py-2 text-xs shadow-md">
                                <p className="font-bold text-[#16261F]">{r.fullName}</p>
                                <p className="mt-1 text-[#2D5241]">
                                  Persepsi warga: <strong>{formatDesimal(r.persepsi, 1)}%</strong>
                                </p>
                                <p className="text-[#5A6860]">Lama tinggal: {formatDesimal(r.lamaTinggal)} hari</p>
                              </div>
                            );
                          }}
                        />
                        <Bar dataKey="persepsi" name="Persepsi Warga (%)" fill="#2D5241" radius={[8, 8, 0, 0]} maxBarSize={52} />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                )}
              </section>

              <section className="min-w-0 rounded-[24px] border border-[#E1E7DF] bg-white p-5 shadow-xs sm:p-6">
                <p className="text-xs font-bold tracking-widest text-[#8B672D] uppercase">Tren Pengeluaran &amp; Lama Tinggal</p>
                <h3 className="mt-1 font-editorial text-2xl font-bold text-[#16261F]">
                  Perkembangan Indikator Dampak Pariwisata
                </h3>
                <p className="mt-1 text-xs text-[#5A6860]">
                  Perbandingan kronologis <code className="font-mono-code">pengeluaran_rata_rata</code> (Rp) dan{' '}
                  <code className="font-mono-code">lama_tinggal_hari</code> (hari).
                </p>
                {stayTrendData.length === 0 ? (
                  <div className="mt-4">
                    <EmptyState title="Belum ada tren dampak" description="Belum ada data dampak pada periode yang dipilih." />
                  </div>
                ) : (
                  <div className="mt-5 h-72 w-full">
                    <ResponsiveContainer width="100%" height="100%">
                      <LineChart data={stayTrendData} margin={{ top: 8, right: 12, left: 4, bottom: 12 }}>
                        <CartesianGrid strokeDasharray="3 3" stroke="#E1E7DF" vertical={false} />
                        <XAxis dataKey="tanggalLabel" tick={{ fontSize: 11, fill: '#5A6860' }} axisLine={{ stroke: '#E1E7DF' }} tickLine={false} />
                        <YAxis yAxisId="left" tick={{ fontSize: 11, fill: '#1F3A2E' }} axisLine={false} tickLine={false} tickFormatter={(v) => formatRupiahAxis(Number(v))} width={74} />
                        <YAxis yAxisId="right" orientation="right" tick={{ fontSize: 11, fill: '#8B672D' }} axisLine={false} tickLine={false} unit=" hr" />
                        <Legend wrapperStyle={{ fontSize: '12px' }} />
                        <RechartsTooltip
                          content={({ active, payload }) => {
                            if (!active || !payload?.length) return null;
                            const r = payload[0].payload as {
                              tanggalLabel: string;
                              namaEvent: string;
                              pengeluaran: number;
                              lamaTinggal: number;
                            };
                            return (
                              <div className="rounded-xl border border-[#E1E7DF] bg-white px-3 py-2 text-xs shadow-md">
                                <p className="font-bold text-[#16261F]">{r.namaEvent}</p>
                                <p className="text-[#5A6860]">{r.tanggalLabel}</p>
                                <p className="mt-1 text-[#1F3A2E]">Pengeluaran: <strong>{formatRupiahAngka(r.pengeluaran)}</strong></p>
                                <p className="text-[#8B672D]">Lama tinggal: <strong>{formatDesimal(r.lamaTinggal)} hari</strong></p>
                              </div>
                            );
                          }}
                        />
                        <Line yAxisId="left" type="monotone" dataKey="pengeluaran" name="Pengeluaran (Rp)" stroke="#1F3A2E" strokeWidth={2.5} dot={{ r: 4 }} />
                        <Line yAxisId="right" type="monotone" dataKey="lamaTinggal" name="Lama Tinggal (hari)" stroke="#C49A5A" strokeWidth={2.5} dot={{ r: 4 }} />
                      </LineChart>
                    </ResponsiveContainer>
                  </div>
                )}
              </section>
            </div>

            {/* Tabel Riwayat Data Dampak (Read-Only) */}
            <section className="space-y-3">
              <div>
                <h3 className="font-editorial text-2xl font-bold text-[#16261F]">
                  Seluruh Catatan Evaluasi Dampak ({formatAngka(totalImpacts)})
                </h3>
                <p className="text-xs text-[#5A6860]">Klik Detail untuk meninjau sumber data dan rincian pencatatan staf.</p>
              </div>
              <DataTable
                columns={columns}
                data={impacts}
                rowKey={(r) => r.id_dampak}
                loading={loading}
                emptyTitle="Belum ada pencatatan dampak"
                emptyDescription="Data evaluasi dampak yang dicatat staf akan tampil di sini."
              />
              <Pagination limit={PAGE_SIZE} offset={offset} total={totalImpacts} onPageChange={setOffset} />
            </section>
          </>
        )}
      </div>

      <Modal
        open={detailOpen}
        onClose={() => setDetailOpen(false)}
        overline="DETAIL LAPORAN EVALUASI (READ-ONLY)"
        title={detailItem ? detailItem.nama_event : 'Memuat Detail...'}
        size="md"
      >
        {detailLoading ? (
          <Skeleton className="h-32 w-full" />
        ) : detailError ? (
          <StateAlert variant="error" title="Gagal memuat detail" message={detailError} />
        ) : detailItem ? (
          <div className="space-y-4 text-sm">
            <div className="rounded-2xl border border-[#E1E7DF] bg-[#FAF7F2] p-4 text-xs">
              <p className="text-sm font-bold text-[#16261F]">{detailItem.nama_event}</p>
              <p className="mt-1 text-[#5A6860]">
                {detailItem.lokasi ?? 'Yogyakarta'}
                {detailItem.tanggal_mulai && detailItem.tanggal_selesai
                  ? ` · ${formatRentangTanggal(detailItem.tanggal_mulai, detailItem.tanggal_selesai)}`
                  : ''}
              </p>
              <p className="mt-1 text-[#585E69]">
                Catat: <strong>{formatTanggal(detailItem.tanggal_catat)}</strong> · Pencatat:{' '}
                <strong>{detailItem.pencatat}</strong> · Sumber: <strong>{detailItem.sumber_data}</strong>
              </p>
            </div>
            <dl className="grid grid-cols-2 gap-3 text-xs">
              <div className="rounded-xl border border-[#E1E7DF] p-3">
                <dt className="text-[#5A6860]">Jumlah Pengunjung</dt>
                <dd className="mt-1 text-lg font-bold text-[#16261F]">{formatAngka(detailItem.jumlah_pengunjung)} orang</dd>
              </div>
              <div className="rounded-xl border border-[#E1E7DF] p-3">
                <dt className="text-[#5A6860]">Rata-rata Lama Tinggal</dt>
                <dd className="mt-1 text-lg font-bold text-[#16261F]">
                  {formatDesimal(Number(detailItem.lama_tinggal_hari))} hari
                </dd>
              </div>
              <div className="rounded-xl border border-[#E1E7DF] p-3">
                <dt className="text-[#5A6860]">Pengeluaran Rata-rata</dt>
                <dd className="mt-1 text-base font-bold text-[#1F3A2E]">
                  {formatRupiahAngka(Number(detailItem.pengeluaran_rata_rata))}
                </dd>
              </div>
              <div className="rounded-xl border border-[#E1E7DF] p-3">
                <dt className="text-[#5A6860]">Persepsi Masyarakat</dt>
                <dd className="mt-1 text-lg font-bold text-[#16261F]">
                  {detailItem.persepsi_warga_persen !== null && detailItem.persepsi_warga_persen !== undefined
                    ? `${formatDesimal(Number(detailItem.persepsi_warga_persen), 1)}%`
                    : 'Belum disurvei'}
                </dd>
              </div>
            </dl>
            <div className="flex justify-end border-t border-[#E1E7DF] pt-4">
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
