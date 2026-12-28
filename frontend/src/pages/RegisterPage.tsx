import React, { useState } from 'react';
import { ArrowRight } from 'lucide-react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { PublicLayout } from '../components/layout/PublicLayout';
import { Button } from '../components/ui/Button';
import { StateAlert } from '../components/ui/FeedbackStates';
import { InputField, SelectField } from '../components/ui/FormFields';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { ApiError } from '../lib/apiClient';
import { getHomePathForRole, getRoleLabel } from '../utils/format';

export function RegisterPage() {
  const { user, register, logout } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();

  const initialRole = searchParams.get('peran') === 'penyelenggara' ? 'penyelenggara' : 'wisatawan';
  const [nama, setNama] = useState('');
  const [email, setEmail] = useState('');
  const [kataSandi, setKataSandi] = useState('');
  const [peran, setPeran] = useState<'wisatawan' | 'penyelenggara'>(initialRole);
  const [fieldErrors, setFieldErrors] = useState<{ nama?: string; email?: string; kataSandi?: string }>({});
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  React.useEffect(() => {
    document.title = 'Daftar Akun | EventJogja';
  }, []);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setErrorMsg(null);
    const nextErrors: { nama?: string; email?: string; kataSandi?: string } = {};
    const trimmedNama = nama.trim();
    const trimmedEmail = email.trim();

    if (!trimmedNama) nextErrors.nama = 'Nama lengkap atau nama instansi wajib diisi.';
    if (!trimmedEmail) nextErrors.email = 'Email wajib diisi.';
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) nextErrors.email = 'Format email tidak valid.';
    if (kataSandi.length < 8) nextErrors.kataSandi = 'Kata sandi minimal 8 karakter.';
    else if (kataSandi.length > 72) nextErrors.kataSandi = 'Kata sandi maksimal 72 karakter.';

    setFieldErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) return;

    setSubmitting(true);
    try {
      const pengguna = await register({
        nama: trimmedNama,
        email: trimmedEmail,
        kata_sandi: kataSandi,
        peran,
      });
      showToast({
        title: 'Registrasi berhasil',
        message: `Akun ${pengguna.nama} siap digunakan.`,
        variant: 'success',
      });
      navigate(getHomePathForRole(pengguna.peran), { replace: true });
    } catch (err) {
      if (err instanceof ApiError) {
        setErrorMsg(err.message);
      } else {
        setErrorMsg('Registrasi gagal. Silakan coba lagi.');
      }
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <PublicLayout>
      <div className="relative isolate overflow-hidden py-10 sm:py-14">
        <img
          src="/images/figma/hero-jogja.jpg"
          alt=""
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 -z-20 h-full w-full object-cover opacity-20 blur-xs"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 -z-10 bg-gradient-to-b from-[#FAF7F2]/85 via-[#FAF7F2]/75 to-[#FAF7F2]"
        />

        <div className="mx-auto max-w-[960px] px-4">
          {user && (
            <StateAlert
              variant="info"
              className="mb-6"
              title={`Anda sedang masuk sebagai ${user.nama} (${getRoleLabel(user.peran)})`}
              message="Keluar terlebih dahulu apabila Anda ingin mendaftarkan akun baru."
              action={
                <div className="flex flex-wrap gap-2">
                  <Link to={getHomePathForRole(user.peran)}>
                    <Button size="sm" variant="primary">
                      Buka Portal Saya
                    </Button>
                  </Link>
                  <Button size="sm" variant="outline" onClick={logout}>
                    Keluar
                  </Button>
                </div>
              }
            />
          )}

          <div className="grid overflow-hidden rounded-[24px] border border-[#E1E7DF] bg-white shadow-2xl md:grid-cols-12">
            <div className="p-6 sm:p-10 md:col-span-7">
              <p className="text-[11px] font-bold tracking-widest text-[#8B672D] uppercase">BUAT AKUN BARU</p>
              <h1 className="mt-2 font-editorial text-3xl font-semibold text-[#16261F] sm:text-4xl">
                Daftar Akun EventJogja
              </h1>

              <div className="mt-3 flex items-center gap-4 border-b border-[#E1E7DF] pb-2 text-sm">
                <Link to="/login" className="pb-1 font-semibold text-[#5A6860] hover:text-[#16261F]">
                  Masuk
                </Link>
                <span className="border-b-2 border-[#1F3A2E] pb-1 font-bold text-[#1F3A2E]">Daftar Akun</span>
              </div>

              <form onSubmit={handleSubmit} className="mt-6 space-y-4" noValidate>
                {errorMsg && (
                  <div
                    role="alert"
                    className="rounded-xl border border-[#F3C6C1] bg-[#FEF2F2] px-3.5 py-2.5 text-xs font-medium text-[#8C392F]"
                  >
                    {errorMsg}
                  </div>
                )}

                <SelectField
                  label="Daftar sebagai"
                  value={peran}
                  onChange={(e) => setPeran(e.target.value as 'wisatawan' | 'penyelenggara')}
                  hint="Pendaftaran mandiri tersedia bagi Wisatawan dan Penyelenggara Event. Akun kedinasan dikelola secara internal oleh Dinas Pariwisata."
                >
                  <option value="wisatawan">Wisatawan (Pesan Tiket &amp; Jelajahi Event)</option>
                  <option value="penyelenggara">Penyelenggara Event (Kelola Event &amp; Ajukan Izin)</option>
                </SelectField>

                <InputField
                  label="Nama Lengkap / Nama Instansi"
                  required
                  placeholder="Contoh: Adi Nugroho atau Komunitas Seni Jogja"
                  value={nama}
                  error={fieldErrors.nama}
                  onChange={(e) => {
                    setNama(e.target.value);
                    if (fieldErrors.nama) setFieldErrors((p) => ({ ...p, nama: undefined }));
                  }}
                />

                <InputField
                  label="Email"
                  type="email"
                  required
                  autoComplete="email"
                  placeholder="nama@contoh.com"
                  value={email}
                  error={fieldErrors.email}
                  onChange={(e) => {
                    setEmail(e.target.value);
                    if (fieldErrors.email) setFieldErrors((p) => ({ ...p, email: undefined }));
                  }}
                />

                <InputField
                  label="Kata Sandi"
                  type="password"
                  required
                  autoComplete="new-password"
                  placeholder="Minimal 8 karakter"
                  hint="Gunakan minimal 8 karakter (maksimal 72 karakter)."
                  value={kataSandi}
                  error={fieldErrors.kataSandi}
                  onChange={(e) => {
                    setKataSandi(e.target.value);
                    if (fieldErrors.kataSandi) setFieldErrors((p) => ({ ...p, kataSandi: undefined }));
                  }}
                />

                <Button type="submit" variant="primary" size="lg" fullWidth loading={submitting}>
                  Buat Akun Sekarang
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Button>
              </form>
            </div>

            <div className="relative flex flex-col justify-between overflow-hidden bg-[#16261F] p-8 text-white md:col-span-5">
              <img
                src="/images/figma/portal-banner.jpg"
                alt=""
                aria-hidden="true"
                width={640}
                height={800}
                loading="lazy"
                decoding="async"
                className="absolute inset-0 h-full w-full object-cover opacity-30"
              />
              <div className="relative">
                <p className="text-[11px] font-bold tracking-widest text-[#C49A5A] uppercase">EKOSISTEM WISATA JOGJA</p>
                <h2 className="mt-6 font-editorial text-4xl leading-tight font-semibold text-white">
                  Jelajahi &amp; Selenggarakan Acara Berkualitas.
                </h2>
                <p className="mt-4 text-sm leading-relaxed text-[#DCE5D6]">
                  Wisatawan dapat memesan e-tiket resmi; penyelenggara dapat mengajukan perizinan dan kerja sama penjualan tiket secara transparan.
                </p>
              </div>
              <div className="relative mt-10 flex items-center gap-3">
                <span className="h-px w-10 bg-[#C49A5A]" aria-hidden="true" />
                <span className="font-editorial text-2xl font-semibold text-white">EventJogja</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </PublicLayout>
  );
}
