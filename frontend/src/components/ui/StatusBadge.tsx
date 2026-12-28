import React from 'react';
import { CalendarCheck2, CheckCircle2, Clock3, FileEdit, MinusCircle, PlayCircle, XCircle } from 'lucide-react';
import type { ApprovalStatus, EventLifecycleStatus } from '../../types/api';
import { getApprovalLabel, getLifecycleLabel } from '../../utils/format';

export type BadgeTone = 'success' | 'warning' | 'danger' | 'neutral' | 'gold';

const TONE_CLASSES: Record<BadgeTone, string> = {
  success: 'bg-[#F2F6F1] text-[#23563B] border-[#C9DEC5]',
  warning: 'bg-[#FDF6E9] text-[#705218] border-[#EAD4A5]',
  danger: 'bg-[#FEF2F2] text-[#8C392F] border-[#F3C6C1]',
  neutral: 'bg-[#F3F5F8] text-[#585E69] border-[#E1E7DF]',
  gold: 'bg-[#FAF7F2] text-[#8B672D] border-[#C49A5A]',
};

export function StatusBadge({
  children,
  tone = 'neutral',
  icon,
  className = '',
}: {
  children: React.ReactNode;
  tone?: BadgeTone;
  icon?: React.ReactNode;
  className?: string;
}) {
  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[11px] font-bold leading-5 whitespace-nowrap ${TONE_CLASSES[tone]} ${className}`}
    >
      {icon && (
        <span aria-hidden="true" className="inline-flex shrink-0 items-center">
          {icon}
        </span>
      )}
      {children}
    </span>
  );
}

export function ApprovalBadge({ status }: { status: ApprovalStatus | null }) {
  const tone: BadgeTone =
    status === 'disetujui'
      ? 'success'
      : status === 'diajukan'
        ? 'warning'
        : status === 'ditolak'
          ? 'danger'
          : 'neutral';

  const icon =
    status === 'disetujui' ? (
      <CheckCircle2 className="h-3 w-3" />
    ) : status === 'diajukan' ? (
      <Clock3 className="h-3 w-3" />
    ) : status === 'ditolak' ? (
      <XCircle className="h-3 w-3" />
    ) : (
      <MinusCircle className="h-3 w-3" />
    );

  return (
    <StatusBadge tone={tone} icon={icon}>
      {getApprovalLabel(status)}
    </StatusBadge>
  );
}

export function LifecycleBadge({ status }: { status: EventLifecycleStatus }) {
  const toneMap: Record<EventLifecycleStatus, BadgeTone> = {
    draft: 'neutral',
    diajukan: 'warning',
    ditolak: 'danger',
    dipublikasikan: 'gold',
    berlangsung: 'success',
    selesai: 'neutral',
    dievaluasi: 'success',
  };

  const iconMap: Record<EventLifecycleStatus, React.ReactNode> = {
    draft: <FileEdit className="h-3 w-3" />,
    diajukan: <Clock3 className="h-3 w-3" />,
    ditolak: <XCircle className="h-3 w-3" />,
    dipublikasikan: <CalendarCheck2 className="h-3 w-3" />,
    berlangsung: <PlayCircle className="h-3 w-3" />,
    selesai: <Clock3 className="h-3 w-3" />,
    dievaluasi: <CheckCircle2 className="h-3 w-3" />,
  };

  return (
    <StatusBadge tone={toneMap[status]} icon={iconMap[status]}>
      {getLifecycleLabel(status)}
    </StatusBadge>
  );
}
