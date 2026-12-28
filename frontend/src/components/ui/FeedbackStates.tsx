import React from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  CheckCircle2,
  Inbox,
  Info,
  Loader2,
  Lock,
  RefreshCw,
  SearchX,
  ServerCrash,
  WifiOff,
} from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { Button } from './Button';

export type StateAlertVariant = 'info' | 'success' | 'warning' | 'error';

const ALERT_STYLE: Record<StateAlertVariant, string> = {
  info: 'border-[#DCE5D6] bg-[#F2F6F1] text-[#16261F]',
  success: 'border-[#2D5241]/40 bg-[#F2F6F1] text-[#23563B]',
  warning: 'border-[#EAD4A5] bg-[#FDF6E9] text-[#705218]',
  error: 'border-[#F3C6C1] bg-[#FEF2F2] text-[#8C392F]',
};

export function StateAlert({
  variant = 'info',
  title,
  message,
  action,
  className = '',
}: {
  variant?: StateAlertVariant;
  title?: string;
  message: string;
  action?: React.ReactNode;
  className?: string;
}) {
  return (
    <div
      role={variant === 'error' || variant === 'warning' ? 'alert' : 'status'}
      className={`flex flex-col gap-3 rounded-2xl border px-4 py-3.5 text-sm sm:flex-row sm:items-center sm:justify-between ${ALERT_STYLE[variant]} ${className}`}
    >
      <div className="flex items-start gap-3">
        <span className="mt-0.5 shrink-0" aria-hidden="true">
          {variant === 'success' && <CheckCircle2 className="h-5 w-5 text-[#23563B]" />}
          {variant === 'error' && <AlertTriangle className="h-5 w-5 text-[#C03D31]" />}
          {variant === 'warning' && <AlertTriangle className="h-5 w-5 text-[#705218]" />}
          {variant === 'info' && <Info className="h-5 w-5 text-[#2D5241]" />}
        </span>
        <div className="min-w-0">
          {title && <p className="font-bold">{title}</p>}
          <p className="text-xs leading-relaxed sm:text-sm">{message}</p>
        </div>
      </div>
      {action && <div className="shrink-0">{action}</div>}
    </div>
  );
}

export function Skeleton({ className = '' }: { className?: string }) {
  return <div aria-hidden="true" className={`animate-pulse rounded-xl bg-[#EAE0D3]/70 ${className}`} />;
}

export function PageLoader({ label = 'Memuat halaman EventJogja...' }: { label?: string }) {
  return (
    <div
      role="status"
      aria-live="polite"
      className="flex min-h-[55vh] flex-col items-center justify-center gap-3 px-4 py-16 text-center"
    >
      <Loader2 className="h-8 w-8 animate-spin text-[#2D5241]" aria-hidden="true" />
      <p className="text-sm font-semibold text-[#16261F]">{label}</p>
    </div>
  );
}

export function CardGridSkeleton({ count = 3 }: { count?: number }) {
  return (
    <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3" aria-busy="true" aria-label="Memuat daftar acara">
      {Array.from({ length: count }).map((_, i) => (
        <div key={i} className="overflow-hidden rounded-[28px] border border-[#E1E7DF] bg-white p-4">
          <Skeleton className="aspect-[4/3] w-full rounded-2xl" />
          <Skeleton className="mt-4 h-5 w-2/3" />
          <Skeleton className="mt-2 h-4 w-full" />
          <Skeleton className="mt-1.5 h-4 w-4/5" />
          <div className="mt-4 flex items-center justify-between pt-2">
            <Skeleton className="h-6 w-24" />
            <Skeleton className="h-9 w-28 rounded-full" />
          </div>
        </div>
      ))}
    </div>
  );
}

export function TableSkeleton({ rows = 4, cols = 4 }: { rows?: number; cols?: number }) {
  return (
    <div
      className="overflow-hidden rounded-[12px] border border-[#E1E7DF] bg-white p-4"
      role="status"
      aria-busy="true"
      aria-label="Memuat data tabel"
    >
      <div className="space-y-3">
        <Skeleton className="h-8 w-full" />
        {Array.from({ length: rows }).map((_, r) => (
          <div key={r} className="grid gap-3" style={{ gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))` }}>
            {Array.from({ length: cols }).map((__, c) => (
              <Skeleton key={c} className="h-6 w-full" />
            ))}
          </div>
        ))}
      </div>
    </div>
  );
}

export function EmptyState({
  title,
  description,
  action,
}: {
  title: string;
  description?: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="flex flex-col items-center justify-center rounded-[20px] border border-dashed border-[#E1E7DF] bg-white px-6 py-12 text-center">
      <div className="flex h-12 w-12 items-center justify-center rounded-full bg-[#FAF7F2] text-[#8B672D]">
        <Inbox className="h-6 w-6" aria-hidden="true" />
      </div>
      <h3 className="mt-4 font-editorial text-2xl font-bold text-[#16261F]">{title}</h3>
      {description && <p className="mt-1.5 max-w-md text-sm leading-relaxed text-[#5A6860]">{description}</p>}
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}

export function ErrorState({
  title = 'Terjadi Kendala Memuat Data',
  message,
  isNetwork = false,
  onRetry,
}: {
  title?: string;
  message: string;
  isNetwork?: boolean;
  onRetry?: () => void;
}) {
  return (
    <div
      role="alert"
      className="flex flex-col items-center justify-center rounded-[20px] border border-[#F3C6C1] bg-[#FEF2F2] px-6 py-10 text-center"
    >
      <div className="flex h-12 w-12 items-center justify-center rounded-full bg-white text-[#C03D31] shadow-xs">
        {isNetwork ? <WifiOff className="h-6 w-6" aria-hidden="true" /> : <AlertTriangle className="h-6 w-6" aria-hidden="true" />}
      </div>
      <h3 className="mt-4 font-editorial text-2xl font-bold text-[#8C392F]">
        {isNetwork ? 'Koneksi Jaringan Bermasalah' : title}
      </h3>
      <p className="mt-1.5 max-w-md text-sm leading-relaxed text-[#8C392F]/95">{message}</p>
      <div className="mt-5 flex flex-wrap items-center justify-center gap-2.5">
        {onRetry && (
          <Button variant="outline" size="sm" onClick={onRetry}>
            <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
            Coba Lagi
          </Button>
        )}
        <Link to="/">
          <Button variant="ghost" size="sm">
            Kembali ke Beranda
          </Button>
        </Link>
      </div>
    </div>
  );
}

export function ForbiddenView({ backTo = '/' }: { backTo?: string }) {
  const navigate = useNavigate();
  return (
    <div className="mx-auto my-12 max-w-lg rounded-[24px] border border-[#E1E7DF] bg-white p-8 text-center shadow-sm">
      <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-[#FDF6E9] text-[#705218]">
        <Lock className="h-7 w-7" aria-hidden="true" />
      </div>
      <p className="mt-4 text-xs font-bold tracking-widest text-[#8B672D] uppercase">403 · AKSES DITOLAK</p>
      <h1 className="mt-1 font-editorial text-3xl font-bold text-[#16261F]">Anda Tidak Memiliki Akses</h1>
      <p className="mt-2 text-sm leading-relaxed text-[#5A6860]">
        Halaman ini khusus untuk peran pengguna tertentu. Silakan kembali ke beranda, kembali ke halaman sebelumnya, atau masuk dengan akun yang sesuai.
      </p>
      <div className="mt-6 flex flex-wrap items-center justify-center gap-2.5">
        <Button variant="outline" size="md" onClick={() => navigate(-1)}>
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          Halaman Sebelumnya
        </Button>
        <Link to={backTo}>
          <Button variant="primary" size="md">
            Kembali ke Beranda
          </Button>
        </Link>
        <Link to="/login">
          <Button variant="ghost" size="md">
            Masuk Kembali
          </Button>
        </Link>
      </div>
    </div>
  );
}

export function NotFoundView({
  title = 'Halaman Tidak Ditemukan',
  description = 'Tautan atau data yang Anda cari tidak tersedia atau telah dipindahkan.',
  backTo = '/',
}: {
  title?: string;
  description?: string;
  backTo?: string;
}) {
  const navigate = useNavigate();
  return (
    <div className="mx-auto my-12 max-w-lg rounded-[24px] border border-[#E1E7DF] bg-white p-8 text-center shadow-sm">
      <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-[#FAF7F2] text-[#2D5241]">
        <SearchX className="h-7 w-7" aria-hidden="true" />
      </div>
      <p className="mt-4 text-xs font-bold tracking-widest text-[#8B672D] uppercase">404 · TIDAK DITEMUKAN</p>
      <h1 className="mt-1 font-editorial text-3xl font-bold text-[#16261F]">{title}</h1>
      <p className="mt-2 text-sm leading-relaxed text-[#5A6860]">{description}</p>
      <div className="mt-6 flex flex-wrap items-center justify-center gap-2.5">
        <Button variant="outline" size="md" onClick={() => navigate(-1)}>
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          Halaman Sebelumnya
        </Button>
        <Link to={backTo}>
          <Button variant="primary" size="md">
            Kembali ke Beranda
          </Button>
        </Link>
      </div>
    </div>
  );
}

export function ServerErrorView({
  title = 'Terjadi Kesalahan Sistem',
  description = 'Maaf, halaman mengalami kendala tak terduga. Silakan muat ulang halaman atau kembali ke beranda.',
  onRetry,
}: {
  title?: string;
  description?: string;
  onRetry?: () => void;
}) {
  return (
    <div
      role="alert"
      className="mx-auto my-12 max-w-lg rounded-[24px] border border-[#F3C6C1] bg-white p-8 text-center shadow-sm"
    >
      <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-[#FEF2F2] text-[#C03D31]">
        <ServerCrash className="h-7 w-7" aria-hidden="true" />
      </div>
      <p className="mt-4 text-xs font-bold tracking-widest text-[#8C392F] uppercase">500 · KESALAHAN SISTEM</p>
      <h1 className="mt-1 font-editorial text-3xl font-bold text-[#16261F]">{title}</h1>
      <p className="mt-2 text-sm leading-relaxed text-[#5A6860]">{description}</p>
      <div className="mt-6 flex flex-wrap items-center justify-center gap-2.5">
        <Button
          variant="primary"
          size="md"
          onClick={() => {
            if (onRetry) onRetry();
            else window.location.reload();
          }}
        >
          <RefreshCw className="h-4 w-4" aria-hidden="true" />
          Coba Lagi
        </Button>
        <a
          href="/"
          className="inline-flex min-h-[42px] items-center justify-center rounded-full border border-[#183B2B]/35 bg-white px-5 py-2.5 text-sm font-semibold text-[#183B2B] transition-colors hover:bg-[#183B2B] hover:text-white"
        >
          Kembali ke Beranda
        </a>
      </div>
    </div>
  );
}
