export type DiningArea = 'Main Hall' | 'AC Section' | 'Outdoor' | 'Private Dining';

export type TableShape = 'round' | 'square' | 'rectangular';

export type TableStatus =
  | 'available'
  | 'occupied'
  | 'reserved'
  | 'bill_pending'
  | 'cleaning';

export interface RestaurantTable {
  id: string;
  number: string; // e.g. "T1", "AC1", "O1", "PD1"
  name: string;
  area: DiningArea;
  capacity: number; // 2, 4, 6, 8
  shape: TableShape;
  status: TableStatus;
  activeOrderId?: string;
  activeReservationId?: string;
  guestCount?: number;
  occupiedSince?: string; // ISO string
  customerName?: string;
  customerPhone?: string;
  position: {
    x: number;
    y: number;
  };
}

export type FoodType = 'veg' | 'non-veg';

export interface MenuCategory {
  id: string;
  name: string;
  slug: string;
  sortOrder: number;
}

export interface MenuItem {
  id: string;
  name: string;
  categoryId: string;
  description: string;
  pricePaise: number; // integer paise for exact money math
  image: string;
  type: FoodType;
  available: boolean;
  popular: boolean;
  archived?: boolean;
}

export type OrderType = 'dine_in' | 'takeaway';

export type KitchenStatus =
  | 'placed'
  | 'preparing'
  | 'ready'
  | 'served'
  | 'cancelled';

export type PaymentStatus = 'unpaid' | 'bill_pending' | 'paid' | 'refunded';

export type PaymentMethod = 'cash' | 'upi' | 'card' | 'split';

export interface OrderItem {
  id: string;
  menuItemId: string;
  name: string;
  type: FoodType;
  unitPricePaise: number;
  quantity: number;
  note?: string;
  kotNumber?: number; // tracks which KOT batch submitted this item
  submitted: boolean; // false = newly added in cart, true = already sent to kitchen
}

export interface KOTRecord {
  kotNumber: number;
  createdAt: string;
  items: Array<{
    menuItemId: string;
    name: string;
    quantity: number;
    note?: string;
  }>;
}

export type DiscountType = 'none' | 'percentage' | 'fixed';

export interface DiscountConfig {
  type: DiscountType;
  value: number; // percentage (0-100) or fixed rupees (converted to paise during calc)
}

export interface SplitPaymentPart {
  method: 'cash' | 'upi' | 'card';
  amountPaise: number;
  reference?: string;
}

export interface PaymentRecord {
  id: string;
  orderId: string;
  invoiceNumber: string;
  method: PaymentMethod;
  totalPaise: number;
  receivedPaise?: number;
  changePaise?: number;
  splits?: SplitPaymentPart[];
  paidAt: string;
  reference?: string;
}

export interface OrderTotals {
  subtotalPaise: number;
  discountPaise: number;
  taxableAmountPaise: number;
  cgstPaise: number;
  sgstPaise: number;
  totalBeforeRoundPaise: number;
  roundOffPaise: number;
  grandTotalPaise: number;
}

export interface InvoiceSnapshot {
  invoiceNumber: string;
  generatedAt: string;
  restaurantName: string;
  restaurantAddress: string;
  restaurantPhone: string;
  gstNumber: string;
  fssaiNumber?: string;
  cashierName: string;
  cgstRate: number;
  sgstRate: number;
  items: OrderItem[];
  discount: DiscountConfig;
  totals: OrderTotals;
  receiptFooter: string;
}

export interface Order {
  id: string;
  orderNumber: string; // e.g. "ORD-1042"
  invoiceNumber?: string;
  type: OrderType;
  tableId?: string;
  tableNumber?: string;
  reservationId?: string;
  customerName?: string;
  customerPhone?: string;
  guestCount?: number;
  items: OrderItem[];
  kots: KOTRecord[];
  kitchenStatus: KitchenStatus;
  paymentStatus: PaymentStatus;
  discount: DiscountConfig;
  totals: OrderTotals;
  payment?: PaymentRecord;
  invoiceSnapshot?: InvoiceSnapshot;
  createdAt: string;
  updatedAt: string;
  waiterName?: string;
}

export type ReservationStatus =
  | 'confirmed'
  | 'checked_in'
  | 'completed'
  | 'cancelled'
  | 'no_show';

export interface Reservation {
  id: string;
  customerName: string;
  customerPhone: string;
  date: string; // YYYY-MM-DD
  time: string; // HH:mm (24h)
  durationMinutes: number; // default 90
  guestCount: number;
  area: DiningArea;
  tableId: string;
  tableNumber: string;
  status: ReservationStatus;
  specialRequests?: string;
  notes?: string;
  createdAt: string;
  linkedOrderId?: string;
}

export interface NotificationItem {
  id: string;
  title: string;
  message: string;
  time: string; // ISO
  read: boolean;
  type: 'order' | 'reservation' | 'payment' | 'table' | 'info';
  link?: string;
}

export interface RestaurantSettings {
  name: string;
  tagline: string;
  address: string;
  cityState: string;
  phone: string;
  email: string;
  gstNumber: string;
  fssaiNumber: string;
  cgstRate: number; // e.g. 2.5
  sgstRate: number; // e.g. 2.5
  currency: string; // INR
  defaultReservationDuration: number; // 90
  receiptFooter: string;
  logoText: string;
  staffName: string;
  staffRole: string;
}

export interface DraftCart {
  items: OrderItem[];
  customerName?: string;
  customerPhone?: string;
  guestCount?: number;
  discount: DiscountConfig;
}
