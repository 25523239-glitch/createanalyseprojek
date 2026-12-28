import React, { useState } from 'react';
import {
  BarChart3,
  CalendarDays,
  ClipboardCheck,
  FileCheck2,
  LayoutDashboard,
  Menu,
  PlusCircle,
  Ticket,
  User as UserIcon,
  X,
} from 'lucide-react';
import { NavLink } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import type { UserRole } from '../../types/api';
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
          { label: 'Ringkasan & Event', to: '/penyelenggara', icon: <LayoutDashboard className="h-4 w-4" />, end: true },
          { label: 'Buat Event Baru', to: '/penyelenggara/event/baru', icon: <PlusCircle className="h-4 w-4" /> },
          { label: 'Status Izin', to: '/penyelenggara/izin', icon: <FileCheck2 className="h-4 w-4" /> },
          { label: 'Kerja Sama Tiket', to: '/penyelenggara/kerja-sama', icon: <Ticket className="h-4 w-4" /> },
          { label: 'Profil Penyelenggara', to: '/profil', icon: <UserIcon className="h-4 w-4" /> },
        ],
      };
    case 'staf':
      return {
        overline: 'PORTAL STAF DINAS PARIWISATA',
        title: 'Kelola Izin, Event, & Data Dampak',
        subtitle: 'Verifikasi pengajuan izin serta kerja sama tiket, pantau event, dan catat parameter dampak wisata.',
        items: [
          { label: 'Ringkasan Tugas', to: '/staf', icon: <LayoutDashboard className="h-4 w-4" />, end: true },
          { label: 'Verifikasi Izin', to: '/staf/izin', icon: <FileCheck2 className="h-4 w-4" /> },
          { label: 'Kerja Sama Tiket', to: '/staf/kerja-sama', icon: <Ticket className="h-4 w-4" /> },
          { label: 'Monitoring Event', to: '/staf/events', icon: <CalendarDays className="h-4 w-4" /> },
          { label: 'Data Dampak', to: '/staf/dampak', icon: <ClipboardCheck className="h-4 w-4" /> },
          { label: 'Profil Saya', to: '/profil', icon: <UserIcon className="h-4 w-4" /> },
        ],
      };
    case 'kepala':
      return {
        overline: 'PORTAL KEPALA DINAS PARIWISATA',
        title: 'Evaluasi Dampak',
        subtitle: 'Pantau ringkasan perizinan, pemesanan tiket, dan indikator dampak pariwisata berbasis data aktual.',
        items: [
          { label: 'Dashboard Eksekutif', to: '/kepala-dinas', icon: <BarChart3 className="h-4 w-4" />, end: true },
          { label: 'Laporan & Rekapitulasi', to: '/kepala-dinas/rekap', icon: <ClipboardCheck className="h-4 w-4" /> },
          { label: 'Pantau Perizinan', to: '/kepala-dinas/perizinan', icon: <FileCheck2 className="h-4 w-4" /> },
          { label: 'Profil Saya', to: '/profil', icon: <UserIcon className="h-4 w-4" /> },
        ],
      };
    case 'wisatawan':
    default:
      return {
        overline: 'AKUN WISATAWAN',
        title: 'Tiket & Profil Saya',
        subtitle: 'Kelola riwayat pemesanan e-tiket dan informasi akun EventJogja Anda.',
        items: [
          { label: 'Tiket Saya', to: '/tiket-saya', icon: <Ticket className="h-4 w-4" /> },
          { label: 'Jelajahi Event', to: '/events', icon: <CalendarDays className="h-4 w-4" /> },
          { label: 'Profil Saya', to: '/profil', icon: <UserIcon className="h-4 w-4" /> },
        ],
      };
  }
}

export function DashboardLayout({
  children,
  customTitle,
  customSubtitle,
}: {
  children: React.ReactNode;
  customTitle?: string;
  customSubtitle?: string;
}) {
  const { user } = useAuth();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  if (!user) return null;
  const meta = getNavForRole(user.peran);

  const linkClass = ({ isActive }: { isActive: boolean }) =>
    `flex items-center gap-2.5 rounded-xl px-3.5 py-2.5 text-sm font-medium transition-colors ${
      isActive
        ? 'bg-[#1F3A2E] text-white shadow-xs font-semibold'
        : 'text-[#16261F] hover:bg-[#FAF7F2] hover:text-[#2D5241]'
    }`;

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
      </section>

      {/* Main Content + Role Sidebar */}
      <div className="mx-auto flex w-full max-w-[1152px] flex-1 flex-col gap-6 px-4 py-8 sm:px-6 lg:flex-row">
        {/* Mobile Sidebar Toggle */}
        <div className="lg:hidden print:hidden">
          <button
            type="button"
            onClick={() => setSidebarOpen((v) => !v)}
            className="inline-flex items-center gap-2 rounded-xl border border-[#E1E7DF] bg-white px-4 py-2 text-sm font-semibold text-[#16261F]"
          >
            {sidebarOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
            Menu Portal
          </button>
        </div>

        <aside
          aria-label="Menu Dashboard"
          className={`w-full shrink-0 lg:block lg:w-64 print:hidden ${sidebarOpen ? 'block' : 'hidden'}`}
        >
          <div className="sticky top-20 rounded-[20px] border border-[#E1E7DF] bg-white p-4 shadow-xs">
            <div className="mb-3 border-b border-[#E1E7DF] pb-3">
              <p className="text-xs font-bold tracking-wider text-[#8B672D] uppercase">Akun Aktif</p>
              <p className="mt-0.5 truncate text-sm font-bold text-[#16261F]">{user.nama}</p>
              <p className="truncate text-xs text-[#5A6860]">{user.email}</p>
            </div>
            <nav className="flex flex-col gap-1">
              {meta.items.map((item) => (
                <NavLink
                  key={item.to}
                  to={item.to}
                  end={item.end}
                  className={linkClass}
                  onClick={() => setSidebarOpen(false)}
                >
                  <span aria-hidden="true">{item.icon}</span>
                  <span>{item.label}</span>
                </NavLink>
              ))}
            </nav>
          </div>
        </aside>

        <main className="min-w-0 flex-1">{children}</main>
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
