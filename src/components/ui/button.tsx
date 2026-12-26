import * as React from 'react';
import { cva, type VariantProps } from 'class-variance-authority';
import { cn } from '@/utils/cn';

const buttonVariants = cva(
  'inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-xl text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#EA580C]/40 disabled:pointer-events-none disabled:opacity-50 cursor-pointer select-none',
  {
    variants: {
      variant: {
        default: 'bg-[#EA580C] text-white hover:bg-[#C2410C] shadow-sm',
        secondary: 'bg-[#F1F5F9] text-[#172033] hover:bg-[#E2E8F0]',
        outline: 'border border-[#E5E7EB] bg-white text-[#172033] hover:bg-[#F8F9FB]',
        ghost: 'text-[#64748B] hover:bg-[#F1F5F9] hover:text-[#172033]',
        danger: 'bg-[#DC2626] text-white hover:bg-[#B91C1C] shadow-sm',
        success: 'bg-[#16A34A] text-white hover:bg-[#15803D] shadow-sm',
        softOrange: 'bg-orange-50 text-[#EA580C] border border-orange-200 hover:bg-orange-100',
      },
      size: {
        default: 'h-11 px-4 py-2',
        sm: 'h-9 px-3 text-xs rounded-lg',
        lg: 'h-12 px-6 text-base font-semibold',
        icon: 'h-11 w-11 p-0',
        iconSm: 'h-9 w-9 p-0 rounded-lg',
      },
    },
    defaultVariants: {
      variant: 'default',
      size: 'default',
    },
  }
);

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {}

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant, size, ...props }, ref) => (
    <button
      ref={ref}
      className={cn(buttonVariants({ variant, size, className }))}
      {...props}
    />
  )
);
Button.displayName = 'Button';
