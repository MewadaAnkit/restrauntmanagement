import { useEffect, useMemo, useState } from 'react';
import { useNavigate, useParams, useSearchParams } from 'react-router-dom';
import {
  ArrowLeft,
  Banknote,
  CheckCircle2,
  CreditCard,
  Download,
  IndianRupee,
  Printer,
  QrCode,
  Split,
} from 'lucide-react';
import { toast } from 'sonner';
import type { DiscountType, PaymentMethod, SplitPaymentPart } from '@/types';
import { useDineDeskStore } from '@/stores/useDineDeskStore';
import { InvoicePreview } from './InvoicePreview';
import { downloadInvoicePDF } from '@/utils/pdfReceipt';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { formatINR, paiseToRupees, rupeesToPaise } from '@/utils/currency';
import { cn } from '@/utils/cn';

const PAYMENT_TABS: Array<{ id: PaymentMethod; label: string; icon: typeof Banknote }> = [
  { id: 'cash', label: 'Cash', icon: Banknote },
  { id: 'upi', label: 'UPI / QR', icon: QrCode },
  { id: 'card', label: 'Card', icon: CreditCard },
  { id: 'split', label: 'Split', icon: Split },
];

export function BillingPage() {
  const { orderId } = useParams<{ orderId: string }>();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();

  const orders = useDineDeskStore((s) => s.orders);
  const settings = useDineDeskStore((s) => s.settings);
  const updateOrderDiscount = useDineDeskStore((s) => s.updateOrderDiscount);
  const generateBillForOrder = useDineDeskStore((s) => s.generateBillForOrder);
  const receivePayment = useDineDeskStore((s) => s.receivePayment);
  const setTableStatus = useDineDeskStore((s) => s.setTableStatus);

  const order = orders.find((o) => o.id === orderId);

  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('upi');
  const [cashReceivedStr, setCashReceivedStr] = useState('');
  const [cardRef, setCardRef] = useState('');
  const [upiConfirmed, setUpiConfirmed] = useState(false);

  // Split payment amounts in rupees strings
  const [splitCash, setSplitCash] = useState('');
  const [splitUpi, setSplitUpi] = useState('');
  const [splitCard, setSplitCard] = useState('');

  // Custom discount
  const [discountType, setDiscountType] = useState<DiscountType>(
    order?.discount.type ?? 'none'
  );
  const [discountValueStr, setDiscountValueStr] = useState(
    order?.discount.value ? String(order.discount.value) : ''
  );

  // Auto-generate bill draft status if not yet paid/pending
  useEffect(() => {
    if (order && order.paymentStatus === 'unpaid') {
      generateBillForOrder(order.id);
    }
    if (searchParams.get('print') === '1') {
      window.setTimeout(() => window.print(), 300);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [order?.id]);

  // Pre-fill exact cash received when order loads
  useEffect(() => {
    if (order && !cashReceivedStr) {
      setCashReceivedStr(String(paiseToRupees(order.totals.grandTotalPaise)));
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [order?.totals.grandTotalPaise]);

  const splitParts = useMemo<SplitPaymentPart[]>(() => {
    const parts: SplitPaymentPart[] = [];
    const c = Math.round((Number(splitCash) || 0) * 100);
    const u = Math.round((Number(splitUpi) || 0) * 100);
    const k = Math.round((Number(splitCard) || 0) * 100);
    if (c > 0) parts.push({ method: 'cash', amountPaise: c });
    if (u > 0) parts.push({ method: 'upi', amountPaise: u });
    if (k > 0) parts.push({ method: 'card', amountPaise: k });
    return parts;
  }, [splitCash, splitUpi, splitCard]);

  if (!order) {
    return (
      <div className="mx-auto max-w-md rounded-2xl border border-[#E5E7EB] bg-white p-8 text-center">
        <p className="font-display text-lg font-bold text-[#172033]">Order Not Found</p>
        <p className="mt-1 text-sm text-[#64748B]">
          This order may have been reset or removed.
        </p>
        <Button className="mt-5" onClick={() => navigate('/orders')}>
          Back to Orders
        </Button>
      </div>
    );
  }

  const grandTotalPaise = order.totals.grandTotalPaise;
  const cashReceivedPaise = rupeesToPaise(Number(cashReceivedStr) || 0);
  const changePaise = Math.max(0, cashReceivedPaise - grandTotalPaise);

  const splitTotalPaise = splitParts.reduce((s, p) => s + p.amountPaise, 0);
  const splitRemainingPaise = grandTotalPaise - splitTotalPaise;

  const isPaid = order.paymentStatus === 'paid';

  const applyQuickDiscount = (pct: number) => {
    if (isPaid) return;
    if (pct === 0) {
      setDiscountType('none');
      setDiscountValueStr('');
      updateOrderDiscount(order.id, { type: 'none', value: 0 });
    } else {
      setDiscountType('percentage');
      setDiscountValueStr(String(pct));
      updateOrderDiscount(order.id, { type: 'percentage', value: pct });
    }
  };

  const applyCustomDiscount = (type: DiscountType, rawVal: string) => {
    if (isPaid) return;
    setDiscountType(type);
    setDiscountValueStr(rawVal);
    const val = Math.max(0, Number(rawVal) || 0);
    updateOrderDiscount(order.id, { type, value: val });
  };

  const handleConfirmPayment = () => {
    if (isPaid) {
      toast.info('This invoice is already paid.');
      return;
    }

    if (paymentMethod === 'cash' && cashReceivedPaise < grandTotalPaise) {
      toast.error('Cash received must cover the full grand total.');
      return;
    }
    if (paymentMethod === 'upi' && !upiConfirmed) {
      toast.error('Please confirm the simulated UPI payment received.');
      return;
    }
    if (paymentMethod === 'split' && splitRemainingPaise !== 0) {
      toast.error('Split payment amounts must match the exact grand total.');
      return;
    }

    const res = receivePayment({
      orderId: order.id,
      method: paymentMethod,
      receivedPaise: paymentMethod === 'cash' ? cashReceivedPaise : grandTotalPaise,
      splits: paymentMethod === 'split' ? splitParts : undefined,
      reference: cardRef || undefined,
    });

    if (res.ok && res.data) {
      toast.success(`Payment received (${res.data.payment.invoiceNumber})!`);
    } else {
      toast.error(res.error);
    }
  };

  const quickCashAmounts = useMemo(() => {
    const base = Math.ceil(grandTotalPaise / 100);
    const set = new Set<number>([
      base,
      Math.ceil(base / 100) * 100,
      Math.ceil(base / 500) * 500,
      base + 500,
    ]);
    return Array.from(set).filter((v) => v >= base).slice(0, 4);
  }, [grandTotalPaise]);

  return (
    <div className="mx-auto max-w-[1280px] space-y-5">
      {/* Top Action Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <Button
            variant="outline"
            size="sm"
            onClick={() =>
              navigate(order.tableId ? `/tables` : '/orders')
            }
          >
            <ArrowLeft className="h-4 w-4" />
            Back
          </Button>
          <div>
            <h2 className="font-display text-lg font-bold text-[#172033]">
              {order.invoiceNumber || order.orderNumber}
            </h2>
            <p className="text-xs text-[#64748B]">
              {order.type === 'takeaway' ? 'Takeaway Order' : `Table ${order.tableNumber}`} ·{' '}
              {order.customerName || 'Walk-in Guest'}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={() => {
              downloadInvoicePDF(order, settings);
              toast.success('PDF invoice downloaded');
            }}
          >
            <Download className="h-4 w-4" />
            Download PDF
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={() => window.print()}
          >
            <Printer className="h-4 w-4" />
            Print Bill
          </Button>
        </div>
      </div>

      {/* Main Split Grid */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[1fr_400px]">
        {/* LEFT — Payment & Discount Controls */}
        <div className="space-y-5">
          {isPaid ? (
            <Card className="border-green-200 bg-green-50/60">
              <CardContent className="p-6 text-center space-y-3">
                <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-green-100 text-[#16A34A]">
                  <CheckCircle2 className="h-8 w-8" />
                </div>
                <h3 className="font-display text-xl font-bold text-green-950">
                  Payment Completed!
                </h3>
                <p className="text-sm text-green-800">
                  Invoice <strong>{order.invoiceNumber}</strong> of{' '}
                  <strong className="tabular-nums">
                    {formatINR(order.totals.grandTotalPaise)}
                  </strong>{' '}
                  paid via <strong className="uppercase">{order.payment?.method}</strong>.
                </p>
                <div className="flex flex-wrap items-center justify-center gap-2.5 pt-2">
                  {order.tableId && (
                    <Button
                      variant="success"
                      onClick={() => {
                        setTableStatus(order.tableId!, 'available');
                        toast.success(`Table ${order.tableNumber} marked Available`);
                        navigate('/tables');
                      }}
                    >
                      <CheckCircle2 className="h-4 w-4" />
                      Mark Table {order.tableNumber} Available
                    </Button>
                  )}
                  <Button variant="outline" onClick={() => window.print()}>
                    <Printer className="h-4 w-4" />
                    Reprint Receipt
                  </Button>
                  <Button variant="outline" onClick={() => navigate('/orders')}>
                    View Orders
                  </Button>
                </div>
              </CardContent>
            </Card>
          ) : (
            <>
              {/* Discount Card */}
              <Card>
                <CardHeader>
                  <CardTitle className="text-sm">Apply Discount</CardTitle>
                </CardHeader>
                <CardContent className="space-y-3">
                  <div className="flex flex-wrap gap-2">
                    {[
                      { label: 'No Discount', val: 0 },
                      { label: '5%', val: 5 },
                      { label: '10%', val: 10 },
                      { label: '15%', val: 15 },
                    ].map((opt) => {
                      const active =
                        (opt.val === 0 && discountType === 'none') ||
                        (discountType === 'percentage' && Number(discountValueStr) === opt.val);
                      return (
                        <button
                          key={opt.val}
                          type="button"
                          onClick={() => applyQuickDiscount(opt.val)}
                          className={cn(
                            'h-10 rounded-xl border px-3.5 text-sm font-semibold cursor-pointer transition-colors',
                            active
                              ? 'border-[#EA580C] bg-orange-50 text-[#EA580C]'
                              : 'border-[#E5E7EB] bg-white text-[#475569] hover:bg-[#F8F9FB]'
                          )}
                        >
                          {opt.label}
                        </button>
                      );
                    })}
                  </div>
                  <div className="flex items-center gap-2">
                    <select
                      value={discountType}
                      onChange={(e) =>
                        applyCustomDiscount(e.target.value as DiscountType, discountValueStr)
                      }
                      className="h-10 rounded-xl border border-[#E5E7EB] bg-white px-3 text-sm font-medium focus:border-[#EA580C] focus:outline-none"
                    >
                      <option value="none">None</option>
                      <option value="percentage">Percentage (%)</option>
                      <option value="fixed">Fixed Amount (₹)</option>
                    </select>
                    {discountType !== 'none' && (
                      <Input
                        type="number"
                        min={0}
                        value={discountValueStr}
                        onChange={(e) => applyCustomDiscount(discountType, e.target.value)}
                        placeholder={discountType === 'percentage' ? 'e.g. 12' : 'e.g. 150'}
                        className="h-10 max-w-[160px]"
                      />
                    )}
                    {order.totals.discountPaise > 0 && (
                      <span className="ml-auto text-sm font-bold text-[#16A34A] tabular-nums">
                        -{formatINR(order.totals.discountPaise, true)}
                      </span>
                    )}
                  </div>
                </CardContent>
              </Card>

              {/* Payment Method Card */}
              <Card>
                <CardHeader className="flex flex-row items-center justify-between space-y-0">
                  <CardTitle className="text-sm">Receive Payment</CardTitle>
                  <div className="text-right">
                    <p className="text-[11px] font-medium text-[#64748B]">Amount Payable</p>
                    <p className="font-display text-2xl font-extrabold text-[#172033] tabular-nums">
                      {formatINR(grandTotalPaise)}
                    </p>
                  </div>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                    {PAYMENT_TABS.map(({ id, label, icon: Icon }) => {
                      const active = paymentMethod === id;
                      return (
                        <button
                          key={id}
                          type="button"
                          onClick={() => setPaymentMethod(id)}
                          className={cn(
                            'flex h-16 flex-col items-center justify-center gap-1 rounded-xl border-2 text-xs font-bold transition-all cursor-pointer',
                            active
                              ? 'border-[#EA580C] bg-orange-50 text-[#EA580C]'
                              : 'border-[#E5E7EB] bg-white text-[#475569] hover:bg-[#F8F9FB]'
                          )}
                        >
                          <Icon className="h-5 w-5" />
                          {label}
                        </button>
                      );
                    })}
                  </div>

                  {/* Cash */}
                  {paymentMethod === 'cash' && (
                    <div className="rounded-xl border border-[#E5E7EB] bg-[#F8F9FB] p-4 space-y-3">
                      <div>
                        <label className="mb-1.5 block text-xs font-semibold text-[#475569]">
                          Cash Received (₹)
                        </label>
                        <Input
                          type="number"
                          value={cashReceivedStr}
                          onChange={(e) => setCashReceivedStr(e.target.value)}
                          className="h-12 text-lg font-bold tabular-nums"
                        />
                      </div>
                      <div className="flex flex-wrap gap-2">
                        {quickCashAmounts.map((amt) => (
                          <button
                            key={amt}
                            type="button"
                            onClick={() => setCashReceivedStr(String(amt))}
                            className="h-9 rounded-lg border border-[#E5E7EB] bg-white px-3 text-xs font-bold text-[#172033] hover:border-[#EA580C] tabular-nums cursor-pointer"
                          >
                            ₹{amt}
                          </button>
                        ))}
                      </div>
                      <div className="flex items-center justify-between border-t border-[#E5E7EB] pt-3">
                        <span className="text-sm font-medium text-[#64748B]">
                          Change to Return
                        </span>
                        <span
                          className={cn(
                            'font-display text-xl font-extrabold tabular-nums',
                            cashReceivedPaise >= grandTotalPaise
                              ? 'text-[#16A34A]'
                              : 'text-[#DC2626]'
                          )}
                        >
                          {cashReceivedPaise >= grandTotalPaise
                            ? formatINR(changePaise)
                            : `Short ${formatINR(grandTotalPaise - cashReceivedPaise)}`}
                        </span>
                      </div>
                    </div>
                  )}

                  {/* UPI */}
                  {paymentMethod === 'upi' && (
                    <div className="rounded-xl border border-[#E5E7EB] bg-[#F8F9FB] p-5 text-center space-y-3">
                      <div className="mx-auto flex h-40 w-40 flex-col items-center justify-center rounded-2xl border-2 border-dashed border-[#CBD5E1] bg-white">
                        <QrCode className="h-24 w-24 text-[#172033]" />
                        <span className="mt-1 text-[10px] font-bold uppercase tracking-wider text-[#64748B]">
                          Demo UPI QR
                        </span>
                      </div>
                      <div>
                        <p className="text-sm font-bold text-[#172033]">
                          Scan to pay {formatINR(grandTotalPaise)}
                        </p>
                        <p className="text-xs text-[#64748B]">
                          Simulated UPI ID: thespicegarden@demo (No real payment)
                        </p>
                      </div>
                      <label className="inline-flex items-center gap-2 rounded-xl border border-[#E5E7EB] bg-white px-3.5 py-2.5 text-xs font-semibold text-[#172033] cursor-pointer">
                        <input
                          type="checkbox"
                          checked={upiConfirmed}
                          onChange={(e) => setUpiConfirmed(e.target.checked)}
                          className="h-4 w-4 accent-[#EA580C]"
                        />
                        Confirm simulated UPI payment received
                      </label>
                    </div>
                  )}

                  {/* Card */}
                  {paymentMethod === 'card' && (
                    <div className="rounded-xl border border-[#E5E7EB] bg-[#F8F9FB] p-4 space-y-3">
                      <p className="text-xs text-[#64748B]">
                        Swipe or tap the customer's card on your EDC terminal and enter the
                        approval reference (optional).
                      </p>
                      <Input
                        value={cardRef}
                        onChange={(e) => setCardRef(e.target.value)}
                        placeholder="Last 4 digits / Approval Ref (optional)"
                      />
                    </div>
                  )}

                  {/* Split Payment */}
                  {paymentMethod === 'split' && (
                    <div className="rounded-xl border border-[#E5E7EB] bg-[#F8F9FB] p-4 space-y-3">
                      <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
                        <div>
                          <label className="mb-1 block text-xs font-semibold text-[#475569]">
                            Cash (₹)
                          </label>
                          <Input
                            type="number"
                            min={0}
                            value={splitCash}
                            onChange={(e) => setSplitCash(e.target.value)}
                            placeholder="0"
                          />
                        </div>
                        <div>
                          <label className="mb-1 block text-xs font-semibold text-[#475569]">
                            UPI (₹)
                          </label>
                          <Input
                            type="number"
                            min={0}
                            value={splitUpi}
                            onChange={(e) => setSplitUpi(e.target.value)}
                            placeholder="0"
                          />
                        </div>
                        <div>
                          <label className="mb-1 block text-xs font-semibold text-[#475569]">
                            Card (₹)
                          </label>
                          <Input
                            type="number"
                            min={0}
                            value={splitCard}
                            onChange={(e) => setSplitCard(e.target.value)}
                            placeholder="0"
                          />
                        </div>
                      </div>
                      <div className="flex items-center justify-between border-t border-[#E5E7EB] pt-2.5 text-sm font-semibold">
                        <span className="text-[#64748B]">Remaining Payable</span>
                        <span
                          className={cn(
                            'tabular-nums font-bold',
                            splitRemainingPaise === 0
                              ? 'text-[#16A34A]'
                              : 'text-[#DC2626]'
                          )}
                        >
                          {splitRemainingPaise === 0
                            ? 'Balanced ✓'
                            : formatINR(splitRemainingPaise)}
                        </span>
                      </div>
                    </div>
                  )}

                  <Button
                    size="lg"
                    className="w-full h-12 text-base font-bold"
                    onClick={handleConfirmPayment}
                  >
                    <IndianRupee className="h-5 w-5" />
                    Complete Payment ({formatINR(grandTotalPaise)})
                  </Button>
                </CardContent>
              </Card>
            </>
          )}
        </div>

        {/* RIGHT — 80mm Thermal Receipt Preview */}
        <div className="space-y-3">
          <div className="flex items-center justify-between px-1">
            <span className="text-xs font-bold uppercase tracking-wide text-[#64748B]">
              80mm Thermal Receipt Preview
            </span>
            <span className="text-xs text-[#64748B]">Exact Print Layout</span>
          </div>
          <InvoicePreview order={order} settings={settings} />
        </div>
      </div>
    </div>
  );
}
