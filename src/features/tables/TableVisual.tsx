import type { RestaurantTable } from '@/types';
import { TABLE_STATUS_META } from '@/components/common/StatusBadge';
import { cn } from '@/utils/cn';
import { formatElapsedDuration, formatTime12h } from '@/utils/availability';
import { formatINR } from '@/utils/currency';
import { Clock, Users } from 'lucide-react';

interface TableCardProps {
  table: RestaurantTable;
  runningTotalPaise?: number;
  upcomingReservationTime?: string;
  selected?: boolean;
  onClick: () => void;
}

/**
 * Illustrative top-view restaurant table with chairs rendered cleanly with CSS shapes.
 * Supports round, square, rectangular tables for 2, 4, 6, and 8 seats.
 */
function TableGraphic({ table }: { table: RestaurantTable }) {
  const chairColor =
    table.status === 'available'
      ? 'bg-green-300/90 border-green-400'
      : table.status === 'occupied'
      ? 'bg-orange-300/90 border-orange-400'
      : table.status === 'reserved'
      ? 'bg-blue-300/90 border-blue-400'
      : table.status === 'bill_pending'
      ? 'bg-purple-300/90 border-purple-400'
      : 'bg-slate-300 border-slate-400';

  const topColor =
    table.status === 'available'
      ? 'bg-white border-green-400 text-green-800'
      : table.status === 'occupied'
      ? 'bg-white border-orange-400 text-orange-800'
      : table.status === 'reserved'
      ? 'bg-white border-blue-400 text-blue-800'
      : table.status === 'bill_pending'
      ? 'bg-white border-purple-400 text-purple-800'
      : 'bg-white border-slate-400 text-slate-700';

  const topChairCount = table.capacity <= 2 ? 0 : table.capacity <= 4 ? 1 : table.capacity <= 6 ? 2 : 3;
  const sideChairCount = table.capacity === 2 ? 1 : table.capacity === 4 ? 1 : 1;

  // Render round table
  if (table.shape === 'round') {
    return (
      <div className="relative flex h-24 w-28 items-center justify-center">
        {/* Left & right chairs */}
        <span className={cn('absolute left-2 h-6 w-3 rounded-full border', chairColor)} />
        <span className={cn('absolute right-2 h-6 w-3 rounded-full border', chairColor)} />
        {/* Top & bottom chairs for 4-seat round */}
        {table.capacity >= 4 && (
          <>
            <span className={cn('absolute top-0.5 h-3 w-6 rounded-full border', chairColor)} />
            <span className={cn('absolute bottom-0.5 h-3 w-6 rounded-full border', chairColor)} />
          </>
        )}
        <div
          className={cn(
            'relative z-10 flex h-16 w-16 flex-col items-center justify-center rounded-full border-2 shadow-sm',
            topColor
          )}
        >
          <span className="font-display text-sm font-extrabold leading-none">{table.number}</span>
          <span className="mt-0.5 flex items-center gap-0.5 text-[10px] font-medium opacity-80">
            <Users className="h-2.5 w-2.5" />
            {table.capacity}
          </span>
        </div>
      </div>
    );
  }

  // Square (4-seat) or Rectangular (6/8-seat)
  const isWide = table.shape === 'rectangular' || table.capacity >= 6;
  const widthClass = table.capacity >= 8 ? 'w-32' : isWide ? 'w-24' : 'w-16';

  return (
    <div className="relative flex h-24 items-center justify-center px-4">
      <div className="relative flex flex-col items-center">
        {/* Top chairs */}
        {topChairCount > 0 && (
          <div className="mb-1 flex items-center gap-2.5">
            {Array.from({ length: topChairCount }).map((_, i) => (
              <span key={`t-${i}`} className={cn('h-2.5 w-6 rounded-t-md border', chairColor)} />
            ))}
          </div>
        )}

        <div className="flex items-center gap-1">
          {/* Left chair */}
          {Array.from({ length: sideChairCount }).map((_, i) => (
            <span key={`l-${i}`} className={cn('h-6 w-2.5 rounded-l-md border', chairColor)} />
          ))}

          {/* Table top */}
          <div
            className={cn(
              'relative z-10 flex h-14 flex-col items-center justify-center rounded-xl border-2 shadow-sm',
              widthClass,
              topColor
            )}
          >
            <span className="font-display text-sm font-extrabold leading-none">
              {table.number}
            </span>
            <span className="mt-0.5 flex items-center gap-0.5 text-[10px] font-medium opacity-80">
              <Users className="h-2.5 w-2.5" />
              {table.capacity} seats
            </span>
          </div>

          {/* Right chair */}
          {Array.from({ length: sideChairCount }).map((_, i) => (
            <span key={`r-${i}`} className={cn('h-6 w-2.5 rounded-r-md border', chairColor)} />
          ))}
        </div>

        {/* Bottom chairs */}
        {topChairCount > 0 && (
          <div className="mt-1 flex items-center gap-2.5">
            {Array.from({ length: topChairCount }).map((_, i) => (
              <span key={`b-${i}`} className={cn('h-2.5 w-6 rounded-b-md border', chairColor)} />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

export function TableCard({
  table,
  runningTotalPaise,
  upcomingReservationTime,
  selected = false,
  onClick,
}: TableCardProps) {
  const meta = TABLE_STATUS_META[table.status];

  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        'group flex flex-col items-center justify-between rounded-2xl border-2 p-3.5 text-center transition-all hover:shadow-md cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#EA580C]/40',
        meta.cardBg,
        meta.cardBorder,
        selected && 'ring-2 ring-[#EA580C] ring-offset-2'
      )}
    >
      {/* Top Row: Area + Status label */}
      <div className="flex w-full items-center justify-between gap-2">
        <span className="truncate text-[11px] font-semibold uppercase tracking-wide text-[#64748B]">
          {table.area}
        </span>
        <span
          className={cn(
            'rounded-full bg-white/85 px-2 py-0.5 text-[11px] font-semibold border',
            meta.cardBorder,
            meta.accentText
          )}
        >
          {meta.label}
        </span>
      </div>

      {/* Illustrative top-view table */}
      <div className="my-2 transition-transform duration-150 group-hover:scale-[1.03]">
        <TableGraphic table={table} />
      </div>

      {/* Bottom meta */}
      <div className="w-full min-h-[36px] flex flex-col items-center justify-center border-t border-black/5 pt-2 text-xs">
        {(table.status === 'occupied' || table.status === 'bill_pending') && (
          <div className="flex w-full items-center justify-between gap-2 font-semibold">
            <span className="inline-flex items-center gap-1 text-[#475569]">
              <Clock className="h-3.5 w-3.5" />
              {formatElapsedDuration(table.occupiedSince)}
            </span>
            <span className={cn('tabular-nums font-bold', meta.accentText)}>
              {runningTotalPaise ? formatINR(runningTotalPaise) : 'Ordering...'}
            </span>
          </div>
        )}

        {table.status === 'reserved' && upcomingReservationTime && (
          <div className="flex items-center gap-1 font-semibold text-blue-700 tabular-nums">
            <Clock className="h-3.5 w-3.5" />
            Reserved · {formatTime12h(upcomingReservationTime)}
          </div>
        )}

        {table.status === 'available' && (
          <span className="font-medium text-green-700">
            {upcomingReservationTime
              ? `Next booking ${formatTime12h(upcomingReservationTime)}`
              : `Ready · ${table.capacity} guests`}
          </span>
        )}

        {table.status === 'cleaning' && (
          <span className="font-medium text-slate-600">Tap to mark available</span>
        )}
      </div>
    </button>
  );
}
