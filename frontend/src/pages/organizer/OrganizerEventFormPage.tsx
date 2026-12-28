import React, { useCallback, useEffect, useRef, useState } from 'react';
import { ArrowLeft, Info, Save } from 'lucide-react';
import { useNavigate, useParams } from 'react-router-dom';
import { DashboardLayout } from '../../components/layout/DashboardLayout';
import { Button } from '../../components/ui/Button';
import { ErrorState, ForbiddenView, NotFoundView, Skeleton, StateAlert } from '../../components/ui/FeedbackStates';
import { DatePickerField, InputField, TextareaField } from '../../components/ui/FormFields';
import { ConfirmDialog } from '../../components/ui/Modal';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { ApiError } from '../../lib/apiClient';
import { eventService } from '../../services/eventService';

interface EventFormState {
  nama_event: string;
  deskripsi: string;
  lokasi: string;
  tanggal_mulai: string;
  tanggal_selesai: string;
  harga_tiket: string;
}

type FieldErrors = Partial<Record<keyof EventFormState, string>>;

const EMPTY_FORM: EventFormState = {
  nama_event: '',
  deskripsi: '',
  lokasi: '',
  tanggal_mulai: '',
  tanggal_selesai: '',
  harga_tiket: '0',
};

export function OrganizerEventFormPage({ mode }: { mode: 'create' | 'edit' }) {
  const { id } = useParams<{ id: string }>();
  const { user } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [form, setForm] = useState<EventFormState>(EMPTY_FORM);
  const [initialSnapshot, setInitialSnapshot] = useState<string>(JSON.stringify(EMPTY_FORM));
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [formError, setFormError] = useState<string | null>(null);

  const [loadingInit, setLoadingInit] = useState(mode === 'edit');
  const [initStatus, setInitStatus] = useState<'ok' | 'not_found' | 'forbidden' | 'error'>('ok');
  const [initErrorMsg, setInitErrorMsg] = useState<string | null>(null);

  const [submitting, setSubmitting] = useState(false);
  const submittingRef = useRef(false);

  const [leaveTarget, setLeaveTarget] = useState<string | null>(null);

  const isDirty = JSON.stringify(form) !== initialSnapshot;

  // Konfirmasi browser tab close/reload saat form belum disimpan
  useEffect(() => {
    if (!isDirty) return;
    const handleBeforeUnload = (e: BeforeUnloadEvent) => {
      e.preventDefault();
      e.returnValue = '';
    };
    window.addEventListener('beforeunload', handleBeforeUnload);
    return () => window.removeEventListener('beforeunload', handleBeforeUnload);
  }, [isDirty]);

  const loadExisting = useCallback(async () => {
    if (mode !== 'edit' || !id) return;
    setLoadingInit(true);
    setInitStatus('ok');
    setInitErrorMsg(null);
    try {
      const res = await eventService.getById(id);
      const ev = res.data;
      if (user && ev.id_penyelenggara !== user.id_pengguna) {
        setInitStatus('forbidden');
        return;
      }
      const loaded: EventFormState = {
        nama_event: ev.nama_event,
        deskripsi: ev.deskripsi ?? '',
        lokasi: ev.lokasi,
        tanggal_mulai: ev.tanggal_mulai.slice(0, 10),
        tanggal_selesai: ev.tanggal_selesai.slice(0, 10),
        harga_tiket: String(ev.harga_tiket),
      };
      setForm(loaded);
      setInitialSnapshot(JSON.stringify(loaded));
    } catch (err) {
      if (err instanceof ApiError) {
        if (err.status === 404) setInitStatus('not_found');
        else if (err.status === 403) setInitStatus('forbidden');
        else {
          setInitStatus('error');
          setInitErrorMsg(err.message);
        }
      } else {
        setInitStatus('error');
        setInitErrorMsg('Gagal memuat data event.');
      }
    } finally {
      setLoadingInit(false);
    }
  }, [id, mode, user]);

  useEffect(() => {
    void loadExisting();
  }, [loadExisting]);

  function updateField<K extends keyof EventFormState>(key: K, value: string) {
    setForm((prev) => ({ ...prev, [key]: value }));
    setFieldErrors((prev) => {
      if (!prev[key]) return prev;
      const next = { ...prev };
      delete next[key];
      return next;
    });
    if (formError) setFormError(null);
  }

  function validateForm(): FieldErrors {
    const errs: FieldErrors = {};
    const nama = form.nama_event.trim();
    const lokasi = form.lokasi.trim();

    if (!nama) errs.nama_event = 'Nama event wajib diisi.';
    else if (nama.length > 150) errs.nama_event = 'Nama event maksimal 150 karakter.';

    if (!lokasi) errs.lokasi = 'Lokasi event wajib diisi.';
    else if (lokasi.length > 150) errs.lokasi = 'Lokasi event maksimal 150 karakter.';

    if (!form.tanggal_mulai) errs.tanggal_mulai = 'Tanggal mulai wajib diisi.';
    if (!form.tanggal_selesai) errs.tanggal_selesai = 'Tanggal selesai wajib diisi.';
    if (form.tanggal_mulai && form.tanggal_selesai && form.tanggal_selesai < form.tanggal_mulai) {
      errs.tanggal_selesai = 'Tanggal selesai tidak boleh mendahului tanggal mulai.';
    }

    const rawHarga = form.harga_tiket.trim();
    if (rawHarga === '') {
      errs.harga_tiket = 'Harga tiket wajib diisi (isi 0 apabila gratis).';
    } else {
      const parsed = Number(rawHarga);
      if (!Number.isFinite(parsed) || !Number.isInteger(parsed)) {
        errs.harga_tiket = 'Harga tiket harus berupa angka bulat dalam Rupiah.';
      } else if (parsed < 0) {
        errs.harga_tiket = 'Harga tiket tidak boleh bernilai negatif.';
      } else if (parsed > 4294967295) {
        errs.harga_tiket = 'Harga tiket melebihi batas maksimum yang diizinkan.';
      }
    }

    return errs;
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (submittingRef.current) return;

    const errs = validateForm();
    if (Object.keys(errs).length > 0) {
      setFieldErrors(errs);
      setFormError('Mohon periksa kembali isian formulir yang ditandai merah.');
      return;
    }

    submittingRef.current = true;
    setSubmitting(true);
    setFormError(null);
    setFieldErrors({});

    const payload = {
      nama_event: form.nama_event.trim(),
      deskripsi: form.deskripsi.trim() ? form.deskripsi.trim() : null,
      lokasi: form.lokasi.trim(),
      tanggal_mulai: form.tanggal_mulai,
      tanggal_selesai: form.tanggal_selesai,
      harga_tiket: Number(form.harga_tiket.trim()),
    };

    try {
      if (mode === 'create') {
        const res = await eventService.create(payload);
        setInitialSnapshot(JSON.stringify(form));
        showToast({
          title: 'Event berhasil dibuat',
          message: `"${res.data.nama_event}" tersimpan sebagai draft. Selanjutnya Anda dapat mengajukan izin pelaksanaan.`,
          variant: 'success',
        });
        navigate(`/penyelenggara/event/${res.data.id_event}`);
      } else {
        const res = await eventService.update(Number(id), payload);
        const saved: EventFormState = {
          nama_event: res.data.nama_event,
          deskripsi: res.data.deskripsi ?? '',
          lokasi: res.data.lokasi,
          tanggal_mulai: res.data.tanggal_mulai.slice(0, 10),
          tanggal_selesai: res.data.tanggal_selesai.slice(0, 10),
          harga_tiket: String(res.data.harga_tiket),
        };
        setForm(saved);
        setInitialSnapshot(JSON.stringify(saved));
        showToast({
          title: 'Perubahan event disimpan',
          message: `Data "${res.data.nama_event}" telah diperbarui di database.`,
          variant: 'success',
        });
        navigate(`/penyelenggara/event/${res.data.id_event}`);
      }
    } catch (err) {
      if (err instanceof ApiError) {
        const serverFields: FieldErrors = {};
        for (const d of err.detail ?? []) {
          if (d.field && d.field in EMPTY_FORM) {
            serverFields[d.field as keyof EventFormState] = d.pesan;
          }
        }
        if (Object.keys(serverFields).length > 0) setFieldErrors(serverFields);
        setFormError(err.message);
        showToast({ title: 'Gagal menyimpan event', message: err.message, variant: 'error' });
      } else {
        setFormError('Terjadi kesalahan saat menyimpan data event.');
        showToast({ title: 'Gagal menyimpan event', message: 'Terjadi kesalahan pada server.', variant: 'error' });
      }
    } finally {
      submittingRef.current = false;
      setSubmitting(false);
    }
  }

  function handleSafeNavigate(path: string) {
    if (isDirty) {
      setLeaveTarget(path);
    } else {
      navigate(path);
    }
  }

  const pageTitle = mode === 'create' ? 'Tambah Event Baru' : 'Edit Informasi Event';
  const pageSubtitle =
    mode === 'create'
      ? 'Lengkapi detail acara pariwisata sesuai ketentuan database. Event baru berstatus draft hingga izin pelaksanaan diajukan dan disetujui.'
      : 'Perbarui detail event milik Anda sesuai aturan bisnis yang berlaku.';

  return (
    <DashboardLayout
      customTitle={pageTitle}
      customSubtitle={pageSubtitle}
      breadcrumbs={[
        { label: 'Beranda', to: '/' },
        { label: 'Dashboard', to: '/penyelenggara' },
        { label: 'Event Saya', to: '/penyelenggara/event' },
        { label: mode === 'create' ? 'Tambah Event' : 'Edit Event' },
      ]}
    >
      {loadingInit ? (
        <div className="rounded-[24px] border border-[#E1E7DF] bg-white p-6 space-y-4">
          <Skeleton className="h-7 w-64" />
          <Skeleton className="h-10 w-full" />
          <Skeleton className="h-24 w-full" />
          <div className="grid gap-4 sm:grid-cols-2">
            <Skeleton className="h-10 w-full" />
            <Skeleton className="h-10 w-full" />
          </div>
        </div>
      ) : initStatus === 'not_found' ? (
        <NotFoundView
          title="Event tidak ditemukan"
          description="Event yang ingin Anda ubah tidak ditemukan atau sudah dihapus."
          backTo="/penyelenggara/event"
        />
      ) : initStatus === 'forbidden' ? (
        <ForbiddenView backTo="/penyelenggara/event" />
      ) : initStatus === 'error' ? (
        <ErrorState message={initErrorMsg || 'Gagal memuat data event.'} onRetry={loadExisting} />
      ) : (
        <div className="space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <Button
              variant="outline"
              size="sm"
              onClick={() => handleSafeNavigate(mode === 'edit' && id ? `/penyelenggara/event/${id}` : '/penyelenggara/event')}
            >
              <ArrowLeft className="h-4 w-4" aria-hidden="true" />
              Kembali
            </Button>
            {isDirty && (
              <span className="rounded-full border border-[#EAD4A5] bg-[#FDF6E9] px-3 py-1 text-xs font-semibold text-[#705218]">
                Ada perubahan belum disimpan
              </span>
            )}
          </div>

          <section className="rounded-[24px] border border-[#E1E7DF] bg-white p-6 shadow-xs sm:p-8">
            <div className="border-b border-[#E1E7DF] pb-4">
              <p className="text-xs font-bold tracking-widest text-[#8B672D] uppercase">Formulir Data Event</p>
              <h2 className="mt-1 font-editorial text-2xl font-bold text-[#16261F] sm:text-3xl">{pageTitle}</h2>
            </div>

            {formError && (
              <div className="mt-5">
                <StateAlert variant="error" title="Validasi gagal" message={formError} />
              </div>
            )}

            <form onSubmit={handleSubmit} noValidate className="mt-6 space-y-5">
              <InputField
                label="Nama Event"
                name="nama_event"
                required
                maxLength={150}
                placeholder="Contoh: Festival Lampion Malioboro 2026"
                value={form.nama_event}
                onChange={(e) => updateField('nama_event', e.target.value)}
                error={fieldErrors.nama_event}
              />

              <TextareaField
                label="Deskripsi Event"
                name="deskripsi"
                rows={4}
                placeholder="Jelaskan konsep acara, rangkaian kegiatan, dan daya tarik wisata bagi pengunjung..."
                hint="Opsional. Membantu staf verifikasi dan wisatawan memahami acara Anda."
                value={form.deskripsi}
                onChange={(e) => updateField('deskripsi', e.target.value)}
                error={fieldErrors.deskripsi}
              />

              <InputField
                label="Lokasi Event"
                name="lokasi"
                required
                maxLength={150}
                placeholder="Contoh: Alun-Alun Utara, Yogyakarta"
                value={form.lokasi}
                onChange={(e) => updateField('lokasi', e.target.value)}
                error={fieldErrors.lokasi}
              />

              <div className="grid gap-4 sm:grid-cols-2">
                <DatePickerField
                  label="Tanggal Mulai"
                  name="tanggal_mulai"
                  required
                  value={form.tanggal_mulai}
                  onChange={(e) => updateField('tanggal_mulai', e.target.value)}
                  error={fieldErrors.tanggal_mulai}
                />
                <DatePickerField
                  label="Tanggal Selesai"
                  name="tanggal_selesai"
                  required
                  min={form.tanggal_mulai || undefined}
                  value={form.tanggal_selesai}
                  onChange={(e) => updateField('tanggal_selesai', e.target.value)}
                  error={fieldErrors.tanggal_selesai}
                />
              </div>

              <InputField
                label="Harga Tiket (Rupiah)"
                name="harga_tiket"
                type="number"
                inputMode="numeric"
                min={0}
                step={1000}
                required
                placeholder="0"
                hint="Isi 0 apabila event gratis. Perubahan harga tidak memengaruhi pesanan tiket yang sudah dibuat sebelumnya."
                value={form.harga_tiket}
                onChange={(e) => updateField('harga_tiket', e.target.value)}
                error={fieldErrors.harga_tiket}
              />

              <div className="flex items-start gap-2.5 rounded-2xl border border-[#EAE0D3] bg-[#FAF7F2] p-4 text-xs leading-relaxed text-[#5A6860]">
                <Info className="mt-0.5 h-4 w-4 shrink-0 text-[#8B672D]" aria-hidden="true" />
                <div>
                  <p className="font-bold text-[#16261F]">Catatan Field Skema Database</p>
                  <p className="mt-0.5">
                    Field formulir ini mengikuti struktur tabel resmi <code className="font-mono-code">event</code>.
                    Kuota penjualan tiket diajukan melalui menu <strong>Kerja Sama Tiket</strong> setelah event
                    disimpan. Fitur upload poster, kategori event, dan jam pelaksanaan belum didukung skema database
                    saat ini.
                  </p>
                </div>
              </div>

              <div className="flex flex-col-reverse gap-3 border-t border-[#E1E7DF] pt-5 sm:flex-row sm:justify-end">
                <Button
                  type="button"
                  variant="outline"
                  disabled={submitting}
                  onClick={() =>
                    handleSafeNavigate(mode === 'edit' && id ? `/penyelenggara/event/${id}` : '/penyelenggara/event')
                  }
                >
                  Batal
                </Button>
                <Button type="submit" variant="primary" loading={submitting}>
                  <Save className="h-4 w-4" aria-hidden="true" />
                  {mode === 'create' ? 'Simpan Event Baru' : 'Simpan Perubahan'}
                </Button>
              </div>
            </form>
          </section>
        </div>
      )}

      <ConfirmDialog
        open={Boolean(leaveTarget)}
        onClose={() => setLeaveTarget(null)}
        onConfirm={() => {
          const dest = leaveTarget;
          setLeaveTarget(null);
          if (dest) navigate(dest);
        }}
        title="Tinggalkan Formulir?"
        description="Anda memiliki perubahan pada formulir event yang belum disimpan. Jika keluar sekarang, perubahan tersebut akan hilang."
        confirmLabel="Ya, Tinggalkan"
        cancelLabel="Tetap di Halaman"
        variant="danger"
      />
    </DashboardLayout>
  );
}
