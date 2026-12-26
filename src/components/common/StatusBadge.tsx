import { cn } from '@/utils/cn';
import type { KitchenStatus, PaymentStatus, ReservationStatus, TableStatus } from '@/types';

type BadgeVariant =
  | 'green'
  | 'orange'
  | 'blue'
  | 'purple'
  | 'grey'
  | 'red'
  | 'amber';

const VARIANT_CLASSES: Record<BadgeVariant, string> = {
  green: 'bg-green-50 text-green-700 border-green-200',
  orange: 'bg-orange-50 text-orange-700 border-orange-200',
  blue: 'bg-blue-50 text-blue-700 border-blue-200',
  purple: 'bg-purple-50 text-purple-700 border-purple-200',
  grey: 'bg-slate-100 text-slate-600 border-slate-200',
  red: 'bg-red-50 text-red-700 border-red-200',
  amber: 'bg-amber-50 text-amber-700 border-amber-200',
};

const DOT_CLASSES: Record<BadgeVariant, string> = {
  green: 'bg-[#16A34A]',
  orange: 'bg-[#EA580C]',
  blue: 'bg-[#2563EB]',
  purple: 'bg-purple-600',
  grey: 'bg-slate-500',
  red: 'bg-[#DC2626]',
  amber: 'bg-[#D97706]',
};

export function StatusBadge({
  label,
  variant = 'grey',
  dot = true,
  className,
}: {
  label: string;
  variant?: BadgeVariant;
  dot?: boolean;
  className?: string;
}) {
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-medium whitespace-nowrap',
        VARIANT_CLASSES[variant],
        className
      )}
    >
      {dot && <span className={cn('h-1.5 w-1.5 rounded-full', DOT_CLASSES[variant])} />}
      {label}
    </span>
  );
}

export const TABLE_STATUS_META: Record<
  TableStatus,
  { label: string; variant: BadgeVariant; cardBg: string; cardBorder: string; accentText: string }
> = {
  available: {
    label: 'Available',
    variant: 'green',
    cardBg: 'bg-green-50/80',
    cardBorder: 'border-green-300',
    accentText: 'text-green-700',
  },
  occupied: {
    label: 'Occupied',
    variant: 'orange',
    cardBg: 'bg-orange-50/80',
    cardBorder: 'border-orange-300',
    accentText: 'text-orange-700',
  },
  reserved: {
    label: 'Reserved',
    variant: 'blue',
    cardBg: 'bg-blue-50/80',
    cardBorder: 'border-blue-300',
    accentText: 'text-blue-700',
  },
  bill_pending: {
    label: 'Bill Pending',
    variant: 'purple',
    cardBg: 'bg-purple-50/80',
    cardBorder: 'border-purple-300',
    accentText: 'text-purple-700',
  },
  cleaning: {
    label: 'Cleaning',
    variant: 'grey',
    cardBg: 'bg-slate-100/90',
    cardBorder: 'border-slate-300',
    accentText: 'text-slate-600',
  },
};

export const KITCHEN_STATUS_META: Record<KitchenStatus, { label: string; variant: BadgeVariant }> = {
  placed: { label: 'Placed', variant: 'blue' },
  preparing: { label: 'Preparing', variant: 'amber' },
  ready: { label: 'Ready', variant: 'green' },
  served: { label: 'Served', variant: 'grey' },
  cancelled: { label: 'Cancelled', variant: 'red' },
};

export const PAYMENT_STATUS_META: Record<PaymentStatus, { label: string; variant: BadgeVariant }> = {
  unpaid: { label: 'Unpaid', variant: 'orange' },
  bill_pending: { label: 'Bill Pending', variant: 'purple' },
  paid: { label: 'Paid', variant: 'green' },
  refunded: { label: 'Refunded', variant: 'red' },
};

export const RESERVATION_STATUS_META: Record<ReservationStatus, { label: string; variant: BadgeVariant }> = {
  confirmed: { label: 'Confirmed', variant: 'blue' },
  checked_in: { label: 'Checked In', variant: 'green' },
  completed: { label: 'Completed', variant: 'grey' },
  cancelled: { label: 'Cancelled', variant: 'red' },
  no_show: { label: 'No Show', variant: 'amber' },
};
