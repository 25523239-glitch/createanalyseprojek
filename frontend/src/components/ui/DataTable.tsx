import React from 'react';
import { EmptyState, ErrorState, TableSkeleton } from './FeedbackStates';

export interface ColumnDef<T> {
  key: string;
  header: string;
  align?: 'left' | 'right' | 'center';
  render: (row: T) => React.ReactNode;
}

interface DataTableProps<T> {
  columns: ColumnDef<T>[];
  data: T[];
  rowKey: (row: T) => string | number;
  loading?: boolean;
  error?: string | null;
  onRetry?: () => void;
  emptyTitle?: string;
  emptyDescription?: string;
  emptyAction?: React.ReactNode;
  ariaLabel?: string;
}

export function DataTable<T>({
  columns,
  data,
  rowKey,
  loading = false,
  error = null,
  onRetry,
  emptyTitle = 'Belum ada data',
  emptyDescription = 'Data yang sesuai filter belum tersedia.',
  emptyAction,
  ariaLabel,
}: DataTableProps<T>) {
  if (loading) {
    return <TableSkeleton rows={4} cols={columns.length} />;
  }

  if (error) {
    return <ErrorState message={error} onRetry={onRetry} />;
  }

  if (data.length === 0) {
    return <EmptyState title={emptyTitle} description={emptyDescription} action={emptyAction} />;
  }

  const alignClass = (align?: 'left' | 'right' | 'center') =>
    align === 'right' ? 'text-right' : align === 'center' ? 'text-center' : 'text-left';

  return (
    <div className="overflow-hidden rounded-[14px] border border-[#E1E7DF] bg-white shadow-2xs">
      <div className="overflow-x-auto">
        <table aria-label={ariaLabel} className="min-w-full border-collapse text-sm">
          <thead>
            <tr className="border-b border-[#E1E7DF] bg-[#F1F5EF]">
              {columns.map((col) => (
                <th
                  key={col.key}
                  scope="col"
                  className={`px-4 py-3 whitespace-nowrap text-xs font-bold tracking-wide text-[#1F3A2E] ${alignClass(col.align)}`}
                >
                  {col.header}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-[#E1E7DF]">
            {data.map((row) => (
              <tr key={rowKey(row)} className="transition-colors hover:bg-[#FAF7F2]/80">
                {columns.map((col) => (
                  <td key={col.key} className={`px-4 py-3.5 align-middle text-[#16261F] ${alignClass(col.align)}`}>
                    {col.render(row)}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
