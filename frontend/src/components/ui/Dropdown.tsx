import React, { useEffect, useRef, useState } from 'react';
import { ChevronDown } from 'lucide-react';

export interface DropdownOption {
  id: string;
  label: string;
  onClick: () => void;
  danger?: boolean;
  disabled?: boolean;
}

interface DropdownProps {
  label: string;
  options: DropdownOption[];
  align?: 'left' | 'right';
  icon?: React.ReactNode;
}

export function Dropdown({ label, options, align = 'right', icon }: DropdownProps) {
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    function handleOutside(e: MouseEvent) {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    }
    function handleEsc(e: KeyboardEvent) {
      if (e.key === 'Escape') setOpen(false);
    }
    document.addEventListener('mousedown', handleOutside);
    window.addEventListener('keydown', handleEsc);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      window.removeEventListener('keydown', handleEsc);
    };
  }, [open]);

  return (
    <div ref={containerRef} className="relative inline-block text-left">
      <button
        type="button"
        aria-haspopup="menu"
        aria-expanded={open}
        onClick={() => setOpen((v) => !v)}
        className="inline-flex cursor-pointer items-center gap-2 rounded-full border border-[#E1E7DF] bg-white px-4 py-2 text-xs font-semibold text-[#16261F] transition-colors hover:bg-[#FAF7F2]"
      >
        {icon}
        <span>{label}</span>
        <ChevronDown className={`h-3.5 w-3.5 transition-transform ${open ? 'rotate-180' : ''}`} aria-hidden="true" />
      </button>

      {open && (
        <div
          role="menu"
          className={`absolute z-30 mt-2 w-52 overflow-hidden rounded-2xl border border-[#E1E7DF] bg-white py-1.5 shadow-xl ${
            align === 'right' ? 'right-0' : 'left-0'
          }`}
        >
          {options.map((opt) => (
            <button
              key={opt.id}
              type="button"
              role="menuitem"
              disabled={opt.disabled}
              onClick={() => {
                setOpen(false);
                opt.onClick();
              }}
              className={`flex w-full cursor-pointer items-center px-4 py-2 text-left text-xs font-medium transition-colors disabled:cursor-not-allowed disabled:opacity-45 ${
                opt.danger
                  ? 'text-[#C03D31] hover:bg-[#FEF2F2]'
                  : 'text-[#16261F] hover:bg-[#FAF7F2]'
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
