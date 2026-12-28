import React from 'react';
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
              <span className={isLast ? 'font-bold text-[#16261F]' : ''}>{item.label}</span>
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
        className="w-full rounded-[10px] border border-[#EAE0D3] bg-white py-2.5 pr-9 pl-10 text-sm text-[#16261F] placeholder:text-[#5A6860]/75 focus:border-[#2D5241] focus:outline-none"
      />
      {value && (
        <button
          type="button"
          onClick={() => onChange('')}
          aria-label="Hapus pencarian"
          className="absolute right-2.5 rounded-full p-1 text-[#5A6860] hover:bg-[#FAF7F2]"
        >
          <X className="h-3.5 w-3.5" />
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
    <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-[#E1E7DF] pt-4 text-xs text-[#2D5241]">
      <p>
        Menampilkan <span className="font-bold">{start}–{end}</span> dari <span className="font-bold">{total}</span> data
      </p>
      <div className="flex items-center gap-2">
        <button
          type="button"
          disabled={offset === 0}
          onClick={() => onPageChange(Math.max(0, offset - limit))}
          className="inline-flex items-center gap-1 rounded-full border border-[#E1E7DF] bg-white px-3 py-1.5 font-semibold text-[#16261F] hover:bg-[#FAF7F2] disabled:cursor-not-allowed disabled:opacity-45"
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
          className="inline-flex items-center gap-1 rounded-full border border-[#E1E7DF] bg-white px-3 py-1.5 font-semibold text-[#16261F] hover:bg-[#FAF7F2] disabled:cursor-not-allowed disabled:opacity-45"
        >
          Berikutnya
          <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
        </button>
      </div>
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
