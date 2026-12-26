import type { LucideIcon } from 'lucide-react';
import { cn } from '@/utils/cn';

interface SummaryCardProps {
  title: string;
  value: string;
  subtitle: string;
  icon: LucideIcon;
  tone?: 'orange' | 'green' | 'blue' | 'purple';
  onClick?: () => void;
}

const TONE_MAP = {
  orange: 'bg-orange-50 text-[#EA580C] border-orange-100',
  green: 'bg-green-50 text-[#16A34A] border-green-100',
  blue: 'bg-blue-50 text-[#2563EB] border-blue-100',
  purple: 'bg-purple-50 text-purple-600 border-purple-100',
};

export function SummaryCard({
  title,
  value,
  subtitle,
  icon: Icon,
  tone = 'orange',
  onClick,
}: SummaryCardProps) {
  return (
    <div
      onClick={onClick}
      className={cn(
        'rounded-2xl border border-[#E5E7EB] bg-white p-5 transition-all',
        onClick && 'cursor-pointer hover:border-orange-200 hover:shadow-sm'
      )}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-sm font-medium text-[#64748B]">{title}</p>
          <p className="mt-2 font-display text-2xl font-bold tracking-tight text-[#172033] tabular-nums">
            {value}
          </p>
          <p className="mt-1.5 text-xs text-[#64748B]">{subtitle}</p>
        </div>
        <div
          className={cn(
            'flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border',
            TONE_MAP[tone]
          )}
        >
          <Icon className="h-5 w-5" />
        </div>
      </div>
    </div>
  );
}
