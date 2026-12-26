import { cn } from '@/utils/cn';

export interface FilterTabOption<T extends string> {
  value: T;
  label: string;
  count?: number;
}

interface FilterTabsProps<T extends string> {
  options: FilterTabOption<T>[];
  value: T;
  onChange: (value: T) => void;
  className?: string;
}

export function FilterTabs<T extends string>({
  options,
  value,
  onChange,
  className,
}: FilterTabsProps<T>) {
  return (
    <div
      className={cn(
        'flex items-center gap-1.5 overflow-x-auto pb-1 no-scrollbar',
        className
      )}
    >
      {options.map((opt) => {
        const active = opt.value === value;
        return (
          <button
            key={opt.value}
            type="button"
            onClick={() => onChange(opt.value)}
            className={cn(
              'inline-flex h-10 shrink-0 items-center gap-2 rounded-xl border px-3.5 text-sm font-medium transition-colors cursor-pointer whitespace-nowrap',
              active
                ? 'border-[#EA580C] bg-[#EA580C] text-white shadow-sm'
                : 'border-[#E5E7EB] bg-white text-[#475569] hover:bg-[#F8F9FB] hover:text-[#172033]'
            )}
          >
            <span>{opt.label}</span>
            {typeof opt.count === 'number' && (
              <span
                className={cn(
                  'rounded-full px-1.5 py-0.5 text-[11px] font-semibold tabular-nums leading-none',
                  active ? 'bg-white/20 text-white' : 'bg-[#F1F5F9] text-[#64748B]'
                )}
              >
                {opt.count}
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
}
