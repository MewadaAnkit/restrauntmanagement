import type { Order, RestaurantSettings } from '@/types';
import { formatReceiptAmount } from '@/utils/currency';
import { formatISOTime } from '@/utils/availability';

interface InvoicePreviewProps {
  order: Order;
  settings: RestaurantSettings;
}

export function InvoicePreview({ order, settings }: InvoicePreviewProps) {
  const snap = order.invoiceSnapshot;
  const items = snap?.items ?? order.items;
  const totals = snap?.totals ?? order.totals;
  const discount = snap?.discount ?? order.discount;
  const restaurantName = snap?.restaurantName ?? settings.name;
  const restaurantAddress =
    snap?.restaurantAddress ?? `${settings.address}, ${settings.cityState}`;
  const restaurantPhone = snap?.restaurantPhone ?? settings.phone;
  const gstNumber = snap?.gstNumber ?? settings.gstNumber;
  const cashierName = snap?.cashierName ?? settings.staffName;
  const cgstRate = snap?.cgstRate ?? settings.cgstRate;
  const sgstRate = snap?.sgstRate ?? settings.sgstRate;
  const footer = snap?.receiptFooter ?? settings.receiptFooter;

  const billDate = new Date(snap?.generatedAt ?? order.updatedAt).toLocaleDateString(
    'en-IN',
    { day: '2-digit', month: 'short', year: 'numeric' }
  );
  const billTime = formatISOTime(snap?.generatedAt ?? order.updatedAt);

  return (
    <div
      id="thermal-receipt-print-area"
      className="mx-auto w-full max-w-[330px] rounded-xl border border-[#E5E7EB] bg-white p-5 font-mono text-[11.5px] leading-relaxed text-[#111827] shadow-sm"
    >
      {/* Header */}
      <div className="text-center border-b border-dashed border-slate-400 pb-3">
        <p className="text-sm font-bold tracking-wide uppercase">{restaurantName}</p>
        <p className="text-[10.5px] text-slate-600 leading-snug mt-0.5">
          {restaurantAddress}
        </p>
        <p className="text-[10.5px] text-slate-600">Tel: {restaurantPhone}</p>
        <p className="text-[10px] text-slate-500 mt-0.5">GSTIN: {gstNumber}</p>
        <p className="mt-1 inline-block rounded border border-slate-300 px-1.5 py-0.5 text-[9.5px] font-bold uppercase tracking-wider">
          Demo Restaurant Invoice
        </p>
      </div>

      {/* Meta info */}
      <div className="border-b border-dashed border-slate-400 py-2.5 text-[10.5px] space-y-0.5">
        <div className="flex justify-between">
          <span>Bill No: {order.invoiceNumber || 'DRAFT'}</span>
          <span>{billDate}</span>
        </div>
        <div className="flex justify-between">
          <span>Order: {order.orderNumber}</span>
          <span>{billTime}</span>
        </div>
        <div className="flex justify-between">
          <span>
            {order.type === 'takeaway' ? 'Type: TAKEAWAY' : `Table: ${order.tableNumber}`}
          </span>
          <span>Cashier: {cashierName.split(' ')[0]}</span>
        </div>
        {order.customerName && (
          <div className="flex justify-between">
            <span>Guest: {order.customerName}</span>
            {order.customerPhone && <span>{order.customerPhone}</span>}
          </div>
        )}
      </div>

      {/* Itemized List */}
      <div className="border-b border-dashed border-slate-400 py-2.5">
        <div className="grid grid-cols-[1fr_28px_52px_58px] text-[10px] font-bold uppercase border-b border-slate-300 pb-1 mb-1.5">
          <span>Item</span>
          <span className="text-right">Qty</span>
          <span className="text-right">Rate</span>
          <span className="text-right">Amt</span>
        </div>
        <div className="space-y-1.5">
          {items.map((item) => (
            <div
              key={item.id}
              className="grid grid-cols-[1fr_28px_52px_58px] items-start text-[10.5px]"
            >
              <span className="pr-1 leading-snug">{item.name}</span>
              <span className="text-right tabular-nums">{item.quantity}</span>
              <span className="text-right tabular-nums">
                {formatReceiptAmount(item.unitPricePaise)}
              </span>
              <span className="text-right tabular-nums font-medium">
                {formatReceiptAmount(item.unitPricePaise * item.quantity)}
              </span>
            </div>
          ))}
        </div>
      </div>

      {/* Totals */}
      <div className="border-b border-dashed border-slate-400 py-2.5 space-y-1 text-[11px]">
        <div className="flex justify-between">
          <span>Subtotal</span>
          <span className="tabular-nums">Rs. {formatReceiptAmount(totals.subtotalPaise)}</span>
        </div>
        {totals.discountPaise > 0 && (
          <div className="flex justify-between text-slate-700">
            <span>
              Discount{discount.type === 'percentage' ? ` (${discount.value}%)` : ''}
            </span>
            <span className="tabular-nums">
              -Rs. {formatReceiptAmount(totals.discountPaise)}
            </span>
          </div>
        )}
        <div className="flex justify-between">
          <span>CGST @ {cgstRate}%</span>
          <span className="tabular-nums">Rs. {formatReceiptAmount(totals.cgstPaise)}</span>
        </div>
        <div className="flex justify-between">
          <span>SGST @ {sgstRate}%</span>
          <span className="tabular-nums">Rs. {formatReceiptAmount(totals.sgstPaise)}</span>
        </div>
        {totals.roundOffPaise !== 0 && (
          <div className="flex justify-between text-slate-600">
            <span>Round Off</span>
            <span className="tabular-nums">
              {totals.roundOffPaise >= 0 ? '+' : ''}
              {formatReceiptAmount(totals.roundOffPaise)}
            </span>
          </div>
        )}
        <div className="flex justify-between border-t border-slate-800 pt-1.5 mt-1 text-sm font-bold">
          <span>GRAND TOTAL</span>
          <span className="tabular-nums">
            Rs. {formatReceiptAmount(totals.grandTotalPaise)}
          </span>
        </div>
      </div>

      {/* Payment Status */}
      <div className="border-b border-dashed border-slate-400 py-2 text-[10.5px] space-y-0.5">
        <div className="flex justify-between font-bold">
          <span>Status</span>
          <span className="uppercase">
            {order.paymentStatus === 'paid' ? 'PAID' : 'UNPAID'}
          </span>
        </div>
        {order.payment && (
          <>
            <div className="flex justify-between">
              <span>Payment Mode</span>
              <span className="uppercase">{order.payment.method}</span>
            </div>
            {order.payment.method === 'cash' && (
              <>
                <div className="flex justify-between">
                  <span>Cash Received</span>
                  <span className="tabular-nums">
                    Rs. {formatReceiptAmount(order.payment.receivedPaise ?? 0)}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span>Change Returned</span>
                  <span className="tabular-nums">
                    Rs. {formatReceiptAmount(order.payment.changePaise ?? 0)}
                  </span>
                </div>
              </>
            )}
            {order.payment.method === 'split' && order.payment.splits && (
              <div className="pt-1 space-y-0.5 text-[10px]">
                {order.payment.splits.map((p, idx) => (
                  <div key={idx} className="flex justify-between">
                    <span className="uppercase">• {p.method}</span>
                    <span className="tabular-nums">
                      Rs. {formatReceiptAmount(p.amountPaise)}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </>
        )}
      </div>

      {/* Footer */}
      <div className="pt-3 text-center text-[10px] text-slate-600 space-y-1">
        <p className="font-semibold text-slate-800">{footer}</p>
        <p>Powered by DineDesk Restaurant POS</p>
      </div>
    </div>
  );
}
