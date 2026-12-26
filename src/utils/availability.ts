import type { Reservation, RestaurantTable } from '@/types';

/**
 * Convert a YYYY-MM-DD and HH:mm pair into local epoch milliseconds.
 */
export function toLocalTimestamp(dateStr: string, timeStr: string): number {
  const [y, m, d] = dateStr.split('-').map(Number);
  const [hh, mm] = timeStr.split(':').map(Number);
  return new Date(y, m - 1, d, hh, mm, 0, 0).getTime();
}

export function timeRangesOverlap(
  startA: number,
  endA: number,
  startB: number,
  endB: number
): boolean {
  return startA < endB && startB < endA;
}

/**
 * Check if a reservation slot conflicts with existing active reservations for the same table.
 */
export function hasReservationConflict(
  tableId: string,
  date: string,
  time: string,
  durationMinutes: number,
  reservations: Reservation[],
  excludeReservationId?: string
): Reservation | undefined {
  const start = toLocalTimestamp(date, time);
  const end = start + durationMinutes * 60 * 1000;

  return reservations.find((r) => {
    if (r.id === excludeReservationId) return false;
    if (r.tableId !== tableId) return false;
    if (r.status === 'cancelled' || r.status === 'completed' || r.status === 'no_show') {
      return false;
    }
    const rStart = toLocalTimestamp(r.date, r.time);
    const rEnd = rStart + r.durationMinutes * 60 * 1000;
    return timeRangesOverlap(start, end, rStart, rEnd);
  });
}

/**
 * Format today's date as YYYY-MM-DD in local timezone.
 */
export function getTodayISO(date: Date = new Date()): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

/**
 * Find the next active upcoming reservation for a table today.
 */
export function getUpcomingReservationForTable(
  tableId: string,
  reservations: Reservation[],
  referenceTime: number = Date.now()
): Reservation | undefined {
  const today = getTodayISO(new Date(referenceTime));
  const candidates = reservations
    .filter((r) => {
      if (r.tableId !== tableId) return false;
      if (r.status !== 'confirmed') return false;
      if (r.date !== today) return false;
      const rEnd = toLocalTimestamp(r.date, r.time) + r.durationMinutes * 60 * 1000;
      return rEnd >= referenceTime;
    })
    .sort((a, b) => toLocalTimestamp(a.date, a.time) - toLocalTimestamp(b.date, b.time));

  return candidates[0];
}

/**
 * Suggest the best fitting available table for a given guest count & slot.
 */
export function suggestTableForSlot(
  tables: RestaurantTable[],
  reservations: Reservation[],
  guestCount: number,
  date: string,
  time: string,
  durationMinutes: number,
  preferredArea?: string,
  excludeReservationId?: string
): RestaurantTable | undefined {
  const areaTables = tables
    .filter((t) => (!preferredArea || preferredArea === 'Any' ? true : t.area === preferredArea))
    .filter((t) => t.capacity >= guestCount)
    .filter((t) => !hasReservationConflict(t.id, date, time, durationMinutes, reservations, excludeReservationId))
    .sort((a, b) => a.capacity - b.capacity);

  if (areaTables.length > 0) return areaTables[0];

  // Fallback across all areas
  return tables
    .filter((t) => t.capacity >= guestCount)
    .filter((t) => !hasReservationConflict(t.id, date, time, durationMinutes, reservations, excludeReservationId))
    .sort((a, b) => a.capacity - b.capacity)[0];
}

/**
 * Validate Indian 10-digit mobile number (starts with 6-9).
 */
export function isValidIndianPhone(phone: string): boolean {
  const digits = phone.replace(/\D/g, '');
  const normalized = digits.length === 12 && digits.startsWith('91') ? digits.slice(2) : digits;
  return /^[6-9]\d{9}$/.test(normalized);
}

/**
 * Format duration since ISO timestamp as "42 min" or "1h 15m".
 */
export function formatElapsedDuration(iso?: string): string {
  if (!iso) return '0 min';
  const diffMin = Math.max(1, Math.floor((Date.now() - new Date(iso).getTime()) / 60000));
  if (diffMin < 60) return `${diffMin} min`;
  const h = Math.floor(diffMin / 60);
  const m = diffMin % 60;
  return m === 0 ? `${h}h` : `${h}h ${m}m`;
}

/**
 * Check if a reservation is in the past (more than 10 min grace before now).
 */
export function isSlotInPast(date: string, time: string): boolean {
  const ts = toLocalTimestamp(date, time);
  return ts < Date.now() - 10 * 60 * 1000;
}

/**
 * Format HH:mm (24h) into "7:30 PM".
 */
export function formatTime12h(time24: string): string {
  const [hh, mm] = time24.split(':').map(Number);
  const period = hh >= 12 ? 'PM' : 'AM';
  const h12 = hh % 12 === 0 ? 12 : hh % 12;
  return `${h12}:${String(mm).padStart(2, '0')} ${period}`;
}

/**
 * Format ISO date string into "7:30 PM".
 */
export function formatISOTime(iso: string): string {
  return new Date(iso).toLocaleTimeString('en-IN', {
    hour: 'numeric',
    minute: '2-digit',
    hour12: true,
  });
}

/**
 * Format Date or YYYY-MM-DD into "26 Dec 2026".
 */
export function formatReadableDate(dateStr: string): string {
  const [y, m, d] = dateStr.split('-').map(Number);
  return new Date(y, m - 1, d).toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}
