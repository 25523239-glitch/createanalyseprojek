import React, { createContext, useCallback, useContext, useState } from 'react';
import { AlertCircle, CheckCircle2, Info, X } from 'lucide-react';

export type ToastVariant = 'success' | 'error' | 'info' | 'warning';

interface ToastItem {
  id: string;
  title: string;
  message?: string;
  variant: ToastVariant;
}

interface ToastContextValue {
  showToast: (opts: { title: string; message?: string; variant?: ToastVariant }) => void;
}

const ToastContext = createContext<ToastContextValue | null>(null);

export function ToastProvider({ children }: { children: React.ReactNode }) {
  const [toasts, setToasts] = useState<ToastItem[]>([]);

  const dismiss = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const showToast = useCallback(
    ({ title, message, variant = 'info' }: { title: string; message?: string; variant?: ToastVariant }) => {
      const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
      setToasts((prev) => [...prev.slice(-3), { id, title, message, variant }]);
      window.setTimeout(() => dismiss(id), 4500);
    },
    [dismiss],
  );

  const variantStyles: Record<ToastVariant, string> = {
    success: 'border-[#2D5241] bg-[#F2F6F1] text-[#16261F]',
    error: 'border-[#C03D31] bg-[#FEF2F2] text-[#8C392F]',
    warning: 'border-[#C49A5A] bg-[#FDF8EF] text-[#705218]',
    info: 'border-[#1F3A2E] bg-[#FFFFFF] text-[#16261F]',
  };

  return (
    <ToastContext.Provider value={{ showToast }}>
      {children}
      <div
        aria-live="polite"
        aria-atomic="true"
        className="pointer-events-none fixed right-4 bottom-4 z-50 flex w-full max-w-sm flex-col gap-2.5 px-4 sm:px-0"
      >
        {toasts.map((toast) => (
          <div
            key={toast.id}
            role={toast.variant === 'error' ? 'alert' : 'status'}
            className={`ej-animate-toast pointer-events-auto flex items-start gap-3 rounded-2xl border p-4 shadow-lg transition-all ${variantStyles[toast.variant]}`}
          >
            <span className="mt-0.5 shrink-0" aria-hidden="true">
              {toast.variant === 'success' && <CheckCircle2 className="h-5 w-5 text-[#2D5241]" />}
              {toast.variant === 'error' && <AlertCircle className="h-5 w-5 text-[#C03D31]" />}
              {(toast.variant === 'warning' || toast.variant === 'info') && (
                <Info className="h-5 w-5 text-[#8B672D]" />
              )}
            </span>
            <div className="min-w-0 flex-1">
              <p className="text-sm font-bold leading-snug">{toast.title}</p>
              {toast.message && <p className="mt-0.5 text-xs leading-relaxed opacity-90">{toast.message}</p>}
            </div>
            <button
              type="button"
              onClick={() => dismiss(toast.id)}
              aria-label="Tutup notifikasi"
              className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg opacity-75 hover:bg-black/5 hover:opacity-100"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  );
}

export function useToast() {
  const ctx = useContext(ToastContext);
  if (!ctx) throw new Error('useToast harus dipanggil di dalam ToastProvider');
  return ctx;
}
