import { Minus, Plus, Trash2 } from 'lucide-react';
import { cn } from '@/utils/cn';

interface QuantitySelectorProps {
  value: number;
  onChange: (delta: number) => void;
  size?: 'sm' | 'md';
  showTrashOnOne?: boolean;
  className?: string;
}

export function QuantitySelector({
  value,
  onChange,
  size = 'md',
  showTrashOnOne = false,
  className,
}: QuantitySelectorProps) {
  const isSm = size === 'sm';
  return (
    <div
      className={cn(
        'inline-flex items-center rounded-xl border border-[#E5E7EB] bg-white',
        className
      )}
      onClick={(e) => e.stopPropagation()}
    >
      <button
        type="button"
        onClick={() => onChange(-1)}
        aria-label="Decrease quantity"
        className={cn(
          'flex items-center justify-center text-[#64748B] transition-colors hover:bg-[#F1F5F9] hover:text-[#172033] cursor-pointer rounded-l-xl',
          isSm ? 'h-8 w-8' : 'h-9 w-9'
        )}
      >
        {showTrashOnOne && value <= 1 ? (
          <Trash2 className="h-3.5 w-3.5 text-[#DC2626]" />
        ) : (
          <Minus className="h-3.5 w-3.5" />
        )}
      </button>
      <span
        className={cn(
          'min-w-[28px] text-center font-semibold text-[#172033] tabular-nums',
          isSm ? 'text-xs' : 'text-sm'
        )}
      >
        {value}
      </span>
      <button
        type="button"
        onClick={() => onChange(1)}
        aria-label="Increase quantity"
        className={cn(
          'flex items-center justify-center text-[#EA580C] transition-colors hover:bg-orange-50 cursor-pointer rounded-r-xl',
          isSm ? 'h-8 w-8' : 'h-9 w-9'
        )}
      >
        <Plus className="h-3.5 w-3.5" />
      </button>
    </div>
  );
}
