import { useEffect, useState } from 'react';
import { ArrowRight, Calendar, CheckCircle2, Compass, ShieldCheck, Ticket } from 'lucide-react';
import { Link } from 'react-router-dom';
import { DashboardLayout } from '../components/layout/DashboardLayout';
import { PublicLayout } from '../components/layout/PublicLayout';
import { Button } from '../components/ui/Button';
import { EmptyState, ErrorState, Skeleton } from '../components/ui/FeedbackStates';
import { FilterBar } from '../components/ui/FilterBar';
import { DatePickerField, SelectField } from '../components/ui/FormFields';
import { Breadcrumb } from '../components/ui/NavigationWidgets';
import { StatusBadge } from '../components/ui/StatusBadge';
import { useAuth } from '../context/AuthContext';
import { apiRequest, ApiError } from '../lib/apiClient';
import type { ApiResponse } from '../types/api';
import { getHomePathForRole, getRoleLabel } from '../utils/format';

function useBackendHealth() {
  const [status, setStatus] = useState<'loading' | 'ok' | 'error'>('loading');
  const [errorText, setErrorText] = useState<string | null>(null);

  const check = () => {
    setStatus('loading');
    setErrorText(null);
    apiRequest<ApiResponse<{ status: string }>>('/health', { skipAuth: true })
      .then(() => setStatus('ok'))
      .catch((err) => {
        setStatus('error');
        setErrorText(err instanceof ApiError ? err.message : 'Gagal menghubungi API backend.');
      });
  };

  useEffect(() => {
    check();
  }, []);

  return { status, errorText, retry: check };
}

export function HomeShellPage() {
  const { user } = useAuth();
  const health = useBackendHealth();

  return (
    <PublicLayout>
      {/* Hero Section sesuai Figma Landing Page UTAMA */}
      <section className="mx-auto max-w-[1152px] px-4 pt-4">
        <div className="relative overflow-hidden rounded-[32px] bg-[#16261F] text-[#FAF7F2] shadow-xl">
          <img
            src="/images/figma/hero-jogja.jpg"
            alt="Suasana festival budaya malam di Yogyakarta"
            className="absolute inset-0 h-full w-full object-cover"
          />
          <div
            aria-hidden="true"
            className="absolute inset-0 bg-gradient-to-r from-[#16261F]/90 via-[#16261F]/70 to-[#16261F]/35"
          />

          <div className="relative grid gap-8 px-6 py-14 sm:px-12 sm:py-20 lg:grid-cols-12 lg:items-end">
            <div className="lg:col-span-8">
              <div className="mb-4 inline-flex items-center gap-2 rounded-full border border-[#FAF7F2]/25 bg-[#16261F]/75 px-3.5 py-1 text-xs font-semibold text-[#DCE5D6] backdrop-blur-xs">
                <span
                  className={`h-2 w-2 rounded-full ${
                    health.status === 'ok'
                      ? 'bg-[#549C72]'
                      : health.status === 'loading'
                        ? 'animate-pulse bg-[#C49A5A]'
                        : 'bg-[#E7000B]'
                  }`}
                />
                {health.status === 'ok'
                  ? 'Terhubung ke Backend REST API'
                  : health.status === 'loading'
                    ? 'Memeriksa koneksi API...'
                    : 'Backend belum terjangkau'}
              </div>

              <h1 className="font-display-jogja text-4xl leading-[1.06] font-normal tracking-tight text-[#FAF7F2] sm:text-6xl lg:text-[72px]">
                Jelajahi Budaya Jogja.
              </h1>
              <p className="mt-5 max-w-2xl text-base leading-relaxed text-[#FAF7F2]/90 sm:text-xl">
                Kelola event wisata, perizinan, dan evaluasi dampak dalam satu pintu.
              </p>

              <div className="mt-8 flex flex-wrap items-center gap-3">
                <Link to="/events">
                  <Button variant="orange" size="lg">
                    Jelajahi Event
                    <ArrowRight className="h-4 w-4" aria-hidden="true" />
                  </Button>
                </Link>
                {user ? (
                  <Link to={getHomePathForRole(user.peran)}>
                    <Button
                      variant="outline"
                      size="lg"
                      className="border-[#FAF7F2]/50 bg-[#16261F]/60 text-[#FAF7F2] hover:bg-[#FAF7F2] hover:text-[#16261F]"
                    >
                      Buka Portal {getRoleLabel(user.peran)}
                    </Button>
                  </Link>
                ) : (
                  <Link to="/login">
                    <Button
                      variant="outline"
                      size="lg"
                      className="border-[#FAF7F2]/50 bg-[#16261F]/60 text-[#FAF7F2] hover:bg-[#FAF7F2] hover:text-[#16261F]"
                    >
                      Masuk Akun
                    </Button>
                  </Link>
                )}
              </div>
            </div>

            <div className="lg:col-span-4 lg:flex lg:justify-end">
              <div className="rounded-[24px] border border-[#FAF7F2]/20 bg-[#FAF7F2]/95 p-5 text-[#16261F] shadow-lg backdrop-blur-md">
                <p className="text-[11px] font-bold tracking-widest text-[#8B672D] uppercase">ARAHKAN NAVIGASI</p>
                <p className="mt-1 font-editorial text-2xl font-bold text-[#16261F]">4 Peran Terintegrasi</p>
                <p className="mt-1 text-xs leading-relaxed text-[#5A6860]">
                  Wisatawan, Penyelenggara Event, Staf Dinas Pariwisata, dan Kepala Dinas dengan hak akses berbasis token.
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Banner Ajakan Penyelenggara sesuai Figma Card cepat penyelenggara */}
      <section className="mx-auto mt-12 max-w-[1152px] px-4">
        <div className="relative overflow-hidden rounded-[32px] border border-[#C49A5A] bg-[#1F3A2E] px-6 py-10 text-[#FAF7F2] shadow-md sm:px-12 sm:py-12">
          <img
            src="/images/figma/portal-banner.jpg"
            alt=""
            aria-hidden="true"
            className="absolute inset-0 h-full w-full object-cover opacity-20"
          />
          <div className="relative max-w-3xl">
            <p className="text-xs font-bold tracking-widest text-[#C49A5A] uppercase">PORTAL MITRA &amp; PENYELENGGARA</p>
            <h2 className="font-display-jogja mt-2 text-3xl leading-snug text-[#FAF7F2] sm:text-4xl">
              Perizinan Event Mudah. Ajukan Izin dan Kelola Tiket Secara Daring.
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-[#DCE5D6] sm:text-base">
              Portal terpadu bagi penyelenggara acara untuk mengelola perizinan event dan kerja sama penjualan tiket di Kota Yogyakarta.
            </p>
            <div className="mt-6">
              <Link to={user?.peran === 'penyelenggara' ? '/penyelenggara' : '/login?tab=portal'}>
                <Button variant="outline" className="border-[#C49A5A] bg-[#FAF7F2] text-[#1F3A2E] hover:bg-[#EAE0D3]">
                  Masuk Penyelenggara
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Button>
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* Seksi Kesiapan Kalender & Event (Phase 3 Preview tanpa data fiktif) */}
      <section className="mx-auto mt-12 max-w-[1152px] px-4">
        <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-xs font-bold tracking-widest text-[#8B672D] uppercase">KALENDER &amp; TIKET</p>
            <h2 className="font-display-jogja mt-1 text-3xl text-[#2D5241] sm:text-4xl">Event Mendatang</h2>
          </div>
          <Link to="/events" className="text-sm font-bold text-[#16261F] hover:text-[#2D5241] hover:underline">
            Buka Eksplorasi Event →
          </Link>
        </div>

        {health.status === 'error' ? (
          <ErrorState
            title="Backend API Belum Aktif"
            message={health.errorText || 'Pastikan server backend berjalan di port 3000.'}
            isNetwork
            onRetry={health.retry}
          />
        ) : (
          <EmptyState
            title="Fondasi UI & Autentikasi Phase 2 Siap"
            description="Katalog event publik, filter pencarian, kalender tanggal, dan pemesanan e-tiket terintegrasi akan diaktifkan pada Phase 3 setelah peninjauan Phase 2."
            action={
              <div className="flex flex-wrap justify-center gap-3">
                <Link to="/events">
                  <Button variant="secondary">Lihat Struktur Eksplorasi</Button>
                </Link>
                <Link to="/register">
                  <Button variant="outline">Daftar Akun Uji</Button>
                </Link>
              </div>
            }
          />
        )}
      </section>
    </PublicLayout>
  );
}

export function EventsExploreShellPage({ isDetail = false }: { isDetail?: boolean }) {
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [dateFilter, setDateFilter] = useState('');

  const hasFilters = Boolean(search || statusFilter || dateFilter);

  return (
    <PublicLayout>
      <div className="mx-auto max-w-[1152px] px-4 py-8">
        <Breadcrumb
          items={[
            { label: 'Beranda', to: '/' },
            { label: 'Event & Tiket', to: isDetail ? '/events' : undefined },
            ...(isDetail ? [{ label: 'Detail Event' }] : []),
          ]}
        />

        <div className="mb-6">
          <p className="text-xs font-bold tracking-widest text-[#8B672D] uppercase">KALENDER WISATA YOGYAKARTA</p>
          <h1 className="font-display-jogja mt-1 text-3xl text-[#2D5241] sm:text-5xl">
            {isDetail ? 'Detail Event Pariwisata' : 'Event & Kalender Wisata'}
          </h1>
          <p className="mt-2 max-w-2xl text-sm text-[#5A6860] sm:text-base">
            {isDetail
              ? 'Halaman detail acara, informasi penyelenggara, status perizinan, dan alur pemesanan e-tiket.'
              : 'Temukan acara budaya, seni, dan pariwisata resmi yang telah memperoleh izin di Kota Yogyakarta.'}
          </p>
        </div>

        {!isDetail && (
          <div className="mb-6">
            <FilterBar
              searchValue={search}
              onSearchChange={setSearch}
              searchPlaceholder="Cari nama event atau lokasi..."
              hasActiveFilters={hasFilters}
              onReset={() => {
                setSearch('');
                setStatusFilter('');
                setDateFilter('');
              }}
            >
              <div className="w-full sm:w-48">
                <SelectField
                  label="Status Pelaksanaan"
                  value={statusFilter}
                  onChange={(e) => setStatusFilter(e.target.value)}
                >
                  <option value="">Semua Waktu</option>
                  <option value="akan_datang">Akan Datang</option>
                  <option value="berlangsung">Sedang Berlangsung</option>
                </SelectField>
              </div>
              <div className="w-full sm:w-44">
                <DatePickerField
                  label="Mulai Tanggal"
                  value={dateFilter}
                  onChange={(e) => setDateFilter(e.target.value)}
                />
              </div>
            </FilterBar>
          </div>
        )}

        <EmptyState
          title={isDetail ? 'Detail Event Menunggu Implementasi Phase 3' : 'Katalog & Kalender Event Menunggu Phase 3'}
          description="Komponen pencarian, filter, dan tata letak halaman publik sudah siap di Phase 2. Integrasi daftar event dan pemesanan tiket aktif pada Phase 3 tanpa data fiktif."
          action={
            <div className="flex flex-wrap justify-center gap-3">
              <Link to="/">
                <Button variant="outline">Kembali ke Beranda</Button>
              </Link>
              <Link to="/login">
                <Button variant="primary">Masuk / Uji Role</Button>
              </Link>
            </div>
          }
        />
      </div>
    </PublicLayout>
  );
}

export function RolePortalShellPage({
  sectionTitle,
  sectionDescription,
  phaseTarget,
}: {
  sectionTitle: string;
  sectionDescription: string;
  phaseTarget: 'Phase 3' | 'Phase 4' | 'Phase 5';
}) {
  const { user } = useAuth();
  const health = useBackendHealth();

  if (!user) return null;

  return (
    <DashboardLayout>
      <Breadcrumb
        items={[
          { label: getRoleLabel(user.peran), to: getHomePathForRole(user.peran) },
          { label: sectionTitle },
        ]}
      />

      <div className="space-y-6">
        <div className="rounded-[20px] border border-[#E1E7DF] bg-white p-6 shadow-xs sm:p-8">
          <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[#E1E7DF] pb-5">
            <div>
              <p className="text-[11px] font-bold tracking-widest text-[#8B672D] uppercase">
                MODUL {phaseTarget.toUpperCase()} · READY FOR INTEGRATION
              </p>
              <h2 className="mt-1 font-editorial text-3xl font-bold text-[#16261F]">{sectionTitle}</h2>
              <p className="mt-1.5 text-sm text-[#5A6860]">{sectionDescription}</p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <StatusBadge tone="gold">{getRoleLabel(user.peran)}</StatusBadge>
              <StatusBadge tone={health.status === 'ok' ? 'success' : 'warning'}>
                {health.status === 'ok' ? 'API Terhubung' : 'Memeriksa API'}
              </StatusBadge>
            </div>
          </div>

          <div className="mt-6 grid gap-4 sm:grid-cols-3">
            <div className="rounded-2xl border border-[#E1E7DF] bg-[#FAF7F2] p-4">
              <div className="flex items-center gap-2 text-xs font-bold text-[#2D5241]">
                <ShieldCheck className="h-4 w-4" aria-hidden="true" />
                Sesi Terverifikasi
              </div>
              <p className="mt-2 text-sm font-bold text-[#16261F]">{user.nama}</p>
              <p className="text-xs text-[#5A6860]">{user.email}</p>
            </div>

            <div className="rounded-2xl border border-[#E1E7DF] bg-[#FAF7F2] p-4">
              <div className="flex items-center gap-2 text-xs font-bold text-[#2D5241]">
                <Compass className="h-4 w-4" aria-hidden="true" />
                Navigasi Peran
              </div>
              <p className="mt-2 text-sm font-bold text-[#16261F]">Rute &amp; RBAC Aktif</p>
              <p className="text-xs text-[#5A6860]">Akses rute diverifikasi oleh backend JWT &amp; ProtectedRoute.</p>
            </div>

            <div className="rounded-2xl border border-[#E1E7DF] bg-[#FAF7F2] p-4">
              <div className="flex items-center gap-2 text-xs font-bold text-[#2D5241]">
                {user.peran === 'wisatawan' ? (
                  <Ticket className="h-4 w-4" aria-hidden="true" />
                ) : (
                  <Calendar className="h-4 w-4" aria-hidden="true" />
                )}
                Status Implementasi
              </div>
              <p className="mt-2 text-sm font-bold text-[#16261F]">Jadwal: {phaseTarget}</p>
              <p className="text-xs text-[#5A6860]">Belum menampilkan statistik fiktif sebelum integrasi data.</p>
            </div>
          </div>

          <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-[#E1E7DF] pt-5">
            <div className="flex items-center gap-2 text-xs font-medium text-[#23563B]">
              <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
              <span>Halaman Profil Pengguna sudah aktif dan terhubung ke API (`GET/PATCH /auth/me`).</span>
            </div>
            <Link to="/profil">
              <Button variant="primary" size="sm">
                Buka &amp; Edit Profil Saya
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </Button>
            </Link>
          </div>
        </div>

        {health.status === 'loading' && (
          <div className="rounded-2xl border border-[#E1E7DF] bg-white p-6">
            <Skeleton className="h-5 w-48" />
          </div>
        )}
      </div>
    </DashboardLayout>
  );
}
