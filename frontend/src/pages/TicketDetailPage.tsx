import { useCallback, useEffect, useState } from 'react';
import {
  ArrowLeft,
  Calendar,
  CheckCircle2,
  Copy,
  Download,
  Info,
  MapPin,
  Printer,
  Ticket,
} from 'lucide-react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import { DashboardLayout } from '../components/layout/DashboardLayout';
import { Button } from '../components/ui/Button';
import {
  ErrorState,
  ForbiddenView,
  NotFoundView,
  Skeleton,
  StateAlert,
} from '../components/ui/FeedbackStates';
import { Breadcrumb } from '../components/ui/NavigationWidgets';
import { StatusBadge } from '../components/ui/StatusBadge';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { ApiError } from '../lib/apiClient';
import { ticketService } from '../services/ticketService';
import type { TiketItem } from '../types/api';
import {
  formatDateTime,
  formatRentangTanggal,
  formatRupiah,
  formatRupiahAngka,
  getHomePathForRole,
} from '../utils/format';

export function TicketDetailPage() {
  const { id } = useParams<{ id: string }>();
  const [searchParams] = useSearchParams();
  const { user } = useAuth();
  const { showToast } = useToast();

  const isJustBooked = searchParams.get('berhasil') === '1';

  const [tiket, setTiket] = useState<TiketItem | null>(null);
  const [loading, setLoading] = useState(true);
  const [forbidden, setForbidden] = useState(false);
  const [notFound, setNotFound] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [isNetworkErr, setIsNetworkErr] = useState(false);

  const loadTicket = useCallback(async () => {
    if (!id) return;
    setLoading(true);
    setForbidden(false);
    setNotFound(false);
    setErrorMsg(null);
    setIsNetworkErr(false);
    try {
      const res = await ticketService.getById(id);
      setTiket(res.data);
      document.title = `E-Tiket ${res.data.kode_tiket} | EventJogja`;
    } catch (err) {
      if (err instanceof ApiError) {
        if (err.status === 403) setForbidden(true);
        else if (err.status === 404 || err.status === 400) setNotFound(true);
        else {
          setErrorMsg(err.message);
          setIsNetworkErr(err.isNetworkError);
        }
      } else {
        setErrorMsg('Gagal memuat detail e-tiket.');
      }
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    void loadTicket();
  }, [loadTicket]);

  async function handleCopyCode() {
    if (!tiket) return;
    try {
      await navigator.clipboard.writeText(tiket.kode_tiket);
      showToast({
        title: 'Kode tiket disalin',
        message: `${tiket.kode_tiket} berhasil disalin ke clipboard.`,
        variant: 'success',
      });
    } catch {
      showToast({
        title: 'Kode Tiket',
        message: tiket.kode_tiket,
        variant: 'info',
      });
    }
  }

  function handleDownloadReceipt() {
    if (!tiket) return;
    const lines = [
      '==========================================',
      '        E-TICKET RESMI EVENTJOGJA         ',
      '==========================================',
      `Kode Tiket    : ${tiket.kode_tiket}`,
      `Event         : ${tiket.nama_event}`,
      `Penyelenggara : ${tiket.penyelenggara || '-'}`,
      `Tanggal       : ${formatRentangTanggal(tiket.tanggal_mulai, tiket.tanggal_selesai)}`,
      `Lokasi        : ${tiket.lokasi}`,
      '------------------------------------------',
      `Pemesan       : ${tiket.nama_pemesan || user?.nama || '-'}`,
      `Email         : ${tiket.email_pemesan || user?.email || '-'}`,
      `Jumlah Tiket  : ${tiket.jumlah} tiket`,
      `Harga Satuan  : ${formatRupiah(tiket.harga_satuan)}`,
      `Total Harga   : ${tiket.total === 0 ? 'Gratis' : formatRupiahAngka(tiket.total)}`,
      `Waktu Pesan   : ${formatDateTime(tiket.tanggal_pesan)}`,
      '------------------------------------------',
      tiket.total === 0
        ? 'Keterangan    : Tiket Gratis Resmi EventJogja.'
        : 'Keterangan    : Pesanan tercatat. Penyelesaian pembayaran mengikuti ketentuan penyelenggara.',
      '==========================================',
    ];
    const blob = new Blob([lines.join('\n')], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `EventJogja-${tiket.kode_tiket}.txt`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  }

  if (!user) return null;

  return (
    <DashboardLayout
      customTitle={isJustBooked ? 'Pemesanan Berhasil & E-Ticket' : 'Detail E-Ticket'}
      customSubtitle="Simpan atau cetak kode tiket unik resmi Anda sebelum menghadiri acara."
    >
      <div className="print:hidden">
        <Breadcrumb
          items={[
            { label: 'Tiket Saya', to: '/tiket-saya' },
            { label: tiket?.kode_tiket || `Tiket #${id}` },
          ]}
        />
      </div>

      {loading ? (
        <div className="max-w-xl space-y-4" aria-busy="true">
          <Skeleton className="h-24 w-full rounded-2xl" />
          <Skeleton className="h-72 w-full rounded-[24px]" />
        </div>
      ) : forbidden ? (
        <ForbiddenView backTo={getHomePathForRole(user.peran)} />
      ) : notFound ? (
        <NotFoundView
          title="E-Ticket Tidak Ditemukan"
          description="Tiket yang Anda cari tidak tersedia atau tidak valid."
          backTo="/tiket-saya"
        />
      ) : errorMsg || !tiket ? (
        <ErrorState
          title="Gagal Memuat Detail E-Ticket"
          message={errorMsg || 'Terjadi kesalahan saat memuat tiket.'}
          isNetwork={isNetworkErr}
          onRetry={() => void loadTicket()}
        />
      ) : (
        <div className="max-w-2xl space-y-6">
          {isJustBooked && (
            <div className="print:hidden">
              <StateAlert
                variant="success"
                title="Pemesanan Tiket Berhasil Dicatat!"
                message={`E-ticket Anda dengan kode ${tiket.kode_tiket} telah tersimpan di riwayat pemesanan.`}
              />
            </div>
          )}

          {/* Kartu E-Ticket Utama sesuai Figma Article - E-tiket */}
          <article className="overflow-hidden rounded-[24px] border border-[#E1E7DF] bg-white shadow-lg print:border print:shadow-none">
            {/* Header Hijau Tua Figma (#2D5241) */}
            <div className="bg-[#2D5241] p-6 text-[#F7F8FB] sm:p-7">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 text-xs font-bold tracking-wider text-[#E8C27A] uppercase">
                  <Ticket className="h-4 w-4" aria-hidden="true" />
                  E-Tiket Resmi EventJogja
                </span>
                <span className="rounded-full bg-white/15 px-3 py-0.5 text-xs font-semibold text-[#F7F8FB]">
                  ID Pesanan #{tiket.id_tiket}
                </span>
              </div>

              <h2 className="mt-3 font-editorial text-3xl font-bold text-white sm:text-4xl">{tiket.nama_event}</h2>

              <ul className="mt-4 space-y-1.5 text-sm text-[#DCE5D6]">
                <li className="flex items-center gap-2">
                  <Calendar className="h-4 w-4 shrink-0 text-[#E8C27A]" aria-hidden="true" />
                  <span>{formatRentangTanggal(tiket.tanggal_mulai, tiket.tanggal_selesai)}</span>
                </li>
                <li className="flex items-center gap-2">
                  <MapPin className="h-4 w-4 shrink-0 text-[#E8C27A]" aria-hidden="true" />
                  <span>{tiket.lokasi}</span>
                </li>
              </ul>
            </div>

            {/* Pemisah Perforasi Tiket */}
            <div className="ticket-perforation bg-white px-6 py-6 sm:px-7">
              {/* Blok Kode Tiket Unik Monospace */}
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#DCE5D6] bg-[#FAF7F2] px-4 py-3.5">
                <div>
                  <p className="text-[11px] font-bold tracking-wider text-[#5A6860] uppercase">Kode Tiket Unik</p>
                  <p className="font-mono-code mt-0.5 text-xl font-bold tracking-wide text-[#16261F] sm:text-2xl">
                    {tiket.kode_tiket}
                  </p>
                </div>
                <Button variant="outline" size="sm" onClick={() => void handleCopyCode()} className="print:hidden">
                  <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                  Salin Kode
                </Button>
              </div>

              {/* Detail Pemesanan */}
              <dl className="mt-6 grid grid-cols-1 gap-4 text-sm sm:grid-cols-2">
                <div>
                  <dt className="text-xs text-[#585E69]">Pemesan</dt>
                  <dd className="mt-0.5 font-bold text-[#16261F]">{tiket.nama_pemesan || user.nama}</dd>
                  <dd className="text-xs text-[#5A6860]">{tiket.email_pemesan || user.email}</dd>
                </div>
                <div>
                  <dt className="text-xs text-[#585E69]">Penyelenggara</dt>
                  <dd className="mt-0.5 font-bold text-[#16261F]">{tiket.penyelenggara || '—'}</dd>
                </div>
                <div>
                  <dt className="text-xs text-[#585E69]">Jumlah Tiket</dt>
                  <dd className="mt-0.5 font-bold text-[#16261F]">{tiket.jumlah} orang / tiket</dd>
                </div>
                <div>
                  <dt className="text-xs text-[#585E69]">Harga Satuan (Saat Pesan)</dt>
                  <dd className="mt-0.5 font-bold text-[#16261F]">{formatRupiah(tiket.harga_satuan)}</dd>
                </div>
                <div>
                  <dt className="text-xs text-[#585E69]">Total Harga Pesanan</dt>
                  <dd className="mt-0.5 text-lg font-bold text-[#2D5241]">
                    {tiket.total === 0 ? 'Gratis' : formatRupiahAngka(tiket.total)}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs text-[#585E69]">Waktu Pemesanan</dt>
                  <dd className="mt-0.5 font-semibold text-[#16261F]">{formatDateTime(tiket.tanggal_pesan)}</dd>
                </div>
              </dl>

              {/* Status Jujur tanpa klaim payment gateway atau check-in */}
              <div className="mt-6 flex items-start gap-2.5 rounded-2xl border border-[#E1E7DF] bg-[#FAF7F2] p-3.5 text-xs leading-relaxed text-[#5A6860]">
                {tiket.total === 0 ? (
                  <>
                    <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#23563B]" aria-hidden="true" />
                    <div>
                      <StatusBadge tone="success">Tiket Gratis Terbit</StatusBadge>
                      <p className="mt-1">Tunjukkan kode tiket unik di atas kepada panitia saat memasuki lokasi acara.</p>
                    </div>
                  </>
                ) : (
                  <>
                    <Info className="mt-0.5 h-4 w-4 shrink-0 text-[#8B672D]" aria-hidden="true" />
                    <div>
                      <StatusBadge tone="gold">Pesanan Tercatat</StatusBadge>
                      <p className="mt-1">
                        Kode e-tiket resmi telah tercatat. Verifikasi pembayaran dilakukan langsung bersama penyelenggara sesuai ketentuan acara.
                      </p>
                    </div>
                  </>
                )}
              </div>
            </div>
          </article>

          {/* Aksi Cetak / Unduh & Navigasi */}
          <div className="flex flex-wrap items-center justify-between gap-3 print:hidden">
            <div className="flex flex-wrap gap-2.5">
              <Button variant="primary" onClick={() => window.print()}>
                <Printer className="h-4 w-4" aria-hidden="true" />
                Cetak / Simpan PDF
              </Button>
              <Button variant="outline" onClick={handleDownloadReceipt}>
                <Download className="h-4 w-4" aria-hidden="true" />
                Unduh Bukti (.txt)
              </Button>
            </div>
            <div className="flex flex-wrap gap-2">
              <Link to="/tiket-saya">
                <Button variant="ghost" size="sm">
                  <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
                  Riwayat Tiket
                </Button>
              </Link>
              <Link to={`/events/${tiket.id_event}`}>
                <Button variant="ghost" size="sm">
                  Detail Event
                </Button>
              </Link>
            </div>
          </div>
        </div>
      )}
    </DashboardLayout>
  );
}
