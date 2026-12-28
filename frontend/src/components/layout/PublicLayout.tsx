import React, { useState } from 'react';
import { LogOut, Menu, Ticket, User as UserIcon, X } from 'lucide-react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { getHomePathForRole, getRoleLabel } from '../../utils/format';

export function PublicNavbar() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [mobileOpen, setMobileOpen] = useState(false);

  const portalTarget =
    user && user.peran !== 'wisatawan' ? getHomePathForRole(user.peran) : '/login?tab=portal';

  const navLinkClass = ({ isActive }: { isActive: boolean }) =>
    `rounded-full px-2.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap lg:px-4 lg:text-sm ${
      isActive ? 'bg-[#FFFFFF] text-[#16261F] shadow-xs font-semibold' : 'text-[#585E69] hover:text-[#16261F]'
    }`;

  return (
    <header className="sticky top-0 z-40 px-4 pt-3 pb-2">
      <div className="mx-auto flex max-w-[1152px] items-center justify-between gap-2 rounded-full border border-[#E1E7DF] bg-[#FAF7F2]/95 px-3 py-2 shadow-[0_6px_20px_rgba(22,38,31,0.06)] backdrop-blur-md lg:gap-3">
        <Link to="/" className="flex shrink-0 items-center gap-2 pl-1 pr-1 lg:gap-2.5 lg:pr-2">
          <span className="flex h-8 w-8 items-center justify-center rounded-full bg-[#16261F] text-sm font-bold text-[#F7F8FB]">
            J
          </span>
          <span className="text-sm font-bold tracking-tight text-[#12161F] lg:text-base">EventJogja</span>
        </Link>

        {/* Pill Navigation Desktop */}
        <nav
          aria-label="Navigasi Utama"
          className="hidden items-center gap-1 rounded-full border border-[#E1E7DF] bg-[#F1F5EF]/80 p-1 md:flex"
        >
          <NavLink to="/" end className={navLinkClass}>
            Beranda
          </NavLink>
          <NavLink to="/events" className={navLinkClass}>
            Event &amp; Tiket
          </NavLink>
          <NavLink to={portalTarget} className={navLinkClass}>
            Portal Dinas &amp; Mitra
          </NavLink>
        </nav>

        {/* Action Buttons Desktop */}
        <div className="hidden items-center gap-2 md:flex">
          {user ? (
            <>
              {user.peran === 'wisatawan' && (
                <Link
                  to="/tiket-saya"
                  className="inline-flex items-center gap-1.5 rounded-full bg-[#2D5241] px-4 py-2 text-xs font-semibold text-[#F7F8FB] transition-colors hover:bg-[#1F3A2E]"
                >
                  <Ticket className="h-3.5 w-3.5" aria-hidden="true" />
                  Tiket Saya
                </Link>
              )}
              <Link
                to="/profil"
                className="inline-flex max-w-[130px] items-center gap-1.5 rounded-full bg-[#16261F] px-3 py-2 text-xs font-semibold text-[#F7F8FB] hover:bg-[#2D5241] lg:max-w-none lg:px-3.5"
                title={`Masuk sebagai ${user.nama}`}
              >
                <UserIcon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                <span className="truncate">
                  {user.peran === 'wisatawan' ? user.nama.split(' ')[0] : getRoleLabel(user.peran)}
                </span>
              </Link>
              <button
                type="button"
                onClick={() => {
                  logout();
                  navigate('/', { replace: true });
                }}
                className="inline-flex shrink-0 cursor-pointer items-center gap-1 rounded-full bg-[#D06219] px-3 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#B25010] lg:px-3.5"
              >
                <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
                Keluar
              </button>
            </>
          ) : (
            <>
              <Link
                to="/login"
                className="rounded-full border border-[#E1E7DF] bg-white px-4 py-2 text-xs font-semibold text-[#183B2B] transition-colors duration-200 hover:border-[#183B2B] hover:bg-[#183B2B] hover:text-white active:bg-[#122C20] active:text-white"
              >
                Masuk
              </Link>
              <Link
                to="/tiket-saya"
                className="inline-flex items-center gap-1.5 rounded-full bg-[#2D5241] px-4 py-2 text-xs font-semibold text-[#F7F8FB] hover:bg-[#1F3A2E]"
              >
                <Ticket className="h-3.5 w-3.5" aria-hidden="true" />
                Tiket Saya
              </Link>
            </>
          )}
        </div>

        {/* Hamburger Button Mobile */}
        <button
          type="button"
          onClick={() => setMobileOpen((v) => !v)}
          aria-expanded={mobileOpen}
          aria-label={mobileOpen ? 'Tutup menu navigasi' : 'Buka menu navigasi'}
          className="flex h-9 w-9 items-center justify-center rounded-full border border-[#E1E7DF] bg-white text-[#16261F] md:hidden"
        >
          {mobileOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
        </button>
      </div>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="mx-auto mt-2 max-w-[1152px] rounded-2xl border border-[#E1E7DF] bg-white p-4 shadow-lg md:hidden">
          <nav aria-label="Navigasi Mobile" className="flex flex-col gap-2">
            <Link
              to="/"
              onClick={() => setMobileOpen(false)}
              className="rounded-xl px-3 py-2 text-sm font-medium text-[#16261F] hover:bg-[#FAF7F2]"
            >
              Beranda
            </Link>
            <Link
              to="/events"
              onClick={() => setMobileOpen(false)}
              className="rounded-xl px-3 py-2 text-sm font-medium text-[#16261F] hover:bg-[#FAF7F2]"
            >
              Event &amp; Tiket
            </Link>
            <Link
              to={portalTarget}
              onClick={() => setMobileOpen(false)}
              className="rounded-xl px-3 py-2 text-sm font-medium text-[#16261F] hover:bg-[#FAF7F2]"
            >
              Portal Dinas &amp; Mitra
            </Link>
            <hr className="my-1 border-[#E1E7DF]" />
            {user ? (
              <>
                {user.peran === 'wisatawan' && (
                  <Link
                    to="/tiket-saya"
                    onClick={() => setMobileOpen(false)}
                    className="rounded-xl bg-[#2D5241] px-3 py-2 text-center text-sm font-semibold text-white"
                  >
                    Tiket Saya
                  </Link>
                )}
                <Link
                  to="/profil"
                  onClick={() => setMobileOpen(false)}
                  className="rounded-xl bg-[#16261F] px-3 py-2 text-center text-sm font-semibold text-white"
                >
                  Profil ({user.nama})
                </Link>
                <button
                  type="button"
                  onClick={() => {
                    logout();
                    setMobileOpen(false);
                    navigate('/', { replace: true });
                  }}
                  className="rounded-xl bg-[#D06219] px-3 py-2 text-center text-sm font-semibold text-white"
                >
                  Keluar
                </button>
              </>
            ) : (
              <div className="grid grid-cols-2 gap-2">
                <Link
                  to="/login"
                  onClick={() => setMobileOpen(false)}
                  className="rounded-xl border border-[#E1E7DF] bg-white px-3 py-2 text-center text-sm font-semibold text-[#183B2B] transition-colors duration-200 hover:bg-[#183B2B] hover:text-white"
                >
                  Masuk
                </Link>
                <Link
                  to="/register"
                  onClick={() => setMobileOpen(false)}
                  className="rounded-xl bg-[#2D5241] px-3 py-2 text-center text-sm font-semibold text-white"
                >
                  Daftar
                </Link>
              </div>
            )}
          </nav>
        </div>
      )}
    </header>
  );
}

export function PublicFooter() {
  return (
    <footer className="mt-16 bg-[#16261F] text-[#FAF7F2]">
      <div className="mx-auto grid max-w-[1152px] gap-8 px-6 py-12 md:grid-cols-3">
        <div>
          <p className="font-script-brand text-4xl leading-tight text-white">Event Jogja</p>
          <p className="mt-3 text-sm leading-relaxed text-[#DCE5D6]">
            Sistem Manajemen Event Pariwisata, Perizinan Terpadu, Penjualan Tiket, dan Evaluasi Dampak Pariwisata Yogyakarta.
          </p>
        </div>

        <div className="space-y-2 text-sm text-[#FAF7F2]/90">
          <p className="font-display-jogja text-base font-semibold text-white">Informasi Layanan</p>
          <p>Alamat Kantor: Jl. Malioboro No. 56, Kota Yogyakarta, DIY</p>
          <p>Telepon / Layanan Informasi: (0274) 587486</p>
          <p>Email Resmi: dispar@jogjaprov.go.id</p>
          <p>Jam Layanan: Senin – Jumat, 08.00 – 15.30 WIB</p>
        </div>

        <div className="space-y-2 text-sm">
          <p className="font-display-jogja text-base font-semibold text-white">Tautan Cepat</p>
          <ul className="space-y-1.5 text-[#DCE5D6]">
            <li>
              <Link to="/events" className="hover:text-white hover:underline">
                Jelajahi Kalender Event
              </Link>
            </li>
            <li>
              <Link to="/tiket-saya" className="hover:text-white hover:underline">
                Tiket Saya
              </Link>
            </li>
            <li>
              <Link to="/login?tab=portal" className="hover:text-white hover:underline">
                Portal Penyelenggara &amp; Dinas
              </Link>
            </li>
          </ul>
          <p className="pt-3 text-xs text-[#DCE5D6]/80">© 2026 EventJogja — Dinas Pariwisata Kota Yogyakarta</p>
        </div>
      </div>
    </footer>
  );
}

export function PublicLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-screen flex-col bg-[#FAF7F2]">
      <PublicNavbar />
      <main className="flex-1">{children}</main>
      <PublicFooter />
    </div>
  );
}
