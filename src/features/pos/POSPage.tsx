import { useEffect, useMemo, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import {
  CheckCircle2,
  ChefHat,
  CreditCard,
  Flame,
  LayoutGrid,
  List,
  MessageSquarePlus,
  Plus,
  Save,
  ShoppingBag,
  Trash2,
  Users,
  Utensils,
} from 'lucide-react';
import { toast } from 'sonner';
import type { FoodType, MenuItem, OrderType } from '@/types';
import { useDineDeskStore } from '@/stores/useDineDeskStore';
import { FoodImage } from '@/components/common/FoodImage';
import { VegIndicator } from '@/components/common/VegIndicator';
import { QuantitySelector } from '@/components/common/QuantitySelector';
import { SearchBar } from '@/components/common/SearchBar';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Dialog } from '@/components/ui/dialog';
import { Drawer } from '@/components/ui/drawer';
import { TABLE_STATUS_META } from '@/components/common/StatusBadge';
import { calculateOrderTotals } from '@/utils/calculations';
import { formatINR } from '@/utils/currency';
import { cn } from '@/utils/cn';

const QUICK_NOTES = ['Less spicy', 'No onion', 'Extra cheese', 'Without sugar'];

export function POSPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();

  const tables = useDineDeskStore((s) => s.tables);
  const categories = useDineDeskStore((s) => s.categories);
  const menuItems = useDineDeskStore((s) => s.menuItems);
  const orders = useDineDeskStore((s) => s.orders);
  const settings = useDineDeskStore((s) => s.settings);
  const draftCarts = useDineDeskStore((s) => s.draftCarts);
  const getCartKey = useDineDeskStore((s) => s.getCartKey);
  const addToCart = useDineDeskStore((s) => s.addToCart);
  const updateCartItemQty = useDineDeskStore((s) => s.updateCartItemQty);
  const updateCartItemNote = useDineDeskStore((s) => s.updateCartItemNote);
  const removeCartItem = useDineDeskStore((s) => s.removeCartItem);
  const setCartMeta = useDineDeskStore((s) => s.setCartMeta);
  const clearCart = useDineDeskStore((s) => s.clearCart);
  const placeOrder = useDineDeskStore((s) => s.placeOrder);
  const generateBillForOrder = useDineDeskStore((s) => s.generateBillForOrder);

  const [orderType, setOrderType] = useState<OrderType>(
    searchParams.get('type') === 'takeaway' ? 'takeaway' : 'dine_in'
  );
  const [selectedTableId, setSelectedTableId] = useState<string>(() => {
    const fromParam = searchParams.get('tableId');
    if (fromParam) return fromParam;
    const firstOccupied = tables.find((t) => t.status === 'occupied');
    return firstOccupied?.id || tables[0]?.id || '';
  });

  const [search, setSearch] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [dietFilter, setDietFilter] = useState<'all' | FoodType>('all');
  const [compactView, setCompactView] = useState(false);

  const [tablePickerOpen, setTablePickerOpen] = useState(false);
  const [mobileCartOpen, setMobileCartOpen] = useState(false);
  const [noteItemId, setNoteItemId] = useState<string | null>(null);
  const [noteDraft, setNoteDraft] = useState('');

  // Sync URL query param when navigated from Table screen
  useEffect(() => {
    const qTable = searchParams.get('tableId');
    const qType = searchParams.get('type');
    if (qType === 'takeaway') {
      setOrderType('takeaway');
    } else if (qTable) {
      setOrderType('dine_in');
      setSelectedTableId(qTable);
    }
  }, [searchParams]);

  const selectedTable = tables.find((t) => t.id === selectedTableId);
  const cartKey = getCartKey(orderType, selectedTableId);
  const cart = draftCarts[cartKey] ?? {
    items: [],
    discount: { type: 'none' as const, value: 0 },
  };

  // Existing active order linked to the selected table (if dine-in)
  const existingOrder = useMemo(() => {
    if (orderType !== 'dine_in' || !selectedTable?.activeOrderId) return undefined;
    return orders.find(
      (o) =>
        o.id === selectedTable.activeOrderId &&
        o.paymentStatus !== 'paid' &&
        o.kitchenStatus !== 'cancelled'
    );
  }, [orderType, selectedTable, orders]);

  // Combined totals preview (already-ordered items + newly added draft items)
  const combinedItems = useMemo(() => {
    return [...(existingOrder?.items ?? []), ...cart.items];
  }, [existingOrder, cart.items]);

  const activeDiscount =
    cart.discount.type !== 'none'
      ? cart.discount
      : existingOrder?.discount ?? { type: 'none' as const, value: 0 };

  const totals = useMemo(
    () =>
      calculateOrderTotals(
        combinedItems,
        activeDiscount,
        settings.cgstRate,
        settings.sgstRate
      ),
    [combinedItems, activeDiscount, settings.cgstRate, settings.sgstRate]
  );

  // Quick lookup for draft quantity of each menu item
  const draftQtyMap = useMemo(() => {
    const map: Record<string, { qty: number; itemId: string }> = {};
    cart.items.forEach((item) => {
      if (!item.submitted) {
        map[item.menuItemId] = {
          qty: (map[item.menuItemId]?.qty ?? 0) + item.quantity,
          itemId: item.id,
        };
      }
    });
    return map;
  }, [cart.items]);

  const filteredItems = useMemo(() => {
    return menuItems
      .filter((m) => !m.archived)
      .filter((m) => {
        if (selectedCategory === 'popular' && !m.popular) return false;
        if (
          selectedCategory !== 'all' &&
          selectedCategory !== 'popular' &&
          m.categoryId !== selectedCategory
        ) {
          return false;
        }
        if (dietFilter !== 'all' && m.type !== dietFilter) return false;
        if (search.trim()) {
          const q = search.trim().toLowerCase();
          return (
            m.name.toLowerCase().includes(q) ||
            m.description.toLowerCase().includes(q)
          );
        }
        return true;
      });
  }, [menuItems, selectedCategory, dietFilter, search]);

  const handleCardClick = (item: MenuItem) => {
    if (!item.available) {
      toast.error(`${item.name} is currently out of stock`);
      return;
    }
    addToCart(cartKey, item);
  };

  const handlePlaceOrder = () => {
    if (cart.items.length === 0) {
      toast.error('Add at least one new item to send a KOT');
      return;
    }
    const res = placeOrder({
      type: orderType,
      tableId: orderType === 'dine_in' ? selectedTableId : undefined,
      customerName: cart.customerName || selectedTable?.customerName,
      customerPhone: cart.customerPhone || selectedTable?.customerPhone,
      guestCount: cart.guestCount || selectedTable?.guestCount,
      existingOrderId: existingOrder?.id,
    });
    if (res.ok && res.data) {
      toast.success(
        `KOT #${res.data.kotNumber} sent to kitchen (${res.data.order.orderNumber})`
      );
      setMobileCartOpen(false);
    } else {
      toast.error(res.error);
    }
  };

  const handleGenerateBill = () => {
    // If there are pending unsent cart items, place them first so nothing is lost
    let orderId = existingOrder?.id;
    if (cart.items.length > 0) {
      const placed = placeOrder({
        type: orderType,
        tableId: orderType === 'dine_in' ? selectedTableId : undefined,
        customerName: cart.customerName || selectedTable?.customerName,
        customerPhone: cart.customerPhone || selectedTable?.customerPhone,
        guestCount: cart.guestCount || selectedTable?.guestCount,
        existingOrderId: existingOrder?.id,
      });
      if (!placed.ok || !placed.data) {
        toast.error(placed.error);
        return;
      }
      orderId = placed.data.order.id;
    }

    if (!orderId) {
      toast.error('No order items found to generate a bill');
      return;
    }

    const billed = generateBillForOrder(orderId);
    if (billed.ok) {
      toast.success('Bill generated — ready for payment');
      setMobileCartOpen(false);
      navigate(`/billing/${orderId}`);
    } else {
      toast.error(billed.error);
    }
  };

  const draftCount = cart.items.reduce((s, i) => s + i.quantity, 0);
  const totalCount = combinedItems.reduce((s, i) => s + i.quantity, 0);

  const CartPanel = (
    <div className="flex h-full flex-col bg-white">
      {/* Order Type + Table Header */}
      <div className="border-b border-[#E5E7EB] p-4 space-y-3">
        <div className="grid grid-cols-2 rounded-xl border border-[#E5E7EB] bg-[#F8F9FB] p-1">
          <button
            type="button"
            onClick={() => setOrderType('dine_in')}
            className={cn(
              'flex h-9 items-center justify-center gap-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer',
              orderType === 'dine_in'
                ? 'bg-white text-[#EA580C] shadow-sm'
                : 'text-[#64748B] hover:text-[#172033]'
            )}
          >
            <Utensils className="h-3.5 w-3.5" />
            Dine In
          </button>
          <button
            type="button"
            onClick={() => setOrderType('takeaway')}
            className={cn(
              'flex h-9 items-center justify-center gap-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer',
              orderType === 'takeaway'
                ? 'bg-white text-[#EA580C] shadow-sm'
                : 'text-[#64748B] hover:text-[#172033]'
            )}
          >
            <ShoppingBag className="h-3.5 w-3.5" />
            Takeaway
          </button>
        </div>

        {orderType === 'dine_in' ? (
          <button
            type="button"
            onClick={() => setTablePickerOpen(true)}
            className="flex w-full items-center justify-between rounded-xl border border-[#E5E7EB] bg-[#F8F9FB] px-3.5 py-2.5 text-left transition-colors hover:border-[#EA580C] cursor-pointer"
          >
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <span className="font-display text-sm font-bold text-[#172033]">
                  {selectedTable ? `${selectedTable.number} · ${selectedTable.area}` : 'Select Table'}
                </span>
                {existingOrder && (
                  <span className="rounded-md bg-orange-100 px-1.5 py-0.5 text-[10px] font-bold text-[#EA580C]">
                    {existingOrder.orderNumber}
                  </span>
                )}
              </div>
              <p className="mt-0.5 text-xs text-[#64748B] truncate">
                {selectedTable?.customerName || cart.customerName || 'Walk-in Guest'} ·{' '}
                {selectedTable?.guestCount || cart.guestCount || 2} guests
              </p>
            </div>
            <span className="text-xs font-semibold text-[#EA580C] shrink-0">Change</span>
          </button>
        ) : (
          <div className="grid grid-cols-2 gap-2">
            <Input
              className="h-9 text-xs"
              placeholder="Customer name"
              value={cart.customerName ?? ''}
              onChange={(e) => setCartMeta(cartKey, { customerName: e.target.value })}
            />
            <Input
              className="h-9 text-xs"
              placeholder="Mobile (optional)"
              maxLength={10}
              value={cart.customerPhone ?? ''}
              onChange={(e) => setCartMeta(cartKey, { customerPhone: e.target.value })}
            />
          </div>
        )}
      </div>

      {/* Scrollable Items List */}
      <div className="flex-1 overflow-y-auto px-4 py-3 space-y-4">
        {combinedItems.length === 0 ? (
          <div className="flex h-full min-h-[220px] flex-col items-center justify-center text-center px-4">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#F1F5F9] text-[#94A3B8]">
              <ShoppingBag className="h-6 w-6" />
            </div>
            <p className="mt-3 font-display text-sm font-bold text-[#172033]">
              Your cart is empty
            </p>
            <p className="mt-1 text-xs text-[#64748B]">
              Tap any dish from the menu on the left to add it to this order.
            </p>
          </div>
        ) : (
          <>
            {/* Previously Submitted Items (KOT Already Sent) */}
            {existingOrder && existingOrder.items.length > 0 && (
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wide text-[#64748B]">
                    <ChefHat className="h-3.5 w-3.5" />
                    Sent to Kitchen ({existingOrder.kots.length} KOT)
                  </span>
                  <span className="text-[11px] font-semibold text-green-700">Running</span>
                </div>
                <div className="divide-y divide-[#F1F5F9] rounded-xl border border-[#E5E7EB] bg-[#F8F9FB]/70 px-3">
                  {existingOrder.items.map((item) => (
                    <div key={item.id} className="flex items-center justify-between py-2 text-xs">
                      <div className="flex items-center gap-2 min-w-0 pr-2">
                        <VegIndicator type={item.type} className="h-3.5 w-3.5" />
                        <div className="min-w-0">
                          <p className="truncate font-medium text-[#475569]">
                            {item.quantity}× {item.name}
                          </p>
                          {item.note && (
                            <p className="text-[10px] text-[#94A3B8]">Note: {item.note}</p>
                          )}
                        </div>
                      </div>
                      <span className="shrink-0 font-semibold text-[#475569] tabular-nums">
                        {formatINR(item.unitPricePaise * item.quantity)}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Newly Added Unsent Items */}
            {cart.items.length > 0 && (
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wide text-[#EA580C]">
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    {existingOrder ? 'New Items (Next KOT)' : 'Current Order Items'}
                  </span>
                  <button
                    type="button"
                    onClick={() => clearCart(cartKey)}
                    className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#DC2626] hover:underline cursor-pointer"
                  >
                    <Trash2 className="h-3 w-3" />
                    Clear
                  </button>
                </div>

                <div className="space-y-2">
                  {cart.items.map((item) => (
                    <div
                      key={item.id}
                      className="rounded-xl border border-orange-200 bg-orange-50/30 p-2.5"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex items-start gap-2 min-w-0">
                          <VegIndicator type={item.type} className="mt-0.5 h-3.5 w-3.5" />
                          <div className="min-w-0">
                            <p className="truncate text-sm font-semibold text-[#172033]">
                              {item.name}
                            </p>
                            <p className="text-xs text-[#64748B] tabular-nums">
                              {formatINR(item.unitPricePaise)} each
                            </p>
                          </div>
                        </div>
                        <span className="shrink-0 text-sm font-bold text-[#172033] tabular-nums">
                          {formatINR(item.unitPricePaise * item.quantity)}
                        </span>
                      </div>

                      <div className="mt-2 flex items-center justify-between gap-2">
                        <button
                          type="button"
                          onClick={() => {
                            setNoteItemId(item.id);
                            setNoteDraft(item.note ?? '');
                          }}
                          className="inline-flex items-center gap-1 rounded-lg border border-[#E5E7EB] bg-white px-2 py-1 text-[11px] font-medium text-[#64748B] hover:text-[#172033] cursor-pointer max-w-[160px] truncate"
                        >
                          <MessageSquarePlus className="h-3 w-3 shrink-0" />
                          <span className="truncate">{item.note || 'Add note'}</span>
                        </button>
                        <div className="flex items-center gap-1.5">
                          <QuantitySelector
                            size="sm"
                            value={item.quantity}
                            showTrashOnOne
                            onChange={(delta) => updateCartItemQty(cartKey, item.id, delta)}
                          />
                          <button
                            type="button"
                            onClick={() => removeCartItem(cartKey, item.id)}
                            aria-label="Remove item"
                            className="flex h-8 w-8 items-center justify-center rounded-lg text-[#94A3B8] hover:bg-red-50 hover:text-[#DC2626] cursor-pointer"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </>
        )}
      </div>

      {/* Sticky Totals & Actions */}
      <div className="border-t border-[#E5E7EB] bg-[#F8F9FB] p-4 space-y-3">
        <div className="space-y-1.5 text-xs">
          <div className="flex justify-between text-[#64748B]">
            <span>Subtotal ({totalCount} items)</span>
            <span className="font-medium text-[#172033] tabular-nums">
              {formatINR(totals.subtotalPaise, true)}
            </span>
          </div>
          {totals.discountPaise > 0 && (
            <div className="flex justify-between text-green-700">
              <span>Discount</span>
              <span className="font-medium tabular-nums">
                -{formatINR(totals.discountPaise, true)}
              </span>
            </div>
          )}
          <div className="flex justify-between text-[#64748B]">
            <span>
              GST ({settings.cgstRate}% CGST + {settings.sgstRate}% SGST)
            </span>
            <span className="font-medium text-[#172033] tabular-nums">
              {formatINR(totals.cgstPaise + totals.sgstPaise, true)}
            </span>
          </div>
          <div className="flex items-center justify-between border-t border-[#E5E7EB] pt-2">
            <span className="font-display text-sm font-bold text-[#172033]">
              Grand Total
            </span>
            <span className="font-display text-xl font-extrabold text-[#172033] tabular-nums">
              {formatINR(totals.grandTotalPaise)}
            </span>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-2">
          <Button
            onClick={handlePlaceOrder}
            disabled={cart.items.length === 0}
            className="col-span-2 h-11 font-semibold"
          >
            <ChefHat className="h-4 w-4" />
            {existingOrder
              ? `Send KOT #${existingOrder.kots.length + 1} (${draftCount} New)`
              : `Place Order (${draftCount})`}
          </Button>
          <Button
            variant="outline"
            size="sm"
            className="h-10"
            onClick={() => toast.success('Draft saved automatically')}
            disabled={cart.items.length === 0}
          >
            <Save className="h-3.5 w-3.5" />
            Save Draft
          </Button>
          <Button
            variant="success"
            size="sm"
            className="h-10"
            onClick={handleGenerateBill}
            disabled={combinedItems.length === 0}
          >
            <CreditCard className="h-3.5 w-3.5" />
            Generate Bill
          </Button>
        </div>
      </div>
    </div>
  );

  return (
    <div className="flex h-[calc(100dvh-64px)] w-full overflow-hidden">
      {/* LEFT SIDE — 65% Menu Catalogue */}
      <div className="flex min-w-0 flex-1 flex-col lg:w-[65%] overflow-hidden">
        {/* Search & Filters Header */}
        <div className="border-b border-[#E5E7EB] bg-white px-4 py-3 space-y-3">
          <div className="flex items-center gap-2">
            <SearchBar
              value={search}
              onChange={setSearch}
              placeholder="Search paneer, biryani, dosa, naan..."
              className="flex-1"
            />
            <div className="hidden sm:flex items-center rounded-xl border border-[#E5E7EB] bg-[#F8F9FB] p-0.5 shrink-0">
              <button
                type="button"
                onClick={() => setCompactView(false)}
                aria-label="Grid view"
                className={cn(
                  'flex h-9 w-9 items-center justify-center rounded-lg cursor-pointer',
                  !compactView ? 'bg-white text-[#172033] shadow-sm' : 'text-[#64748B]'
                )}
              >
                <LayoutGrid className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => setCompactView(true)}
                aria-label="Compact list view"
                className={cn(
                  'flex h-9 w-9 items-center justify-center rounded-lg cursor-pointer',
                  compactView ? 'bg-white text-[#172033] shadow-sm' : 'text-[#64748B]'
                )}
              >
                <List className="h-4 w-4" />
              </button>
            </div>
          </div>

          <div className="flex items-center gap-2 overflow-x-auto pb-0.5 no-scrollbar">
            {/* Diet Filter Pills */}
            {(
              [
                { value: 'all', label: 'All' },
                { value: 'veg', label: 'Veg' },
                { value: 'non-veg', label: 'Non-Veg' },
              ] as const
            ).map((d) => (
              <button
                key={d.value}
                type="button"
                onClick={() => setDietFilter(d.value)}
                className={cn(
                  'inline-flex h-8 shrink-0 items-center gap-1.5 rounded-lg border px-2.5 text-xs font-semibold cursor-pointer',
                  dietFilter === d.value
                    ? d.value === 'veg'
                      ? 'border-green-600 bg-green-50 text-green-700'
                      : d.value === 'non-veg'
                      ? 'border-red-600 bg-red-50 text-red-700'
                      : 'border-[#172033] bg-[#172033] text-white'
                    : 'border-[#E5E7EB] bg-white text-[#64748B] hover:text-[#172033]'
                )}
              >
                {d.value !== 'all' && <VegIndicator type={d.value} className="h-3.5 w-3.5" />}
                {d.label}
              </button>
            ))}

            <span className="h-5 w-px bg-[#E5E7EB] shrink-0" />

            {/* Categories */}
            <button
              type="button"
              onClick={() => setSelectedCategory('all')}
              className={cn(
                'h-8 shrink-0 rounded-lg px-3 text-xs font-semibold cursor-pointer transition-colors',
                selectedCategory === 'all'
                  ? 'bg-[#EA580C] text-white'
                  : 'bg-[#F1F5F9] text-[#475569] hover:bg-[#E2E8F0]'
              )}
            >
              All Items
            </button>
            <button
              type="button"
              onClick={() => setSelectedCategory('popular')}
              className={cn(
                'inline-flex h-8 shrink-0 items-center gap-1 rounded-lg px-3 text-xs font-semibold cursor-pointer transition-colors',
                selectedCategory === 'popular'
                  ? 'bg-[#EA580C] text-white'
                  : 'bg-[#F1F5F9] text-[#475569] hover:bg-[#E2E8F0]'
              )}
            >
              <Flame className="h-3.5 w-3.5" />
              Popular
            </button>
            {categories.map((cat) => (
              <button
                key={cat.id}
                type="button"
                onClick={() => setSelectedCategory(cat.id)}
                className={cn(
                  'h-8 shrink-0 rounded-lg px-3 text-xs font-semibold cursor-pointer transition-colors whitespace-nowrap',
                  selectedCategory === cat.id
                    ? 'bg-[#EA580C] text-white'
                    : 'bg-[#F1F5F9] text-[#475569] hover:bg-[#E2E8F0]'
                )}
              >
                {cat.name}
              </button>
            ))}
          </div>
        </div>

        {/* Food Items Grid / Compact View */}
        <div className="flex-1 overflow-y-auto p-4 pb-24 lg:pb-4">
          {filteredItems.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-[#E5E7EB] bg-white p-12 text-center">
              <p className="font-display text-base font-semibold text-[#172033]">
                No dishes found
              </p>
              <p className="mt-1 text-sm text-[#64748B]">
                Try clearing your search or choosing another category.
              </p>
            </div>
          ) : compactView ? (
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 xl:grid-cols-3">
              {filteredItems.map((item) => {
                const draft = draftQtyMap[item.id];
                return (
                  <div
                    key={item.id}
                    onClick={() => handleCardClick(item)}
                    className={cn(
                      'flex items-center justify-between gap-3 rounded-xl border bg-white p-3 transition-all',
                      item.available
                        ? 'cursor-pointer border-[#E5E7EB] hover:border-[#EA580C] hover:shadow-sm'
                        : 'cursor-not-allowed border-[#E5E7EB] opacity-55 bg-slate-50',
                      draft && 'border-orange-300 bg-orange-50/30'
                    )}
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <VegIndicator type={item.type} />
                      <div className="min-w-0">
                        <p className="truncate text-sm font-semibold text-[#172033]">
                          {item.name}
                        </p>
                        <p className="text-xs font-bold text-[#EA580C] tabular-nums">
                          {formatINR(item.pricePaise)}
                          {!item.available && (
                            <span className="ml-2 text-[#DC2626] font-medium">Out of stock</span>
                          )}
                        </p>
                      </div>
                    </div>
                    {draft ? (
                      <QuantitySelector
                        size="sm"
                        value={draft.qty}
                        onChange={(delta) => updateCartItemQty(cartKey, draft.itemId, delta)}
                      />
                    ) : (
                      <Button
                        size="iconSm"
                        variant="softOrange"
                        disabled={!item.available}
                        onClick={(e) => {
                          e.stopPropagation();
                          handleCardClick(item);
                        }}
                      >
                        <Plus className="h-4 w-4" />
                      </Button>
                    )}
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="grid grid-cols-2 gap-2.5 sm:gap-3 sm:grid-cols-3 xl:grid-cols-4">
              {filteredItems.map((item) => {
                const draft = draftQtyMap[item.id];
                return (
                  <div
                    key={item.id}
                    onClick={() => handleCardClick(item)}
                    className={cn(
                      'group flex flex-col overflow-hidden rounded-2xl border bg-white transition-all',
                      item.available
                        ? 'cursor-pointer border-[#E5E7EB] hover:border-orange-300 hover:shadow-md'
                        : 'cursor-not-allowed border-[#E5E7EB] opacity-60',
                      draft && 'border-[#EA580C] ring-1 ring-[#EA580C]/20'
                    )}
                  >
                    <div className="relative aspect-[4/3] w-full overflow-hidden bg-slate-100">
                      <FoodImage
                        src={item.image}
                        alt={item.name}
                        type={item.type}
                        className="h-full w-full transition-transform duration-200 group-hover:scale-105"
                      />
                      <div className="absolute left-2 top-2">
                        <VegIndicator type={item.type} className="shadow-sm" />
                      </div>
                      {!item.available && (
                        <div className="absolute inset-0 flex items-center justify-center bg-slate-900/50">
                          <span className="rounded-full bg-white px-2.5 py-1 text-[11px] font-bold text-[#DC2626]">
                            Out of Stock
                          </span>
                        </div>
                      )}
                      {item.popular && item.available && (
                        <span className="absolute right-2 top-2 rounded-full bg-[#EA580C] px-2 py-0.5 text-[10px] font-bold text-white shadow-sm">
                          Popular
                        </span>
                      )}
                    </div>

                    <div className="flex flex-1 flex-col justify-between p-3">
                      <h3 className="line-clamp-2 text-sm font-semibold text-[#172033] leading-snug">
                        {item.name}
                      </h3>
                      <div className="mt-2.5 flex items-center justify-between gap-2">
                        <span className="font-display text-sm font-bold text-[#172033] tabular-nums">
                          {formatINR(item.pricePaise)}
                        </span>
                        {draft ? (
                          <QuantitySelector
                            size="sm"
                            value={draft.qty}
                            onChange={(delta) => updateCartItemQty(cartKey, draft.itemId, delta)}
                          />
                        ) : (
                          <button
                            type="button"
                            disabled={!item.available}
                            onClick={(e) => {
                              e.stopPropagation();
                              handleCardClick(item);
                            }}
                            className="inline-flex h-8 items-center gap-1 rounded-lg border border-orange-200 bg-orange-50 px-2.5 text-xs font-bold text-[#EA580C] hover:bg-[#EA580C] hover:text-white transition-colors disabled:opacity-40 cursor-pointer"
                          >
                            <Plus className="h-3.5 w-3.5" />
                            Add
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* RIGHT SIDE — 35% Desktop Order Cart */}
      <aside className="hidden lg:block w-[360px] xl:w-[390px] shrink-0 border-l border-[#E5E7EB] bg-white">
        {CartPanel}
      </aside>

      {/* Mobile Sticky View Cart Bar */}
      <div className="fixed bottom-3 left-3 right-3 z-30 lg:hidden">
        <button
          type="button"
          onClick={() => setMobileCartOpen(true)}
          className="flex h-14 w-full items-center justify-between rounded-2xl bg-[#EA580C] px-4 text-white shadow-xl cursor-pointer"
        >
          <div className="flex items-center gap-2.5">
            <span className="flex h-8 min-w-[32px] items-center justify-center rounded-xl bg-white/20 px-2 text-xs font-bold tabular-nums">
              {totalCount}
            </span>
            <span className="text-sm font-semibold">
              {orderType === 'takeaway'
                ? 'Takeaway Cart'
                : `Table ${selectedTable?.number || ''} Cart`}
            </span>
          </div>
          <span className="font-display text-base font-extrabold tabular-nums">
            {formatINR(totals.grandTotalPaise)} →
          </span>
        </button>
      </div>

      {/* Mobile Cart Drawer */}
      <Drawer
        open={mobileCartOpen}
        onClose={() => setMobileCartOpen(false)}
        title={orderType === 'takeaway' ? 'Takeaway Order' : `Table ${selectedTable?.number || ''}`}
        subtitle="Review items & send KOT"
        widthClass="max-w-full sm:max-w-md"
      >
        <div className="-mx-5 -my-4 h-[calc(100dvh-76px)]">{CartPanel}</div>
      </Drawer>

      {/* Visual Table Picker Dialog */}
      <Dialog
        open={tablePickerOpen}
        onClose={() => setTablePickerOpen(false)}
        title="Select Dine-In Table"
        description="Pick an available table for a new order or an occupied table to add items."
        maxWidthClass="max-w-2xl"
      >
        <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
          {tables.map((t) => {
            const meta = TABLE_STATUS_META[t.status];
            const isSelected = t.id === selectedTableId;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => {
                  setSelectedTableId(t.id);
                  setTablePickerOpen(false);
                }}
                className={cn(
                  'rounded-xl border-2 p-3 text-left transition-all cursor-pointer',
                  meta.cardBg,
                  meta.cardBorder,
                  isSelected && 'ring-2 ring-[#EA580C]'
                )}
              >
                <div className="flex items-center justify-between">
                  <span className="font-display text-sm font-extrabold text-[#172033]">
                    {t.number}
                  </span>
                  <span className="inline-flex items-center gap-0.5 text-[11px] font-semibold text-[#475569]">
                    <Users className="h-3 w-3" />
                    {t.capacity}
                  </span>
                </div>
                <p className="mt-1 text-[11px] text-[#64748B] truncate">{t.area}</p>
                <p className={cn('mt-1 text-[11px] font-bold', meta.accentText)}>
                  {meta.label}
                </p>
              </button>
            );
          })}
        </div>
      </Dialog>

      {/* Special Instructions Note Dialog */}
      <Dialog
        open={Boolean(noteItemId)}
        onClose={() => setNoteItemId(null)}
        title="Special Instructions"
        description="Add kitchen notes for this dish."
        maxWidthClass="max-w-sm"
      >
        <div className="space-y-3">
          <div className="flex flex-wrap gap-2">
            {QUICK_NOTES.map((n) => (
              <button
                key={n}
                type="button"
                onClick={() =>
                  setNoteDraft((prev) =>
                    prev ? (prev.includes(n) ? prev : `${prev}, ${n}`) : n
                  )
                }
                className="rounded-lg border border-[#E5E7EB] bg-[#F8F9FB] px-2.5 py-1.5 text-xs font-medium text-[#172033] hover:border-[#EA580C] hover:bg-orange-50 cursor-pointer"
              >
                + {n}
              </button>
            ))}
          </div>
          <Input
            value={noteDraft}
            onChange={(e) => setNoteDraft(e.target.value)}
            placeholder="e.g. No garlic, serve hot..."
            autoFocus
          />
          <div className="flex justify-end gap-2 pt-2">
            <Button variant="outline" size="sm" onClick={() => setNoteItemId(null)}>
              Cancel
            </Button>
            <Button
              size="sm"
              onClick={() => {
                if (noteItemId) {
                  updateCartItemNote(cartKey, noteItemId, noteDraft.trim());
                }
                setNoteItemId(null);
              }}
            >
              Save Note
            </Button>
          </div>
        </div>
      </Dialog>
    </div>
  );
}
