import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  ArrowRight,
  CalendarClock,
  CheckCircle2,
  CreditCard,
  IndianRupee,
  LayoutGrid,
  Plus,
  ReceiptText,
  ShoppingBag,
  Users,
} from 'lucide-react';
import { toast } from 'sonner';
import { useDineDeskStore } from '@/stores/useDineDeskStore';
import { SummaryCard } from '@/components/common/SummaryCard';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import {
  KITCHEN_STATUS_META,
  PAYMENT_STATUS_META,
  StatusBadge,
} from '@/components/common/StatusBadge';
import { FoodImage } from '@/components/common/FoodImage';
import { formatINR, formatINRCompact } from '@/utils/currency';
import { formatISOTime, formatTime12h, getTodayISO } from '@/utils/availability';
import { cn } from '@/utils/cn';

type RangeKey = 'today' | '7d' | '30d';

export function DashboardPage() {
  const navigate = useNavigate();
  const [range, setRange] = useState<RangeKey>('7d');

  const orders = useDineDeskStore((s) => s.orders);
  const tables = useDineDeskStore((s) => s.tables);
  const reservations = useDineDeskStore((s) => s.reservations);
  const menuItems = useDineDeskStore((s) => s.menuItems);
  const settings = useDineDeskStore((s) => s.settings);
  const checkInReservation = useDineDeskStore((s) => s.checkInReservation);

  const todayISO = getTodayISO();

  const metrics = useMemo(() => {
    const startOfToday = new Date();
    startOfToday.setHours(0, 0, 0, 0);
    const startOfYesterday = new Date(startOfToday);
    startOfYesterday.setDate(startOfYesterday.getDate() - 1);

    const todayOrders = orders.filter(
      (o) => new Date(o.createdAt) >= startOfToday && o.kitchenStatus !== 'cancelled'
    );
    const yesterdayPaid = orders.filter((o) => {
      const d = new Date(o.createdAt);
      return d >= startOfYesterday && d < startOfToday && o.paymentStatus === 'paid';
    });

    const todayRevenue = todayOrders
      .filter((o) => o.paymentStatus === 'paid')
      .reduce((sum, o) => sum + o.totals.grandTotalPaise, 0);

    const yesterdayRevenue = yesterdayPaid.reduce(
      (sum, o) => sum + o.totals.grandTotalPaise,
      0
    );

    const occupiedCount = tables.filter(
      (t) => t.status === 'occupied' || t.status === 'bill_pending'
    ).length;
    const availableCount = tables.filter((t) => t.status === 'available').length;
    const reservedCount = tables.filter((t) => t.status === 'reserved').length;
    const billPendingCount = tables.filter((t) => t.status === 'bill_pending').length;
    const cleaningCount = tables.filter((t) => t.status === 'cleaning').length;

    const upcomingReservations = reservations
      .filter((r) => r.date === todayISO && r.status === 'confirmed')
      .sort((a, b) => a.time.localeCompare(b.time));

    const pendingBillOrders = orders.filter((o) => o.paymentStatus === 'bill_pending');

    return {
      todayOrdersCount: todayOrders.length,
      todayRevenue,
      yesterdayRevenue,
      occupiedCount,
      availableCount,
      reservedCount,
      billPendingCount,
      cleaningCount,
      upcomingReservations,
      pendingBillOrders,
    };
  }, [orders, tables, reservations, todayISO]);

  // Real calculated comparison text (never fabricated)
  const revenueSubtext = useMemo(() => {
    if (metrics.yesterdayRevenue === 0) {
      return 'Calculated from paid orders today';
    }
    const diff = metrics.todayRevenue - metrics.yesterdayRevenue;
    const pct = Math.round((diff / metrics.yesterdayRevenue) * 100);
    const sign = pct >= 0 ? '+' : '';
    return `${sign}${pct}% vs yesterday (${formatINRCompact(metrics.yesterdayRevenue)})`;
  }, [metrics.todayRevenue, metrics.yesterdayRevenue]);

  // Sales chart data computed directly from real orders
  const chartData = useMemo(() => {
    const validOrders = orders.filter((o) => o.paymentStatus === 'paid');
    if (range === 'today') {
      const buckets: Record<string, number> = {};
      for (let h = 11; h <= 22; h++) {
        buckets[String(h)] = 0;
      }
      const start = new Date();
      start.setHours(0, 0, 0, 0);
      validOrders.forEach((o) => {
        const d = new Date(o.createdAt);
        if (d >= start) {
          const h = Math.min(22, Math.max(11, d.getHours()));
          buckets[String(h)] = (buckets[String(h)] || 0) + o.totals.grandTotalPaise / 100;
        }
      });
      return Object.entries(buckets).map(([h, rev]) => {
        const hour = Number(h);
        const label = hour === 12 ? '12 PM' : hour > 12 ? `${hour - 12} PM` : `${hour} AM`;
        return { label, revenue: Math.round(rev) };
      });
    }

    const days = range === '7d' ? 7 : 30;
    const result: Array<{ label: string; revenue: number }> = [];
    for (let i = days - 1; i >= 0; i--) {
      const d = new Date();
      d.setHours(0, 0, 0, 0);
      d.setDate(d.getDate() - i);
      const nextD = new Date(d);
      nextD.setDate(nextD.getDate() + 1);
      const rev = validOrders
        .filter((o) => {
          const od = new Date(o.createdAt);
          return od >= d && od < nextD;
        })
        .reduce((s, o) => s + o.totals.grandTotalPaise / 100, 0);
      result.push({
        label: d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short' }),
        revenue: Math.round(rev),
      });
    }
    return result;
  }, [orders, range]);

  const recentOrders = useMemo(
    () => orders.slice(0, 6),
    [orders]
  );

  const popularItems = useMemo(() => {
    const map = new Map<string, { name: string; qty: number; revenuePaise: number; menuItemId: string }>();
    orders
      .filter((o) => o.kitchenStatus !== 'cancelled')
      .forEach((o) => {
        o.items.forEach((i) => {
          const prev = map.get(i.menuItemId) ?? {
            name: i.name,
            qty: 0,
            revenuePaise: 0,
            menuItemId: i.menuItemId,
          };
          prev.qty += i.quantity;
          prev.revenuePaise += i.unitPricePaise * i.quantity;
          map.set(i.menuItemId, prev);
        });
      });
    return Array.from(map.values())
      .sort((a, b) => b.revenuePaise - a.revenuePaise)
      .slice(0, 5)
      .map((row) => ({
        ...row,
        meta: menuItems.find((m) => m.id === row.menuItemId),
      }));
  }, [orders, menuItems]);

  const hour = new Date().getHours();
  const greeting =
    hour < 12 ? 'Good morning' : hour < 17 ? 'Good afternoon' : 'Good evening';
  const todayLabel = new Date().toLocaleDateString('en-IN', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });

  return (
    <div className="mx-auto max-w-[1440px] space-y-6">
      {/* Greeting + Quick Actions */}
      <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
        <div>
          <h2 className="font-display text-xl sm:text-2xl font-bold text-[#172033]">
            {greeting}, {settings.staffName.split(' ')[0]}
          </h2>
          <p className="mt-0.5 text-sm text-[#64748B]">
            {todayLabel} · Live operations for {settings.name}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Button onClick={() => navigate('/pos')} size="sm" className="h-10 px-4">
            <Plus className="h-4 w-4" />
            New Order
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={() => navigate('/reservations?new=1')}
            className="h-10 px-3.5"
          >
            <CalendarClock className="h-4 w-4 text-[#2563EB]" />
            Book Table
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={() => navigate('/tables')}
            className="h-10 px-3.5"
          >
            <LayoutGrid className="h-4 w-4 text-[#16A34A]" />
            View Tables
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={() => {
              const firstPending = metrics.pendingBillOrders[0];
              if (firstPending) {
                navigate(`/billing/${firstPending.id}`);
              } else {
                navigate('/orders?tab=bill_pending');
              }
            }}
            className="h-10 px-3.5"
          >
            <CreditCard className="h-4 w-4 text-purple-600" />
            Generate Bill
          </Button>
        </div>
      </div>

      {/* Top Summary Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <SummaryCard
          title="Today's Revenue"
          value={formatINR(metrics.todayRevenue)}
          subtitle={revenueSubtext}
          icon={IndianRupee}
          tone="orange"
          onClick={() => navigate('/orders?tab=paid')}
        />
        <SummaryCard
          title="Today's Orders"
          value={String(metrics.todayOrdersCount)}
          subtitle={`${metrics.pendingBillOrders.length} awaiting final bill payment`}
          icon={ShoppingBag}
          tone="green"
          onClick={() => navigate('/orders')}
        />
        <SummaryCard
          title="Occupied Tables"
          value={`${metrics.occupiedCount} / ${tables.length}`}
          subtitle={`${metrics.availableCount} available · ${metrics.cleaningCount} cleaning`}
          icon={Users}
          tone="purple"
          onClick={() => navigate('/tables')}
        />
        <SummaryCard
          title="Upcoming Reservations"
          value={String(metrics.upcomingReservations.length)}
          subtitle={
            metrics.upcomingReservations[0]
              ? `Next: ${metrics.upcomingReservations[0].customerName} at ${formatTime12h(metrics.upcomingReservations[0].time)}`
              : 'No pending bookings for today'
          }
          icon={CalendarClock}
          tone="blue"
          onClick={() => navigate('/reservations')}
        />
      </div>

      {/* Sales Overview + Table Overview */}
      <div className="grid grid-cols-1 gap-5 xl:grid-cols-3">
        <Card className="xl:col-span-2">
          <CardHeader className="flex flex-row items-center justify-between gap-3 space-y-0">
            <div>
              <CardTitle>Sales Overview</CardTitle>
              <p className="mt-1 text-xs text-[#64748B]">
                Paid order revenue in INR
              </p>
            </div>
            <div className="flex items-center rounded-xl border border-[#E5E7EB] bg-[#F8F9FB] p-1">
              {(
                [
                  { id: 'today', label: 'Today' },
                  { id: '7d', label: '7 Days' },
                  { id: '30d', label: '30 Days' },
                ] as const
              ).map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setRange(opt.id)}
                  className={cn(
                    'rounded-lg px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer',
                    range === opt.id
                      ? 'bg-white text-[#172033] shadow-sm'
                      : 'text-[#64748B] hover:text-[#172033]'
                  )}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </CardHeader>
          <CardContent>
            <div className="h-[220px] sm:h-[260px] w-full pt-2">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={chartData} margin={{ top: 8, right: 8, left: -12, bottom: 0 }}>
                  <defs>
                    <linearGradient id="ddRevenueFill" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#EA580C" stopOpacity={0.2} />
                      <stop offset="95%" stopColor="#EA580C" stopOpacity={0.01} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#F1F5F9" />
                  <XAxis
                    dataKey="label"
                    tick={{ fontSize: 11, fill: '#64748B' }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <YAxis
                    tick={{ fontSize: 11, fill: '#64748B' }}
                    axisLine={false}
                    tickLine={false}
                    tickFormatter={(v) => (v >= 1000 ? `₹${(v / 1000).toFixed(0)}k` : `₹${v}`)}
                  />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#FFFFFF',
                      borderColor: '#E5E7EB',
                      borderRadius: '12px',
                      boxShadow: '0 4px 12px rgba(15,23,42,0.08)',
                      fontSize: '12px',
                    }}
                    formatter={(val) => [
                      `₹${Number(val ?? 0).toLocaleString('en-IN')}`,
                      'Revenue',
                    ]}
                  />
                  <Area
                    type="monotone"
                    dataKey="revenue"
                    stroke="#EA580C"
                    strokeWidth={2.5}
                    fillOpacity={1}
                    fill="url(#ddRevenueFill)"
                    activeDot={{ r: 5, fill: '#EA580C', stroke: '#FFFFFF', strokeWidth: 2 }}
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>

        {/* Table Overview */}
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0">
            <div>
              <CardTitle>Table Overview</CardTitle>
              <p className="mt-1 text-xs text-[#64748B]">
                Live floor status across {tables.length} tables
              </p>
            </div>
            <button
              type="button"
              onClick={() => navigate('/tables')}
              className="inline-flex items-center gap-1 text-xs font-semibold text-[#EA580C] hover:text-[#C2410C] cursor-pointer"
            >
              Floor Plan <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </CardHeader>
          <CardContent className="space-y-3">
            {[
              {
                label: 'Available',
                count: metrics.availableCount,
                bar: 'bg-[#16A34A]',
                bg: 'bg-green-50 border-green-200 text-green-800',
                filter: 'available',
              },
              {
                label: 'Occupied',
                count: tables.filter((t) => t.status === 'occupied').length,
                bar: 'bg-[#EA580C]',
                bg: 'bg-orange-50 border-orange-200 text-orange-800',
                filter: 'occupied',
              },
              {
                label: 'Reserved',
                count: metrics.reservedCount,
                bar: 'bg-[#2563EB]',
                bg: 'bg-blue-50 border-blue-200 text-blue-800',
                filter: 'reserved',
              },
              {
                label: 'Bill Pending',
                count: metrics.billPendingCount,
                bar: 'bg-purple-600',
                bg: 'bg-purple-50 border-purple-200 text-purple-800',
                filter: 'bill_pending',
              },
            ].map((row) => {
              const pct = tables.length > 0 ? Math.round((row.count / tables.length) * 100) : 0;
              return (
                <button
                  key={row.label}
                  type="button"
                  onClick={() => navigate(`/tables?status=${row.filter}`)}
                  className={cn(
                    'w-full rounded-xl border p-3 text-left transition-transform hover:scale-[1.01] cursor-pointer',
                    row.bg
                  )}
                >
                  <div className="flex items-center justify-between text-sm font-semibold">
                    <span>{row.label}</span>
                    <span className="tabular-nums">
                      {row.count} <span className="text-xs font-normal opacity-75">({pct}%)</span>
                    </span>
                  </div>
                  <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-white/70">
                    <div
                      className={cn('h-full rounded-full transition-all', row.bar)}
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </button>
              );
            })}
          </CardContent>
        </Card>
      </div>

      {/* Bottom Grid: Upcoming Reservations, Recent Orders, Popular Items */}
      <div className="grid grid-cols-1 gap-5 xl:grid-cols-3">
        {/* Upcoming Reservations */}
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0">
            <div>
              <CardTitle>Upcoming Reservations</CardTitle>
              <p className="mt-1 text-xs text-[#64748B]">Today's confirmed bookings</p>
            </div>
            <button
              type="button"
              onClick={() => navigate('/reservations')}
              className="text-xs font-semibold text-[#EA580C] hover:text-[#C2410C] cursor-pointer"
            >
              View all
            </button>
          </CardHeader>
          <CardContent className="space-y-2.5">
            {metrics.upcomingReservations.length === 0 ? (
              <p className="py-8 text-center text-sm text-[#64748B]">
                No upcoming reservations for today.
              </p>
            ) : (
              metrics.upcomingReservations.slice(0, 4).map((r) => (
                <div
                  key={r.id}
                  className="flex items-center justify-between gap-3 rounded-xl border border-[#E5E7EB] bg-[#F8F9FB] p-3"
                >
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-[#172033]">
                      {r.customerName}
                    </p>
                    <p className="mt-0.5 text-xs text-[#64748B] tabular-nums">
                      {formatTime12h(r.time)} · {r.guestCount} guests · Table {r.tableNumber}
                    </p>
                  </div>
                  <Button
                    size="sm"
                    variant="softOrange"
                    onClick={() => {
                      const res = checkInReservation(r.id);
                      if (res.ok) {
                        toast.success(`${r.customerName} checked in to Table ${r.tableNumber}`);
                      } else {
                        toast.error(res.error);
                      }
                    }}
                    className="h-9 shrink-0 px-3"
                  >
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    Check In
                  </Button>
                </div>
              ))
            )}
          </CardContent>
        </Card>

        {/* Recent Orders */}
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0">
            <div>
              <CardTitle>Recent Orders</CardTitle>
              <p className="mt-1 text-xs text-[#64748B]">Latest dine-in & takeaway tickets</p>
            </div>
            <button
              type="button"
              onClick={() => navigate('/orders')}
              className="text-xs font-semibold text-[#EA580C] hover:text-[#C2410C] cursor-pointer"
            >
              View all
            </button>
          </CardHeader>
          <CardContent className="space-y-2.5">
            {recentOrders.map((order) => {
              const payMeta = PAYMENT_STATUS_META[order.paymentStatus];
              const kMeta = KITCHEN_STATUS_META[order.kitchenStatus];
              return (
                <div
                  key={order.id}
                  onClick={() => navigate(`/orders?orderId=${order.id}`)}
                  className="flex items-center justify-between gap-3 rounded-xl border border-[#E5E7EB] p-3 transition-colors hover:bg-[#F8F9FB] cursor-pointer"
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <ReceiptText className="h-3.5 w-3.5 shrink-0 text-[#64748B]" />
                      <span className="text-sm font-semibold text-[#172033]">
                        {order.orderNumber}
                      </span>
                      <span className="text-xs text-[#64748B]">
                        {order.tableNumber ? `· ${order.tableNumber}` : '· Takeaway'}
                      </span>
                    </div>
                    <div className="mt-1 flex items-center gap-2">
                      <span className="text-xs text-[#64748B] tabular-nums">
                        {formatISOTime(order.createdAt)}
                      </span>
                      <StatusBadge
                        label={order.paymentStatus === 'paid' ? payMeta.label : kMeta.label}
                        variant={order.paymentStatus === 'paid' ? payMeta.variant : kMeta.variant}
                      />
                    </div>
                  </div>
                  <div className="text-right shrink-0">
                    <p className="text-sm font-bold text-[#172033] tabular-nums">
                      {formatINR(order.totals.grandTotalPaise)}
                    </p>
                    <p className="text-[11px] font-medium text-[#EA580C]">View</p>
                  </div>
                </div>
              );
            })}
          </CardContent>
        </Card>

        {/* Popular Food Items */}
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0">
            <div>
              <CardTitle>Popular Food Items</CardTitle>
              <p className="mt-1 text-xs text-[#64748B]">Top dishes by revenue</p>
            </div>
            <button
              type="button"
              onClick={() => navigate('/menu')}
              className="text-xs font-semibold text-[#EA580C] hover:text-[#C2410C] cursor-pointer"
            >
              Menu
            </button>
          </CardHeader>
          <CardContent className="space-y-3">
            {popularItems.map((item, idx) => (
              <div
                key={item.menuItemId}
                className="flex items-center gap-3 rounded-xl border border-[#F1F5F9] p-2 hover:bg-[#F8F9FB]"
              >
                <span className="w-4 text-center text-xs font-bold text-[#94A3B8] tabular-nums">
                  {idx + 1}
                </span>
                <FoodImage
                  src={item.meta?.image || ''}
                  alt={item.name}
                  type={item.meta?.type}
                  className="h-11 w-11 shrink-0 rounded-xl"
                />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-semibold text-[#172033]">{item.name}</p>
                  <p className="text-xs text-[#64748B] tabular-nums">{item.qty} sold</p>
                </div>
                <p className="text-sm font-bold text-[#172033] tabular-nums shrink-0">
                  {formatINR(item.revenuePaise)}
                </p>
              </div>
            ))}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
