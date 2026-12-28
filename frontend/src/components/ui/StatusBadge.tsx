import type { ApprovalStatus, EventLifecycleStatus } from '../../types/api';
import { getApprovalLabel, getLifecycleLabel } from '../../utils/format';

type BadgeTone = 'success' | 'warning' | 'danger' | 'neutral' | 'gold';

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
  className = '',
}: {
  children: React.ReactNode;
  tone?: BadgeTone;
  className?: string;
}) {
  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[11px] font-bold leading-5 whitespace-nowrap ${TONE_CLASSES[tone]} ${className}`}
    >
      {children}
    </span>
  );
}

export function ApprovalBadge({ status }: { status: ApprovalStatus | null }) {
  const tone: BadgeTone =
    status === 'disetujui' ? 'success' : status === 'diajukan' ? 'warning' : status === 'ditolak' ? 'danger' : 'neutral';
  return <StatusBadge tone={tone}>{getApprovalLabel(status)}</StatusBadge>;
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
  return <StatusBadge tone={toneMap[status]}>{getLifecycleLabel(status)}</StatusBadge>;
}
