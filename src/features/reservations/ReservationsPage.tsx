import { useEffect, useMemo, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import {
  Calendar,
  CalendarClock,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  Edit3,
  List,
  Phone,
  Plus,
  Users,
  UserX,
  XCircle,
} from 'lucide-react';
import { toast } from 'sonner';
import type { DiningArea, Reservation, ReservationStatus } from '@/types';
import { useDineDeskStore } from '@/stores/useDineDeskStore';
import { Button } from '@/components/ui/button';
import { Input, Select, Textarea } from '@/components/ui/input';
import { Drawer } from '@/components/ui/drawer';
import { SearchBar } from '@/components/common/SearchBar';
import { EmptyState } from '@/components/common/EmptyState';
import {
  RESERVATION_STATUS_META,
  StatusBadge,
} from '@/components/common/StatusBadge';
import {
  formatReadableDate,
  formatTime12h,
  getTodayISO,
  hasReservationConflict,
  isValidIndianPhone,
  suggestTableForSlot,
  toLocalTimestamp,
} from '@/utils/availability';
import { cn } from '@/utils/cn';

const reservationSchema = z.object({
  customerName: z.string().trim().min(2, 'Enter customer name (min 2 chars)'),
  customerPhone: z
    .string()
    .trim()
    .refine(isValidIndianPhone, 'Enter a valid 10-digit Indian mobile number'),
  date: z.string().min(10, 'Select a valid date'),
  time: z.string().min(4, 'Select a valid time'),
  durationMinutes: z.coerce.number().min(30).max(240),
  guestCount: z.coerce.number().min(1, 'At least 1 guest').max(16),
  area: z.enum(['Main Hall', 'AC Section', 'Outdoor', 'Private Dining']),
  tableId: z.string().min(1, 'Select an available table'),
  specialRequests: z.string().optional(),
  notes: z.string().optional(),
});

type ReservationFormValues = z.infer<typeof reservationSchema>;

const TIMELINE_HOURS = [12, 13, 14, 15, 16, 17, 18, 19, 20, 21, 22];

function shiftDate(iso: string, deltaDays: number): string {
  const [y, m, d] = iso.split('-').map(Number);
  const dt = new Date(y, m - 1, d + deltaDays);
  return getTodayISO(dt);
}

export function ReservationsPage() {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();

  const tables = useDineDeskStore((s) => s.tables);
  const reservations = useDineDeskStore((s) => s.reservations);
  const settings = useDineDeskStore((s) => s.settings);
  const createReservation = useDineDeskStore((s) => s.createReservation);
  const updateReservation = useDineDeskStore((s) => s.updateReservation);
  const setReservationStatus = useDineDeskStore((s) => s.setReservationStatus);
  const checkInReservation = useDineDeskStore((s) => s.checkInReservation);

  const [selectedDate, setSelectedDate] = useState(() => getTodayISO());
  const [viewMode, setViewMode] = useState<'list' | 'timeline'>(() =>
    typeof window !== 'undefined' && window.innerWidth < 768 ? 'list' : 'timeline'
  );
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | ReservationStatus>('all');
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [editing, setEditing] = useState<Reservation | null>(null);

  const form = useForm<ReservationFormValues>({
    resolver: zodResolver(reservationSchema) as never,
    defaultValues: {
      customerName: '',
      customerPhone: '',
      date: getTodayISO(),
      time: '19:30',
      durationMinutes: settings.defaultReservationDuration || 90,
      guestCount: 4,
      area: 'Main Hall',
      tableId: '',
      specialRequests: '',
      notes: '',
    },
  });

  // Handle query params (?new=1 or ?editId=...)
  useEffect(() => {
    const isNew = searchParams.get('new');
    const preTableId = searchParams.get('tableId');
    const editId = searchParams.get('editId');

    if (isNew) {
      const preTable = preTableId ? tables.find((t) => t.id === preTableId) : undefined;
      setEditing(null);
      form.reset({
        customerName: '',
        customerPhone: '',
        date: selectedDate,
        time: '20:00',
        durationMinutes: settings.defaultReservationDuration || 90,
        guestCount: preTable ? Math.min(4, preTable.capacity) : 4,
        area: preTable?.area ?? 'Main Hall',
        tableId: preTable?.id ?? '',
        specialRequests: '',
        notes: '',
      });
      setDrawerOpen(true);
      setSearchParams({}, { replace: true });
    } else if (editId) {
      const found = reservations.find((r) => r.id === editId);
      if (found) {
        openEdit(found);
      }
      setSearchParams({}, { replace: true });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchParams]);

  const watchDate = form.watch('date');
  const watchTime = form.watch('time');
  const watchDuration = Number(form.watch('durationMinutes')) || 90;
  const watchGuests = Number(form.watch('guestCount')) || 2;
  const watchArea = form.watch('area');
  const watchTableId = form.watch('tableId');

  // Auto-suggest best fitting available table
  const suggestedTable = useMemo(() => {
    if (!watchDate || !watchTime) return undefined;
    return suggestTableForSlot(
      tables,
      reservations,
      watchGuests,
      watchDate,
      watchTime,
      watchDuration,
      watchArea,
      editing?.id
    );
  }, [tables, reservations, watchGuests, watchDate, watchTime, watchDuration, watchArea, editing]);

  const tableOptionsForSlot = useMemo(() => {
    return tables.map((t) => {
      const conflict =
        watchDate && watchTime
          ? hasReservationConflict(
              t.id,
              watchDate,
              watchTime,
              watchDuration,
              reservations,
              editing?.id
            )
          : undefined;
      const tooSmall = t.capacity < watchGuests;
      return {
        table: t,
        conflict,
        tooSmall,
        available: !conflict && !tooSmall,
      };
    });
  }, [tables, reservations, watchDate, watchTime, watchDuration, watchGuests, editing]);

  const openNew = () => {
    setEditing(null);
    const now = new Date();
    const nextH = Math.min(22, Math.max(12, now.getHours() + 1));
    const defaultTime = `${String(nextH).padStart(2, '0')}:30`;
    const suggested = suggestTableForSlot(
      tables,
      reservations,
      4,
      selectedDate,
      defaultTime,
      settings.defaultReservationDuration || 90,
      'Main Hall'
    );
    form.reset({
      customerName: '',
      customerPhone: '',
      date: selectedDate,
      time: defaultTime,
      durationMinutes: settings.defaultReservationDuration || 90,
      guestCount: 4,
      area: suggested?.area ?? 'Main Hall',
      tableId: suggested?.id ?? '',
      specialRequests: '',
      notes: '',
    });
    setDrawerOpen(true);
  };

  const openEdit = (res: Reservation) => {
    setEditing(res);
    form.reset({
      customerName: res.customerName,
      customerPhone: res.customerPhone,
      date: res.date,
      time: res.time,
      durationMinutes: res.durationMinutes,
      guestCount: res.guestCount,
      area: res.area,
      tableId: res.tableId,
      specialRequests: res.specialRequests ?? '',
      notes: res.notes ?? '',
    });
    setDrawerOpen(true);
  };

  const onSubmit = form.handleSubmit((values) => {
    if (editing) {
      const result = updateReservation(editing.id, values);
      if (!result.ok) {
        toast.error(result.error);
        return;
      }
      toast.success('Reservation updated successfully');
    } else {
      const result = createReservation(values);
      if (!result.ok) {
        toast.error(result.error);
        return;
      }
      toast.success(
        `Reservation confirmed for ${values.customerName} on ${formatReadableDate(values.date)}`
      );
      setSelectedDate(values.date);
    }
    setDrawerOpen(false);
    setEditing(null);
  });

  const dayReservations = useMemo(() => {
    return reservations
      .filter((r) => r.date === selectedDate)
      .filter((r) => (statusFilter === 'all' ? true : r.status === statusFilter))
      .filter((r) => {
        if (!search.trim()) return true;
        const q = search.trim().toLowerCase();
        return (
          r.customerName.toLowerCase().includes(q) ||
          r.customerPhone.includes(q) ||
          r.tableNumber.toLowerCase().includes(q)
        );
      })
      .sort((a, b) => a.time.localeCompare(b.time));
  }, [reservations, selectedDate, statusFilter, search]);

  return (
    <div className="mx-auto max-w-[1440px] space-y-5">
      {/* Top Toolbar */}
      <div className="flex flex-col gap-3 rounded-2xl border border-[#E5E7EB] bg-white p-4 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center rounded-xl border border-[#E5E7EB] bg-[#F8F9FB] p-0.5">
            <button
              type="button"
              onClick={() => setSelectedDate((d) => shiftDate(d, -1))}
              aria-label="Previous day"
              className="flex h-9 w-9 items-center justify-center rounded-lg text-[#475569] hover:bg-white cursor-pointer"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            <input
              type="date"
              value={selectedDate}
              onChange={(e) => e.target.value && setSelectedDate(e.target.value)}
              className="h-9 bg-transparent px-2 text-sm font-semibold text-[#172033] focus:outline-none cursor-pointer"
            />
            <button
              type="button"
              onClick={() => setSelectedDate((d) => shiftDate(d, 1))}
              aria-label="Next day"
              className="flex h-9 w-9 items-center justify-center rounded-lg text-[#475569] hover:bg-white cursor-pointer"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
          <Button
            variant="outline"
            size="sm"
            className="h-10"
            onClick={() => setSelectedDate(getTodayISO())}
          >
            Today
          </Button>
          <span className="ml-1 text-sm font-semibold text-[#172033] hidden sm:inline">
            {formatReadableDate(selectedDate)}
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center rounded-xl border border-[#E5E7EB] bg-[#F8F9FB] p-1">
            <button
              type="button"
              onClick={() => setViewMode('timeline')}
              className={cn(
                'inline-flex h-8 items-center gap-1.5 rounded-lg px-3 text-xs font-semibold cursor-pointer',
                viewMode === 'timeline'
                  ? 'bg-white text-[#172033] shadow-sm'
                  : 'text-[#64748B] hover:text-[#172033]'
              )}
            >
              <Calendar className="h-3.5 w-3.5" />
              Timeline
            </button>
            <button
              type="button"
              onClick={() => setViewMode('list')}
              className={cn(
                'inline-flex h-8 items-center gap-1.5 rounded-lg px-3 text-xs font-semibold cursor-pointer',
                viewMode === 'list'
                  ? 'bg-white text-[#172033] shadow-sm'
                  : 'text-[#64748B] hover:text-[#172033]'
              )}
            >
              <List className="h-3.5 w-3.5" />
              List ({dayReservations.length})
            </button>
          </div>
          <Button onClick={openNew} size="sm" className="h-10 px-4">
            <Plus className="h-4 w-4" />
            New Reservation
          </Button>
        </div>
      </div>

      {/* Search & Status Filter */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
        <SearchBar
          value={search}
          onChange={setSearch}
          placeholder="Search customer name, mobile or table..."
          className="flex-1"
        />
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value as 'all' | ReservationStatus)}
          className="h-11 rounded-xl border border-[#E5E7EB] bg-white px-3.5 text-sm font-medium text-[#172033] focus:border-[#EA580C] focus:outline-none sm:w-48"
        >
          <option value="all">All Statuses</option>
          <option value="confirmed">Confirmed</option>
          <option value="checked_in">Checked In</option>
          <option value="completed">Completed</option>
          <option value="cancelled">Cancelled</option>
          <option value="no_show">No Show</option>
        </select>
      </div>

      {/* TIMELINE VIEW */}
      {viewMode === 'timeline' && (
        <div className="rounded-2xl border border-[#E5E7EB] bg-white overflow-hidden">
          <div className="overflow-x-auto">
            <div className="min-w-[920px]">
              {/* Header row */}
              <div className="grid grid-cols-[150px_1fr] border-b border-[#E5E7EB] bg-[#F8F9FB]">
                <div className="px-4 py-3 text-xs font-bold uppercase tracking-wide text-[#64748B]">
                  Table
                </div>
                <div className="grid grid-cols-11 divide-x divide-[#E5E7EB]">
                  {TIMELINE_HOURS.map((h) => (
                    <div
                      key={h}
                      className="px-2 py-3 text-center text-xs font-semibold text-[#64748B] tabular-nums"
                    >
                      {h === 12 ? '12 PM' : `${h - 12} PM`}
                    </div>
                  ))}
                </div>
              </div>

              {/* Rows per table */}
              <div className="divide-y divide-[#F1F5F9]">
                {tables.map((table) => {
                  const rowRes = dayReservations.filter((r) => r.tableId === table.id);
                  const dayStartTs = toLocalTimestamp(selectedDate, '12:00');
                  const totalMinutes = TIMELINE_HOURS.length * 60;

                  return (
                    <div
                      key={table.id}
                      className="grid grid-cols-[150px_1fr] items-stretch hover:bg-[#F8F9FB]/60"
                    >
                      <div className="flex flex-col justify-center border-r border-[#E5E7EB] px-4 py-2.5">
                        <span className="font-display text-sm font-bold text-[#172033]">
                          {table.number}
                        </span>
                        <span className="text-[11px] text-[#64748B]">
                          {table.area} · {table.capacity} seats
                        </span>
                      </div>

                      <div className="relative h-14 grid grid-cols-11 divide-x divide-[#F1F5F9]">
                        {TIMELINE_HOURS.map((h) => (
                          <div key={h} className="h-full" />
                        ))}

                        {rowRes.map((r) => {
                          const startTs = toLocalTimestamp(r.date, r.time);
                          const offsetMin = Math.max(0, (startTs - dayStartTs) / 60000);
                          const leftPct = Math.min(95, (offsetMin / totalMinutes) * 100);
                          const widthPct = Math.min(
                            100 - leftPct,
                            Math.max(8, (r.durationMinutes / totalMinutes) * 100)
                          );

                          const barColor =
                            r.status === 'confirmed'
                              ? 'bg-blue-100 border-blue-400 text-blue-900'
                              : r.status === 'checked_in'
                              ? 'bg-green-100 border-green-400 text-green-900'
                              : r.status === 'completed'
                              ? 'bg-slate-100 border-slate-300 text-slate-600'
                              : r.status === 'cancelled'
                              ? 'bg-red-50 border-red-300 text-red-700 opacity-70 line-through'
                              : 'bg-amber-100 border-amber-400 text-amber-900';

                          return (
                            <button
                              key={r.id}
                              type="button"
                              onClick={() => openEdit(r)}
                              style={{ left: `${leftPct}%`, width: `${widthPct}%` }}
                              title={`${r.customerName} (${r.guestCount} guests) · ${formatTime12h(r.time)}`}
                              className={cn(
                                'absolute top-2 bottom-2 z-10 flex flex-col justify-center overflow-hidden rounded-lg border px-2 text-left transition-transform hover:scale-[1.02] cursor-pointer shadow-xs',
                                barColor
                              )}
                            >
                              <span className="truncate text-[11px] font-bold leading-tight">
                                {r.customerName}
                              </span>
                              <span className="truncate text-[10px] opacity-80 leading-tight tabular-nums">
                                {formatTime12h(r.time)} · {r.guestCount}p
                              </span>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* LIST VIEW */}
      {viewMode === 'list' && (
        <>
          {dayReservations.length === 0 ? (
            <EmptyState
              icon={CalendarClock}
              title="No reservations for this day"
              description={`There are no matching bookings on ${formatReadableDate(selectedDate)}.`}
              actionLabel="New Reservation"
              onAction={openNew}
            />
          ) : (
            <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
              {dayReservations.map((r) => {
                const meta = RESERVATION_STATUS_META[r.status];
                return (
                  <div
                    key={r.id}
                    className="flex flex-col justify-between gap-4 rounded-2xl border border-[#E5E7EB] bg-white p-4 shadow-[0_1px_2px_rgba(15,23,42,0.03)]"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                          <h3 className="font-display text-base font-bold text-[#172033]">
                            {r.customerName}
                          </h3>
                          <StatusBadge label={meta.label} variant={meta.variant} />
                        </div>
                        <div className="mt-1.5 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-[#64748B]">
                          <span className="inline-flex items-center gap-1 tabular-nums">
                            <Phone className="h-3.5 w-3.5" />
                            {r.customerPhone}
                          </span>
                          <span className="inline-flex items-center gap-1 font-semibold text-[#172033] tabular-nums">
                            <Clock className="h-3.5 w-3.5 text-[#EA580C]" />
                            {formatTime12h(r.time)} ({r.durationMinutes} min)
                          </span>
                          <span className="inline-flex items-center gap-1">
                            <Users className="h-3.5 w-3.5" />
                            {r.guestCount} guests · Table {r.tableNumber}
                          </span>
                        </div>
                        {r.specialRequests && (
                          <p className="mt-2 rounded-lg bg-[#F8F9FB] px-2.5 py-1.5 text-xs text-[#475569]">
                            {r.specialRequests}
                          </p>
                        )}
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2 border-t border-[#F1F5F9] pt-3">
                      {r.status === 'confirmed' && (
                        <>
                          <Button
                            size="sm"
                            onClick={() => {
                              const res = checkInReservation(r.id);
                              if (res.ok) {
                                toast.success(
                                  `${r.customerName} checked in to Table ${r.tableNumber}`
                                );
                                navigate(`/pos?tableId=${r.tableId}`);
                              } else {
                                toast.error(res.error);
                              }
                            }}
                          >
                            <CheckCircle2 className="h-3.5 w-3.5" />
                            Check In
                          </Button>
                          <Button variant="outline" size="sm" onClick={() => openEdit(r)}>
                            <Edit3 className="h-3.5 w-3.5" />
                            Edit
                          </Button>
                          <Button
                            variant="outline"
                            size="sm"
                            className="text-amber-700 border-amber-200 hover:bg-amber-50"
                            onClick={() => {
                              setReservationStatus(r.id, 'no_show');
                              toast.info(`Marked ${r.customerName} as No Show`);
                            }}
                          >
                            <UserX className="h-3.5 w-3.5" />
                            No Show
                          </Button>
                          <Button
                            variant="outline"
                            size="sm"
                            className="text-[#DC2626] border-red-200 hover:bg-red-50"
                            onClick={() => {
                              setReservationStatus(r.id, 'cancelled');
                              toast.success('Reservation cancelled & time slot released');
                            }}
                          >
                            <XCircle className="h-3.5 w-3.5" />
                            Cancel
                          </Button>
                        </>
                      )}
                      {r.status === 'checked_in' && (
                        <Button
                          size="sm"
                          variant="softOrange"
                          onClick={() => navigate(`/pos?tableId=${r.tableId}`)}
                        >
                          Open Table Order
                        </Button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </>
      )}

      {/* New / Edit Reservation Drawer */}
      <Drawer
        open={drawerOpen}
        onClose={() => {
          setDrawerOpen(false);
          setEditing(null);
        }}
        title={editing ? 'Edit Reservation' : 'New Table Reservation'}
        subtitle={
          editing
            ? `Editing booking for ${editing.customerName}`
            : 'Conflict-free booking with automatic table suggestions'
        }
        widthClass="max-w-lg"
        footer={
          <div className="flex items-center justify-end gap-2">
            <Button
              variant="outline"
              onClick={() => {
                setDrawerOpen(false);
                setEditing(null);
              }}
            >
              Cancel
            </Button>
            <Button onClick={onSubmit}>
              {editing ? 'Save Changes' : 'Confirm Reservation'}
            </Button>
          </div>
        }
      >
        <form onSubmit={onSubmit} className="space-y-4">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-semibold text-[#475569]">
                Customer Name *
              </label>
              <Input {...form.register('customerName')} placeholder="e.g. Ankit Sharma" />
              {form.formState.errors.customerName && (
                <p className="mt-1 text-xs text-[#DC2626]">
                  {form.formState.errors.customerName.message}
                </p>
              )}
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-[#475569]">
                Mobile Number *
              </label>
              <Input
                {...form.register('customerPhone')}
                placeholder="98260XXXXX"
                maxLength={10}
              />
              {form.formState.errors.customerPhone && (
                <p className="mt-1 text-xs text-[#DC2626]">
                  {form.formState.errors.customerPhone.message}
                </p>
              )}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
            <div>
              <label className="mb-1 block text-xs font-semibold text-[#475569]">Date *</label>
              <Input type="date" {...form.register('date')} />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-[#475569]">Time *</label>
              <Input type="time" {...form.register('time')} />
            </div>
            <div className="col-span-2 sm:col-span-1">
              <label className="mb-1 block text-xs font-semibold text-[#475569]">
                Duration (min)
              </label>
              <Select {...form.register('durationMinutes')}>
                <option value={60}>60 min</option>
                <option value={90}>90 min</option>
                <option value={120}>120 min</option>
                <option value={150}>150 min</option>
              </Select>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1 block text-xs font-semibold text-[#475569]">
                Number of Guests *
              </label>
              <Select {...form.register('guestCount')}>
                {[1, 2, 3, 4, 5, 6, 7, 8].map((n) => (
                  <option key={n} value={n}>
                    {n} {n === 1 ? 'Guest' : 'Guests'}
                  </option>
                ))}
              </Select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-[#475569]">
                Preferred Area
              </label>
              <Select {...form.register('area')}>
                {(['Main Hall', 'AC Section', 'Outdoor', 'Private Dining'] as DiningArea[]).map(
                  (a) => (
                    <option key={a} value={a}>
                      {a}
                    </option>
                  )
                )}
              </Select>
            </div>
          </div>

          {/* Smart Suggestion Banner */}
          {suggestedTable && (
            <div className="flex items-center justify-between gap-2 rounded-xl border border-green-200 bg-green-50 px-3 py-2.5 text-xs">
              <span className="text-green-800">
                Suggested: <strong>{suggestedTable.number}</strong> ({suggestedTable.area},{' '}
                {suggestedTable.capacity} seats)
              </span>
              <button
                type="button"
                onClick={() => form.setValue('tableId', suggestedTable.id)}
                className="font-bold text-green-700 underline cursor-pointer"
              >
                Use {suggestedTable.number}
              </button>
            </div>
          )}

          {/* Visual Available Table Selection */}
          <div>
            <label className="mb-2 block text-xs font-semibold text-[#475569]">
              Select Available Table *
            </label>
            <div className="grid grid-cols-3 gap-2 sm:grid-cols-4">
              {tableOptionsForSlot.map(({ table, available, conflict, tooSmall }) => {
                const isSelected = watchTableId === table.id;
                return (
                  <button
                    key={table.id}
                    type="button"
                    disabled={!available}
                    title={
                      conflict
                        ? `Booked by ${conflict.customerName} at ${conflict.time}`
                        : tooSmall
                        ? `Seats only ${table.capacity}`
                        : `${table.area} · ${table.capacity} seats`
                    }
                    onClick={() => form.setValue('tableId', table.id)}
                    className={cn(
                      'rounded-xl border p-2 text-left transition-all',
                      !available && 'cursor-not-allowed opacity-45 bg-slate-100 border-slate-200',
                      available &&
                        !isSelected &&
                        'cursor-pointer bg-white border-[#E5E7EB] hover:border-green-400 hover:bg-green-50/40',
                      isSelected &&
                        'cursor-pointer border-[#EA580C] bg-orange-50 ring-2 ring-[#EA580C]/25'
                    )}
                  >
                    <p className="font-display text-xs font-bold text-[#172033]">
                      {table.number}
                    </p>
                    <p className="text-[10px] text-[#64748B]">
                      {conflict ? 'Booked' : tooSmall ? `Max ${table.capacity}` : `${table.capacity} seats`}
                    </p>
                  </button>
                );
              })}
            </div>
            {form.formState.errors.tableId && (
              <p className="mt-1 text-xs text-[#DC2626]">
                {form.formState.errors.tableId.message}
              </p>
            )}
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-[#475569]">
              Special Requests (Optional)
            </label>
            <Input
              {...form.register('specialRequests')}
              placeholder="e.g. Birthday cake, corner booth, Jain food..."
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-[#475569]">
              Internal Notes (Optional)
            </label>
            <Textarea
              {...form.register('notes')}
              placeholder="Staff notes about this reservation..."
            />
          </div>
        </form>
      </Drawer>
    </div>
  );
}
