import { useEffect, useMemo, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import {
  ChefHat,
  CreditCard,
  Download,
  Eye,
  Printer,
  ReceiptText,
} from 'lucide-react';
import { toast } from 'sonner';
import type { KitchenStatus, PaymentMethod } from '@/types';
import { useDineDeskStore } from '@/stores/useDineDeskStore';
import { FilterTabs } from '@/components/common/FilterTabs';
import { SearchBar } from '@/components/common/SearchBar';
import {
  KITCHEN_STATUS_META,
  PAYMENT_STATUS_META,
  StatusBadge,
} from '@/components/common/StatusBadge';
import { Drawer } from '@/components/ui/drawer';
import { Button } from '@/components/ui/button';
import { EmptyState } from '@/components/common/EmptyState';
import { InvoicePreview } from '@/features/billing/InvoicePreview';
import { downloadInvoicePDF } from '@/utils/pdfReceipt';
import { formatINR } from '@/utils/currency';
import { formatISOTime } from '@/utils/availability';
import { cn } from '@/utils/cn';

type TabKey =
  | 'all'
  | 'running'
  | 'placed'
  | 'preparing'
  | 'ready'
  | 'served'
  | 'bill_pending'
  | 'paid'
  | 'cancelled';

export function OrdersPage() {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();

  const orders = useDineDeskStore((s) => s.orders);
  const settings = useDineDeskStore((s) => s.settings);
  const updateOrderKitchenStatus = useDineDeskStore((s) => s.updateOrderKitchenStatus);

  const [tab, setTab] = useState<TabKey>(
    (searchParams.get('tab') as TabKey) || 'all'
  );
  const [search, setSearch] = useState('');
  const [paymentFilter, setPaymentFilter] = useState<'all' | PaymentMethod>('all');
  const [dateFilter, setDateFilter] = useState('');
  const [selectedOrderId, setSelectedOrderId] = useState<string | null>(
    searchParams.get('orderId')
  );

  useEffect(() => {
    const qOrder = searchParams.get('orderId');
    const qTab = searchParams.get('tab') as TabKey | null;
    if (qOrder) setSelectedOrderId(qOrder);
    if (qTab) setTab(qTab);
    if (qOrder || qTab) {
      setSearchParams({}, { replace: true });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const selectedOrder = orders.find((o) => o.id === selectedOrderId);

  const counts = useMemo(() => {
    const c: Record<TabKey, number> = {
      all: orders.length,
      running: 0,
      placed: 0,
      preparing: 0,
      ready: 0,
      served: 0,
      bill_pending: 0,
      paid: 0,
      cancelled: 0,
    };
    orders.forEach((o) => {
      if (o.paymentStatus !== 'paid' && o.kitchenStatus !== 'cancelled') c.running++;
      if (o.kitchenStatus === 'placed') c.placed++;
      if (o.kitchenStatus === 'preparing') c.preparing++;
      if (o.kitchenStatus === 'ready') c.ready++;
      if (o.kitchenStatus === 'served') c.served++;
      if (o.paymentStatus === 'bill_pending') c.bill_pending++;
      if (o.paymentStatus === 'paid') c.paid++;
      if (o.kitchenStatus === 'cancelled') c.cancelled++;
    });
    return c;
  }, [orders]);

  const filtered = useMemo(() => {
    return orders.filter((o) => {
      if (tab === 'running' && (o.paymentStatus === 'paid' || o.kitchenStatus === 'cancelled'))
        return false;
      if (tab === 'placed' && o.kitchenStatus !== 'placed') return false;
      if (tab === 'preparing' && o.kitchenStatus !== 'preparing') return false;
      if (tab === 'ready' && o.kitchenStatus !== 'ready') return false;
      if (tab === 'served' && o.kitchenStatus !== 'served') return false;
      if (tab === 'bill_pending' && o.paymentStatus !== 'bill_pending') return false;
      if (tab === 'paid' && o.paymentStatus !== 'paid') return false;
      if (tab === 'cancelled' && o.kitchenStatus !== 'cancelled') return false;

      if (paymentFilter !== 'all' && o.payment?.method !== paymentFilter) return false;
      if (dateFilter) {
        const orderDate = o.createdAt.slice(0, 10);
        if (orderDate !== dateFilter) return false;
      }
      if (search.trim()) {
        const q = search.trim().toLowerCase();
        return (
          o.orderNumber.toLowerCase().includes(q) ||
          (o.invoiceNumber?.toLowerCase().includes(q) ?? false) ||
          (o.customerName?.toLowerCase().includes(q) ?? false) ||
          (o.tableNumber?.toLowerCase().includes(q) ?? false)
        );
      }
      return true;
    });
  }, [orders, tab, paymentFilter, dateFilter, search]);

  return (
    <div className="mx-auto max-w-[1440px] space-y-5">
      {/* Status Tabs */}
      <FilterTabs<TabKey>
        value={tab}
        onChange={setTab}
        options={[
          { value: 'all', label: 'All Orders', count: counts.all },
          { value: 'running', label: 'Running', count: counts.running },
          { value: 'preparing', label: 'Preparing', count: counts.preparing },
          { value: 'ready', label: 'Ready', count: counts.ready },
          { value: 'served', label: 'Served', count: counts.served },
          { value: 'bill_pending', label: 'Bill Pending', count: counts.bill_pending },
          { value: 'paid', label: 'Paid', count: counts.paid },
          { value: 'cancelled', label: 'Cancelled', count: counts.cancelled },
        ]}
      />

      {/* Search & Filters */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
        <SearchBar
          value={search}
          onChange={setSearch}
          placeholder="Search order ID, invoice, customer or table..."
          className="flex-1"
        />
        <select
          value={paymentFilter}
          onChange={(e) => setPaymentFilter(e.target.value as 'all' | PaymentMethod)}
          className="h-11 rounded-xl border border-[#E5E7EB] bg-white px-3.5 text-sm font-medium text-[#172033] focus:border-[#EA580C] focus:outline-none sm:w-44"
        >
          <option value="all">All Payment Modes</option>
          <option value="upi">UPI</option>
          <option value="cash">Cash</option>
          <option value="card">Card</option>
          <option value="split">Split</option>
        </select>
        <input
          type="date"
          value={dateFilter}
          onChange={(e) => setDateFilter(e.target.value)}
          className="h-11 rounded-xl border border-[#E5E7EB] bg-white px-3 text-sm font-medium text-[#172033] focus:border-[#EA580C] focus:outline-none sm:w-44"
        />
        {dateFilter && (
          <Button variant="outline" size="sm" onClick={() => setDateFilter('')}>
            Clear Date
          </Button>
        )}
      </div>

      {/* Orders List (Mobile Card View + Desktop Table View) */}
      {filtered.length === 0 ? (
        <EmptyState
          icon={ReceiptText}
          title="No orders match your filter"
          description="Try clearing search or switching to another status tab."
        />
      ) : (
        <>
          {/* Mobile Card View */}
          <div className="space-y-3 md:hidden">
            {filtered.slice(0, 60).map((order) => {
              const kMeta = KITCHEN_STATUS_META[order.kitchenStatus];
              const pMeta = PAYMENT_STATUS_META[order.paymentStatus];
              const itemCount = order.items.reduce((s, i) => s + i.quantity, 0);

              return (
                <div
                  key={order.id}
                  onClick={() => setSelectedOrderId(order.id)}
                  className="rounded-2xl border border-[#E5E7EB] bg-white p-4 space-y-2.5 cursor-pointer active:bg-[#F8F9FB]"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-display text-sm font-bold text-[#172033]">
                          {order.orderNumber}
                        </span>
                        <span className="text-xs font-medium text-[#64748B]">
                          · {order.type === 'takeaway' ? 'Takeaway' : `Table ${order.tableNumber}`}
                        </span>
                      </div>
                      <p className="mt-0.5 text-xs text-[#64748B]">
                        {order.customerName || 'Walk-in Guest'} · {itemCount} items ·{' '}
                        {formatISOTime(order.createdAt)}
                      </p>
                    </div>
                    <span className="font-display text-base font-extrabold text-[#172033] tabular-nums shrink-0">
                      {formatINR(order.totals.grandTotalPaise)}
                    </span>
                  </div>

                  <div className="flex items-center justify-between gap-2 border-t border-[#F1F5F9] pt-2.5">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <StatusBadge label={kMeta.label} variant={kMeta.variant} />
                      <StatusBadge label={pMeta.label} variant={pMeta.variant} />
                    </div>
                    {order.paymentStatus !== 'paid' && order.kitchenStatus !== 'cancelled' && (
                      <Button
                        size="sm"
                        className="h-8 px-3 text-xs shrink-0"
                        onClick={(e) => {
                          e.stopPropagation();
                          navigate(`/billing/${order.id}`);
                        }}
                      >
                        <CreditCard className="h-3.5 w-3.5" />
                        Pay
                      </Button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>

          {/* Desktop Table View */}
          <div className="hidden md:block overflow-hidden rounded-2xl border border-[#E5E7EB] bg-white">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[820px] text-left text-sm">
              <thead className="border-b border-[#E5E7EB] bg-[#F8F9FB] text-xs font-semibold uppercase tracking-wide text-[#64748B]">
                <tr>
                  <th className="px-4 py-3.5">Order ID</th>
                  <th className="px-4 py-3.5">Table / Type</th>
                  <th className="px-4 py-3.5">Customer</th>
                  <th className="px-4 py-3.5">Time</th>
                  <th className="px-4 py-3.5">Items</th>
                  <th className="px-4 py-3.5 text-right">Amount</th>
                  <th className="px-4 py-3.5">Kitchen</th>
                  <th className="px-4 py-3.5">Payment</th>
                  <th className="px-4 py-3.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F1F5F9]">
                {filtered.slice(0, 60).map((order) => {
                  const kMeta = KITCHEN_STATUS_META[order.kitchenStatus];
                  const pMeta = PAYMENT_STATUS_META[order.paymentStatus];
                  const itemCount = order.items.reduce((s, i) => s + i.quantity, 0);

                  return (
                    <tr
                      key={order.id}
                      onClick={() => setSelectedOrderId(order.id)}
                      className="cursor-pointer transition-colors hover:bg-[#F8F9FB]"
                    >
                      <td className="px-4 py-3.5 font-semibold text-[#172033]">
                        <div>{order.orderNumber}</div>
                        {order.invoiceNumber && (
                          <div className="text-[11px] font-normal text-[#64748B]">
                            {order.invoiceNumber}
                          </div>
                        )}
                      </td>
                      <td className="px-4 py-3.5 font-medium text-[#172033]">
                        {order.type === 'takeaway' ? (
                          <span className="rounded-lg bg-slate-100 px-2 py-0.5 text-xs font-semibold text-slate-700">
                            Takeaway
                          </span>
                        ) : (
                          `Table ${order.tableNumber}`
                        )}
                      </td>
                      <td className="px-4 py-3.5 text-[#475569]">
                        {order.customerName || 'Walk-in Guest'}
                      </td>
                      <td className="px-4 py-3.5 text-xs text-[#64748B] tabular-nums">
                        <div>
                          {new Date(order.createdAt).toLocaleDateString('en-IN', {
                            day: 'numeric',
                            month: 'short',
                          })}
                        </div>
                        <div>{formatISOTime(order.createdAt)}</div>
                      </td>
                      <td className="px-4 py-3.5 text-[#475569] tabular-nums">
                        {itemCount} items
                      </td>
                      <td className="px-4 py-3.5 text-right font-bold text-[#172033] tabular-nums">
                        {formatINR(order.totals.grandTotalPaise)}
                      </td>
                      <td className="px-4 py-3.5">
                        <StatusBadge label={kMeta.label} variant={kMeta.variant} />
                      </td>
                      <td className="px-4 py-3.5">
                        <StatusBadge label={pMeta.label} variant={pMeta.variant} />
                        {order.payment && (
                          <span className="ml-1.5 text-[10px] font-semibold uppercase text-[#64748B]">
                            {order.payment.method}
                          </span>
                        )}
                      </td>
                      <td
                        className="px-4 py-3.5 text-right"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <div className="inline-flex items-center gap-1.5">
                          <Button
                            size="iconSm"
                            variant="outline"
                            title="View Details"
                            onClick={() => setSelectedOrderId(order.id)}
                          >
                            <Eye className="h-3.5 w-3.5" />
                          </Button>
                          {order.paymentStatus !== 'paid' && order.kitchenStatus !== 'cancelled' && (
                            <Button
                              size="sm"
                              onClick={() => navigate(`/billing/${order.id}`)}
                              className="h-9 px-2.5 text-xs"
                            >
                              <CreditCard className="h-3.5 w-3.5" />
                              Pay
                            </Button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          {filtered.length > 60 && (
            <div className="border-t border-[#E5E7EB] bg-[#F8F9FB] px-4 py-2.5 text-center text-xs text-[#64748B]">
              Showing latest 60 of {filtered.length} matching orders. Use search or date
              filter to narrow down.
            </div>
          )}
        </div>
        </>
      )}

      {/* Right-Side Order Details Drawer */}
      <Drawer
        open={Boolean(selectedOrder)}
        onClose={() => setSelectedOrderId(null)}
        title={selectedOrder ? `${selectedOrder.orderNumber}` : ''}
        subtitle={
          selectedOrder
            ? `${selectedOrder.type === 'takeaway' ? 'Takeaway' : `Table ${selectedOrder.tableNumber}`} · ${selectedOrder.customerName || 'Walk-in Guest'}`
            : ''
        }
        widthClass="max-w-lg"
        footer={
          selectedOrder && (
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => {
                    downloadInvoicePDF(selectedOrder, settings);
                    toast.success('Invoice PDF downloaded');
                  }}
                >
                  <Download className="h-3.5 w-3.5" />
                  PDF
                </Button>
                <Button size="sm" variant="outline" onClick={() => window.print()}>
                  <Printer className="h-3.5 w-3.5" />
                  Reprint
                </Button>
              </div>
              {selectedOrder.paymentStatus !== 'paid' &&
                selectedOrder.kitchenStatus !== 'cancelled' && (
                  <Button
                    size="sm"
                    onClick={() => navigate(`/billing/${selectedOrder.id}`)}
                  >
                    <CreditCard className="h-3.5 w-3.5" />
                    Billing & Payment
                  </Button>
                )}
            </div>
          )
        }
      >
        {selectedOrder && (
          <div className="space-y-5">
            {/* Kitchen Preparation Status Switcher */}
            {selectedOrder.kitchenStatus !== 'cancelled' && (
              <div className="rounded-xl border border-[#E5E7EB] bg-[#F8F9FB] p-3.5 space-y-2">
                <p className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wide text-[#64748B]">
                  <ChefHat className="h-3.5 w-3.5" />
                  Kitchen Preparation Status
                </p>
                <div className="grid grid-cols-4 gap-1.5">
                  {(['placed', 'preparing', 'ready', 'served'] as KitchenStatus[]).map(
                    (st) => {
                      const active = selectedOrder.kitchenStatus === st;
                      return (
                        <button
                          key={st}
                          type="button"
                          onClick={() => {
                            updateOrderKitchenStatus(selectedOrder.id, st);
                            toast.success(`Order marked as ${KITCHEN_STATUS_META[st].label}`);
                          }}
                          className={cn(
                            'h-9 rounded-lg border text-xs font-semibold capitalize cursor-pointer transition-colors',
                            active
                              ? 'border-[#EA580C] bg-[#EA580C] text-white'
                              : 'border-[#E5E7EB] bg-white text-[#475569] hover:bg-slate-50'
                          )}
                        >
                          {st}
                        </button>
                      );
                    }
                  )}
                </div>
              </div>
            )}

            {/* Embedded Thermal Receipt Preview (also printable!) */}
            <InvoicePreview order={selectedOrder} settings={settings} />
          </div>
        )}
      </Drawer>
    </div>
  );
}
