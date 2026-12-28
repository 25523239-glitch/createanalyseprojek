import React, { useState } from 'react';
import {
  Award,
  BarChart3,
  CalendarDays,
  ClipboardCheck,
  ClipboardList,
  FileCheck2,
  FileSpreadsheet,
  Handshake,
  LayoutDashboard,
  LineChart,
  LogOut,
  Menu,
  PanelLeftClose,
  PanelLeftOpen,
  PlusCircle,
  Ticket,
  User as UserIcon,
  Users,
  X,
} from 'lucide-react';
import { NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import type { UserRole } from '../../types/api';
import { getRoleLabel } from '../../utils/format';
import { Breadcrumb, type BreadcrumbItem } from '../ui/NavigationWidgets';
import { PublicNavbar } from './PublicLayout';

interface NavItem {
  label: string;
  to: string;
  icon: React.ReactNode;
  end?: boolean;
}

function getNavForRole(role: UserRole): { overline: string; title: string; subtitle: string; items: NavItem[] } {
  switch (role) {
    case 'penyelenggara':
      return {
        overline: 'PORTAL PENYELENGGARA EVENT',
        title: 'Ajukan Izin & Kelola Event.',
        subtitle: 'Lengkapi pengajuan izin, atur kerja sama penjualan tiket, dan pantau pemesanan acara Anda.',
        items: [
          { label: 'Dashboard', to: '/penyelenggara', icon: <LayoutDashboard className="h-4 w-4 shrink-0" />, end: true },
          { label: 'Event Saya', to: '/penyelenggara/event', icon: <CalendarDays className="h-4 w-4 shrink-0" />, end: true },
          { label: 'Tambah Event', to: '/penyelenggara/event/baru', icon: <PlusCircle className="h-4 w-4 shrink-0" /> },
          { label: 'Pengajuan Izin', to: '/penyelenggara/izin', icon: <FileCheck2 className="h-4 w-4 shrink-0" /> },
          { label: 'Kerja Sama Tiket', to: '/penyelenggara/kerja-sama', icon: <Handshake className="h-4 w-4 shrink-0" /> },
          { label: 'Data Pemesan', to: '/penyelenggara/pemesan', icon: <Users className="h-4 w-4 shrink-0" /> },
          { label: 'Profil Saya', to: '/profil', icon: <UserIcon className="h-4 w-4 shrink-0" /> },
        ],
      };
    case 'staf':
      return {
        overline: 'PORTAL STAF DINAS PARIWISATA',
        title: 'Kelola Izin, Event, & Data Dampak',
        subtitle: 'Verifikasi pengajuan izin serta kerja sama tiket, pantau event, dan catat parameter dampak wisata.',
        items: [
          { label: 'Dashboard', to: '/staf', icon: <LayoutDashboard className="h-4 w-4 shrink-0" />, end: true },
          { label: 'Manajemen Perizinan', to: '/staf/izin', icon: <FileCheck2 className="h-4 w-4 shrink-0" /> },
          { label: 'Kerja Sama Tiket', to: '/staf/kerja-sama', icon: <Handshake className="h-4 w-4 shrink-0" /> },
          { label: 'Monitoring Event', to: '/staf/events', icon: <CalendarDays className="h-4 w-4 shrink-0" /> },
          { label: 'Data Dampak Pariwisata', to: '/staf/dampak', icon: <ClipboardCheck className="h-4 w-4 shrink-0" /> },
          { label: 'Event Belum Dievaluasi', to: '/staf/belum-dievaluasi', icon: <ClipboardList className="h-4 w-4 shrink-0" /> },
          { label: 'Laporan', to: '/staf/laporan', icon: <FileSpreadsheet className="h-4 w-4 shrink-0" /> },
          { label: 'Profil Saya', to: '/profil', icon: <UserIcon className="h-4 w-4 shrink-0" /> },
        ],
      };
    case 'kepala':
      return {
        overline: 'PORTAL KEPALA DINAS PARIWISATA',
        title: 'Evaluasi Dampak',
        subtitle: 'Pantau ringkasan perizinan, pemesanan tiket, dan indikator dampak pariwisata berbasis data aktual (Read-Only).',
        items: [
          { label: 'Dashboard Eksekutif', to: '/kepala-dinas', icon: <BarChart3 className="h-4 w-4 shrink-0" />, end: true },
          { label: 'Statistik Event', to: '/kepala-dinas/event', icon: <CalendarDays className="h-4 w-4 shrink-0" /> },
          { label: 'Monitoring Perizinan', to: '/kepala-dinas/perizinan', icon: <FileCheck2 className="h-4 w-4 shrink-0" /> },
          { label: 'Monitoring Kerja Sama Tiket', to: '/kepala-dinas/kerja-sama', icon: <Handshake className="h-4 w-4 shrink-0" /> },
          { label: 'Analisis Dampak Pariwisata', to: '/kepala-dinas/dampak', icon: <LineChart className="h-4 w-4 shrink-0" /> },
          { label: 'Peringkat Penyelenggara', to: '/kepala-dinas/peringkat', icon: <Award className="h-4 w-4 shrink-0" /> },
          { label: 'Laporan dan Rekapitulasi', to: '/kepala-dinas/rekap', icon: <FileSpreadsheet className="h-4 w-4 shrink-0" /> },
          { label: 'Profil Saya', to: '/profil', icon: <UserIcon className="h-4 w-4 shrink-0" /> },
        ],
      };
    case 'wisatawan':
    default:
      return {
        overline: 'AKUN WISATAWAN',
        title: 'Tiket & Profil Saya',
        subtitle: 'Kelola riwayat pemesanan e-tiket dan informasi akun EventJogja Anda.',
        items: [
          { label: 'Tiket Saya', to: '/tiket-saya', icon: <Ticket className="h-4 w-4 shrink-0" /> },
          { label: 'Jelajahi Event', to: '/events', icon: <CalendarDays className="h-4 w-4 shrink-0" /> },
          { label: 'Profil Saya', to: '/profil', icon: <UserIcon className="h-4 w-4 shrink-0" /> },
        ],
      };
  }
}

export function DashboardLayout({
  children,
  customTitle,
  customSubtitle,
  breadcrumbs,
}: {
  children: React.ReactNode;
  customTitle?: string;
  customSubtitle?: string;
  breadcrumbs?: BreadcrumbItem[];
}) {
  const { user, logout } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);

  if (!user) return null;
  const meta = getNavForRole(user.peran);

  const linkClass = ({ isActive }: { isActive: boolean }) =>
    `flex items-center gap-2.5 rounded-xl px-3 py-2.5 text-sm font-medium transition-colors duration-200 ${
      sidebarCollapsed ? 'lg:justify-center lg:px-2.5' : ''
    } ${
      isActive
        ? 'bg-[#1F3A2E] text-white shadow-xs font-semibold'
        : 'text-[#16261F] hover:bg-[#FAF7F2] hover:text-[#2D5241]'
    }`;

  function handleLogout() {
    setSidebarOpen(false);
    logout();
    showToast({ title: 'Berhasil keluar', message: 'Anda telah keluar dari portal EventJogja.', variant: 'info' });
    navigate('/', { replace: true });
  }

  return (
    <div className="flex min-h-screen flex-col bg-[#FAF7F2] print:bg-white">
      <div className="print:hidden">
        <PublicNavbar />
      </div>

      {/* Portal Header Banner sesuai Figma */}
      <section className="relative overflow-hidden bg-[#16261F] text-[#FAF7F2] print:hidden">
        <img
          src="/images/figma/portal-banner.jpg"
          alt=""
          aria-hidden="true"
          className="absolute inset-0 h-full w-full object-cover opacity-25 mix-blend-luminosity"
        />
        <div className="relative mx-auto max-w-[1152px] px-4 py-10 sm:px-6 sm:py-12">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <div className="flex items-center gap-2.5">
                <span className="h-px w-6 bg-[#C49A5A]" aria-hidden="true" />
                <p className="text-xs font-bold tracking-widest text-[#C49A5A] uppercase sm:text-sm">
                  {meta.overline}
                </p>
              </div>
              <h1 className="mt-2 font-editorial text-3xl font-semibold tracking-tight text-[#FAF7F2] sm:text-5xl lg:text-[54px]">
                {customTitle || meta.title}
              </h1>
              <p className="mt-2 max-w-2xl text-sm text-[#DCE5D6] sm:text-base">{customSubtitle || meta.subtitle}</p>
            </div>

            <div className="hidden items-center gap-3 rounded-2xl border border-white/15 bg-white/10 px-4 py-3 backdrop-blur-sm sm:flex">
              <span className="flex h-10 w-10 items-center justify-center rounded-full bg-[#C49A5A] text-sm font-bold text-[#16261F]">
                {user.nama.charAt(0).toUpperCase()}
              </span>
              <div className="min-w-0">
                <p className="truncate text-sm font-bold text-[#FAF7F2]">{user.nama}</p>
                <p className="truncate text-xs text-[#DCE5D6]">{getRoleLabel(user.peran)}</p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Main Content + Role Sidebar */}
      <div className="mx-auto flex w-full max-w-[1152px] flex-1 flex-col gap-6 px-4 py-8 sm:px-6 lg:flex-row">
        {/* Mobile Sidebar Toggle */}
        <div className="flex items-center justify-between gap-2 lg:hidden print:hidden">
          <button
            type="button"
            onClick={() => setSidebarOpen((v) => !v)}
            aria-expanded={sidebarOpen}
            aria-controls="ej-dashboard-sidebar"
            className="inline-flex cursor-pointer items-center gap-2 rounded-xl border border-[#E1E7DF] bg-white px-4 py-2 text-sm font-semibold text-[#183B2B] transition-colors duration-200 hover:bg-[#183B2B] hover:text-white"
          >
            {sidebarOpen ? <X className="h-4 w-4" aria-hidden="true" /> : <Menu className="h-4 w-4" aria-hidden="true" />}
            {sidebarOpen ? 'Tutup Menu Portal' : 'Menu Portal'}
          </button>
          <span className="truncate text-xs font-medium text-[#5A6860]">{user.nama}</span>
        </div>

        <aside
          id="ej-dashboard-sidebar"
          aria-label="Menu Dashboard"
          className={`w-full shrink-0 transition-all duration-200 lg:block print:hidden ${
            sidebarCollapsed ? 'lg:w-[76px]' : 'lg:w-64'
          } ${sidebarOpen ? 'block' : 'hidden'}`}
        >
          <div className="sticky top-20 rounded-[20px] border border-[#E1E7DF] bg-white p-3.5 shadow-xs">
            <div className="mb-3 flex items-start justify-between gap-2 border-b border-[#E1E7DF] pb-3">
              <div className={`min-w-0 ${sidebarCollapsed ? 'lg:hidden' : ''}`}>
                <p className="text-[11px] font-bold tracking-wider text-[#8B672D] uppercase">Akun Aktif</p>
                <p className="mt-0.5 truncate text-sm font-bold text-[#16261F]">{user.nama}</p>
                <p className="truncate text-xs text-[#5A6860]">{user.email}</p>
              </div>
              <button
                type="button"
                onClick={() => setSidebarCollapsed((c) => !c)}
                aria-label={sidebarCollapsed ? 'Perluas sidebar navigasi' : 'Perkecil sidebar navigasi'}
                title={sidebarCollapsed ? 'Perluas sidebar' : 'Perkecil sidebar'}
                className="hidden h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-lg border border-[#E1E7DF] bg-[#FAF7F2] text-[#183B2B] transition-colors duration-200 hover:bg-[#183B2B] hover:text-white lg:inline-flex"
              >
                {sidebarCollapsed ? <PanelLeftOpen className="h-4 w-4" /> : <PanelLeftClose className="h-4 w-4" />}
              </button>
            </div>

            <nav aria-label="Navigasi Portal" className="flex flex-col gap-1">
              {meta.items.map((item) => (
                <NavLink
                  key={item.to}
                  to={item.to}
                  end={item.end}
                  className={linkClass}
                  title={sidebarCollapsed ? item.label : undefined}
                  onClick={() => setSidebarOpen(false)}
                >
                  <span aria-hidden="true">{item.icon}</span>
                  <span className={sidebarCollapsed ? 'lg:sr-only' : ''}>{item.label}</span>
                </NavLink>
              ))}
            </nav>

            <div className="mt-3 border-t border-[#E1E7DF] pt-3">
              <button
                type="button"
                onClick={handleLogout}
                title={sidebarCollapsed ? 'Logout' : undefined}
                className={`flex w-full cursor-pointer items-center gap-2.5 rounded-xl border border-[#F3C6C1] bg-[#FEF2F2] px-3 py-2.5 text-sm font-semibold text-[#C03D31] transition-colors duration-200 hover:border-[#C03D31] hover:bg-[#C03D31] hover:text-white ${
                  sidebarCollapsed ? 'lg:justify-center lg:px-2.5' : ''
                }`}
              >
                <LogOut className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span className={sidebarCollapsed ? 'lg:sr-only' : ''}>Logout</span>
              </button>
            </div>
          </div>
        </aside>

        <main className="min-w-0 flex-1">
          {breadcrumbs && breadcrumbs.length > 0 && <Breadcrumb items={breadcrumbs} />}
          {children}
        </main>
      </div>

      <footer className="mt-auto bg-[#16261F] text-[#FAF7F2] print:hidden">
        <div className="mx-auto flex max-w-[1152px] flex-col items-center justify-between gap-2 px-6 py-6 text-xs text-[#DCE5D6] sm:flex-row sm:text-sm">
          <span>Portal Terpadu Manajemen Event &amp; Evaluasi Dampak</span>
          <span>© 2026 EventJogja — Dinas Pariwisata Kota Yogyakarta</span>
        </div>
      </footer>
    </div>
  );
}
