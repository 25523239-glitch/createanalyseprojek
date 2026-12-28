import React, { useRef } from 'react';
import { ChevronLeft, ChevronRight, Search, X } from 'lucide-react';
import { Link } from 'react-router-dom';

export interface BreadcrumbItem {
  label: string;
  to?: string;
}

export function Breadcrumb({ items }: { items: BreadcrumbItem[] }) {
  return (
    <nav aria-label="Breadcrumb" className="mb-4 flex flex-wrap items-center gap-1.5 text-xs text-[#5A6860]">
      {items.map((item, idx) => {
        const isLast = idx === items.length - 1;
        return (
          <React.Fragment key={`${item.label}-${idx}`}>
            {idx > 0 && <ChevronRight className="h-3.5 w-3.5 text-[#5A6860]/60" aria-hidden="true" />}
            {item.to && !isLast ? (
              <Link to={item.to} className="font-medium text-[#2D5241] hover:underline">
                {item.label}
              </Link>
            ) : (
              <span aria-current={isLast ? 'page' : undefined} className={isLast ? 'font-bold text-[#16261F]' : ''}>
                {item.label}
              </span>
            )}
          </React.Fragment>
        );
      })}
    </nav>
  );
}

export function SearchBar({
  value,
  onChange,
  placeholder = 'Cari...',
  ariaLabel = 'Pencarian',
  className = '',
}: {
  value: string;
  onChange: (val: string) => void;
  placeholder?: string;
  ariaLabel?: string;
  className?: string;
}) {
  return (
    <div className={`relative flex items-center ${className}`}>
      <Search className="pointer-events-none absolute left-3.5 h-4 w-4 text-[#5A6860]" aria-hidden="true" />
      <input
        type="search"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        aria-label={ariaLabel}
        className="min-h-[42px] w-full rounded-[10px] border border-[#EAE0D3] bg-white py-2.5 pr-9 pl-10 text-sm text-[#16261F] placeholder:text-[#5A6860]/75 transition-colors focus:border-[#2D5241] focus:ring-2 focus:ring-[#2D5241]/20 focus:outline-none"
      />
      {value && (
        <button
          type="button"
          onClick={() => onChange('')}
          aria-label="Hapus pencarian"
          className="absolute right-1.5 flex h-8 w-8 items-center justify-center rounded-full text-[#5A6860] hover:bg-[#FAF7F2] hover:text-[#16261F]"
        >
          <X className="h-3.5 w-3.5" aria-hidden="true" />
        </button>
      )}
    </div>
  );
}

export function Pagination({
  limit,
  offset,
  total,
  onPageChange,
}: {
  limit: number;
  offset: number;
  total: number;
  onPageChange: (newOffset: number) => void;
}) {
  if (total <= limit) return null;
  const currentPage = Math.floor(offset / limit) + 1;
  const totalPages = Math.max(1, Math.ceil(total / limit));
  const start = offset + 1;
  const end = Math.min(offset + limit, total);

  return (
    <nav
      aria-label="Navigasi halaman tabel"
      className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-[#E1E7DF] pt-4 text-xs text-[#2D5241]"
    >
      <p>
        Menampilkan <span className="font-bold">{start}–{end}</span> dari <span className="font-bold">{total}</span> data
      </p>
      <div className="flex items-center gap-2">
        <button
          type="button"
          disabled={offset === 0}
          onClick={() => onPageChange(Math.max(0, offset - limit))}
          className="inline-flex min-h-[38px] items-center gap-1 rounded-full border border-[#E1E7DF] bg-white px-3.5 py-1.5 font-semibold text-[#16261F] transition-colors hover:bg-[#FAF7F2] disabled:cursor-not-allowed disabled:opacity-45"
        >
          <ChevronLeft className="h-3.5 w-3.5" aria-hidden="true" />
          Sebelumnya
        </button>
        <span className="font-semibold text-[#16261F]">
          Halaman {currentPage} / {totalPages}
        </span>
        <button
          type="button"
          disabled={offset + limit >= total}
          onClick={() => onPageChange(offset + limit)}
          className="inline-flex min-h-[38px] items-center gap-1 rounded-full border border-[#E1E7DF] bg-white px-3.5 py-1.5 font-semibold text-[#16261F] transition-colors hover:bg-[#FAF7F2] disabled:cursor-not-allowed disabled:opacity-45"
        >
          Berikutnya
          <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
        </button>
      </div>
    </nav>
  );
}

export interface TabOption<T extends string> {
  id: T;
  label: string;
  icon?: React.ReactNode;
}

export function Tabs<T extends string>({
  items,
  activeId,
  onChange,
  ariaLabel,
  variant = 'pill',
  className = '',
  disabled = false,
}: {
  items: readonly TabOption<T>[];
  activeId: T;
  onChange: (id: T) => void;
  ariaLabel: string;
  variant?: 'pill' | 'segmented';
  className?: string;
  disabled?: boolean;
}) {
  const listRef = useRef<HTMLDivElement>(null);

  function handleKeyDown(e: React.KeyboardEvent, idx: number) {
    if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return;
    e.preventDefault();
    if (disabled) return;
    const dir = e.key === 'ArrowRight' ? 1 : -1;
    const nextIdx = (idx + dir + items.length) % items.length;
    onChange(items[nextIdx].id);
    const buttons = listRef.current?.querySelectorAll<HTMLButtonElement>('[role="tab"]');
    buttons?.[nextIdx]?.focus();
  }

  return (
    <div
      ref={listRef}
      role="tablist"
      aria-label={ariaLabel}
      className={
        variant === 'segmented'
          ? `inline-flex flex-wrap rounded-full border border-[#E1E7DF] bg-white p-1 shadow-xs ${className}`
          : `flex flex-wrap gap-2 ${className}`
      }
    >
      {items.map((item, idx) => {
        const active = item.id === activeId;
        return (
          <button
            key={item.id}
            type="button"
            role="tab"
            aria-selected={active}
            tabIndex={active ? 0 : -1}
            disabled={disabled}
            onClick={() => onChange(item.id)}
            onKeyDown={(e) => handleKeyDown(e, idx)}
            className={
              variant === 'segmented'
                ? `inline-flex min-h-[36px] items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-semibold transition-colors duration-200 ${
                    active ? 'bg-[#183B2B] text-white' : 'text-[#16261F] hover:bg-[#FAF7F2]'
                  }`
                : `inline-flex min-h-[36px] items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-semibold transition-colors duration-200 ${
                    active
                      ? 'border border-[#1F3A2E] bg-[#1F3A2E] text-white'
                      : 'border border-[#E1E7DF] bg-[#FAF7F2] text-[#16261F] hover:bg-[#EAE0D3]'
                  }`
            }
          >
            {item.icon && <span aria-hidden="true">{item.icon}</span>}
            <span>{item.label}</span>
          </button>
        );
      })}
    </div>
  );
}

export function Tooltip({ text, children }: { text: string; children: React.ReactNode }) {
  return (
    <span className="group relative inline-flex items-center">
      {children}
      <span
        role="tooltip"
        className="pointer-events-none absolute bottom-full left-1/2 z-30 mb-2 hidden w-max max-w-xs -translate-x-1/2 rounded-lg bg-[#16261F] px-2.5 py-1.5 text-[11px] font-medium text-[#FAF7F2] shadow-md group-hover:block group-focus-within:block"
      >
        {text}
      </span>
    </span>
  );
}
