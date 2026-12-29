import React, { useState } from 'react';
import { DashboardLayout } from '../components/layout/DashboardLayout';
import { Breadcrumb } from '../components/ui/NavigationWidgets';
import { Button } from '../components/ui/Button';
import { InputField } from '../components/ui/FormFields';
import { StatusBadge } from '../components/ui/StatusBadge';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { ApiError } from '../lib/apiClient';
import { authService } from '../services/authService';
import { getHomePathForRole, getRoleLabel } from '../utils/format';

export function ProfilePage() {
  const { user, setUser } = useAuth();
  const { showToast } = useToast();

  const [nama, setNama] = useState(user?.nama || '');
  const [syncedUserNama, setSyncedUserNama] = useState(user?.nama || '');
  const [kataSandiLama, setKataSandiLama] = useState('');
  const [kataSandiBaru, setKataSandiBaru] = useState('');
  const [fieldErrors, setFieldErrors] = useState<{
    nama?: string;
    kataSandiLama?: string;
    kataSandiBaru?: string;
  }>({});
  const [saving, setSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  if (user?.nama && user.nama !== syncedUserNama) {
    setSyncedUserNama(user.nama);
    setNama(user.nama);
  }

  React.useEffect(() => {
    document.title = 'Profil Pengguna | EventJogja';
  }, []);

  if (!user) return null;

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    if (saving) return;
    setErrorMsg(null);

    const nextErrors: { nama?: string; kataSandiLama?: string; kataSandiBaru?: string } = {};
    if (!nama.trim()) {
      nextErrors.nama = 'Nama lengkap atau instansi tidak boleh kosong.';
    }
    if (kataSandiBaru && kataSandiBaru.length < 8) {
      nextErrors.kataSandiBaru = 'Kata sandi baru minimal 8 karakter.';
    }
    if (kataSandiBaru && !kataSandiLama) {
      nextErrors.kataSandiLama = 'Masukkan kata sandi lama untuk mengganti kata sandi.';
    }

    setFieldErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) return;

    setSaving(true);
    try {
      const payload: { nama?: string; kata_sandi_lama?: string; kata_sandi_baru?: string } = {
        nama: nama.trim(),
      };
      if (kataSandiBaru) {
        payload.kata_sandi_lama = kataSandiLama;
        payload.kata_sandi_baru = kataSandiBaru;
      }
      const res = await authService.updateProfile(payload);
      setUser(res.data);
      setKataSandiLama('');
      setKataSandiBaru('');
      setFieldErrors({});
      showToast({ title: 'Profil diperbarui', message: 'Perubahan akun Anda telah disimpan.', variant: 'success' });
    } catch (err) {
      if (err instanceof ApiError && err.kode === 'SANDI_LAMA_SALAH') {
        setFieldErrors({ kataSandiLama: err.message });
      } else {
        setErrorMsg(err instanceof ApiError ? err.message : 'Gagal memperbarui profil.');
      }
    } finally {
      setSaving(false);
    }
  }

  return (
    <DashboardLayout customTitle="Profil Pengguna" customSubtitle="Kelola informasi identitas dan keamanan akun Anda.">
      <Breadcrumb items={[{ label: 'Dashboard', to: getHomePathForRole(user.peran) }, { label: 'Profil Saya' }]} />

      <div className="rounded-[20px] border border-[#E1E7DF] bg-white p-6 shadow-xs sm:p-8">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E1E7DF] pb-5">
          <div>
            <p className="text-xs font-bold tracking-wider text-[#8B672D] uppercase">IDENTITAS AKUN</p>
            <h2 className="mt-1 font-editorial text-3xl font-semibold text-[#16261F]">{user.nama}</h2>
            <p className="text-sm text-[#5A6860]">{user.email}</p>
          </div>
          <StatusBadge tone="gold">{getRoleLabel(user.peran)}</StatusBadge>
        </div>

        <form onSubmit={handleSave} noValidate className="mt-6 max-w-xl space-y-4">
          {errorMsg && (
            <div role="alert" className="rounded-xl border border-[#F3C6C1] bg-[#FEF2F2] px-4 py-2.5 text-xs font-medium text-[#8C392F]">
              {errorMsg}
            </div>
          )}

          <InputField
            label="Nama Lengkap / Instansi"
            required
            autoComplete="name"
            value={nama}
            error={fieldErrors.nama}
            onChange={(e) => {
              setNama(e.target.value);
              if (fieldErrors.nama) setFieldErrors((p) => ({ ...p, nama: undefined }));
            }}
          />
          <InputField label="Email" value={user.email} disabled hint="Email terdaftar tidak dapat diubah untuk menjaga konsistensi akun." />

          <div className="border-t border-[#E1E7DF] pt-4">
            <p className="mb-3 text-sm font-bold text-[#16261F]">Ubah Kata Sandi (Opsional)</p>
            <div className="grid gap-4 sm:grid-cols-2">
              <InputField
                label="Kata Sandi Lama"
                type="password"
                autoComplete="current-password"
                value={kataSandiLama}
                error={fieldErrors.kataSandiLama}
                onChange={(e) => {
                  setKataSandiLama(e.target.value);
                  if (fieldErrors.kataSandiLama) setFieldErrors((p) => ({ ...p, kataSandiLama: undefined }));
                }}
                placeholder="Isi jika ingin mengganti sandi"
              />
              <InputField
                label="Kata Sandi Baru"
                type="password"
                autoComplete="new-password"
                value={kataSandiBaru}
                error={fieldErrors.kataSandiBaru}
                onChange={(e) => {
                  setKataSandiBaru(e.target.value);
                  if (fieldErrors.kataSandiBaru) setFieldErrors((p) => ({ ...p, kataSandiBaru: undefined }));
                }}
                placeholder="Minimal 8 karakter"
              />
            </div>
          </div>

          <div className="pt-2">
            <Button type="submit" variant="primary" loading={saving}>
              Simpan Perubahan
            </Button>
          </div>
        </form>
      </div>
    </DashboardLayout>
  );
}
