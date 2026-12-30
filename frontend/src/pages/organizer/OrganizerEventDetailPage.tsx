import { useCallback, useEffect, useState } from 'react';
import {
  ArrowLeft,
  CalendarDays,
  Edit3,
  ExternalLink,
  FileCheck2,
  FileText,
  Handshake,
  MapPin,
  Ticket,
  Trash2,
  Users,
} from 'lucide-react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { DashboardLayout } from '../../components/layout/DashboardLayout';
import { DigitalPermitPreviewModal } from '../../components/permits/DigitalPermitPreviewModal';
import { Button } from '../../components/ui/Button';
import { EmptyState, ErrorState, ForbiddenView, NotFoundView, Skeleton, StateAlert } from '../../components/ui/FeedbackStates';
import { ConfirmDialog, Modal } from '../../components/ui/Modal';
import { ApprovalBadge, LifecycleBadge } from '../../components/ui/StatusBadge';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { ApiError } from '../../lib/apiClient';
import { approvalService } from '../../services/approvalService';
import { eventService } from '../../services/eventService';
import type { EventItem, IzinItem, KerjaSamaItem, PemesanTiketItem } from '../../types/api';
import {
  formatAngka,
  formatDateTime,
  formatRentangTanggal,
  formatRupiah,
  formatRupiahAngka,
  formatTanggal,
} from '../../utils/format';

export function OrganizerEventDetailPage() {
  const { id } = useParams<{ id: string }>();
  const { user } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [event, setEvent] = useState<EventItem | null>(null);
  const [permits, setPermits] = useState<IzinItem[]>([]);
  const [cooperations, setCooperations] = useState<KerjaSamaItem[]>([]);
  const [recentOrders, setRecentOrders] = useState<PemesanTiketItem[]>([]);
  const [totalOrders, setTotalOrders] = useState(0);

  const [loading, setLoading] = useState(true);
  const [status, setStatus] = useState<'ok' | 'not_found' | 'forbidden' | 'error'>('ok');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const [submittingPermit, setSubmittingPermit] = useState(false);
  const [confirmDeleteOpen, setConfirmDeleteOpen] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [deleteBlockedMsg, setDeleteBlockedMsg] = useState<string | null>(null);
  const [previewPermit, setPreviewPermit] = useState<IzinItem | null>(null);

  const loadDetail = useCallback(async () => {
    if (!id) return;
    setLoading(true);
    setStatus('ok');
    setErrorMsg(null);
    try {
      const evRes = await eventService.getById(id);
      const ev = evRes.data;
      if (user && ev.id_penyelenggara !== user.id_pengguna) {
        setStatus('forbidden');
        return;
      }
      setEvent(ev);

      const [izinRes, ksRes, ordersRes] = await Promise.all([
        approvalService.listPermits({ id_event: ev.id_event, limit: 20 }),
        approvalService.listCooperations({ id_event: ev.id_event, limit: 20 }),
        eventService.getOrders(ev.id_event, { limit: 5 }),
      ]);
      setPermits(izinRes.data);
      setCooperations(ksRes.data);
      setRecentOrders(ordersRes.data);
      setTotalOrders(ordersRes.meta?.total ?? ordersRes.data.length);
    } catch (err) {
      if (err instanceof ApiError) {
        if (err.status === 404) setStatus('not_found');
        else if (err.status === 403) setStatus('forbidden');
        else {
          setStatus('error');
          setErrorMsg(err.message);
        }
      } else {
        setStatus('error');
        setErrorMsg('Gagal memuat detail event.');
      }
    } finally {
      setLoading(false);
    }
  }, [id, user]);

  useEffect(() => {
    void loadDetail();
  }, [loadDetail]);

  const canSubmitPermit =
    event !== null && event.status_izin !== 'diajukan' && event.status_izin !== 'disetujui';

  async function handleQuickSubmitPermit() {
    if (!event || !canSubmitPermit || submittingPermit) return;
    setSubmittingPermit(true);
    try {
      await approvalService.submitPermit(event.id_event);
      showToast({
        title: 'Pengajuan izin dikirim',
        message: `Pengajuan izin untuk "${event.nama_event}" kini menunggu verifikasi Staf Dinas Pariwisata.`,
        variant: 'success',
      });
      await loadDetail();
    } catch (err) {
      showToast({
        title: 'Pengajuan izin gagal',
        message: err instanceof ApiError ? err.message : 'Terjadi kesalahan pada server.',
        variant: 'error',
      });
    } finally {
      setSubmittingPermit(false);
    }
  }

  async function handleDelete() {
    if (!event || deleting) return;
    setDeleting(true);
    try {
      await eventService.remove(event.id_event);
      showToast({
        title: 'Event dihapus',
        message: `Event "${event.nama_event}" telah berhasil dihapus.`,
        variant: 'success',
      });
      navigate('/penyelenggara/event');
    } catch (err) {
      setConfirmDeleteOpen(false);
      if (err instanceof ApiError && err.status === 409) {
        setDeleteBlockedMsg(err.message);
      } else {
        showToast({
          title: 'Gagal menghapus event',
          message: err instanceof ApiError ? err.message : 'Terjadi kesalahan pada server.',
          variant: 'error',
        });
      }
    } finally {
      setDeleting(false);
    }
  }

  return (
    <DashboardLayout
      customTitle={event ? event.nama_event : 'Detail Event Penyelenggara'}
      customSubtitle="Kelola informasi acara, pantau status perizinan, kerja sama penjualan tiket, dan ringkasan pemesanan."
      breadcrumbs={[
        { label: 'Beranda', to: '/' },
        { label: 'Dashboard', to: '/penyelenggara' },
        { label: 'Event Saya', to: '/penyelenggara/event' },
        { label: event?.nama_event ?? 'Detail Event' },
      ]}
    >
      {loading ? (
        <div className="space-y-5">
          <Skeleton className="h-44 w-full rounded-[24px]" />
          <div className="grid gap-4 md:grid-cols-2">
            <Skeleton className="h-52 w-full rounded-[24px]" />
            <Skeleton className="h-52 w-full rounded-[24px]" />
          </div>
        </div>
      ) : status === 'not_found' ? (
        <NotFoundView
          title="Event tidak ditemukan"
          description="Event yang Anda cari tidak tersedia atau telah dihapus."
          backTo="/penyelenggara/event"
        />
      ) : status === 'forbidden' ? (
        <ForbiddenView backTo="/penyelenggara/event" />
      ) : status === 'error' || !event ? (
        <ErrorState message={errorMsg || 'Gagal memuat detail event.'} onRetry={loadDetail} />
      ) : (
        <div className="space-y-6">
          {/* Top Bar */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <Link to="/penyelenggara/event">
              <Button variant="outline" size="sm">
                <ArrowLeft className="h-4 w-4" aria-hidden="true" />
                Kembali ke Event Saya
              </Button>
            </Link>
            <div className="flex flex-wrap items-center gap-2">
              {event.status_izin === 'disetujui' && (
                <Link to={`/events/${event.id_event}`}>
                  <Button variant="ghost" size="sm">
                    <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                    Halaman Publik
                  </Button>
                </Link>
              )}
              <Link to={`/penyelenggara/event/${event.id_event}/edit`}>
                <Button variant="outline" size="sm">
                  <Edit3 className="h-3.5 w-3.5" aria-hidden="true" />
                  Edit Event
                </Button>
              </Link>
              <Button variant="danger" size="sm" onClick={() => setConfirmDeleteOpen(true)}>
                <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                Hapus
              </Button>
            </div>
          </div>

          {/* Rejection alert jika izin terakhir ditolak */}
          {event.status_izin === 'ditolak' && (
            <StateAlert
              variant="error"
              title="Pengajuan izin terakhir ditolak oleh Dinas Pariwisata"
              message={
                event.catatan_izin
                  ? `Catatan penolakan: "${event.catatan_izin}". Anda dapat memperbaiki data event lalu mengajukan izin ulang.`
                  : 'Anda dapat meninjau kembali detail event dan mengajukan izin ulang.'
              }
            />
          )}

          {/* Ringkasan Informasi Event */}
          <section className="rounded-[24px] border border-[#E1E7DF] bg-white p-6 shadow-xs sm:p-7">
            <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[#E1E7DF] pb-5">
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <LifecycleBadge status={event.status_siklus} />
                  <ApprovalBadge status={event.status_izin} />
                </div>
                <h2 className="mt-2 font-editorial text-3xl font-bold text-[#16261F]">{event.nama_event}</h2>
                <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-sm text-[#5A6860]">
                  <span className="inline-flex items-center gap-1.5">
                    <MapPin className="h-4 w-4 text-[#8B672D]" aria-hidden="true" />
                    {event.lokasi}
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <CalendarDays className="h-4 w-4 text-[#8B672D]" aria-hidden="true" />
                    {formatRentangTanggal(event.tanggal_mulai, event.tanggal_selesai)}
                  </span>
                  <span className="inline-flex items-center gap-1.5 font-semibold text-[#1F3A2E]">
                    <Ticket className="h-4 w-4 text-[#2D5241]" aria-hidden="true" />
                    {formatRupiah(event.harga_tiket)}
                  </span>
                </div>
              </div>

              <div className="flex flex-wrap gap-2">
                <Button
                  variant="primary"
                  size="sm"
                  disabled={!canSubmitPermit}
                  loading={submittingPermit}
                  onClick={handleQuickSubmitPermit}
                >
                  <FileCheck2 className="h-4 w-4" aria-hidden="true" />
                  {event.status_izin === 'ditolak'
                    ? 'Ajukan Ulang Izin'
                    : event.status_izin === 'disetujui'
                      ? 'Izin Sudah Disetujui'
                      : event.status_izin === 'diajukan'
                        ? 'Izin Sedang Diproses'
                        : 'Ajukan Izin Event'}
                </Button>
                <Link to={`/penyelenggara/kerja-sama?id_event=${event.id_event}`}>
                  <Button variant="accent" size="sm">
                    <Handshake className="h-4 w-4" aria-hidden="true" />
                    Kerja Sama Tiket
                  </Button>
                </Link>
              </div>
            </div>

            <div className="mt-5 grid gap-6 lg:grid-cols-12">
              <div className="lg:col-span-7">
                <h3 className="text-xs font-bold tracking-widest text-[#8B672D] uppercase">Deskripsi Acara</h3>
                <p className="mt-2 whitespace-pre-line text-sm leading-relaxed text-[#2C2621]">
                  {event.deskripsi || 'Belum ada deskripsi yang ditambahkan untuk event ini.'}
                </p>
              </div>
              <div className="grid grid-cols-2 gap-3 lg:col-span-5">
                <div className="rounded-2xl border border-[#E1E7DF] bg-[#FAF7F2] p-4">
                  <p className="text-[11px] font-bold tracking-wide text-[#5A6860] uppercase">Status Izin</p>
                  <div className="mt-2">
                    <ApprovalBadge status={event.status_izin} />
                  </div>
                </div>
                <div className="rounded-2xl border border-[#E1E7DF] bg-[#FAF7F2] p-4">
                  <p className="text-[11px] font-bold tracking-wide text-[#5A6860] uppercase">Kerja Sama Tiket</p>
                  <div className="mt-2">
                    <ApprovalBadge status={event.status_kerja_sama} />
                  </div>
                </div>
                <div className="rounded-2xl border border-[#E1E7DF] bg-[#FAF7F2] p-4">
                  <p className="text-[11px] font-bold tracking-wide text-[#5A6860] uppercase">Tiket Dipesan</p>
                  <p className="mt-1 text-xl font-bold text-[#16261F]">{formatAngka(event.tiket_terjual)}</p>
                  <p className="text-[11px] text-[#5A6860]">
                    {event.kuota_tiket !== null ? `dari kuota ${formatAngka(event.kuota_tiket)}` : 'Belum ada kuota'}
                  </p>
                </div>
                <div className="rounded-2xl border border-[#E1E7DF] bg-[#FAF7F2] p-4">
                  <p className="text-[11px] font-bold tracking-wide text-[#5A6860] uppercase">Publikasi Wisatawan</p>
                  <p className="mt-1 text-sm font-bold text-[#16261F]">
                    {event.status_izin === 'disetujui' ? 'Tampil di Publik' : 'Belum Dipublikasikan'}
                  </p>
                  <p className="text-[11px] text-[#5A6860]">
                    {event.bisa_dipesan ? 'Tiket dapat dipesan' : 'Pemesanan belum aktif'}
                  </p>
                </div>
              </div>
            </div>
          </section>

          {/* Riwayat Izin & Kerja Sama Tiket */}
          <div className="grid gap-6 lg:grid-cols-2">
            <section className="rounded-[24px] border border-[#E1E7DF] bg-white p-6 shadow-xs">
              <div className="flex items-center justify-between gap-2 border-b border-[#E1E7DF] pb-3">
                <h3 className="font-editorial text-2xl font-bold text-[#16261F]">Riwayat Pengajuan Izin</h3>
                <Link to="/penyelenggara/izin" className="text-xs font-semibold text-[#2D5241] hover:underline">
                  Kelola Izin
                </Link>
              </div>
              {permits.length === 0 ? (
                <div className="mt-4">
                  <EmptyState
                    title="Belum ada pengajuan izin"
                    description="Ajukan izin pelaksanaan agar event ini dapat diverifikasi dan dipublikasikan ke wisatawan."
                  />
                </div>
              ) : (
                <ul className="mt-4 space-y-3">
                  {permits.map((p) => (
                    <li key={p.id_izin} className="rounded-2xl border border-[#E1E7DF] bg-[#FAF7F2]/60 p-4 text-xs">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="font-bold text-[#16261F]">Pengajuan #{p.id_izin}</span>
                        <div className="flex flex-wrap items-center gap-1.5">
                          <ApprovalBadge status={p.status} />
                          {p.status === 'disetujui' && (
                            <button
                              type="button"
                              onClick={() => setPreviewPermit(p)}
                              className="inline-flex min-h-[28px] items-center gap-1 rounded-full border border-[#23563B]/35 bg-[#F2F6F1] px-2.5 py-0.5 text-[11px] font-bold text-[#23563B] transition-colors duration-150 hover:bg-[#23563B] hover:text-white"
                            >
                              <FileText className="h-3 w-3 shrink-0" aria-hidden="true" />
                              Surat Izin Terbit
                            </button>
                          )}
                        </div>
                      </div>
                      <p className="mt-1.5 text-[#5A6860]">
                        Diajukan: {formatTanggal(p.tanggal_pengajuan)}
                        {p.tanggal_diproses ? ` · Diproses: ${formatTanggal(p.tanggal_diproses)}` : ''}
                      </p>
                      {p.diproses_oleh && <p className="mt-0.5 text-[#5A6860]">Verifikator: {p.diproses_oleh}</p>}
                      {p.catatan && (
                        <p className="mt-2 rounded-lg border border-[#E1E7DF] bg-white px-3 py-2 text-[#16261F]">
                          <strong>Catatan:</strong> {p.catatan}
                        </p>
                      )}
                    </li>
                  ))}
                </ul>
              )}
            </section>

            <section className="rounded-[24px] border border-[#E1E7DF] bg-white p-6 shadow-xs">
              <div className="flex items-center justify-between gap-2 border-b border-[#E1E7DF] pb-3">
                <h3 className="font-editorial text-2xl font-bold text-[#16261F]">Riwayat Kerja Sama Tiket</h3>
                <Link
                  to={`/penyelenggara/kerja-sama?id_event=${event.id_event}`}
                  className="text-xs font-semibold text-[#2D5241] hover:underline"
                >
                  Kelola Kerja Sama
                </Link>
              </div>
              {cooperations.length === 0 ? (
                <div className="mt-4">
                  <EmptyState
                    title="Belum ada kerja sama tiket"
                    description="Ajukan kerja sama penjualan tiket untuk menentukan kuota tiket yang dapat dipesan wisatawan."
                  />
                </div>
              ) : (
                <ul className="mt-4 space-y-3">
                  {cooperations.map((ks) => (
                    <li
                      key={ks.id_kerja_sama}
                      className="rounded-2xl border border-[#E1E7DF] bg-[#FAF7F2]/60 p-4 text-xs"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-bold text-[#16261F]">
                          Kuota {formatAngka(ks.jumlah_tiket_diajukan)} tiket
                        </span>
                        <ApprovalBadge status={ks.status} />
                      </div>
                      <p className="mt-1.5 text-[#5A6860]">
                        Diajukan: {formatTanggal(ks.tanggal_pengajuan)}
                        {ks.tanggal_diproses ? ` · Diproses: ${formatTanggal(ks.tanggal_diproses)}` : ''}
                      </p>
                      {ks.diproses_oleh && <p className="mt-0.5 text-[#5A6860]">Verifikator: {ks.diproses_oleh}</p>}
                      {ks.keterangan && <p className="mt-1.5 text-[#16261F]">Keterangan: {ks.keterangan}</p>}
                    </li>
                  ))}
                </ul>
              )}
            </section>
          </div>

          {/* Pratinjau Pemesan Tiket Event Ini */}
          <section className="rounded-[24px] border border-[#E1E7DF] bg-white p-6 shadow-xs">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E1E7DF] pb-4">
              <div>
                <h3 className="font-editorial text-2xl font-bold text-[#16261F]">
                  Pemesan Tiket Event Ini ({formatAngka(totalOrders)} transaksi)
                </h3>
                <p className="text-xs text-[#5A6860]">Menampilkan hingga 5 pemesanan terbaru pada event ini.</p>
              </div>
              <Link to={`/penyelenggara/pemesan?id_event=${event.id_event}`}>
                <Button variant="outline" size="sm">
                  <Users className="h-3.5 w-3.5" aria-hidden="true" />
                  Buka Monitoring Pemesan
                </Button>
              </Link>
            </div>

            {recentOrders.length === 0 ? (
              <div className="mt-4">
                <EmptyState
                  title="Belum ada pemesanan tiket"
                  description="Data pemesan akan muncul di sini setelah wisatawan memesan tiket event ini."
                />
              </div>
            ) : (
              <div className="mt-4 overflow-x-auto">
                <table className="min-w-full border-collapse text-sm">
                  <thead>
                    <tr className="border-b border-[#E1E7DF] bg-[#F1F5EF] text-left text-xs font-bold text-[#1F3A2E]">
                      <th className="px-3 py-2.5">Kode Tiket</th>
                      <th className="px-3 py-2.5">Pemesan</th>
                      <th className="px-3 py-2.5 text-right">Jumlah</th>
                      <th className="px-3 py-2.5 text-right">Total</th>
                      <th className="px-3 py-2.5">Tanggal Pesan</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#E1E7DF]">
                    {recentOrders.map((o) => (
                      <tr key={o.id_tiket}>
                        <td className="px-3 py-3 font-mono-code text-xs font-bold text-[#1F3A2E]">{o.kode_tiket}</td>
                        <td className="px-3 py-3">
                          <p className="font-semibold text-[#16261F]">{o.nama_pemesan}</p>
                          <p className="text-xs text-[#5A6860]">{o.email_pemesan}</p>
                        </td>
                        <td className="px-3 py-3 text-right font-semibold">{formatAngka(o.jumlah)}</td>
                        <td className="px-3 py-3 text-right font-semibold">{formatRupiahAngka(o.total)}</td>
                        <td className="px-3 py-3 text-xs text-[#5A6860]">{formatDateTime(o.tanggal_pesan)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        </div>
      )}

      <ConfirmDialog
        open={confirmDeleteOpen}
        onClose={() => !deleting && setConfirmDeleteOpen(false)}
        onConfirm={handleDelete}
        title="Hapus Event?"
        description={
          event
            ? `Apakah Anda yakin ingin menghapus event "${event.nama_event}"? Event yang masih memiliki pengajuan izin, kerja sama tiket, pesanan tiket, atau data dampak tidak dapat dihapus.`
            : ''
        }
        confirmLabel="Ya, Hapus Event"
        cancelLabel="Batal"
        variant="danger"
        loading={deleting}
      />

      <Modal
        open={Boolean(deleteBlockedMsg)}
        onClose={() => setDeleteBlockedMsg(null)}
        overline="ATURAN INTEGRITAS DATA (HTTP 409)"
        title="Event Tidak Dapat Dihapus"
        size="sm"
      >
        <div className="space-y-4">
          <StateAlert
            variant="warning"
            title="Data terkait masih aktif"
            message={
              deleteBlockedMsg ??
              'Event masih dirujuk oleh data pengajuan izin, kerja sama tiket, pemesanan tiket, atau data dampak.'
            }
          />
          <div className="flex justify-end">
            <Button variant="primary" size="sm" onClick={() => setDeleteBlockedMsg(null)}>
              Mengerti
            </Button>
          </div>
        </div>
      </Modal>
      <DigitalPermitPreviewModal
        open={Boolean(previewPermit)}
        permit={previewPermit}
        onClose={() => setPreviewPermit(null)}
      />
    </DashboardLayout>
  );
}
