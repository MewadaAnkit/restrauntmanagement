import type { FoodType } from '@/types';
import { cn } from '@/utils/cn';

export function VegIndicator({ type, className }: { type: FoodType; className?: string }) {
  const isVeg = type === 'veg';
  return (
    <span
      title={isVeg ? 'Vegetarian' : 'Non-Vegetarian'}
      className={cn(
        'inline-flex h-4 w-4 shrink-0 items-center justify-center rounded-[3px] border-[1.5px] bg-white',
        isVeg ? 'border-[#16A34A]' : 'border-[#DC2626]',
        className
      )}
    >
      <span
        className={cn(
          'h-2 w-2 rounded-full',
          isVeg ? 'bg-[#16A34A]' : 'bg-[#DC2626]'
        )}
      />
    </span>
  );
}
