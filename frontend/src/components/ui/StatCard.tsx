import React from 'react';

interface StatCardProps {
  label: string;
  value: string | number;
  unit?: string;
  subtitle?: string;
  variant?: 'default' | 'highlight';
  badge?: React.ReactNode;
}

export const StatCard = React.memo(function StatCard({
  label,
  value,
  unit,
  subtitle,
  variant = 'default',
  badge,
}: StatCardProps) {
  const isHighlight = variant === 'highlight';
  return (
    <div
      className={`min-w-0 rounded-[28px] border p-5 shadow-[0_6px_24px_rgba(22,38,31,0.05)] transition-all duration-200 hover:-translate-y-0.5 hover:shadow-[0_12px_30px_rgba(22,38,31,0.08)] sm:p-7 ${
        isHighlight
          ? 'border-[#2D5241] bg-[#2D5241] text-[#F7F8FB]'
          : 'border-[#E1E7DF] bg-white text-[#16261F]'
      }`}
    >
      <div className="flex items-start justify-between gap-3">
        <p className={`text-sm font-medium ${isHighlight ? 'text-[#DCE5D6]' : 'text-[#585E69]'}`}>{label}</p>
        {badge}
      </div>
      <div className="mt-4 flex flex-wrap items-baseline gap-2">
        <span
          className={`break-words text-3xl font-bold tracking-tight sm:text-4xl lg:text-5xl ${
            isHighlight ? 'text-[#F7F8FB]' : 'text-[#241A14]'
          }`}
        >
          {value}
        </span>
        {unit && (
          <span className={`text-base font-semibold ${isHighlight ? 'text-[#DCE5D6]' : 'text-[#2D5241]'}`}>
            {unit}
          </span>
        )}
      </div>
      {subtitle && (
        <p className={`mt-3 text-xs leading-relaxed sm:text-sm ${isHighlight ? 'text-[#DCE5D6]/90' : 'text-[#585E69]'}`}>
          {subtitle}
        </p>
      )}
    </div>
  );
});
