import { useMemo, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import {
  ArrowLeftRight,
  CalendarClock,
  CheckCircle2,
  Clock,
  CreditCard,
  Plus,
  Printer,
  ShoppingBag,
  Sparkles,
  Users,
  XCircle,
} from 'lucide-react';
import { toast } from 'sonner';
import type { DiningArea, RestaurantTable, TableStatus } from '@/types';
import { useDineDeskStore } from '@/stores/useDineDeskStore';
import { TableCard } from './TableVisual';
import { Drawer } from '@/components/ui/drawer';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { FilterTabs } from '@/components/common/FilterTabs';
import { StatusBadge, TABLE_STATUS_META } from '@/components/common/StatusBadge';
import {
  formatElapsedDuration,
  formatTime12h,
  getTodayISO,
  getUpcomingReservationForTable,
} from '@/utils/availability';
import { formatINR } from '@/utils/currency';
import { cn } from '@/utils/cn';

const AREAS: Array<'All' | DiningArea> = [
  'All',
  'Main Hall',
  'AC Section',
  'Outdoor',
  'Private Dining',
];

const STATUS_FILTERS: Array<{ value: 'all' | TableStatus; label: string }> = [
  { value: 'all', label: 'All' },
  { value: 'available', label: 'Available' },
  { value: 'occupied', label: 'Occupied' },
  { value: 'reserved', label: 'Reserved' },
  { value: 'bill_pending', label: 'Bill Pending' },
  { value: 'cleaning', label: 'Cleaning' },
];

export function TablesPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const initialStatus = (searchParams.get('status') as 'all' | TableStatus) || 'all';

  const tables = useDineDeskStore((s) => s.tables);
  const orders = useDineDeskStore((s) => s.orders);
  const reservations = useDineDeskStore((s) => s.reservations);
  const startWalkInSession = useDineDeskStore((s) => s.startWalkInSession);
  const setTableStatus = useDineDeskStore((s) => s.setTableStatus);
  const transferTable = useDineDeskStore((s) => s.transferTable);
  const generateBillForOrder = useDineDeskStore((s) => s.generateBillForOrder);
  const checkInReservation = useDineDeskStore((s) => s.checkInReservation);
  const setReservationStatus = useDineDeskStore((s) => s.setReservationStatus);

  const [areaFilter, setAreaFilter] = useState<'All' | DiningArea>('All');
  const [statusFilter, setStatusFilter] = useState<'all' | TableStatus>(initialStatus);
  const [selectedTableId, setSelectedTableId] = useState<string | null>(null);
  const [transferMode, setTransferMode] = useState(false);

  // Walk-in form state
  const [guestCount, setGuestCount] = useState(2);
  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');

  const selectedTable: RestaurantTable | undefined = tables.find(
    (t) => t.id === selectedTableId
  );

  const activeOrder = useMemo(
    () =>
      selectedTable?.activeOrderId
        ? orders.find((o) => o.id === selectedTable.activeOrderId)
        : undefined,
    [selectedTable, orders]
  );

  const activeReservation = useMemo(() => {
    if (!selectedTable) return undefined;
    if (selectedTable.activeReservationId) {
      return reservations.find((r) => r.id === selectedTable.activeReservationId);
    }
    return getUpcomingReservationForTable(selectedTable.id, reservations);
  }, [selectedTable, reservations]);

  const counts = useMemo(() => {
    const byStatus: Record<string, number> = { all: tables.length };
    tables.forEach((t) => {
      byStatus[t.status] = (byStatus[t.status] || 0) + 1;
    });
    return byStatus;
  }, [tables]);

  const filteredTables = useMemo(() => {
    return tables.filter((t) => {
      if (areaFilter !== 'All' && t.area !== areaFilter) return false;
      if (statusFilter !== 'all' && t.status !== statusFilter) return false;
      return true;
    });
  }, [tables, areaFilter, statusFilter]);

  // Compatible tables for transfer
  const compatibleTransferTables = useMemo(() => {
    if (!selectedTable) return [];
    return tables.filter(
      (t) =>
        t.id !== selectedTable.id &&
        t.status === 'available' &&
        t.capacity >= (selectedTable.guestCount ?? 1)
    );
  }, [tables, selectedTable]);

  const openTableDrawer = (table: RestaurantTable) => {
    setSelectedTableId(table.id);
    setTransferMode(false);
    setGuestCount(Math.min(table.capacity, 2));
    setCustomerName('');
    setCustomerPhone('');
  };

  const handleStartWalkInOrder = () => {
    if (!selectedTable) return;
    const res = startWalkInSession({
      tableId: selectedTable.id,
      guestCount,
      customerName,
      customerPhone,
    });
    if (res.ok) {
      toast.success(`Seated ${guestCount} guests at ${selectedTable.number}`);
      setSelectedTableId(null);
      navigate(`/pos?tableId=${selectedTable.id}`);
    } else {
      toast.error(res.error);
    }
  };

  const handleGenerateBill = () => {
    if (!activeOrder) return;
    const res = generateBillForOrder(activeOrder.id);
    if (res.ok) {
      toast.success(`Bill generated for ${activeOrder.orderNumber}`);
      navigate(`/billing/${activeOrder.id}`);
    } else {
      toast.error(res.error);
    }
  };

  const handleTransfer = (toTableId: string) => {
    if (!selectedTable) return;
    const res = transferTable(selectedTable.id, toTableId);
    if (res.ok && res.data) {
      toast.success(`Transferred ${selectedTable.number} → ${res.data.to.number}`);
      setTransferMode(false);
      setSelectedTableId(res.data.to.id);
    } else {
      toast.error(res.error);
    }
  };

  return (
    <div className="mx-auto max-w-[1440px] space-y-5">
      {/* Status Summary & Color Legend */}
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-[#E5E7EB] bg-white p-4">
        <div className="flex flex-wrap items-center gap-3">
          {STATUS_FILTERS.filter((f) => f.value !== 'all').map((f) => {
            const meta = TABLE_STATUS_META[f.value as TableStatus];
            const active = statusFilter === f.value;
            return (
              <button
                key={f.value}
                type="button"
                onClick={() =>
                  setStatusFilter(active ? 'all' : (f.value as TableStatus))
                }
                className={cn(
                  'inline-flex items-center gap-2 rounded-xl border px-3 py-1.5 text-xs font-semibold transition-all cursor-pointer',
                  meta.cardBg,
                  meta.cardBorder,
                  meta.accentText,
                  active && 'ring-2 ring-[#EA580C]/40'
                )}
              >
                <span>{meta.label}</span>
                <span className="rounded-md bg-white/80 px-1.5 py-0.5 tabular-nums">
                  {counts[f.value] || 0}
                </span>
              </button>
            );
          })}
        </div>
        <div className="flex items-center gap-2">
          <Button
            size="sm"
            variant="outline"
            onClick={() => navigate('/reservations?new=1')}
          >
            <CalendarClock className="h-4 w-4 text-[#2563EB]" />
            Book Table
          </Button>
          <Button size="sm" onClick={() => navigate('/pos?type=takeaway')}>
            <ShoppingBag className="h-4 w-4" />
            Takeaway Order
          </Button>
        </div>
      </div>

      {/* Area Tabs */}
      <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
        <FilterTabs
          value={areaFilter}
          onChange={setAreaFilter}
          options={AREAS.map((area) => ({
            value: area,
            label: area === 'All' ? 'All Areas' : area,
            count:
              area === 'All'
                ? tables.length
                : tables.filter((t) => t.area === area).length,
          }))}
        />
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value as 'all' | TableStatus)}
          className="h-10 rounded-xl border border-[#E5E7EB] bg-white px-3 text-sm font-medium text-[#172033] focus:border-[#EA580C] focus:outline-none md:w-48"
        >
          {STATUS_FILTERS.map((f) => (
            <option key={f.value} value={f.value}>
              {f.label} ({counts[f.value] || 0})
            </option>
          ))}
        </select>
      </div>

      {/* Visual Restaurant Floor Grid */}
      {filteredTables.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-[#E5E7EB] bg-white p-12 text-center">
          <p className="font-display text-base font-semibold text-[#172033]">
            No tables match your filter
          </p>
          <p className="mt-1 text-sm text-[#64748B]">
            Try selecting a different dining area or status filter.
          </p>
          <Button
            size="sm"
            variant="outline"
            className="mt-4"
            onClick={() => {
              setAreaFilter('All');
              setStatusFilter('all');
            }}
          >
            Reset Filters
          </Button>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {filteredTables.map((table) => {
            const order = table.activeOrderId
              ? orders.find((o) => o.id === table.activeOrderId)
              : undefined;
            const res = table.activeReservationId
              ? reservations.find((r) => r.id === table.activeReservationId)
              : getUpcomingReservationForTable(table.id, reservations);

            return (
              <TableCard
                key={table.id}
                table={table}
                runningTotalPaise={order?.totals.grandTotalPaise}
                upcomingReservationTime={
                  res && res.status === 'confirmed' && res.date === getTodayISO()
                    ? res.time
                    : undefined
                }
                selected={selectedTableId === table.id}
                onClick={() => openTableDrawer(table)}
              />
            );
          })}
        </div>
      )}

      {/* Right-Side Table Action Drawer */}
      <Drawer
        open={Boolean(selectedTable)}
        onClose={() => {
          setSelectedTableId(null);
          setTransferMode(false);
        }}
        title={selectedTable ? `${selectedTable.number} — ${selectedTable.name}` : ''}
        subtitle={
          selectedTable
            ? `${selectedTable.area} · ${selectedTable.capacity} seats · ${selectedTable.shape}`
            : ''
        }
        footer={
          selectedTable?.status === 'cleaning' ? (
            <Button
              variant="success"
              className="w-full"
              onClick={() => {
                setTableStatus(selectedTable.id, 'available');
                toast.success(`${selectedTable.number} is now Available`);
                setSelectedTableId(null);
              }}
            >
              <CheckCircle2 className="h-4 w-4" />
              Mark as Available
            </Button>
          ) : undefined
        }
      >
        {selectedTable && (
          <div className="space-y-5">
            <div className="flex items-center justify-between">
              <StatusBadge
                label={TABLE_STATUS_META[selectedTable.status].label}
                variant={TABLE_STATUS_META[selectedTable.status].variant}
              />
              <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#64748B]">
                <Users className="h-3.5 w-3.5" />
                Max {selectedTable.capacity} guests
              </span>
            </div>

            {/* AVAILABLE TABLE */}
            {selectedTable.status === 'available' && (
              <div className="space-y-4">
                {activeReservation && activeReservation.status === 'confirmed' && (
                  <div className="rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs text-amber-800">
                    <strong>Heads up:</strong> Reserved for {activeReservation.customerName}{' '}
                    at {formatTime12h(activeReservation.time)} ({activeReservation.guestCount}{' '}
                    guests). Ensure walk-in finishes before then.
                  </div>
                )}

                <div>
                  <label className="mb-1.5 block text-xs font-semibold text-[#475569]">
                    Number of Guests
                  </label>
                  <div className="flex flex-wrap gap-2">
                    {Array.from({ length: selectedTable.capacity }, (_, i) => i + 1).map(
                      (num) => (
                        <button
                          key={num}
                          type="button"
                          onClick={() => setGuestCount(num)}
                          className={cn(
                            'h-11 w-11 rounded-xl border text-sm font-bold transition-colors cursor-pointer',
                            guestCount === num
                              ? 'border-[#EA580C] bg-[#EA580C] text-white'
                              : 'border-[#E5E7EB] bg-white text-[#172033] hover:bg-[#F8F9FB]'
                          )}
                        >
                          {num}
                        </button>
                      )
                    )}
                  </div>
                </div>

                <div>
                  <label className="mb-1.5 block text-xs font-semibold text-[#475569]">
                    Customer Name (Optional)
                  </label>
                  <Input
                    value={customerName}
                    onChange={(e) => setCustomerName(e.target.value)}
                    placeholder="Walk-in guest name"
                  />
                </div>

                <div>
                  <label className="mb-1.5 block text-xs font-semibold text-[#475569]">
                    Mobile Number (Optional)
                  </label>
                  <Input
                    value={customerPhone}
                    onChange={(e) => setCustomerPhone(e.target.value)}
                    placeholder="10-digit mobile number"
                    maxLength={10}
                  />
                </div>

                <div className="grid grid-cols-1 gap-2.5 pt-2">
                  <Button onClick={handleStartWalkInOrder} size="lg" className="w-full">
                    <Plus className="h-4 w-4" />
                    Start Order
                  </Button>
                  <Button
                    variant="outline"
                    className="w-full"
                    onClick={() =>
                      navigate(`/reservations?new=1&tableId=${selectedTable.id}`)
                    }
                  >
                    <CalendarClock className="h-4 w-4 text-[#2563EB]" />
                    Reserve This Table
                  </Button>
                </div>
              </div>
            )}

            {/* OCCUPIED TABLE */}
            {selectedTable.status === 'occupied' && !transferMode && (
              <div className="space-y-4">
                <div className="rounded-xl border border-[#E5E7EB] bg-[#F8F9FB] p-3.5 space-y-1.5 text-sm">
                  <div className="flex items-center justify-between">
                    <span className="text-[#64748B]">Guest</span>
                    <span className="font-semibold text-[#172033]">
                      {selectedTable.customerName || 'Walk-in Guest'}
                    </span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-[#64748B]">Party Size</span>
                    <span className="font-semibold text-[#172033]">
                      {selectedTable.guestCount || 2} guests
                    </span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-[#64748B]">Seated Since</span>
                    <span className="inline-flex items-center gap-1 font-semibold text-[#EA580C]">
                      <Clock className="h-3.5 w-3.5" />
                      {formatElapsedDuration(selectedTable.occupiedSince)}
                    </span>
                  </div>
                </div>

                {activeOrder ? (
                  <div className="space-y-2">
                    <div className="flex items-center justify-between">
                      <h4 className="text-xs font-bold uppercase tracking-wide text-[#64748B]">
                        Current Order ({activeOrder.orderNumber})
                      </h4>
                      <span className="text-xs font-semibold text-[#EA580C]">
                        {activeOrder.kots.length} KOT
                      </span>
                    </div>
                    <div className="divide-y divide-[#F1F5F9] rounded-xl border border-[#E5E7EB] bg-white px-3">
                      {activeOrder.items.map((item) => (
                        <div
                          key={item.id}
                          className="flex items-center justify-between py-2.5 text-sm"
                        >
                          <div className="min-w-0 pr-2">
                            <p className="truncate font-medium text-[#172033]">
                              {item.quantity}× {item.name}
                            </p>
                            {item.note && (
                              <p className="text-xs text-[#64748B]">Note: {item.note}</p>
                            )}
                          </div>
                          <span className="shrink-0 font-semibold text-[#172033] tabular-nums">
                            {formatINR(item.unitPricePaise * item.quantity)}
                          </span>
                        </div>
                      ))}
                    </div>
                    <div className="flex items-center justify-between rounded-xl bg-orange-50 px-3.5 py-3 border border-orange-200">
                      <span className="text-sm font-semibold text-[#172033]">
                        Running Total (incl. GST)
                      </span>
                      <span className="font-display text-lg font-bold text-[#EA580C] tabular-nums">
                        {formatINR(activeOrder.totals.grandTotalPaise)}
                      </span>
                    </div>
                  </div>
                ) : (
                  <div className="rounded-xl border border-dashed border-[#E5E7EB] p-5 text-center text-sm text-[#64748B]">
                    No items ordered yet. Tap Add Items to open POS.
                  </div>
                )}

                <div className="grid grid-cols-2 gap-2.5 pt-2">
                  <Button
                    className="col-span-2"
                    onClick={() => navigate(`/pos?tableId=${selectedTable.id}`)}
                  >
                    <Plus className="h-4 w-4" />
                    Add Items
                  </Button>
                  {activeOrder && (
                    <Button
                      variant="outline"
                      onClick={() => navigate(`/orders?orderId=${activeOrder.id}`)}
                    >
                      View Order
                    </Button>
                  )}
                  <Button
                    variant="outline"
                    onClick={() => setTransferMode(true)}
                  >
                    <ArrowLeftRight className="h-4 w-4" />
                    Transfer Table
                  </Button>
                  {activeOrder && (
                    <Button
                      variant="success"
                      className="col-span-2"
                      onClick={handleGenerateBill}
                    >
                      <CreditCard className="h-4 w-4" />
                      Generate Bill
                    </Button>
                  )}
                </div>
              </div>
            )}

            {/* TRANSFER TABLE MODE */}
            {transferMode && (
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <h4 className="font-display text-sm font-bold text-[#172033]">
                    Select Destination Table
                  </h4>
                  <button
                    type="button"
                    onClick={() => setTransferMode(false)}
                    className="text-xs font-semibold text-[#64748B] hover:text-[#172033] cursor-pointer"
                  >
                    Cancel
                  </button>
                </div>
                <p className="text-xs text-[#64748B]">
                  Showing available tables that fit {selectedTable.guestCount || 1}+ guests.
                  The active order and customer details move automatically.
                </p>
                {compatibleTransferTables.length === 0 ? (
                  <p className="rounded-xl border border-dashed border-[#E5E7EB] p-6 text-center text-sm text-[#64748B]">
                    No compatible available tables right now.
                  </p>
                ) : (
                  <div className="grid grid-cols-2 gap-2.5">
                    {compatibleTransferTables.map((t) => (
                      <button
                        key={t.id}
                        type="button"
                        onClick={() => handleTransfer(t.id)}
                        className="rounded-xl border border-green-300 bg-green-50 p-3 text-left transition-colors hover:bg-green-100 cursor-pointer"
                      >
                        <p className="font-display text-sm font-bold text-green-900">
                          {t.number}
                        </p>
                        <p className="text-xs text-green-700">
                          {t.area} · {t.capacity} seats
                        </p>
                      </button>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* RESERVED TABLE */}
            {selectedTable.status === 'reserved' && activeReservation && (
              <div className="space-y-4">
                <div className="rounded-xl border border-blue-200 bg-blue-50/70 p-4 space-y-2 text-sm">
                  <div className="flex items-center justify-between">
                    <span className="text-blue-700">Customer</span>
                    <span className="font-bold text-blue-950">
                      {activeReservation.customerName}
                    </span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-blue-700">Mobile</span>
                    <span className="font-semibold text-blue-950 tabular-nums">
                      {activeReservation.customerPhone}
                    </span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-blue-700">Time</span>
                    <span className="font-semibold text-blue-950 tabular-nums">
                      {formatTime12h(activeReservation.time)} ({activeReservation.durationMinutes} min)
                    </span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-blue-700">Guests</span>
                    <span className="font-semibold text-blue-950">
                      {activeReservation.guestCount}
                    </span>
                  </div>
                  {activeReservation.specialRequests && (
                    <div className="pt-1 border-t border-blue-200/70 text-xs text-blue-800">
                      Note: {activeReservation.specialRequests}
                    </div>
                  )}
                </div>

                <div className="grid grid-cols-1 gap-2.5">
                  <Button
                    size="lg"
                    onClick={() => {
                      const res = checkInReservation(activeReservation.id);
                      if (res.ok) {
                        toast.success(
                          `${activeReservation.customerName} checked in to ${selectedTable.number}`
                        );
                        navigate(`/pos?tableId=${selectedTable.id}`);
                      } else {
                        toast.error(res.error);
                      }
                    }}
                  >
                    <CheckCircle2 className="h-4 w-4" />
                    Check In & Take Order
                  </Button>
                  <Button
                    variant="outline"
                    onClick={() => navigate(`/reservations?editId=${activeReservation.id}`)}
                  >
                    Edit Reservation
                  </Button>
                  <Button
                    variant="outline"
                    className="text-[#DC2626] hover:bg-red-50 border-red-200"
                    onClick={() => {
                      setReservationStatus(activeReservation.id, 'cancelled');
                      toast.success('Reservation cancelled and table released');
                      setSelectedTableId(null);
                    }}
                  >
                    <XCircle className="h-4 w-4" />
                    Cancel Reservation
                  </Button>
                </div>
              </div>
            )}

            {/* BILL PENDING TABLE */}
            {selectedTable.status === 'bill_pending' && activeOrder && (
              <div className="space-y-4">
                <div className="rounded-xl border border-purple-200 bg-purple-50 p-4 text-center">
                  <p className="text-xs font-semibold uppercase tracking-wide text-purple-700">
                    Bill Pending · {activeOrder.orderNumber}
                  </p>
                  <p className="mt-1 font-display text-3xl font-extrabold text-purple-950 tabular-nums">
                    {formatINR(activeOrder.totals.grandTotalPaise)}
                  </p>
                  <p className="mt-1 text-xs text-purple-700">
                    {activeOrder.customerName || 'Walk-in Guest'} · {activeOrder.items.length} line items
                  </p>
                </div>
                <div className="grid grid-cols-1 gap-2.5">
                  <Button
                    size="lg"
                    onClick={() => navigate(`/billing/${activeOrder.id}`)}
                  >
                    <CreditCard className="h-4 w-4" />
                    Receive Payment
                  </Button>
                  <Button
                    variant="outline"
                    onClick={() => navigate(`/billing/${activeOrder.id}?print=1`)}
                  >
                    <Printer className="h-4 w-4" />
                    View / Print Bill
                  </Button>
                  <Button
                    variant="outline"
                    onClick={() => navigate(`/pos?tableId=${selectedTable.id}`)}
                  >
                    <Plus className="h-4 w-4" />
                    Add More Items
                  </Button>
                </div>
              </div>
            )}

            {/* CLEANING TABLE */}
            {selectedTable.status === 'cleaning' && (
              <div className="rounded-xl border border-slate-200 bg-slate-50 p-6 text-center">
                <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-white text-slate-500 shadow-sm">
                  <Sparkles className="h-6 w-6" />
                </div>
                <h4 className="mt-3 font-display text-base font-bold text-[#172033]">
                  Table Being Cleaned
                </h4>
                <p className="mt-1 text-sm text-[#64748B]">
                  Once housekeeping finishes sanitizing this table, tap the button below
                  to make it available for new guests.
                </p>
              </div>
            )}
          </div>
        )}
      </Drawer>
    </div>
  );
}
