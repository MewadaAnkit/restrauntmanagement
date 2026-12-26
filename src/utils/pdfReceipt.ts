import { jsPDF } from 'jspdf';
import type { Order, RestaurantSettings } from '@/types';
import { formatReceiptAmount } from '@/utils/currency';
import { formatISOTime } from '@/utils/availability';

/**
 * Generates and downloads a crisp 80mm-style thermal PDF invoice.
 */
export function downloadInvoicePDF(order: Order, settings: RestaurantSettings): void {
  const snap = order.invoiceSnapshot;
  const items = snap?.items ?? order.items;
  const totals = snap?.totals ?? order.totals;
  const discount = snap?.discount ?? order.discount;
  const restaurantName = snap?.restaurantName ?? settings.name;
  const restaurantAddress =
    snap?.restaurantAddress ?? `${settings.address}, ${settings.cityState}`;
  const restaurantPhone = snap?.restaurantPhone ?? settings.phone;
  const gstNumber = snap?.gstNumber ?? settings.gstNumber;
  const cgstRate = snap?.cgstRate ?? settings.cgstRate;
  const sgstRate = snap?.sgstRate ?? settings.sgstRate;
  const footer = snap?.receiptFooter ?? settings.receiptFooter;

  const estimatedHeight = Math.max(150, 95 + items.length * 6);
  const doc = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: [80, estimatedHeight],
  });

  doc.setFont('courier', 'bold');
  doc.setFontSize(11);
  doc.text(restaurantName.toUpperCase(), 40, 10, { align: 'center' });

  doc.setFont('courier', 'normal');
  doc.setFontSize(7.5);
  const addrLines = doc.splitTextToSize(restaurantAddress, 68);
  doc.text(addrLines, 40, 14, { align: 'center' });
  let y = 14 + addrLines.length * 3.5;
  doc.text(`Tel: ${restaurantPhone}`, 40, y, { align: 'center' });
  y += 3.5;
  doc.text(`GSTIN: ${gstNumber}`, 40, y, { align: 'center' });
  y += 4;
  doc.text('------------------------------------------', 40, y, { align: 'center' });
  y += 4;

  const billDate = new Date(snap?.generatedAt ?? order.updatedAt).toLocaleDateString('en-IN');
  const billTime = formatISOTime(snap?.generatedAt ?? order.updatedAt);

  doc.text(`Bill: ${order.invoiceNumber || 'DRAFT'}`, 6, y);
  doc.text(billDate, 74, y, { align: 'right' });
  y += 3.8;
  doc.text(`Order: ${order.orderNumber}`, 6, y);
  doc.text(billTime, 74, y, { align: 'right' });
  y += 3.8;
  doc.text(order.type === 'takeaway' ? 'Type: TAKEAWAY' : `Table: ${order.tableNumber}`, 6, y);
  if (order.customerName) {
    doc.text(order.customerName.slice(0, 18), 74, y, { align: 'right' });
  }
  y += 4;
  doc.text('------------------------------------------', 40, y, { align: 'center' });
  y += 4;

  doc.setFont('courier', 'bold');
  doc.text('Item', 6, y);
  doc.text('Qty', 45, y, { align: 'right' });
  doc.text('Rate', 58, y, { align: 'right' });
  doc.text('Amt', 74, y, { align: 'right' });
  y += 3.5;
  doc.setFont('courier', 'normal');

  items.forEach((item) => {
    const label = item.name.length > 20 ? item.name.slice(0, 19) + '…' : item.name;
    doc.text(label, 6, y);
    doc.text(String(item.quantity), 45, y, { align: 'right' });
    doc.text(formatReceiptAmount(item.unitPricePaise), 58, y, { align: 'right' });
    doc.text(formatReceiptAmount(item.unitPricePaise * item.quantity), 74, y, { align: 'right' });
    y += 4.2;
  });

  doc.text('------------------------------------------', 40, y, { align: 'center' });
  y += 4;

  const row = (label: string, val: string, bold = false) => {
    doc.setFont('courier', bold ? 'bold' : 'normal');
    doc.text(label, 6, y);
    doc.text(val, 74, y, { align: 'right' });
    y += 4;
  };

  row('Subtotal', `Rs. ${formatReceiptAmount(totals.subtotalPaise)}`);
  if (totals.discountPaise > 0) {
    row(
      `Discount${discount.type === 'percentage' ? ` (${discount.value}%)` : ''}`,
      `-Rs. ${formatReceiptAmount(totals.discountPaise)}`
    );
  }
  row(`CGST @ ${cgstRate}%`, `Rs. ${formatReceiptAmount(totals.cgstPaise)}`);
  row(`SGST @ ${sgstRate}%`, `Rs. ${formatReceiptAmount(totals.sgstPaise)}`);
  if (totals.roundOffPaise !== 0) {
    row(
      'Round Off',
      `${totals.roundOffPaise >= 0 ? '+' : ''}${formatReceiptAmount(totals.roundOffPaise)}`
    );
  }
  y += 1;
  doc.setFontSize(9.5);
  row('GRAND TOTAL', `Rs. ${formatReceiptAmount(totals.grandTotalPaise)}`, true);

  doc.setFontSize(7.5);
  doc.text('------------------------------------------', 40, y, { align: 'center' });
  y += 4;
  row('Payment Status', order.paymentStatus === 'paid' ? 'PAID' : 'UNPAID', true);
  if (order.payment) {
    row('Payment Method', order.payment.method.toUpperCase());
  }
  y += 3;
  doc.setFont('courier', 'normal');
  const footLines = doc.splitTextToSize(footer, 68);
  doc.text(footLines, 40, y, { align: 'center' });
  y += footLines.length * 3.5 + 2;
  doc.text('Powered by DineDesk POS', 40, y, { align: 'center' });

  doc.save(`${order.invoiceNumber || order.orderNumber}.pdf`);
}
