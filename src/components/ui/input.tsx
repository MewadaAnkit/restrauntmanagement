import * as React from 'react';
import { cn } from '@/utils/cn';

export const Input = React.forwardRef<HTMLInputElement, React.InputHTMLAttributes<HTMLInputElement>>(
  ({ className, type = 'text', ...props }, ref) => (
    <input
      ref={ref}
      type={type}
      className={cn(
        'flex h-11 w-full rounded-xl border border-[#E5E7EB] bg-white px-3.5 py-2 text-sm text-[#172033] placeholder:text-[#94A3B8] focus:border-[#EA580C] focus:outline-none focus:ring-2 focus:ring-[#EA580C]/15 disabled:cursor-not-allowed disabled:bg-[#F8F9FB] disabled:opacity-60',
        className
      )}
      {...props}
    />
  )
);
Input.displayName = 'Input';

export const Textarea = React.forwardRef<
  HTMLTextAreaElement,
  React.TextareaHTMLAttributes<HTMLTextAreaElement>
>(({ className, ...props }, ref) => (
  <textarea
    ref={ref}
    className={cn(
      'flex min-h-[84px] w-full rounded-xl border border-[#E5E7EB] bg-white px-3.5 py-2.5 text-sm text-[#172033] placeholder:text-[#94A3B8] focus:border-[#EA580C] focus:outline-none focus:ring-2 focus:ring-[#EA580C]/15 disabled:cursor-not-allowed disabled:opacity-60',
      className
    )}
    {...props}
  />
));
Textarea.displayName = 'Textarea';

export const Select = React.forwardRef<
  HTMLSelectElement,
  React.SelectHTMLAttributes<HTMLSelectElement>
>(({ className, children, ...props }, ref) => (
  <select
    ref={ref}
    className={cn(
      'flex h-11 w-full rounded-xl border border-[#E5E7EB] bg-white px-3 py-2 text-sm text-[#172033] focus:border-[#EA580C] focus:outline-none focus:ring-2 focus:ring-[#EA580C]/15 disabled:cursor-not-allowed disabled:bg-[#F8F9FB] disabled:opacity-60',
      className
    )}
    {...props}
  >
    {children}
  </select>
));
Select.displayName = 'Select';
