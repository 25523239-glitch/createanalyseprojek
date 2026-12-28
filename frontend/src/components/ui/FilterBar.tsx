import React from 'react';
import { RotateCcw } from 'lucide-react';
import { Button } from './Button';
import { SearchBar } from './NavigationWidgets';

interface FilterBarProps {
  searchValue?: string;
  onSearchChange?: (value: string) => void;
  searchPlaceholder?: string;
  onReset?: () => void;
  hasActiveFilters?: boolean;
  rightSlot?: React.ReactNode;
  children?: React.ReactNode;
}

export function FilterBar({
  searchValue,
  onSearchChange,
  searchPlaceholder = 'Cari...',
  onReset,
  hasActiveFilters = false,
  rightSlot,
  children,
}: FilterBarProps) {
  return (
    <div className="rounded-[20px] border border-[#E1E7DF] bg-white p-4 shadow-xs">
      <div className="flex flex-col gap-3 lg:flex-row lg:items-end lg:justify-between">
        <div className="flex flex-1 flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-end">
          {onSearchChange !== undefined && (
            <SearchBar
              value={searchValue ?? ''}
              onChange={onSearchChange}
              placeholder={searchPlaceholder}
              ariaLabel={searchPlaceholder}
              className="w-full sm:min-w-[240px] sm:flex-1 lg:max-w-xs"
            />
          )}
          {children}
        </div>
        {(hasActiveFilters || rightSlot) && (
          <div className="flex flex-wrap items-center gap-2">
            {hasActiveFilters && onReset && (
              <Button variant="ghost" size="sm" onClick={onReset}>
                <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                Reset Filter
              </Button>
            )}
            {rightSlot}
          </div>
        )}
      </div>
    </div>
  );
}
