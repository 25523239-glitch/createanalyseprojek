import React, { useEffect, useState } from 'react';
import { ArrowRight, Info } from 'lucide-react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { PublicLayout } from '../components/layout/PublicLayout';
import { Button } from '../components/ui/Button';
import { StateAlert } from '../components/ui/FeedbackStates';
import { InputField } from '../components/ui/FormFields';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { ApiError } from '../lib/apiClient';
import { getHomePathForRole, getRoleLabel } from '../utils/format';

type LoginPortalTab = 'wisatawan' | 'penyelenggara' | 'dinas';
type DinasSubRole = 'staf' | 'kepala';

export function LoginPage() {
  const { user, login, logout, sessionExpired, clearSessionExpired } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();

  const initialTab: LoginPortalTab =
    searchParams.get('tab') === 'portal'
      ? 'penyelenggara'
      : searchParams.get('tab') === 'dinas'
        ? 'dinas'
        : 'wisatawan';

  const [tab, setTab] = useState<LoginPortalTab>(initialTab);
  const [dinasSubRole, setDinasSubRole] = useState<DinasSubRole>('staf');
  const [email, setEmail] = useState('');
  const [kataSandi, setKataSandi] = useState('');
  const [fieldErrors, setFieldErrors] = useState<{ email?: string; kataSandi?: string }>({});
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    const paramTab = searchParams.get('tab');
    if (paramTab === 'portal') setTab('penyelenggara');
    else if (paramTab === 'dinas') setTab('dinas');
    else if (paramTab === 'wisatawan') setTab('wisatawan');
  }, [searchParams]);

  const redirectParam = searchParams.get('redirect');

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setErrorMsg(null);
    const nextErrors: { email?: string; kataSandi?: string } = {};
    const trimmedEmail = email.trim();

    if (!trimmedEmail) nextErrors.email = 'Email wajib diisi.';
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) nextErrors.email = 'Format email tidak valid.';
    if (!kataSandi) nextErrors.kataSandi = 'Kata sandi wajib diisi.';

    setFieldErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) return;

    setSubmitting(true);
    try {
      const pengguna = await login(trimmedEmail, kataSandi);
      clearSessionExpired();
      showToast({
        title: `Selamat datang, ${pengguna.nama}`,
        message: `Masuk sebagai ${getRoleLabel(pengguna.peran)}.`,
        variant: 'success',
      });
      if (redirectParam && redirectParam.startsWith('/')) {
        navigate(redirectParam, { replace: true });
      } else {
        navigate(getHomePathForRole(pengguna.peran), { replace: true });
      }
    } catch (err) {
      if (err instanceof ApiError) {
        setErrorMsg(err.message);
      } else {
        setErrorMsg('Gagal masuk. Silakan coba lagi.');
      }
    } finally {
      setSubmitting(false);
    }
  }

  const tabTitles: Record<LoginPortalTab, string> = {
    wisatawan: 'Masuk sebagai Wisatawan',
    penyelenggara: 'Masuk sebagai Penyelenggara',
    dinas: 'Masuk sebagai Dinas Pariwisata',
  };

  return (
    <PublicLayout>
      <div className="relative isolate overflow-hidden py-10 sm:py-14">
        {/* Latar foto Jogja blur lembut sesuai Figma Layer_Login */}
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
          {sessionExpired && (
            <StateAlert
              variant="warning"
              className="mb-6"
              title="Sesi Berakhir"
              message="Sesi login Anda telah berakhir atau token tidak valid. Silakan masuk kembali untuk melanjutkan."
            />
          )}

          {user && (
            <StateAlert
              variant="info"
              className="mb-6"
              title={`Anda sedang masuk sebagai ${user.nama} (${getRoleLabel(user.peran)})`}
              message="Lanjutkan ke dashboard peran Anda atau keluar terlebih dahulu untuk berganti akun."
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
            {/* Kolom Kiri Form */}
            <div className="p-6 sm:p-10 md:col-span-7">
              <p className="text-[11px] font-bold tracking-widest text-[#5A6860] uppercase">PILIH PERAN MASUK</p>
              <div role="tablist" aria-label="Pilih jenis portal masuk" className="mt-2.5 flex flex-wrap gap-2">
                {(
                  [
                    { id: 'wisatawan', label: 'Wisatawan' },
                    { id: 'penyelenggara', label: 'Penyelenggara Event' },
                    { id: 'dinas', label: 'Dinas Pariwisata' },
                  ] as const
                ).map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    role="tab"
                    aria-selected={tab === item.id}
                    onClick={() => {
                      setTab(item.id);
                      setErrorMsg(null);
                    }}
                    className={`cursor-pointer rounded-full px-3.5 py-1.5 text-xs font-semibold transition-colors ${
                      tab === item.id
                        ? 'bg-[#1F3A2E] text-white'
                        : 'border border-[#E1E7DF] bg-[#FAF7F2] text-[#16261F] hover:bg-[#EAE0D3]'
                    }`}
                  >
                    {item.label}
                  </button>
                ))}
              </div>

              <h1 className="mt-6 font-editorial text-3xl font-semibold text-[#16261F] sm:text-4xl">
                {tabTitles[tab]}
              </h1>

              {tab !== 'dinas' ? (
                <div className="mt-3 flex items-center gap-4 border-b border-[#E1E7DF] pb-2 text-sm">
                  <span className="border-b-2 border-[#1F3A2E] pb-1 font-bold text-[#1F3A2E]">Masuk</span>
                  <Link
                    to={`/register${tab === 'penyelenggara' ? '?peran=penyelenggara' : ''}`}
                    className="pb-1 font-semibold text-[#5A6860] hover:text-[#16261F]"
                  >
                    Daftar Akun
                  </Link>
                </div>
              ) : (
                <div className="mt-3 space-y-2 border-b border-[#E1E7DF] pb-3">
                  <div className="flex items-center gap-4 text-sm">
                    <button
                      type="button"
                      onClick={() => setDinasSubRole('staf')}
                      className={`cursor-pointer pb-1 font-semibold transition-colors ${
                        dinasSubRole === 'staf'
                          ? 'border-b-2 border-[#1F3A2E] text-[#1F3A2E]'
                          : 'text-[#5A6860] hover:text-[#16261F]'
                      }`}
                    >
                      Staf Dinas
                    </button>
                    <button
                      type="button"
                      onClick={() => setDinasSubRole('kepala')}
                      className={`cursor-pointer pb-1 font-semibold transition-colors ${
                        dinasSubRole === 'kepala'
                          ? 'border-b-2 border-[#1F3A2E] text-[#1F3A2E]'
                          : 'text-[#5A6860] hover:text-[#16261F]'
                      }`}
                    >
                      Kepala Dinas
                    </button>
                  </div>
                  <p className="flex items-start gap-1.5 text-xs text-[#5A6860]">
                    <Info className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#8B672D]" aria-hidden="true" />
                    <span>
                      {dinasSubRole === 'kepala'
                        ? 'Akses eksekutif Dashboard Evaluasi Dampak & pemantauan perizinan (read-only). Pengalihan portal mengikuti peran akun terdaftar.'
                        : 'Akses verifikasi pengajuan izin, kerja sama tiket, dan pencatatan data dampak pariwisata.'}
                    </span>
                  </p>
                </div>
              )}

              <form onSubmit={handleSubmit} className="mt-6 space-y-4" noValidate>
                {errorMsg && (
                  <div
                    role="alert"
                    className="rounded-xl border border-[#F3C6C1] bg-[#FEF2F2] px-3.5 py-2.5 text-xs font-medium text-[#8C392F]"
                  >
                    {errorMsg}
                  </div>
                )}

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
                  label="Kata sandi"
                  type="password"
                  required
                  autoComplete="current-password"
                  placeholder="Masukkan kata sandi"
                  value={kataSandi}
                  error={fieldErrors.kataSandi}
                  onChange={(e) => {
                    setKataSandi(e.target.value);
                    if (fieldErrors.kataSandi) setFieldErrors((p) => ({ ...p, kataSandi: undefined }));
                  }}
                />

                <Button type="submit" variant="primary" size="lg" fullWidth loading={submitting} className="mt-2">
                  Masuk ke Portal
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Button>
              </form>
            </div>

            {/* Kolom Kanan Editorial Card sesuai Figma */}
            <div className="relative flex flex-col justify-between overflow-hidden bg-[#16261F] p-8 text-white md:col-span-5">
              <img
                src="/images/figma/portal-banner.jpg"
                alt=""
                aria-hidden="true"
                className="absolute inset-0 h-full w-full object-cover opacity-30"
              />
              <div className="relative">
                <div className="flex items-center gap-2.5">
                  <span className="h-px w-6 bg-[#FAF7F2]" aria-hidden="true" />
                  <span className="text-[11px] font-bold tracking-widest text-[#FAF7F2] uppercase">
                    PORTAL DINAS &amp; MITRA
                  </span>
                </div>
                <h2 className="mt-8 font-editorial text-4xl leading-tight font-semibold text-white">
                  Kelola Event &amp; Evaluasi Dampak.
                </h2>
                <p className="mt-4 text-sm leading-relaxed text-[#DCE5D6]">
                  Satu sistem terpadu untuk wisatawan, penyelenggara acara, serta tim internal Dinas Pariwisata Kota Yogyakarta.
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
