import { create } from 'zustand';
import type {
  DiningArea,
  DiscountConfig,
  DraftCart,
  KitchenStatus,
  MenuCategory,
  MenuItem,
  NotificationItem,
  Order,
  OrderItem,
  OrderType,
  PaymentMethod,
  PaymentRecord,
  Reservation,
  ReservationStatus,
  RestaurantSettings,
  RestaurantTable,
  SplitPaymentPart,
  TableStatus,
} from '@/types';
import { buildInitialSeedData } from '@/data/seed';
import { mockStorageService } from '@/services/storageService';
import {
  calculateOrderTotals,
  generateInvoiceNumber,
  generateOrderNumber,
} from '@/utils/calculations';
import {
  getTodayISO,
  hasReservationConflict,
  isSlotInPast,
} from '@/utils/availability';

interface PersistedState {
  tables: RestaurantTable[];
  categories: MenuCategory[];
  menuItems: MenuItem[];
  reservations: Reservation[];
  orders: Order[];
  notifications: NotificationItem[];
  settings: RestaurantSettings;
  draftCarts: Record<string, DraftCart>; // keyed by tableId or 'takeaway'
}

interface ActionResult<T = unknown> {
  ok: boolean;
  error?: string;
  data?: T;
}

interface DineDeskStore extends PersistedState {
  // Cart / POS draft helpers
  getCartKey: (orderType: OrderType, tableId?: string) => string;
  addToCart: (cartKey: string, menuItem: MenuItem) => void;
  updateCartItemQty: (cartKey: string, itemId: string, delta: number) => void;
  updateCartItemNote: (cartKey: string, itemId: string, note: string) => void;
  removeCartItem: (cartKey: string, itemId: string) => void;
  setCartMeta: (cartKey: string, meta: Partial<Pick<DraftCart, 'customerName' | 'customerPhone' | 'guestCount' | 'discount'>>) => void;
  clearCart: (cartKey: string) => void;

  // Orders & KOT
  placeOrder: (params: {
    type: OrderType;
    tableId?: string;
    customerName?: string;
    customerPhone?: string;
    guestCount?: number;
    existingOrderId?: string;
  }) => ActionResult<{ order: Order; kotNumber: number }>;
  updateOrderDiscount: (orderId: string, discount: DiscountConfig) => void;
  updateOrderKitchenStatus: (orderId: string, status: KitchenStatus) => void;
  generateBillForOrder: (orderId: string) => ActionResult<Order>;
  cancelOrder: (orderId: string) => void;

  // Billing & Payment
  receivePayment: (params: {
    orderId: string;
    method: PaymentMethod;
    receivedPaise?: number;
    splits?: SplitPaymentPart[];
    reference?: string;
  }) => ActionResult<{ order: Order; payment: PaymentRecord }>;

  // Tables
  startWalkInSession: (params: {
    tableId: string;
    guestCount: number;
    customerName?: string;
    customerPhone?: string;
  }) => ActionResult<RestaurantTable>;
  setTableStatus: (tableId: string, status: TableStatus) => void;
  transferTable: (fromTableId: string, toTableId: string) => ActionResult<{ from: RestaurantTable; to: RestaurantTable }>;
  addTable: (table: Omit<RestaurantTable, 'id' | 'status' | 'position'>) => RestaurantTable;
  updateTable: (tableId: string, patch: Partial<Pick<RestaurantTable, 'number' | 'name' | 'area' | 'capacity' | 'shape'>>) => void;
  deleteTable: (tableId: string) => ActionResult;

  // Reservations
  createReservation: (input: Omit<Reservation, 'id' | 'createdAt' | 'status' | 'tableNumber'>) => ActionResult<Reservation>;
  updateReservation: (id: string, patch: Partial<Omit<Reservation, 'id' | 'createdAt'>>) => ActionResult<Reservation>;
  setReservationStatus: (id: string, status: ReservationStatus) => ActionResult<Reservation>;
  checkInReservation: (id: string) => ActionResult<{ reservation: Reservation; table: RestaurantTable }>;

  // Menu Management
  addMenuItem: (item: Omit<MenuItem, 'id'>) => MenuItem;
  updateMenuItem: (id: string, patch: Partial<Omit<MenuItem, 'id'>>) => void;
  deleteMenuItem: (id: string) => void;
  toggleMenuItemAvailability: (id: string) => void;
  addCategory: (name: string) => MenuCategory;
  updateCategory: (id: string, name: string) => void;

  // Settings & Notifications
  updateSettings: (patch: Partial<RestaurantSettings>) => void;
  markNotificationRead: (id: string) => void;
  markAllNotificationsRead: () => void;
  pushNotification: (item: Omit<NotificationItem, 'id' | 'time' | 'read'>) => void;
  resetDemoData: () => void;
}

function getInitialPersisted(): PersistedState {
  const saved = mockStorageService.load<PersistedState>();
  if (saved && Array.isArray(saved.tables) && saved.tables.length > 0 && Array.isArray(saved.menuItems)) {
    return {
      ...saved,
      draftCarts: saved.draftCarts ?? {},
    };
  }
  const seed = buildInitialSeedData();
  const initial: PersistedState = {
    ...seed,
    draftCarts: {},
  };
  mockStorageService.save(initial);
  return initial;
}

function persistState(state: PersistedState) {
  mockStorageService.save({
    tables: state.tables,
    categories: state.categories,
    menuItems: state.menuItems,
    reservations: state.reservations,
    orders: state.orders,
    notifications: state.notifications,
    settings: state.settings,
    draftCarts: state.draftCarts,
  });
}

function emptyCart(): DraftCart {
  return {
    items: [],
    discount: { type: 'none', value: 0 },
  };
}

export const useDineDeskStore = create<DineDeskStore>((set, get) => {
  const initial = getInitialPersisted();

  const updateAndPersist = (updater: (state: DineDeskStore) => Partial<PersistedState>) => {
    set((state) => {
      const patch = updater(state);
      const next = { ...state, ...patch };
      persistState(next);
      return patch;
    });
  };

  return {
    ...initial,

    getCartKey: (orderType, tableId) => (orderType === 'takeaway' ? 'takeaway' : tableId || 'walkin'),

    addToCart: (cartKey, menuItem) => {
      if (!menuItem.available) return;
      updateAndPersist((state) => {
        const current = state.draftCarts[cartKey] ?? emptyCart();
        const existingIdx = current.items.findIndex((i) => i.menuItemId === menuItem.id && !i.submitted);
        let nextItems: OrderItem[];
        if (existingIdx >= 0) {
          nextItems = current.items.map((item, idx) =>
            idx === existingIdx ? { ...item, quantity: item.quantity + 1 } : item
          );
        } else {
          nextItems = [
            ...current.items,
            {
              id: `draft-${menuItem.id}-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
              menuItemId: menuItem.id,
              name: menuItem.name,
              type: menuItem.type,
              unitPricePaise: menuItem.pricePaise,
              quantity: 1,
              submitted: false,
            },
          ];
        }
        return {
          draftCarts: {
            ...state.draftCarts,
            [cartKey]: { ...current, items: nextItems },
          },
        };
      });
    },

    updateCartItemQty: (cartKey, itemId, delta) => {
      updateAndPersist((state) => {
        const current = state.draftCarts[cartKey];
        if (!current) return {};
        const nextItems = current.items
          .map((item) =>
            item.id === itemId ? { ...item, quantity: item.quantity + delta } : item
          )
          .filter((item) => item.quantity > 0);
        return {
          draftCarts: {
            ...state.draftCarts,
            [cartKey]: { ...current, items: nextItems },
          },
        };
      });
    },

    updateCartItemNote: (cartKey, itemId, note) => {
      updateAndPersist((state) => {
        const current = state.draftCarts[cartKey];
        if (!current) return {};
        return {
          draftCarts: {
            ...state.draftCarts,
            [cartKey]: {
              ...current,
              items: current.items.map((item) =>
                item.id === itemId ? { ...item, note } : item
              ),
            },
          },
        };
      });
    },

    removeCartItem: (cartKey, itemId) => {
      updateAndPersist((state) => {
        const current = state.draftCarts[cartKey];
        if (!current) return {};
        return {
          draftCarts: {
            ...state.draftCarts,
            [cartKey]: {
              ...current,
              items: current.items.filter((i) => i.id !== itemId),
            },
          },
        };
      });
    },

    setCartMeta: (cartKey, meta) => {
      updateAndPersist((state) => {
        const current = state.draftCarts[cartKey] ?? emptyCart();
        return {
          draftCarts: {
            ...state.draftCarts,
            [cartKey]: { ...current, ...meta },
          },
        };
      });
    },

    clearCart: (cartKey) => {
      updateAndPersist((state) => ({
        draftCarts: {
          ...state.draftCarts,
          [cartKey]: emptyCart(),
        },
      }));
    },

    placeOrder: ({ type, tableId, customerName, customerPhone, guestCount, existingOrderId }) => {
      const state = get();
      const cartKey = state.getCartKey(type, tableId);
      const cart = state.draftCarts[cartKey];

      if (!cart || cart.items.length === 0) {
        return { ok: false, error: 'Please add at least one food item before placing an order.' };
      }

      const now = new Date().toISOString();

      // Reopen existing active order and append only newly added items as a new KOT
      const table = tableId ? state.tables.find((t) => t.id === tableId) : undefined;
      const targetOrderId = existingOrderId || table?.activeOrderId;
      const existingOrder = targetOrderId ? state.orders.find((o) => o.id === targetOrderId && o.paymentStatus !== 'paid' && o.kitchenStatus !== 'cancelled') : undefined;

      if (existingOrder) {
        const nextKotNumber = (existingOrder.kots.length > 0 ? Math.max(...existingOrder.kots.map((k) => k.kotNumber)) : 0) + 1;
        const newSubmittedItems: OrderItem[] = cart.items.map((item) => ({
          ...item,
          kotNumber: nextKotNumber,
          submitted: true,
        }));
        const mergedItems = [...existingOrder.items, ...newSubmittedItems];
        const nextDiscount = cart.discount.type !== 'none' ? cart.discount : existingOrder.discount;
        const totals = calculateOrderTotals(mergedItems, nextDiscount, state.settings.cgstRate, state.settings.sgstRate);

        const updatedOrder: Order = {
          ...existingOrder,
          items: mergedItems,
          kots: [
            ...existingOrder.kots,
            {
              kotNumber: nextKotNumber,
              createdAt: now,
              items: newSubmittedItems.map((i) => ({
                menuItemId: i.menuItemId,
                name: i.name,
                quantity: i.quantity,
                note: i.note,
              })),
            },
          ],
          kitchenStatus: 'preparing',
          discount: nextDiscount,
          totals,
          updatedAt: now,
        };

        // Keep existing invoice snapshot synced if bill was pending & not yet paid
        if (updatedOrder.paymentStatus === 'bill_pending' && updatedOrder.invoiceSnapshot) {
          updatedOrder.invoiceSnapshot = {
            ...updatedOrder.invoiceSnapshot,
            items: mergedItems,
            discount: nextDiscount,
            totals,
          };
        }

        const notif: NotificationItem = {
          id: `notif-${Date.now()}`,
          title: `KOT #${nextKotNumber} Sent (${existingOrder.tableNumber || 'Takeaway'})`,
          message: `Added ${newSubmittedItems.reduce((s, i) => s + i.quantity, 0)} new item(s) to ${existingOrder.orderNumber}.`,
          time: now,
          read: false,
          type: 'order',
          link: '/orders',
        };

        updateAndPersist((s) => ({
          orders: s.orders.map((o) => (o.id === updatedOrder.id ? updatedOrder : o)),
          draftCarts: { ...s.draftCarts, [cartKey]: emptyCart() },
          notifications: [notif, ...s.notifications].slice(0, 30),
        }));

        return { ok: true, data: { order: updatedOrder, kotNumber: nextKotNumber } };
      }

      // Create brand new order
      if (type === 'dine_in' && !table) {
        return { ok: false, error: 'Please select a table for Dine In orders.' };
      }

      const orderNumber = generateOrderNumber(state.orders.length);
      const kotNumber = 1;
      const submittedItems: OrderItem[] = cart.items.map((item) => ({
        ...item,
        kotNumber,
        submitted: true,
      }));
      const totals = calculateOrderTotals(submittedItems, cart.discount, state.settings.cgstRate, state.settings.sgstRate);

      const newOrder: Order = {
        id: `ord-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        orderNumber,
        type,
        tableId: table?.id,
        tableNumber: table?.number,
        reservationId: table?.activeReservationId,
        customerName: customerName || cart.customerName || table?.customerName || (type === 'takeaway' ? 'Takeaway Guest' : 'Walk-in Guest'),
        customerPhone: customerPhone || cart.customerPhone || table?.customerPhone,
        guestCount: type === 'dine_in' ? guestCount || cart.guestCount || table?.guestCount || 2 : undefined,
        items: submittedItems,
        kots: [
          {
            kotNumber,
            createdAt: now,
            items: submittedItems.map((i) => ({
              menuItemId: i.menuItemId,
              name: i.name,
              quantity: i.quantity,
              note: i.note,
            })),
          },
        ],
        kitchenStatus: 'placed',
        paymentStatus: 'unpaid',
        discount: cart.discount,
        totals,
        createdAt: now,
        updatedAt: now,
        waiterName: state.settings.staffName,
      };

      const notif: NotificationItem = {
        id: `notif-${Date.now()}`,
        title: `New Order ${orderNumber}`,
        message: `${type === 'takeaway' ? 'Takeaway' : `Table ${table?.number}`} — ${submittedItems.reduce((s, i) => s + i.quantity, 0)} item(s) sent to kitchen (KOT #1).`,
        time: now,
        read: false,
        type: 'order',
        link: '/orders',
      };

      updateAndPersist((s) => ({
        orders: [newOrder, ...s.orders],
        tables: table
          ? s.tables.map((t) =>
              t.id === table.id
                ? {
                    ...t,
                    status: 'occupied',
                    activeOrderId: newOrder.id,
                    occupiedSince: t.occupiedSince || now,
                    guestCount: newOrder.guestCount,
                    customerName: newOrder.customerName,
                    customerPhone: newOrder.customerPhone,
                  }
                : t
            )
          : s.tables,
        draftCarts: { ...s.draftCarts, [cartKey]: emptyCart() },
        notifications: [notif, ...s.notifications].slice(0, 30),
      }));

      return { ok: true, data: { order: newOrder, kotNumber } };
    },

    updateOrderDiscount: (orderId, discount) => {
      updateAndPersist((state) => ({
        orders: state.orders.map((order) => {
          if (order.id !== orderId || order.paymentStatus === 'paid') return order;
          const totals = calculateOrderTotals(order.items, discount, state.settings.cgstRate, state.settings.sgstRate);
          return {
            ...order,
            discount,
            totals,
            updatedAt: new Date().toISOString(),
            invoiceSnapshot: order.invoiceSnapshot
              ? { ...order.invoiceSnapshot, discount, totals }
              : undefined,
          };
        }),
      }));
    },

    updateOrderKitchenStatus: (orderId, status) => {
      updateAndPersist((state) => ({
        orders: state.orders.map((o) =>
          o.id === orderId ? { ...o, kitchenStatus: status, updatedAt: new Date().toISOString() } : o
        ),
      }));
    },

    generateBillForOrder: (orderId) => {
      const state = get();
      const order = state.orders.find((o) => o.id === orderId);
      if (!order) return { ok: false, error: 'Order not found.' };

      const now = new Date().toISOString();
      const paidCount = state.orders.filter((o) => o.paymentStatus === 'paid' || o.invoiceNumber).length;
      const invoiceNumber = order.invoiceNumber || generateInvoiceNumber(paidCount);
      const totals = calculateOrderTotals(order.items, order.discount, state.settings.cgstRate, state.settings.sgstRate);

      const snapshot = {
        invoiceNumber,
        generatedAt: now,
        restaurantName: state.settings.name,
        restaurantAddress: `${state.settings.address}, ${state.settings.cityState}`,
        restaurantPhone: state.settings.phone,
        gstNumber: state.settings.gstNumber,
        fssaiNumber: state.settings.fssaiNumber,
        cashierName: state.settings.staffName,
        cgstRate: state.settings.cgstRate,
        sgstRate: state.settings.sgstRate,
        items: order.items,
        discount: order.discount,
        totals,
        receiptFooter: state.settings.receiptFooter,
      };

      const updated: Order = {
        ...order,
        invoiceNumber,
        paymentStatus: order.paymentStatus === 'paid' ? 'paid' : 'bill_pending',
        totals,
        invoiceSnapshot: order.paymentStatus === 'paid' ? order.invoiceSnapshot || snapshot : snapshot,
        updatedAt: now,
      };

      updateAndPersist((s) => ({
        orders: s.orders.map((o) => (o.id === orderId ? updated : o)),
        tables:
          order.tableId && order.paymentStatus !== 'paid'
            ? s.tables.map((t) => (t.id === order.tableId ? { ...t, status: 'bill_pending' } : t))
            : s.tables,
      }));

      return { ok: true, data: updated };
    },

    cancelOrder: (orderId) => {
      const state = get();
      const order = state.orders.find((o) => o.id === orderId);
      if (!order || order.paymentStatus === 'paid') return;

      const now = new Date().toISOString();
      updateAndPersist((s) => ({
        orders: s.orders.map((o) =>
          o.id === orderId ? { ...o, kitchenStatus: 'cancelled', paymentStatus: 'unpaid', updatedAt: now } : o
        ),
        tables: order.tableId
          ? s.tables.map((t) =>
              t.id === order.tableId && t.activeOrderId === orderId
                ? {
                    ...t,
                    status: 'available',
                    activeOrderId: undefined,
                    guestCount: undefined,
                    occupiedSince: undefined,
                    customerName: undefined,
                    customerPhone: undefined,
                  }
                : t
            )
          : s.tables,
      }));
    },

    receivePayment: ({ orderId, method, receivedPaise, splits, reference }) => {
      const state = get();
      const order = state.orders.find((o) => o.id === orderId);
      if (!order) return { ok: false, error: 'Order not found.' };
      if (order.paymentStatus === 'paid') {
        return { ok: false, error: 'Payment has already been completed for this order.' };
      }

      const totals = calculateOrderTotals(order.items, order.discount, state.settings.cgstRate, state.settings.sgstRate);

      if (method === 'cash') {
        const cashReceived = receivedPaise ?? 0;
        if (cashReceived < totals.grandTotalPaise) {
          return { ok: false, error: 'Received cash amount is less than the grand total.' };
        }
      }

      if (method === 'split') {
        const splitTotal = (splits ?? []).reduce((sum, part) => sum + part.amountPaise, 0);
        if (splitTotal !== totals.grandTotalPaise) {
          return { ok: false, error: 'Split payment amounts must equal the grand total exactly.' };
        }
      }

      const now = new Date().toISOString();
      const paidCount = state.orders.filter((o) => o.paymentStatus === 'paid').length;
      const invoiceNumber = order.invoiceNumber || generateInvoiceNumber(paidCount);

      const payment: PaymentRecord = {
        id: `pay-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        orderId,
        invoiceNumber,
        method,
        totalPaise: totals.grandTotalPaise,
        receivedPaise: method === 'cash' ? receivedPaise : totals.grandTotalPaise,
        changePaise: method === 'cash' ? Math.max(0, (receivedPaise ?? 0) - totals.grandTotalPaise) : 0,
        splits: method === 'split' ? splits : undefined,
        paidAt: now,
        reference,
      };

      const invoiceSnapshot = {
        invoiceNumber,
        generatedAt: now,
        restaurantName: state.settings.name,
        restaurantAddress: `${state.settings.address}, ${state.settings.cityState}`,
        restaurantPhone: state.settings.phone,
        gstNumber: state.settings.gstNumber,
        fssaiNumber: state.settings.fssaiNumber,
        cashierName: state.settings.staffName,
        cgstRate: state.settings.cgstRate,
        sgstRate: state.settings.sgstRate,
        items: order.items,
        discount: order.discount,
        totals,
        receiptFooter: state.settings.receiptFooter,
      };

      const updatedOrder: Order = {
        ...order,
        invoiceNumber,
        kitchenStatus: order.kitchenStatus === 'cancelled' ? 'cancelled' : 'served',
        paymentStatus: 'paid',
        totals,
        payment,
        invoiceSnapshot,
        updatedAt: now,
      };

      const notif: NotificationItem = {
        id: `notif-${Date.now()}`,
        title: `Payment Received (${invoiceNumber})`,
        message: `${order.tableNumber ? `Table ${order.tableNumber}` : 'Takeaway'} paid via ${method.toUpperCase()}.`,
        time: now,
        read: false,
        type: 'payment',
        link: '/orders',
      };

      updateAndPersist((s) => ({
        orders: s.orders.map((o) => (o.id === orderId ? updatedOrder : o)),
        tables: order.tableId
          ? s.tables.map((t) =>
              t.id === order.tableId
                ? {
                    ...t,
                    status: 'cleaning',
                    activeOrderId: undefined,
                    activeReservationId: undefined,
                    guestCount: undefined,
                    occupiedSince: undefined,
                    customerName: undefined,
                    customerPhone: undefined,
                  }
                : t
            )
          : s.tables,
        reservations: order.reservationId
          ? s.reservations.map((r) =>
              r.id === order.reservationId ? { ...r, status: 'completed', linkedOrderId: orderId } : r
            )
          : s.reservations,
        notifications: [notif, ...s.notifications].slice(0, 30),
      }));

      return { ok: true, data: { order: updatedOrder, payment } };
    },

    startWalkInSession: ({ tableId, guestCount, customerName, customerPhone }) => {
      const state = get();
      const table = state.tables.find((t) => t.id === tableId);
      if (!table) return { ok: false, error: 'Table not found.' };
      if (table.status !== 'available') {
        return { ok: false, error: 'This table is not currently available.' };
      }
      const updated: RestaurantTable = {
        ...table,
        status: 'occupied',
        guestCount,
        customerName: customerName?.trim() || 'Walk-in Guest',
        customerPhone: customerPhone?.trim() || undefined,
        occupiedSince: new Date().toISOString(),
      };
      updateAndPersist((s) => ({
        tables: s.tables.map((t) => (t.id === tableId ? updated : t)),
      }));
      return { ok: true, data: updated };
    },

    setTableStatus: (tableId, status) => {
      updateAndPersist((s) => ({
        tables: s.tables.map((t) => {
          if (t.id !== tableId) return t;
          if (status === 'available' || status === 'cleaning') {
            return {
              ...t,
              status,
              activeOrderId: undefined,
              activeReservationId: undefined,
              guestCount: undefined,
              occupiedSince: undefined,
              customerName: undefined,
              customerPhone: undefined,
            };
          }
          return { ...t, status };
        }),
      }));
    },

    transferTable: (fromTableId, toTableId) => {
      const state = get();
      const from = state.tables.find((t) => t.id === fromTableId);
      const to = state.tables.find((t) => t.id === toTableId);
      if (!from || !to) return { ok: false, error: 'Selected table not found.' };
      if (from.status !== 'occupied' && from.status !== 'bill_pending') {
        return { ok: false, error: 'Only occupied tables can be transferred.' };
      }
      if (to.status !== 'available') {
        return { ok: false, error: 'Destination table must be available.' };
      }
      if ((from.guestCount ?? 1) > to.capacity) {
        return { ok: false, error: `${to.number} only seats ${to.capacity} guests.` };
      }

      const now = new Date();
      const hh = String(now.getHours()).padStart(2, '0');
      const mm = String(now.getMinutes()).padStart(2, '0');
      const conflict = hasReservationConflict(to.id, getTodayISO(now), `${hh}:${mm}`, 90, state.reservations);
      if (conflict) {
        return { ok: false, error: `${to.number} has an upcoming reservation for ${conflict.customerName} at ${conflict.time}.` };
      }

      const updatedTo: RestaurantTable = {
        ...to,
        status: from.status,
        activeOrderId: from.activeOrderId,
        activeReservationId: from.activeReservationId,
        guestCount: from.guestCount,
        occupiedSince: from.occupiedSince,
        customerName: from.customerName,
        customerPhone: from.customerPhone,
      };
      const updatedFrom: RestaurantTable = {
        ...from,
        status: 'available',
        activeOrderId: undefined,
        activeReservationId: undefined,
        guestCount: undefined,
        occupiedSince: undefined,
        customerName: undefined,
        customerPhone: undefined,
      };

      // Move any unfinished draft cart along with the table
      const fromDraft = state.draftCarts[fromTableId];
      const nextDrafts = { ...state.draftCarts };
      if (fromDraft && fromDraft.items.length > 0) {
        nextDrafts[toTableId] = fromDraft;
        nextDrafts[fromTableId] = emptyCart();
      }

      updateAndPersist((s) => ({
        tables: s.tables.map((t) => {
          if (t.id === fromTableId) return updatedFrom;
          if (t.id === toTableId) return updatedTo;
          return t;
        }),
        orders: from.activeOrderId
          ? s.orders.map((o) =>
              o.id === from.activeOrderId ? { ...o, tableId: to.id, tableNumber: to.number, updatedAt: new Date().toISOString() } : o
            )
          : s.orders,
        reservations: from.activeReservationId
          ? s.reservations.map((r) =>
              r.id === from.activeReservationId ? { ...r, tableId: to.id, tableNumber: to.number } : r
            )
          : s.reservations,
        draftCarts: nextDrafts,
        notifications: [
          {
            id: `notif-${Date.now()}`,
            title: `Table Transferred: ${from.number} → ${to.number}`,
            message: `Moved ${from.customerName || 'guest'}'s order and session smoothly.`,
            time: new Date().toISOString(),
            read: false,
            type: 'table' as const,
            link: '/tables',
          },
          ...s.notifications,
        ].slice(0, 30),
      }));

      return { ok: true, data: { from: updatedFrom, to: updatedTo } };
    },

    addTable: (table) => {
      const state = get();
      const newTable: RestaurantTable = {
        ...table,
        id: `t-${Date.now()}`,
        status: 'available',
        position: { x: (state.tables.length % 4) + 1, y: Math.floor(state.tables.length / 4) + 1 },
      };
      updateAndPersist((s) => ({ tables: [...s.tables, newTable] }));
      return newTable;
    },

    updateTable: (tableId, patch) => {
      updateAndPersist((s) => ({
        tables: s.tables.map((t) => (t.id === tableId ? { ...t, ...patch } : t)),
      }));
    },

    deleteTable: (tableId) => {
      const table = get().tables.find((t) => t.id === tableId);
      if (!table) return { ok: false, error: 'Table not found.' };
      if (table.status === 'occupied' || table.status === 'bill_pending') {
        return { ok: false, error: 'Cannot delete a table with an active dining session.' };
      }
      updateAndPersist((s) => ({ tables: s.tables.filter((t) => t.id !== tableId) }));
      return { ok: true };
    },

    createReservation: (input) => {
      const state = get();
      if (isSlotInPast(input.date, input.time)) {
        return { ok: false, error: 'Cannot create a reservation in the past.' };
      }
      const table = state.tables.find((t) => t.id === input.tableId);
      if (!table) return { ok: false, error: 'Selected table not found.' };
      if (input.guestCount > table.capacity) {
        return { ok: false, error: `${table.number} only accommodates up to ${table.capacity} guests.` };
      }
      const conflict = hasReservationConflict(input.tableId, input.date, input.time, input.durationMinutes, state.reservations);
      if (conflict) {
        return {
          ok: false,
          error: `${table.number} is already reserved by ${conflict.customerName} at ${conflict.time} (${conflict.durationMinutes} min).`,
        };
      }

      const newRes: Reservation = {
        ...input,
        id: `res-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
        tableNumber: table.number,
        status: 'confirmed',
        createdAt: new Date().toISOString(),
      };

      const isToday = input.date === getTodayISO();
      updateAndPersist((s) => ({
        reservations: [newRes, ...s.reservations],
        tables:
          isToday && table.status === 'available'
            ? s.tables.map((t) =>
                t.id === table.id && !t.activeReservationId
                  ? { ...t, status: 'reserved', activeReservationId: newRes.id }
                  : t
              )
            : s.tables,
        notifications: [
          {
            id: `notif-${Date.now()}`,
            title: `Reservation Confirmed (${table.number})`,
            message: `${newRes.customerName} • ${newRes.guestCount} guests on ${newRes.date} at ${newRes.time}.`,
            time: new Date().toISOString(),
            read: false,
            type: 'reservation' as const,
            link: '/reservations',
          },
          ...s.notifications,
        ].slice(0, 30),
      }));

      return { ok: true, data: newRes };
    },

    updateReservation: (id, patch) => {
      const state = get();
      const existing = state.reservations.find((r) => r.id === id);
      if (!existing) return { ok: false, error: 'Reservation not found.' };

      const merged = { ...existing, ...patch };
      const table = state.tables.find((t) => t.id === merged.tableId);
      if (!table) return { ok: false, error: 'Selected table not found.' };

      if (merged.guestCount > table.capacity) {
        return { ok: false, error: `${table.number} only accommodates up to ${table.capacity} guests.` };
      }

      const conflict = hasReservationConflict(merged.tableId, merged.date, merged.time, merged.durationMinutes, state.reservations, id);
      if (conflict) {
        return { ok: false, error: `Conflicts with ${conflict.customerName}'s reservation at ${conflict.time}.` };
      }

      const updated: Reservation = { ...merged, tableNumber: table.number };
      updateAndPersist((s) => ({
        reservations: s.reservations.map((r) => (r.id === id ? updated : r)),
      }));
      return { ok: true, data: updated };
    },

    setReservationStatus: (id, status) => {
      const state = get();
      const existing = state.reservations.find((r) => r.id === id);
      if (!existing) return { ok: false, error: 'Reservation not found.' };

      const updated: Reservation = { ...existing, status };
      updateAndPersist((s) => ({
        reservations: s.reservations.map((r) => (r.id === id ? updated : r)),
        tables:
          status === 'cancelled' || status === 'no_show' || status === 'completed'
            ? s.tables.map((t) => {
                if (t.id === existing.tableId && t.activeReservationId === id && t.status === 'reserved') {
                  return { ...t, status: 'available', activeReservationId: undefined };
                }
                return t;
              })
            : s.tables,
      }));
      return { ok: true, data: updated };
    },

    checkInReservation: (id) => {
      const state = get();
      const res = state.reservations.find((r) => r.id === id);
      if (!res) return { ok: false, error: 'Reservation not found.' };
      if (res.status !== 'confirmed') {
        return { ok: false, error: 'Only confirmed reservations can be checked in.' };
      }
      const table = state.tables.find((t) => t.id === res.tableId);
      if (!table) return { ok: false, error: 'Assigned table not found.' };
      if (table.status === 'occupied' || table.status === 'bill_pending') {
        return { ok: false, error: `Table ${table.number} is currently occupied. Please clear or transfer it first.` };
      }

      const updatedRes: Reservation = { ...res, status: 'checked_in' };
      const updatedTable: RestaurantTable = {
        ...table,
        status: 'occupied',
        activeReservationId: res.id,
        guestCount: res.guestCount,
        customerName: res.customerName,
        customerPhone: res.customerPhone,
        occupiedSince: new Date().toISOString(),
      };

      updateAndPersist((s) => ({
        reservations: s.reservations.map((r) => (r.id === id ? updatedRes : r)),
        tables: s.tables.map((t) => (t.id === table.id ? updatedTable : t)),
      }));

      return { ok: true, data: { reservation: updatedRes, table: updatedTable } };
    },

    addMenuItem: (item) => {
      const newItem: MenuItem = { ...item, id: `item-${Date.now()}` };
      updateAndPersist((s) => ({ menuItems: [newItem, ...s.menuItems] }));
      return newItem;
    },

    updateMenuItem: (id, patch) => {
      updateAndPersist((s) => ({
        menuItems: s.menuItems.map((m) => (m.id === id ? { ...m, ...patch } : m)),
      }));
    },

    deleteMenuItem: (id) => {
      updateAndPersist((s) => ({
        menuItems: s.menuItems.map((m) => (m.id === id ? { ...m, archived: true, available: false } : m)),
      }));
    },

    toggleMenuItemAvailability: (id) => {
      updateAndPersist((s) => ({
        menuItems: s.menuItems.map((m) => (m.id === id ? { ...m, available: !m.available } : m)),
      }));
    },

    addCategory: (name) => {
      const state = get();
      const newCat: MenuCategory = {
        id: `cat-${Date.now()}`,
        name: name.trim(),
        slug: name.trim().toLowerCase().replace(/[^a-z0-9]+/g, '-'),
        sortOrder: state.categories.length + 1,
      };
      updateAndPersist((s) => ({ categories: [...s.categories, newCat] }));
      return newCat;
    },

    updateCategory: (id, name) => {
      updateAndPersist((s) => ({
        categories: s.categories.map((c) => (c.id === id ? { ...c, name: name.trim() } : c)),
      }));
    },

    updateSettings: (patch) => {
      updateAndPersist((s) => ({ settings: { ...s.settings, ...patch } }));
    },

    markNotificationRead: (id) => {
      updateAndPersist((s) => ({
        notifications: s.notifications.map((n) => (n.id === id ? { ...n, read: true } : n)),
      }));
    },

    markAllNotificationsRead: () => {
      updateAndPersist((s) => ({
        notifications: s.notifications.map((n) => ({ ...n, read: true })),
      }));
    },

    pushNotification: (item) => {
      updateAndPersist((s) => ({
        notifications: [
          {
            ...item,
            id: `notif-${Date.now()}`,
            time: new Date().toISOString(),
            read: false,
          },
          ...s.notifications,
        ].slice(0, 30),
      }));
    },

    resetDemoData: () => {
      mockStorageService.clear();
      const seed = buildInitialSeedData();
      const next: PersistedState = { ...seed, draftCarts: {} };
      mockStorageService.save(next);
      set(next);
    },
  };
});

export type { DiningArea };
