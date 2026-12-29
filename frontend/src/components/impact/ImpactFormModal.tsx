import React, { useEffect, useRef, useState } from 'react';
import { Info, Save } from 'lucide-react';
import { ApiError } from '../../lib/apiClient';
import { impactService } from '../../services/impactService';
import type { DataDampakItem, EventItem } from '../../types/api';
import { formatRupiahAngka } from '../../utils/format';
import { Button } from '../ui/Button';
import { StateAlert } from '../ui/FeedbackStates';
import { DatePickerField, InputField, SelectField } from '../ui/FormFields';
import { Modal } from '../ui/Modal';

interface ImpactFormModalProps {
  open: boolean;
  onClose: () => void;
  onSaved: () => void | Promise<void>;
  events: Array<Pick<EventItem, 'id_event' | 'nama_event' | 'lokasi' | 'tanggal_selesai'>>;
  initialEventId?: number;
  editItem?: DataDampakItem | null;
}

interface ImpactFormState {
  id_event: string;
  tanggal_catat: string;
  jumlah_pengunjung: string;
  lama_tinggal_hari: string;
  pengeluaran_rata_rata: string;
  persepsi_warga_persen: string;
  sumber_data: string;
}

type ImpactErrors = Partial<Record<keyof ImpactFormState, string>>;

function todayIso(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function ImpactFormModal({
  open,
  onClose,
  onSaved,
  events,
  initialEventId,
  editItem = null,
}: ImpactFormModalProps) {
  const isEdit = Boolean(editItem);

  const [form, setForm] = useState<ImpactFormState>({
    id_event: '',
    tanggal_catat: todayIso(),
    jumlah_pengunjung: '',
    lama_tinggal_hari: '',
    pengeluaran_rata_rata: '',
    persepsi_warga_persen: '',
    sumber_data: 'input staf',
  });
  const [errors, setErrors] = useState<ImpactErrors>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const submittingRef = useRef(false);

  useEffect(() => {
    if (!open) return;
    setErrors({});
    setFormError(null);
    if (editItem) {
      setForm({
        id_event: String(editItem.id_event),
        tanggal_catat: editItem.tanggal_catat.slice(0, 10),
        jumlah_pengunjung: String(editItem.jumlah_pengunjung),
        lama_tinggal_hari: String(editItem.lama_tinggal_hari),
        pengeluaran_rata_rata: String(editItem.pengeluaran_rata_rata),
        persepsi_warga_persen:
          editItem.persepsi_warga_persen !== null && editItem.persepsi_warga_persen !== undefined
            ? String(editItem.persepsi_warga_persen)
            : '',
        sumber_data: editItem.sumber_data || 'input staf',
      });
    } else {
      setForm({
        id_event: initialEventId ? String(initialEventId) : '',
        tanggal_catat: todayIso(),
        jumlah_pengunjung: '',
        lama_tinggal_hari: '',
        pengeluaran_rata_rata: '',
        persepsi_warga_persen: '',
        sumber_data: 'input staf',
      });
    }
  }, [open, editItem, initialEventId]);

  function setField<K extends keyof ImpactFormState>(key: K, value: string) {
    setForm((prev) => ({ ...prev, [key]: value }));
    setErrors((prev) => {
      if (!prev[key]) return prev;
      const next = { ...prev };
      delete next[key];
      return next;
    });
    if (formError) setFormError(null);
  }

  function validate(): ImpactErrors {
    const errs: ImpactErrors = {};
    if (!isEdit && !form.id_event) errs.id_event = 'Event wajib dipilih.';
    if (!form.tanggal_catat || !/^\d{4}-\d{2}-\d{2}$/.test(form.tanggal_catat)) {
      errs.tanggal_catat = 'Tanggal pencatatan wajib diisi dengan format valid.';
    }

    const pengunjung = Number(form.jumlah_pengunjung.trim());
    if (form.jumlah_pengunjung.trim() === '') errs.jumlah_pengunjung = 'Jumlah pengunjung wajib diisi.';
    else if (!Number.isInteger(pengunjung) || pengunjung < 0) {
      errs.jumlah_pengunjung = 'Jumlah pengunjung harus bilangan bulat tidak negatif (≥ 0).';
    }

    const lama = Number(form.lama_tinggal_hari.trim());
    if (form.lama_tinggal_hari.trim() === '') errs.lama_tinggal_hari = 'Rata-rata lama tinggal wajib diisi.';
    else if (!Number.isFinite(lama) || lama < 0 || lama > 999.99) {
      errs.lama_tinggal_hari = 'Lama tinggal harus berada antara 0 hingga 999,99 hari.';
    }

    const pengeluaran = Number(form.pengeluaran_rata_rata.trim());
    if (form.pengeluaran_rata_rata.trim() === '') errs.pengeluaran_rata_rata = 'Rata-rata pengeluaran wajib diisi.';
    else if (!Number.isInteger(pengeluaran) || pengeluaran < 0) {
      errs.pengeluaran_rata_rata = 'Pengeluaran rata-rata harus berupa angka Rupiah tidak negatif (≥ 0).';
    }

    if (form.persepsi_warga_persen.trim() !== '') {
      const persepsi = Number(form.persepsi_warga_persen.trim());
      if (!Number.isFinite(persepsi) || persepsi < 0 || persepsi > 100) {
        errs.persepsi_warga_persen = 'Persentase persepsi masyarakat harus berada di rentang 0–100%.';
      }
    }

    const sumber = form.sumber_data.trim();
    if (!sumber) errs.sumber_data = 'Sumber data wajib diisi.';
    else if (sumber.length > 50) errs.sumber_data = 'Sumber data maksimal 50 karakter.';

    return errs;
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (submittingRef.current) return;

    const errs = validate();
    if (Object.keys(errs).length > 0) {
      setErrors(errs);
      setFormError('Mohon periksa kembali isian formulir yang ditandai merah.');
      return;
    }

    submittingRef.current = true;
    setSubmitting(true);
    setFormError(null);

    const persepsiValue =
      form.persepsi_warga_persen.trim() === '' ? null : Number(form.persepsi_warga_persen.trim());

    try {
      if (isEdit && editItem) {
        await impactService.update(editItem.id_dampak, {
          tanggal_catat: form.tanggal_catat,
          jumlah_pengunjung: Number(form.jumlah_pengunjung.trim()),
          lama_tinggal_hari: Number(form.lama_tinggal_hari.trim()),
          pengeluaran_rata_rata: Number(form.pengeluaran_rata_rata.trim()),
          persepsi_warga_persen: persepsiValue,
          sumber_data: form.sumber_data.trim(),
        });
      } else {
        await impactService.create({
          id_event: Number(form.id_event),
          tanggal_catat: form.tanggal_catat,
          jumlah_pengunjung: Number(form.jumlah_pengunjung.trim()),
          lama_tinggal_hari: Number(form.lama_tinggal_hari.trim()),
          pengeluaran_rata_rata: Number(form.pengeluaran_rata_rata.trim()),
          persepsi_warga_persen: persepsiValue,
          sumber_data: form.sumber_data.trim(),
        });
      }
      await onSaved();
      onClose();
    } catch (err) {
      if (err instanceof ApiError) {
        const srvErrors: ImpactErrors = {};
        for (const d of err.detail ?? []) {
          if (d.field && d.field in form) {
            srvErrors[d.field as keyof ImpactFormState] = d.pesan;
          }
        }
        if (Object.keys(srvErrors).length > 0) setErrors(srvErrors);
        setFormError(err.message);
      } else {
        setFormError('Gagal menyimpan data dampak pariwisata.');
      }
    } finally {
      submittingRef.current = false;
      setSubmitting(false);
    }
  }

  const parsedPengeluaran = Number(form.pengeluaran_rata_rata.trim());
  const pengeluaranPreview =
    form.pengeluaran_rata_rata.trim() !== '' && Number.isFinite(parsedPengeluaran) && parsedPengeluaran >= 0
      ? formatRupiahAngka(parsedPengeluaran)
      : null;

  return (
    <Modal
      open={open}
      onClose={() => !submitting && onClose()}
      overline={isEdit ? 'UBAH DATA DAMPAK PARIWISATA' : 'CATAT DATA DAMPAK PARIWISATA'}
      title={isEdit ? `Edit Evaluasi: ${editItem?.nama_event ?? ''}` : 'Input Data Dampak Event'}
      subtitle="Seluruh indikator yang dicatat akan langsung memperbarui ringkasan evaluasi dan analitik eksekutif."
      size="lg"
    >
      <form onSubmit={handleSubmit} noValidate className="space-y-4">
        {formError && <StateAlert variant="error" title="Validasi gagal" message={formError} />}

        <div className="grid gap-4 sm:grid-cols-2">
          {isEdit ? (
            <InputField label="Event" name="nama_event_readonly" value={editItem?.nama_event ?? ''} disabled />
          ) : (
            <SelectField
              label="Pilih Event"
              name="id_event"
              required
              value={form.id_event}
              onChange={(e) => setField('id_event', e.target.value)}
              error={errors.id_event}
            >
              <option value="">-- Pilih event yang dievaluasi --</option>
              {events.map((ev) => (
                <option key={ev.id_event} value={ev.id_event}>
                  {ev.nama_event} ({ev.lokasi})
                </option>
              ))}
            </SelectField>
          )}

          <DatePickerField
            label="Tanggal Pencatatan"
            name="tanggal_catat"
            required
            value={form.tanggal_catat}
            onChange={(e) => setField('tanggal_catat', e.target.value)}
            error={errors.tanggal_catat}
          />
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <InputField
            label="Jumlah Pengunjung (Orang)"
            name="jumlah_pengunjung"
            type="number"
            inputMode="numeric"
            min={0}
            step={1}
            required
            placeholder="Contoh: 45000"
            hint="Jumlah pengunjung lapangan aktual/survei (bukan jumlah pemesanan tiket)."
            value={form.jumlah_pengunjung}
            onChange={(e) => setField('jumlah_pengunjung', e.target.value)}
            error={errors.jumlah_pengunjung}
          />

          <InputField
            label="Rata-rata Lama Tinggal (Hari)"
            name="lama_tinggal_hari"
            type="number"
            inputMode="decimal"
            min={0}
            max={999.99}
            step="0.01"
            required
            placeholder="Contoh: 2.30"
            hint="Nilai desimal hingga 2 angka di belakang koma (maks 999,99 hari)."
            value={form.lama_tinggal_hari}
            onChange={(e) => setField('lama_tinggal_hari', e.target.value)}
            error={errors.lama_tinggal_hari}
          />
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <InputField
            label="Rata-rata Pengeluaran Wisatawan (Rp)"
            name="pengeluaran_rata_rata"
            type="number"
            inputMode="numeric"
            min={0}
            step={1000}
            required
            placeholder="Contoh: 800000"
            hint={
              pengeluaranPreview
                ? `Pratinjau format: ${pengeluaranPreview}`
                : 'Masukkan angka bulat dalam Rupiah tanpa titik/koma.'
            }
            value={form.pengeluaran_rata_rata}
            onChange={(e) => setField('pengeluaran_rata_rata', e.target.value)}
            error={errors.pengeluaran_rata_rata}
          />

          <InputField
            label="Persepsi Masyarakat Positif (%)"
            name="persepsi_warga_persen"
            type="number"
            inputMode="decimal"
            min={0}
            max={100}
            step="0.01"
            placeholder="Kosongkan jika belum disurvei (0–100)"
            hint="Opsional. Kosongkan bila survei persepsi warga belum dilakukan (tidak dihitung 0%)."
            value={form.persepsi_warga_persen}
            onChange={(e) => setField('persepsi_warga_persen', e.target.value)}
            error={errors.persepsi_warga_persen}
          />
        </div>

        <InputField
          label="Sumber Data"
          name="sumber_data"
          required
          maxLength={50}
          placeholder="Contoh: input staf, survei lapangan, brief MPTI"
          value={form.sumber_data}
          onChange={(e) => setField('sumber_data', e.target.value)}
          error={errors.sumber_data}
        />

        <div className="flex items-start gap-2 rounded-xl border border-[#EAE0D3] bg-[#FAF7F2] px-3.5 py-2.5 text-xs text-[#5A6860]">
          <Info className="mt-0.5 h-4 w-4 shrink-0 text-[#8B672D]" aria-hidden="true" />
          <span>
            Biarkan kolom persepsi warga kosong jika survei belum dilaksanakan agar rata-rata persepsi eksekutif tidak
            terdistorsi oleh angka nol.
          </span>
        </div>

        <div className="flex flex-col-reverse gap-2 border-t border-[#E1E7DF] pt-4 sm:flex-row sm:justify-end">
          <Button type="button" variant="outline" disabled={submitting} onClick={onClose}>
            Batal
          </Button>
          <Button type="submit" variant="primary" loading={submitting}>
            <Save className="h-4 w-4" aria-hidden="true" />
            {isEdit ? 'Simpan Perubahan' : 'Simpan Data Dampak'}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
