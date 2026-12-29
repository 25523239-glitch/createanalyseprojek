import { useEffect, useRef, useState } from 'react';
import { ArrowLeft, ArrowRight, CheckCircle2, Info, Minus, Plus, ShieldCheck } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { ApiError } from '../../lib/apiClient';
import { ticketService } from '../../services/ticketService';
import type { EventItem, TiketItem } from '../../types/api';
import { formatRentangTanggal, formatRupiah, formatRupiahAngka } from '../../utils/format';
import { Button } from '../ui/Button';
import { StateAlert } from '../ui/FeedbackStates';
import { Modal } from '../ui/Modal';

interface TicketBookingModalProps {
  open: boolean;
  event: EventItem;
  onClose: () => void;
  onSuccess: (tiket: TiketItem) => void;
}

function generateIdempotencyKey(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `ej-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}

export function TicketBookingModal({ open, event, onClose, onSuccess }: TicketBookingModalProps) {
  const { user } = useAuth();
  const { showToast } = useToast();

  const maxAllowed = Math.max(1, Math.min(20, event.sisa_tiket ?? 20));
  const [step, setStep] = useState<'pesanan' | 'konfirmasi'>('pesanan');
  const [jumlahInput, setJumlahInput] = useState<string>('1');
  const [validationError, setValidationError] = useState<string | null>(null);
  const [apiError, setApiError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  // Kunci idempotency unik per sesi pemesanan agar repeated request tidak menciptakan tiket ganda.
  const idempotencyKeyRef = useRef<string>(generateIdempotencyKey());
  const inFlightRef = useRef<boolean>(false);

  useEffect(() => {
    if (open) {
      setStep('pesanan');
      setJumlahInput('1');
      setValidationError(null);
      setApiError(null);
      setSubmitting(false);
      inFlightRef.current = false;
      idempotencyKeyRef.current = generateIdempotencyKey();
    }
  }, [open, event.id_event]);

  const parsedJumlah = Number(jumlahInput);
  const isValidJumlah =
    jumlahInput.trim() !== '' &&
    Number.isInteger(parsedJumlah) &&
    parsedJumlah >= 1 &&
    parsedJumlah <= maxAllowed;

  const subtotal = isValidJumlah ? parsedJumlah * event.harga_tiket : 0;

  function validateJumlah(raw: string): string | null {
    if (!raw.trim()) return 'Jumlah tiket wajib diisi.';
    const num = Number(raw);
    if (!Number.isInteger(num) || Number.isNaN(num)) return 'Jumlah tiket harus berupa bilangan bulat.';
    if (num < 1) return 'Minimal pemesanan adalah 1 tiket.';
    if (num > 20) return 'Maksimal 20 tiket per transaksi sesuai aturan sistem.';
    if (event.sisa_tiket !== null && num > event.sisa_tiket) {
      return `Kuota tidak mencukupi (tersisa ${event.sisa_tiket} tiket).`;
    }
    return null;
  }

  function handleChangeJumlah(nextRaw: string) {
    setJumlahInput(nextRaw);
    setValidationError(validateJumlah(nextRaw));
    setApiError(null);
    // Reset idempotency key apabila jumlah berubah sebelum submit
    idempotencyKeyRef.current = generateIdempotencyKey();
  }

  function handleGoConfirm() {
    const err = validateJumlah(jumlahInput);
    setValidationError(err);
    if (err) return;
    setApiError(null);
    setStep('konfirmasi');
  }

  async function handleConfirmSubmit() {
    if (inFlightRef.current || submitting) return;
    const err = validateJumlah(jumlahInput);
    if (err) {
      setValidationError(err);
      setStep('pesanan');
      return;
    }

    inFlightRef.current = true;
    setSubmitting(true);
    setApiError(null);

    try {
      const res = await ticketService.book(
        { id_event: event.id_event, jumlah: parsedJumlah },
        idempotencyKeyRef.current,
      );
      showToast({
        title: 'Pemesanan Tiket Berhasil',
        message: `Kode e-tiket ${res.data.kode_tiket} telah diterbitkan.`,
        variant: 'success',
      });
      onSuccess(res.data);
    } catch (error) {
      if (error instanceof ApiError) {
        setApiError(error.message);
      } else {
        setApiError('Pemesanan gagal diproses. Silakan coba beberapa saat lagi.');
      }
    } finally {
      inFlightRef.current = false;
      setSubmitting(false);
    }
  }

  if (!user) return null;

  return (
    <Modal
      open={open}
      onClose={submitting ? () => {} : onClose}
      title={event.nama_event}
      subtitle={`${formatRentangTanggal(event.tanggal_mulai, event.tanggal_selesai)} · ${event.lokasi}`}
      overline="PEMESANAN E-TIKET RESMI"
      size="md"
    >
      {/* Stepper 2 Langkah sesuai gaya Figma Modal Checkout */}
      <ol aria-label="Langkah pemesanan tiket" className="mb-5 grid grid-cols-2 gap-2">
        <li className="space-y-1.5">
          <div className="h-1.5 rounded-full bg-[#2D5241]" />
          <p className={`text-xs font-semibold ${step === 'pesanan' ? 'text-[#1F3A2E]' : 'text-[#585E69]'}`}>
            1. Pesanan
          </p>
        </li>
        <li className="space-y-1.5">
          <div className={`h-1.5 rounded-full ${step === 'konfirmasi' ? 'bg-[#2D5241]' : 'bg-[#E9EBEF]'}`} />
          <p className={`text-xs font-semibold ${step === 'konfirmasi' ? 'text-[#1F3A2E]' : 'text-[#585E69]'}`}>
            2. Konfirmasi &amp; Terbit
          </p>
        </li>
      </ol>

      {apiError && (
        <StateAlert variant="error" title="Pemesanan Tidak Dapat Diproses" message={apiError} className="mb-4" />
      )}

      {step === 'pesanan' ? (
        <div className="space-y-5">
          {/* Jenis & Harga Tiket Tunggal dari Backend */}
          <div className="rounded-[16px] border border-[#2D5241]/30 bg-[#F2F6F1]/70 p-4">
            <div className="flex items-center justify-between gap-3">
              <div>
                <p className="text-sm font-bold text-[#16261F]">Tiket Reguler Event</p>
                <p className="mt-0.5 text-xs text-[#5A6860]">
                  Kuota tersisa: <span className="font-semibold text-[#16261F]">{event.sisa_tiket ?? '—'} tiket</span>
                </p>
              </div>
              <p className="text-base font-bold text-[#2D5241]">{formatRupiah(event.harga_tiket)}</p>
            </div>
          </div>

          {/* Pemilihan Jumlah Tiket */}
          <div>
            <div className="flex items-center justify-between gap-4">
              <div>
                <label htmlFor="booking-qty" className="text-sm font-bold text-[#16261F]">
                  Jumlah tiket
                </label>
                <p className="text-xs text-[#5A6860]">Maksimal {maxAllowed} tiket per pesanan</p>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  aria-label="Kurangi jumlah tiket"
                  disabled={!isValidJumlah || parsedJumlah <= 1}
                  onClick={() => handleChangeJumlah(String(Math.max(1, (parsedJumlah || 1) - 1)))}
                  className="flex h-11 w-11 items-center justify-center rounded-full border border-[#E1E7DF] bg-white text-[#16261F] transition-colors hover:bg-[#183B2B] hover:text-white disabled:cursor-not-allowed disabled:opacity-40"
                >
                  <Minus className="h-4 w-4" aria-hidden="true" />
                </button>
                <input
                  id="booking-qty"
                  type="number"
                  min={1}
                  max={maxAllowed}
                  step={1}
                  value={jumlahInput}
                  onChange={(e) => handleChangeJumlah(e.target.value)}
                  className="font-mono-code min-h-[40px] w-16 rounded-xl border border-[#E1E7DF] bg-white py-1.5 text-center text-sm font-bold text-[#16261F] focus:border-[#2D5241] focus:outline-none"
                />
                <button
                  type="button"
                  aria-label="Tambah jumlah tiket"
                  disabled={isValidJumlah && parsedJumlah >= maxAllowed}
                  onClick={() => handleChangeJumlah(String(Math.min(maxAllowed, (parsedJumlah || 0) + 1)))}
                  className="flex h-11 w-11 items-center justify-center rounded-full border border-[#E1E7DF] bg-white text-[#16261F] transition-colors hover:bg-[#183B2B] hover:text-white disabled:cursor-not-allowed disabled:opacity-40"
                >
                  <Plus className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>
            </div>
            {validationError && (
              <p role="alert" className="mt-2 text-xs font-medium text-[#9F2D22]">
                {validationError}
              </p>
            )}
          </div>

          {/* Identitas Pemesan dari Sesi Login */}
          <div className="rounded-[16px] border border-[#E1E7DF] bg-[#FAF7F2] p-4">
            <p className="text-xs font-bold tracking-wider text-[#8B672D] uppercase">DATA PEMESAN (AKUN LOGIN)</p>
            <dl className="mt-2 space-y-1 text-xs">
              <div className="flex justify-between gap-2">
                <dt className="text-[#5A6860]">Nama Pemesan</dt>
                <dd className="font-bold text-[#16261F]">{user.nama}</dd>
              </div>
              <div className="flex justify-between gap-2">
                <dt className="text-[#5A6860]">Email Akun</dt>
                <dd className="font-semibold text-[#16261F]">{user.email}</dd>
              </div>
            </dl>
          </div>

          {/* Subtotal */}
          <div className="flex items-center justify-between rounded-[16px] bg-[#E9EBEF] px-4 py-3.5">
            <span className="text-sm font-medium text-[#585E69]">Total Estimasi</span>
            <span className="text-lg font-bold text-[#2D5241]">
              {event.harga_tiket === 0 ? 'Gratis (Rp 0)' : formatRupiahAngka(subtotal)}
            </span>
          </div>

          <Button
            variant="secondary"
            size="lg"
            fullWidth
            disabled={!isValidJumlah}
            onClick={handleGoConfirm}
          >
            Lanjut ke Konfirmasi
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Button>
        </div>
      ) : (
        <div className="space-y-5">
          {/* Ringkasan Pemesanan */}
          <div className="rounded-[16px] border border-[#E1E7DF] bg-[#FAF7F2] p-4 text-sm">
            <p className="mb-3 text-xs font-bold tracking-wider text-[#8B672D] uppercase">RINGKASAN PEMESANAN</p>
            <dl className="space-y-2 text-xs sm:text-sm">
              <div className="flex justify-between gap-4">
                <dt className="text-[#5A6860]">Event</dt>
                <dd className="text-right font-bold text-[#16261F]">{event.nama_event}</dd>
              </div>
              <div className="flex justify-between gap-4">
                <dt className="text-[#5A6860]">Penyelenggara</dt>
                <dd className="text-right font-semibold text-[#16261F]">{event.penyelenggara}</dd>
              </div>
              <div className="flex justify-between gap-4">
                <dt className="text-[#5A6860]">Pemesan</dt>
                <dd className="text-right font-semibold text-[#16261F]">{user.nama}</dd>
              </div>
              <div className="flex justify-between gap-4">
                <dt className="text-[#5A6860]">Jumlah Tiket</dt>
                <dd className="font-mono-code font-bold text-[#16261F]">{parsedJumlah} tiket</dd>
              </div>
              <div className="flex justify-between gap-4">
                <dt className="text-[#5A6860]">Harga Satuan</dt>
                <dd className="font-semibold text-[#16261F]">{formatRupiah(event.harga_tiket)}</dd>
              </div>
              <div className="flex justify-between gap-4 border-t border-[#E1E7DF] pt-2.5 text-base">
                <dt className="font-bold text-[#16261F]">Total Harga</dt>
                <dd className="font-bold text-[#2D5241]">
                  {event.harga_tiket === 0 ? 'Gratis' : formatRupiahAngka(subtotal)}
                </dd>
              </div>
            </dl>
          </div>

          {/* Keterangan Jujur Sesuai Aturan Bisnis (Tanpa Simulasi Pembayaran Palsu) */}
          <div className="flex items-start gap-2.5 rounded-2xl border border-[#EAD4A5] bg-[#FDF6E9] p-3.5 text-xs leading-relaxed text-[#705218]">
            {event.harga_tiket === 0 ? (
              <>
                <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-[#23563B]" aria-hidden="true" />
                <span>
                  Acara ini tidak dipungut biaya (Gratis). Kode e-tiket unik resmi akan langsung terbit setelah Anda mengonfirmasi pesanan.
                </span>
              </>
            ) : (
              <>
                <Info className="mt-0.5 h-4 w-4 shrink-0 text-[#705218]" aria-hidden="true" />
                <span>
                  <strong>Catatan Pemesanan:</strong> Aplikasi saat ini mencatat pemesanan dan menerbitkan kode tiket unik resmi tanpa integrasi payment gateway daring. Penyelesaian biaya tiket dilakukan sesuai mekanisme penyelenggara.
                </span>
              </>
            )}
          </div>

          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
            <Button variant="outline" disabled={submitting} onClick={() => setStep('pesanan')}>
              <ArrowLeft className="h-4 w-4" aria-hidden="true" />
              Kembali
            </Button>
            <Button variant="secondary" loading={submitting} className="whitespace-nowrap" onClick={() => void handleConfirmSubmit()}>
              <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
              Konfirmasi Pesanan
            </Button>
          </div>
        </div>
      )}
    </Modal>
  );
}
