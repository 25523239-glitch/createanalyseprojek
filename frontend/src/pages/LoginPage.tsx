import React, { useEffect, useRef, useState } from 'react';
import { ArrowRight, Info } from 'lucide-react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { PublicLayout } from '../components/layout/PublicLayout';
import { Button } from '../components/ui/Button';
import { StateAlert } from '../components/ui/FeedbackStates';
import { InputField } from '../components/ui/FormFields';
import { Tabs } from '../components/ui/NavigationWidgets';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { ApiError } from '../lib/apiClient';
import type { UserRole } from '../types/api';
import { getHomePathForRole, getRoleLabel } from '../utils/format';

type LoginPortalTab = 'wisatawan' | 'penyelenggara' | 'dinas';
type DinasSubRole = 'staf' | 'kepala';

// Portal yang dipilih pengguna dipetakan ke peran yang dikirim ke backend.
function resolvePortalRole(tab: LoginPortalTab, dinasSubRole: DinasSubRole): UserRole {
  return tab === 'dinas' ? dinasSubRole : tab;
}

function tabFromParam(param: string | null): LoginPortalTab {
  if (param === 'portal') return 'penyelenggara';
  if (param === 'dinas') return 'dinas';
  return 'wisatawan';
}

function isRedirectAllowedForRole(path: string, peran: UserRole): boolean {
  if (!path.startsWith('/') || path.startsWith('//')) return false;
  if (path === '/penyelenggara' || path.startsWith('/penyelenggara/')) return peran === 'penyelenggara';
  if (path === '/staf' || path.startsWith('/staf/')) return peran === 'staf';
  if (path === '/kepala-dinas' || path.startsWith('/kepala-dinas/')) return peran === 'kepala';
  return true;
}

export function LoginPage() {
  const { user, login, logout, sessionExpired, clearSessionExpired } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();

  const [tab, setTab] = useState<LoginPortalTab>(() => tabFromParam(searchParams.get('tab')));
  const [dinasSubRole, setDinasSubRole] = useState<DinasSubRole>('staf');
  const [email, setEmail] = useState('');
  const [kataSandi, setKataSandi] = useState('');
  const [fieldErrors, setFieldErrors] = useState<{ email?: string; kataSandi?: string }>({});
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [errorTitle, setErrorTitle] = useState<string | null>(null);

  // Setiap percobaan login diberi nomor. Respons milik percobaan lama diabaikan setelah portal diganti.
  const attemptRef = useRef(0);

  useEffect(() => {
    document.title = 'Masuk Akun | EventJogja';
  }, []);

  const paramTab = searchParams.get('tab');
  const prevParamTabRef = useRef(paramTab);

  useEffect(() => {
    if (prevParamTabRef.current === paramTab) return;
    prevParamTabRef.current = paramTab;
    if (paramTab === 'portal' || paramTab === 'dinas' || paramTab === 'wisatawan' || paramTab === null) {
      changePortal(tabFromParam(paramTab));
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [paramTab]);

  const redirectParam = searchParams.get('redirect');

  // Berpindah portal/sub-peran selalu mengosongkan kata sandi dan pesan galat, serta membatalkan respons yang sedang menunggu.
  function resetPortalState() {
    attemptRef.current += 1;
    setSubmitting(false);
    setErrorMsg(null);
    setErrorTitle(null);
    setFieldErrors({});
    setKataSandi('');
  }

  function changePortal(nextTab: LoginPortalTab) {
    setTab(nextTab);
    resetPortalState();
  }

  function changeDinasSubRole(nextRole: DinasSubRole) {
    setDinasSubRole(nextRole);
    resetPortalState();
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (submitting) return;
    setErrorMsg(null);
    setErrorTitle(null);
    const nextErrors: { email?: string; kataSandi?: string } = {};
    const trimmedEmail = email.trim();

    if (!trimmedEmail) nextErrors.email = 'Email wajib diisi.';
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) nextErrors.email = 'Format email tidak valid.';
    if (!kataSandi) nextErrors.kataSandi = 'Kata sandi wajib diisi.';

    setFieldErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) return;

    const peranPortal = resolvePortalRole(tab, dinasSubRole);
    attemptRef.current += 1;
    const attemptId = attemptRef.current;
    const isCurrent = () => attemptRef.current === attemptId;

    setSubmitting(true);
    try {
      const pengguna = await login(trimmedEmail, kataSandi, peranPortal, { isCurrent });
      if (!pengguna || !isCurrent()) return;
      clearSessionExpired();
      showToast({
        title: `Selamat datang, ${pengguna.nama}`,
        message: `Masuk sebagai ${getRoleLabel(pengguna.peran)}.`,
        variant: 'success',
      });
      if (redirectParam && isRedirectAllowedForRole(redirectParam, pengguna.peran)) {
        navigate(redirectParam, { replace: true });
      } else {
        navigate(getHomePathForRole(pengguna.peran), { replace: true });
      }
    } catch (err) {
      if (!isCurrent()) return;
      if (err instanceof ApiError) {
        if (err.kode === 'ROLE_MISMATCH') {
          // Email dipertahankan agar pengguna cukup memilih portal yang benar, kata sandi dikosongkan.
          setErrorTitle('Portal Tidak Sesuai');
          setKataSandi('');
        }
        setErrorMsg(err.message);
      } else {
        setErrorMsg('Gagal masuk. Silakan coba lagi.');
      }
    } finally {
      if (isCurrent()) setSubmitting(false);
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
              title="Sesi Masuk Berakhir"
              message="Sesi masuk Anda telah berakhir demi keamanan akun. Silakan masuk kembali untuk melanjutkan."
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
              <Tabs
                ariaLabel="Pilih jenis portal masuk"
                className="mt-2.5"
                activeId={tab}
                disabled={submitting}
                onChange={changePortal}
                items={[
                  { id: 'wisatawan', label: 'Wisatawan' },
                  { id: 'penyelenggara', label: 'Penyelenggara Event' },
                  { id: 'dinas', label: 'Dinas Pariwisata' },
                ]}
              />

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
                      aria-pressed={dinasSubRole === 'staf'}
                      disabled={submitting}
                      onClick={() => changeDinasSubRole('staf')}
                      className={`cursor-pointer pb-1 font-semibold transition-colors disabled:cursor-not-allowed disabled:opacity-60 ${
                        dinasSubRole === 'staf'
                          ? 'border-b-2 border-[#1F3A2E] text-[#1F3A2E]'
                          : 'text-[#5A6860] hover:text-[#16261F]'
                      }`}
                    >
                      Staf Dinas
                    </button>
                    <button
                      type="button"
                      aria-pressed={dinasSubRole === 'kepala'}
                      disabled={submitting}
                      onClick={() => changeDinasSubRole('kepala')}
                      className={`cursor-pointer pb-1 font-semibold transition-colors disabled:cursor-not-allowed disabled:opacity-60 ${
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
                        ? 'Akses eksekutif Dashboard Evaluasi Dampak & pemantauan perizinan (read-only). Gunakan akun Kepala Dinas pada portal ini.'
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
                    {errorTitle && <p className="mb-0.5 text-sm font-bold">{errorTitle}</p>}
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
                width={640}
                height={800}
                loading="lazy"
                decoding="async"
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
