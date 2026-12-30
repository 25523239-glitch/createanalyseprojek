import { useEffect, useId, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { AlertTriangle, FileDown, Printer, X } from 'lucide-react';
import type { IzinItem } from '../../types/api';
import { formatRupiah, formatTanggalPanjang } from '../../utils/format';
import { Button } from '../ui/Button';
import { StateAlert } from '../ui/FeedbackStates';

interface DigitalPermitPreviewModalProps {
  open: boolean;
  permit: IzinItem | null;
  onClose: () => void;
}

const FOCUSABLE_SELECTOR =
  'a[href], button:not([disabled]), textarea:not([disabled]), input:not([disabled]), select:not([disabled]), [tabindex]:not([tabindex="-1"])';

export function DigitalPermitPreviewModal({ open, permit, onClose }: DigitalPermitPreviewModalProps) {
  const titleId = useId();
  const dialogRef = useRef<HTMLDivElement>(null);
  const previousFocusRef = useRef<HTMLElement | null>(null);
  const printTimerRef = useRef<number | null>(null);
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;

  const [pdfHintVisible, setPdfHintVisible] = useState(false);

  useEffect(() => {
    if (!open) {
      if (printTimerRef.current !== null) {
        window.clearTimeout(printTimerRef.current);
        printTimerRef.current = null;
      }
      setPdfHintVisible(false);
      return;
    }

    previousFocusRef.current = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    document.body.classList.add('ej-printing-permit');

    const dialog = dialogRef.current;
    if (dialog && !dialog.contains(document.activeElement)) {
      const firstBtn = dialog.querySelector<HTMLElement>(FOCUSABLE_SELECTOR);
      if (firstBtn) firstBtn.focus();
      else dialog.focus();
    }

    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        onCloseRef.current();
        return;
      }
      if (e.key === 'Tab' && dialogRef.current) {
        const focusables = Array.from(dialogRef.current.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR));
        if (focusables.length === 0) {
          e.preventDefault();
          return;
        }
        const first = focusables[0];
        const last = focusables[focusables.length - 1];
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    };

    window.addEventListener('keydown', handleKey);
    return () => {
      window.removeEventListener('keydown', handleKey);
      if (printTimerRef.current !== null) {
        window.clearTimeout(printTimerRef.current);
        printTimerRef.current = null;
      }
      document.body.style.overflow = prevOverflow;
      document.body.classList.remove('ej-printing-permit');
      if (previousFocusRef.current && typeof previousFocusRef.current.focus === 'function') {
        previousFocusRef.current.focus();
      }
    };
  }, [open]);

  if (!open || !permit) return null;

  const refCode = `IZN-${String(permit.id_izin).padStart(4, '0')}`;
  const jadwalLengkap =
    permit.tanggal_mulai && permit.tanggal_selesai
      ? permit.tanggal_mulai.slice(0, 10) === permit.tanggal_selesai.slice(0, 10)
        ? formatTanggalPanjang(permit.tanggal_mulai)
        : `${formatTanggalPanjang(permit.tanggal_mulai)} s.d. ${formatTanggalPanjang(permit.tanggal_selesai)}`
      : 'Sesuai jadwal terdaftar pada data event';

  function handlePrint() {
    window.print();
  }

  function handleSavePdf() {
    setPdfHintVisible(true);
    if (printTimerRef.current !== null) {
      window.clearTimeout(printTimerRef.current);
    }
    printTimerRef.current = window.setTimeout(() => {
      printTimerRef.current = null;
      window.print();
    }, 60);
  }

  const modalContent = (
    <div
      className="ej-permit-portal fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-[#16261F]/70 p-2.5 backdrop-blur-[2px] sm:p-6"
      role="dialog"
      aria-modal="true"
      aria-labelledby={titleId}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        ref={dialogRef}
        tabIndex={-1}
        className="ej-permit-dialog ej-animate-modal relative my-auto w-full max-w-[880px] rounded-[20px] border border-[#E1E7DF] bg-[#F3F1EC] p-3.5 shadow-2xl focus:outline-none sm:p-6"
      >
        {/* Toolbar Kontrol Viewer (Disembunyikan saat Cetak / PDF) */}
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#E1E7DF] bg-white px-4 py-3 shadow-xs print:hidden">
          <div className="min-w-0">
            <p className="text-[11px] font-bold tracking-widest text-[#8B672D] uppercase">
              PRATINJAU DOKUMEN PERIZINAN ({refCode})
            </p>
            <h2 id={titleId} className="truncate font-editorial text-xl font-bold text-[#16261F] sm:text-2xl">
              Pratinjau Surat Izin Penyelenggaraan Event
            </h2>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {permit.status === 'disetujui' && (
              <>
                <Button variant="outline" size="sm" onClick={handlePrint}>
                  <Printer className="h-4 w-4" aria-hidden="true" />
                  Cetak
                </Button>
                <Button variant="primary" size="sm" onClick={handleSavePdf}>
                  <FileDown className="h-4 w-4" aria-hidden="true" />
                  Simpan PDF
                </Button>
              </>
            )}
            <button
              type="button"
              onClick={onClose}
              aria-label="Tutup pratinjau surat izin"
              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-full border border-[#E1E7DF] bg-[#FAF7F2] px-3.5 py-2 text-xs font-semibold text-[#16261F] transition-colors hover:bg-[#183B2B] hover:text-white"
            >
              <X className="h-4 w-4" aria-hidden="true" />
              Tutup
            </button>
          </div>
        </div>

        {pdfHintVisible && (
          <div className="mb-4 print:hidden">
            <StateAlert
              variant="info"
              title="Panduan Menyimpan Berkas PDF A4"
              message='Pada jendela cetak browser yang terbuka, ubah pilihan Destination / Printer menjadi "Save as PDF" atau "Simpan sebagai PDF" dengan ukuran kertas A4.'
            />
          </div>
        )}

        {permit.status !== 'disetujui' ? (
          <div className="rounded-2xl bg-white p-6">
            <StateAlert
              variant="warning"
              title="Pratinjau Surat Izin Belum Tersedia"
              message="Dokumen pratinjau surat izin hanya dapat dibuka untuk pengajuan yang telah memperoleh persetujuan verifikasi sistem."
            />
          </div>
        ) : (
          /* Lembar Dokumen Format A4 (210mm x 297mm proporsional, responsif di mobile) */
          <article
            aria-label="Lembar dokumen pratinjau surat izin format A4"
            className="ej-permit-sheet relative mx-auto w-full max-w-[794px] overflow-hidden rounded-lg border border-[#D4D8D2] bg-white px-5 py-7 text-[#111827] shadow-lg sm:px-12 sm:py-11"
          >
            {/* Watermark Diagonal Wajib (Tampil di layar & cetak tanpa menutupi keterbacaan teks) */}
            <div
              aria-hidden="true"
              className="ej-permit-watermark pointer-events-none absolute inset-0 z-30 flex items-center justify-center overflow-hidden p-4 select-none"
            >
              <p className="-rotate-24 rounded-xl border-2 border-dashed border-[#9F2D22]/25 px-5 py-3 text-center text-base font-extrabold tracking-widest text-[#9F2D22]/15 uppercase sm:text-2xl">
                SIMULASI AKADEMIK — TIDAK BERLAKU SEBAGAI IZIN
              </p>
            </div>

            {/* Banner Peringatan Simulasi di Atas Kop */}
            <div className="relative z-20 mb-5 flex items-center justify-center gap-2 rounded-lg border border-[#F3C6C1] bg-[#FEF2F2] px-3 py-2 text-center text-[11px] font-bold tracking-wide text-[#9F2D22]">
              <AlertTriangle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span>SIMULASI AKADEMIK — TIDAK BERLAKU SEBAGAI IZIN</span>
            </div>

            {/* Kop Resmi Pemerintah Kota Yogyakarta & Dinas Pariwisata */}
            <header className="relative z-20 border-b-4 border-double border-[#111827] pb-4 text-center">
              <p className="text-xs font-bold tracking-[0.18em] text-[#111827] uppercase sm:text-sm">
                PEMERINTAH KOTA YOGYAKARTA
              </p>
              <p className="mt-0.5 font-editorial text-xl font-bold tracking-wide text-[#111827] uppercase sm:text-3xl">
                DINAS PARIWISATA KOTA YOGYAKARTA
              </p>
              <p className="mt-1 text-[11px] leading-relaxed text-[#374151] sm:text-xs">
                Jl. Malioboro No. 56, Suryatmajan, Danurejan, Kota Yogyakarta, Daerah Istimewa Yogyakarta 55213
              </p>
              <p className="text-[11px] text-[#374151] sm:text-xs">
                Telepon (0274) 587486 · Pos-el: dispar@jogjakota.go.id · Laman: pariwisata.jogjakota.go.id
              </p>
            </header>

            {/* Judul Dokumen Administrasi */}
            <div className="relative z-20 mt-6 text-center">
              <h3 className="font-editorial text-lg font-bold tracking-wide text-[#111827] underline decoration-1 underline-offset-4 uppercase sm:text-2xl">
                SURAT IZIN PENYELENGGARAAN EVENT PARIWISATA
              </h3>
              <p className="mt-1.5 text-xs font-semibold text-[#374151]">
                Nomor Surat:{' '}
                <span className="font-mono-code font-normal">
                  Belum Tersedia (Belum Ada Penerbitan Nomor Resmi · Ref. Sistem: {refCode})
                </span>
              </p>
            </div>

            {/* Paragraf Pembuka */}
            <div className="relative z-20 mt-6 space-y-4 text-xs leading-relaxed text-[#1F2937] sm:text-[13px]">
              <p>
                Berdasarkan data permohonan izin penyelenggaraan kegiatan pariwisata yang tercatat pada Sistem Manajemen
                Event Pariwisata Kota Yogyakarta (EventJogja) pada tanggal{' '}
                <strong>{formatTanggalPanjang(permit.tanggal_pengajuan)}</strong>, berikut adalah rincian persetujuan
                verifikasi sistem atas kegiatan yang diajukan:
              </p>

              {/* Tabel Rincian Data Aktual Database */}
              <div className="rounded-lg border border-[#D1D5DB] bg-white/90 p-3.5 sm:p-4">
                <p className="mb-2.5 text-[11px] font-bold tracking-wider text-[#374151] uppercase">
                  I. Identitas Penyelenggara dan Rincian Kegiatan
                </p>
                <dl className="grid grid-cols-1 gap-y-2 sm:grid-cols-12 sm:gap-x-3">
                  <dt className="font-semibold text-[#4B5563] sm:col-span-4">Nama Penyelenggara</dt>
                  <dd className="font-bold text-[#111827] sm:col-span-8">
                    {permit.penyelenggara || 'Terdaftar pada sistem'}
                  </dd>

                  {permit.email_penyelenggara && (
                    <>
                      <dt className="font-semibold text-[#4B5563] sm:col-span-4">Pos-el Penyelenggara</dt>
                      <dd className="text-[#111827] sm:col-span-8">{permit.email_penyelenggara}</dd>
                    </>
                  )}

                  <dt className="font-semibold text-[#4B5563] sm:col-span-4">Nama Event</dt>
                  <dd className="font-bold text-[#111827] sm:col-span-8">{permit.nama_event}</dd>

                  <dt className="font-semibold text-[#4B5563] sm:col-span-4">Lokasi Pelaksanaan</dt>
                  <dd className="text-[#111827] sm:col-span-8">
                    {permit.lokasi || 'Sesuai lokasi terdaftar pada data event'}
                  </dd>

                  <dt className="font-semibold text-[#4B5563] sm:col-span-4">Jadwal Pelaksanaan</dt>
                  <dd className="text-[#111827] sm:col-span-8">{jadwalLengkap}</dd>

                  {permit.harga_tiket !== undefined && (
                    <>
                      <dt className="font-semibold text-[#4B5563] sm:col-span-4">Kategori Tarif Tiket</dt>
                      <dd className="text-[#111827] sm:col-span-8">{formatRupiah(permit.harga_tiket)}</dd>
                    </>
                  )}

                  {permit.deskripsi && (
                    <>
                      <dt className="font-semibold text-[#4B5563] sm:col-span-4">Deskripsi Kegiatan</dt>
                      <dd className="whitespace-pre-line text-[#374151] sm:col-span-8">{permit.deskripsi}</dd>
                    </>
                  )}
                </dl>
              </div>

              {/* Informasi Persetujuan Verifikasi */}
              <div className="rounded-lg border border-[#D1D5DB] bg-white/90 p-3.5 sm:p-4">
                <p className="mb-2.5 text-[11px] font-bold tracking-wider text-[#374151] uppercase">
                  II. Informasi Verifikasi &amp; Persetujuan Sistem
                </p>
                <dl className="grid grid-cols-1 gap-y-2 sm:grid-cols-12 sm:gap-x-3">
                  <dt className="font-semibold text-[#4B5563] sm:col-span-4">ID Referensi Pengajuan</dt>
                  <dd className="font-mono-code font-bold text-[#111827] sm:col-span-8">{refCode}</dd>

                  <dt className="font-semibold text-[#4B5563] sm:col-span-4">Status Verifikasi Sistem</dt>
                  <dd className="font-bold text-[#1F3A2E] sm:col-span-8">
                    Disetujui pada Sistem Aplikasi (Belum Merupakan Penerbitan SK Resmi)
                  </dd>

                  <dt className="font-semibold text-[#4B5563] sm:col-span-4">Tanggal Persetujuan Sistem</dt>
                  <dd className="text-[#111827] sm:col-span-8">
                    {permit.tanggal_diproses
                      ? formatTanggalPanjang(permit.tanggal_diproses)
                      : 'Belum tercatat pada basis data'}
                  </dd>

                  <dt className="font-semibold text-[#4B5563] sm:col-span-4">Petugas Verifikator</dt>
                  <dd className="text-[#111827] sm:col-span-8">
                    {permit.diproses_oleh || 'Belum tercatat pada basis data'}
                  </dd>

                  <dt className="font-semibold text-[#4B5563] sm:col-span-4">Catatan Verifikasi</dt>
                  <dd className="text-[#111827] sm:col-span-8">
                    {permit.catatan || 'Tidak terdapat catatan verifikasi tambahan.'}
                  </dd>
                </dl>
              </div>

              {/* Ketentuan Penyelenggaraan */}
              <div className="space-y-1.5">
                <p className="text-[11px] font-bold tracking-wider text-[#374151] uppercase">
                  III. Ketentuan Penyelenggaraan &amp; Keterangan Dokumen
                </p>
                <ol className="list-decimal space-y-1 pl-5 text-xs text-[#374151]">
                  <li>
                    Penyelenggara wajib melaksanakan kegiatan sesuai nama acara, jadwal pelaksanaan, dan lokasi yang
                    tercatat pada sistem perizinan Dinas Pariwisata Kota Yogyakarta.
                  </li>
                  <li>
                    Status persetujuan pada aplikasi EventJogja menandakan kelayakan publikasi kalender event sistem dan
                    tidak secara otomatis menggantikan penerbitan surat keputusan resmi berstempel atau tanda tangan
                    elektronik tersertifikasi.
                  </li>
                  <li>
                    Dokumen ini dicetak sebagai pratinjau simulasi akademik proyek sistem informasi tanpa nomor surat
                    keputusan, tanda tangan pejabat, stempel instansi, maupun kode QR verifikasi resmi.
                  </li>
                </ol>
              </div>

              {/* Blok Pejabat Berwenang (Jujur Tanpa Tanda Tangan / Stempel / NIP Fiktif) */}
              <div className="mt-8 flex flex-col items-end pt-2">
                <div className="w-full max-w-[300px] rounded-lg border border-dashed border-[#9CA3AF] bg-[#F9FAFB] p-4 text-left text-xs">
                  <p className="text-[#374151]">Ditetapkan di: Kota Yogyakarta</p>
                  <p className="text-[#374151]">
                    Tanggal Verifikasi:{' '}
                    {permit.tanggal_diproses ? formatTanggalPanjang(permit.tanggal_diproses) : 'Belum tercatat'}
                  </p>
                  <p className="mt-2 font-bold text-[#111827] uppercase">
                    DINAS PARIWISATA KOTA YOGYAKARTA
                  </p>
                  <div className="my-4 rounded border border-[#E5E7EB] bg-white px-3 py-3 text-center text-[11px] leading-snug font-medium text-[#6B7280]">
                    Informasi pejabat penandatangan, tanda tangan resmi, dan stempel belum tersedia pada skema basis
                    data saat ini.
                  </div>
                  <p className="text-[11px] font-semibold text-[#4B5563]">
                    Status Dokumen: Pratinjau Simulasi Akademik
                  </p>
                </div>
              </div>
            </div>

            {/* Footer Lembar A4 */}
            <footer className="relative z-20 mt-7 border-t border-[#E5E7EB] pt-3 text-center text-[10px] text-[#6B7280]">
              SIMULASI AKADEMIK — TIDAK BERLAKU SEBAGAI IZIN · Dicetak melalui Portal EventJogja (Pemerintah Kota
              Yogyakarta · Dinas Pariwisata Kota Yogyakarta)
            </footer>
          </article>
        )}
      </div>
    </div>
  );

  return createPortal(modalContent, document.body);
}
