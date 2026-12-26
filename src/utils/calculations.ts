import type { DiscountConfig, OrderItem, OrderTotals } from '@/types';
import { rupeesToPaise } from './currency';

/**
 * Pure integer-paise monetary calculation for DineDesk orders & GST invoices.
 */
export function calculateOrderTotals(
  items: OrderItem[],
  discount: DiscountConfig = { type: 'none', value: 0 },
  cgstRate = 2.5,
  sgstRate = 2.5
): OrderTotals {
  const subtotalPaise = items.reduce(
    (sum, item) => sum + Math.round(item.unitPricePaise) * Math.round(item.quantity),
    0
  );

  let discountPaise = 0;
  if (discount.type === 'percentage' && discount.value > 0) {
    const pct = Math.min(Math.max(discount.value, 0), 100);
    discountPaise = Math.round((subtotalPaise * pct) / 100);
  } else if (discount.type === 'fixed' && discount.value > 0) {
    discountPaise = rupeesToPaise(discount.value);
  }

  // Clamp discount so it never exceeds subtotal
  if (discountPaise > subtotalPaise) {
    discountPaise = subtotalPaise;
  }

  const taxableAmountPaise = Math.max(0, subtotalPaise - discountPaise);
  const cgstPaise = Math.round((taxableAmountPaise * cgstRate) / 100);
  const sgstPaise = Math.round((taxableAmountPaise * sgstRate) / 100);

  const totalBeforeRoundPaise = taxableAmountPaise + cgstPaise + sgstPaise;
  const roundedRupees = Math.round(totalBeforeRoundPaise / 100);
  const grandTotalPaise = roundedRupees * 100;
  const roundOffPaise = grandTotalPaise - totalBeforeRoundPaise;

  return {
    subtotalPaise,
    discountPaise,
    taxableAmountPaise,
    cgstPaise,
    sgstPaise,
    totalBeforeRoundPaise,
    roundOffPaise,
    grandTotalPaise,
  };
}

export function generateOrderNumber(existingCount: number): string {
  const num = 1001 + existingCount;
  return `ORD-${num}`;
}

export function generateInvoiceNumber(existingPaidCount: number): string {
  const now = new Date();
  const yy = String(now.getFullYear()).slice(-2);
  const mm = String(now.getMonth() + 1).padStart(2, '0');
  const seq = String(1 + existingPaidCount).padStart(4, '0');
  return `INV-${yy}${mm}-${seq}`;
}
