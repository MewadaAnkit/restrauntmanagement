import type {
  MenuCategory,
  MenuItem,
  NotificationItem,
  Order,
  OrderItem,
  PaymentMethod,
  Reservation,
  RestaurantSettings,
  RestaurantTable,
} from '@/types';
import { calculateOrderTotals } from '@/utils/calculations';
import { rupeesToPaise } from '@/utils/currency';
import { FOOD_IMAGES } from './foodImages';

export const DEFAULT_SETTINGS: RestaurantSettings = {
  name: 'The Spice Garden',
  tagline: 'Authentic North Indian & Multi-Cuisine Dining',
  address: 'Plot 42, Scheme No. 54, Vijay Nagar',
  cityState: 'Indore, Madhya Pradesh 452010',
  phone: '+91 731 402 8899',
  email: 'hello@thespicegarden.in',
  gstNumber: '23AAACT0000A1Z5 (Demo)',
  fssaiNumber: '11424010000123 (Demo)',
  cgstRate: 2.5,
  sgstRate: 2.5,
  currency: 'INR',
  defaultReservationDuration: 90,
  receiptFooter: 'Thank you for dining with us! Visit again soon.',
  logoText: 'TSG',
  staffName: 'Rohan Sharma',
  staffRole: 'Floor Manager',
};

export const INITIAL_CATEGORIES: MenuCategory[] = [
  { id: 'cat-starters', name: 'Starters', slug: 'starters', sortOrder: 1 },
  { id: 'cat-main', name: 'Main Course', slug: 'main-course', sortOrder: 2 },
  { id: 'cat-breads', name: 'Indian Breads', slug: 'indian-breads', sortOrder: 3 },
  { id: 'cat-chinese', name: 'Chinese', slug: 'chinese', sortOrder: 4 },
  { id: 'cat-rice', name: 'Rice & Biryani', slug: 'rice-biryani', sortOrder: 5 },
  { id: 'cat-south', name: 'South Indian', slug: 'south-indian', sortOrder: 6 },
  { id: 'cat-beverages', name: 'Beverages', slug: 'beverages', sortOrder: 7 },
  { id: 'cat-desserts', name: 'Desserts', slug: 'desserts', sortOrder: 8 },
];

export const INITIAL_MENU_ITEMS: MenuItem[] = [
  // Starters (7)
  {
    id: 'item-1',
    name: 'Paneer Tikka',
    categoryId: 'cat-starters',
    description: 'Charcoal-grilled cottage cheese cubes marinated in hung curd and aromatic spices.',
    pricePaise: rupeesToPaise(260),
    image: FOOD_IMAGES.paneerTikka,
    type: 'veg',
    available: true,
    popular: true,
  },
  {
    id: 'item-2',
    name: 'Hara Bhara Kebab',
    categoryId: 'cat-starters',
    description: 'Crispy spinach, green pea, and potato patties served with mint chutney.',
    pricePaise: rupeesToPaise(210),
    image: FOOD_IMAGES.kebab,
    type: 'veg',
    available: true,
    popular: false,
  },
  {
    id: 'item-3',
    name: 'Crispy Corn',
    categoryId: 'cat-starters',
    description: 'Golden fried sweet corn kernels tossed with tangy spices and spring onions.',
    pricePaise: rupeesToPaise(190),
    image: FOOD_IMAGES.samosa,
    type: 'veg',
    available: true,
    popular: true,
  },
  {
    id: 'item-4',
    name: 'Chicken Tikka',
    categoryId: 'cat-starters',
    description: 'Boneless chicken skewers roasted in a clay tandoor with smoky Kashmiri chilli.',
    pricePaise: rupeesToPaise(320),
    image: FOOD_IMAGES.kebab,
    type: 'non-veg',
    available: true,
    popular: true,
  },
  {
    id: 'item-5',
    name: 'Tandoori Chicken (Half)',
    categoryId: 'cat-starters',
    description: 'Classic spiced bone-in chicken roasted in a traditional charcoal tandoor.',
    pricePaise: rupeesToPaise(340),
    image: FOOD_IMAGES.butterChicken,
    type: 'non-veg',
    available: true,
    popular: false,
  },
  {
    id: 'item-6',
    name: 'Mushroom Pepper Fry',
    categoryId: 'cat-starters',
    description: 'Fresh button mushrooms stir-fried with crushed black pepper and curry leaves.',
    pricePaise: rupeesToPaise(220),
    image: FOOD_IMAGES.manchurian,
    type: 'veg',
    available: false, // Intentionally unavailable to test disabled state in POS
    popular: false,
  },
  {
    id: 'item-7',
    name: 'Hot & Sour Veg Soup',
    categoryId: 'cat-starters',
    description: 'Comforting spicy and tangy vegetable broth with crunchy noodles.',
    pricePaise: rupeesToPaise(130),
    image: FOOD_IMAGES.soup,
    type: 'veg',
    available: true,
    popular: false,
  },

  // Main Course (8)
  {
    id: 'item-8',
    name: 'Paneer Butter Masala',
    categoryId: 'cat-main',
    description: 'Soft paneer cubes simmered in a rich, velvety tomato-butter cashew gravy.',
    pricePaise: rupeesToPaise(280),
    image: FOOD_IMAGES.paneerButterMasala,
    type: 'veg',
    available: true,
    popular: true,
  },
  {
    id: 'item-9',
    name: 'Kadai Paneer',
    categoryId: 'cat-main',
    description: 'Cottage cheese tossed with bell peppers, onions, and freshly pounded kadai masala.',
    pricePaise: rupeesToPaise(260),
    image: FOOD_IMAGES.curry,
    type: 'veg',
    available: true,
    popular: true,
  },
  {
    id: 'item-10',
    name: 'Dal Makhani',
    categoryId: 'cat-main',
    description: 'Slow-cooked black lentils finished overnight with white butter and fresh cream.',
    pricePaise: rupeesToPaise(220),
    image: FOOD_IMAGES.dalMakhani,
    type: 'veg',
    available: true,
    popular: true,
  },
  {
    id: 'item-11',
    name: 'Dal Tadka',
    categoryId: 'cat-main',
    description: 'Yellow lentils tempered with desi ghee, cumin, garlic, and red chillies.',
    pricePaise: rupeesToPaise(180),
    image: FOOD_IMAGES.dalMakhani,
    type: 'veg',
    available: true,
    popular: false,
  },
  {
    id: 'item-12',
    name: 'Butter Chicken',
    categoryId: 'cat-main',
    description: 'Tandoor-roasted chicken tikka simmered in our signature creamy makhani gravy.',
    pricePaise: rupeesToPaise(380),
    image: FOOD_IMAGES.butterChicken,
    type: 'non-veg',
    available: true,
    popular: true,
  },
  {
    id: 'item-13',
    name: 'Chicken Tikka Masala',
    categoryId: 'cat-main',
    description: 'Spiced roasted chicken cooked in a bold onion-tomato masala gravy.',
    pricePaise: rupeesToPaise(360),
    image: FOOD_IMAGES.tikkaMasala,
    type: 'non-veg',
    available: true,
    popular: false,
  },
  {
    id: 'item-14',
    name: 'Mix Veg Kolhapuri',
    categoryId: 'cat-main',
    description: 'Seasonal vegetables cooked in a spicy, coconut-kissed Kolhapuri gravy.',
    pricePaise: rupeesToPaise(230),
    image: FOOD_IMAGES.curry,
    type: 'veg',
    available: true,
    popular: false,
  },
  {
    id: 'item-15',
    name: 'Malai Kofta',
    categoryId: 'cat-main',
    description: 'Golden paneer and dry-fruit dumplings in a mildly sweet saffron cream sauce.',
    pricePaise: rupeesToPaise(290),
    image: FOOD_IMAGES.paneerButterMasala,
    type: 'veg',
    available: true,
    popular: false,
  },

  // Indian Breads (6)
  {
    id: 'item-16',
    name: 'Butter Naan',
    categoryId: 'cat-breads',
    description: 'Soft leavened flatbread baked in tandoor and brushed with salted butter.',
    pricePaise: rupeesToPaise(55),
    image: FOOD_IMAGES.naan,
    type: 'veg',
    available: true,
    popular: true,
  },
  {
    id: 'item-17',
    name: 'Garlic Naan',
    categoryId: 'cat-breads',
    description: 'Tandoori naan topped with freshly minced garlic, coriander, and butter.',
    pricePaise: rupeesToPaise(70),
    image: FOOD_IMAGES.naan,
    type: 'veg',
    available: true,
    popular: true,
  },
  {
    id: 'item-18',
    name: 'Tandoori Roti',
    categoryId: 'cat-breads',
    description: 'Crisp whole wheat flatbread baked fresh inside the clay oven.',
    pricePaise: rupeesToPaise(25),
    image: FOOD_IMAGES.roti,
    type: 'veg',
    available: true,
    popular: false,
  },
  {
    id: 'item-19',
    name: 'Butter Tandoori Roti',
    categoryId: 'cat-breads',
    description: 'Whole wheat tandoori roti glazed with melted butter.',
    pricePaise: rupeesToPaise(35),
    image: FOOD_IMAGES.roti,
    type: 'veg',
    available: true,
    popular: false,
  },
  {
    id: 'item-20',
    name: 'Lachha Paratha',
    categoryId: 'cat-breads',
    description: 'Flaky multi-layered whole wheat flatbread cooked with ghee.',
    pricePaise: rupeesToPaise(60),
    image: FOOD_IMAGES.naan,
    type: 'veg',
    available: true,
    popular: false,
  },
  {
    id: 'item-21',
    name: 'Stuffed Kulcha',
    categoryId: 'cat-breads',
    description: 'Tandoori flatbread stuffed with spiced paneer, potato, and herbs.',
    pricePaise: rupeesToPaise(85),
    image: FOOD_IMAGES.naan,
    type: 'veg',
    available: true,
    popular: false,
  },

  // Chinese (5)
  {
    id: 'item-22',
    name: 'Veg Hakka Noodles',
    categoryId: 'cat-chinese',
    description: 'Wok-tossed noodles with julienned veggies, soy sauce, and black pepper.',
    pricePaise: rupeesToPaise(180),
    image: FOOD_IMAGES.noodles,
    type: 'veg',
    available: true,
    popular: true,
  },
  {
    id: 'item-23',
    name: 'Veg Manchurian Dry',
    categoryId: 'cat-chinese',
    description: 'Crispy vegetable dumplings tossed in a savoury garlic-soy chilli glaze.',
    pricePaise: rupeesToPaise(190),
    image: FOOD_IMAGES.manchurian,
    type: 'veg',
    available: true,
    popular: true,
  },
  {
    id: 'item-24',
    name: 'Chilli Paneer',
    categoryId: 'cat-chinese',
    description: 'Crispy batter-fried cottage cheese tossed with bell peppers and green chillies.',
    pricePaise: rupeesToPaise(240),
    image: FOOD_IMAGES.paneerTikka,
    type: 'veg',
    available: true,
    popular: false,
  },
  {
    id: 'item-25',
    name: 'Schezwan Fried Rice',
    categoryId: 'cat-chinese',
    description: 'Smoky wok-tossed rice infused with house-made fiery Schezwan sauce.',
    pricePaise: rupeesToPaise(200),
    image: FOOD_IMAGES.friedRice,
    type: 'veg',
    available: true,
    popular: false,
  },
  {
    id: 'item-26',
    name: 'Chicken Lollipop',
    categoryId: 'cat-chinese',
    description: 'Spicy glazed drumettes served crisp with Schezwan dipping sauce.',
    pricePaise: rupeesToPaise(290),
    image: FOOD_IMAGES.kebab,
    type: 'non-veg',
    available: true,
    popular: false,
  },

  // Rice & Biryani (5)
  {
    id: 'item-27',
    name: 'Hyderabadi Veg Biryani',
    categoryId: 'cat-rice',
    description: 'Fragrant saffron basmati rice slow-dum cooked with spiced vegetables and raita.',
    pricePaise: rupeesToPaise(240),
    image: FOOD_IMAGES.biryani,
    type: 'veg',
    available: true,
    popular: true,
  },
  {
    id: 'item-28',
    name: 'Chicken Dum Biryani',
    categoryId: 'cat-rice',
    description: 'Aromatic aged basmati layered with marinated chicken, mint, and fried onions.',
    pricePaise: rupeesToPaise(320),
    image: FOOD_IMAGES.chickenBiryani,
    type: 'non-veg',
    available: true,
    popular: true,
  },
  {
    id: 'item-29',
    name: 'Jeera Rice',
    categoryId: 'cat-rice',
    description: 'Steamed long-grain basmati tempered with toasted cumin and ghee.',
    pricePaise: rupeesToPaise(150),
    image: FOOD_IMAGES.jeeraRice,
    type: 'veg',
    available: true,
    popular: false,
  },
  {
    id: 'item-30',
    name: 'Steamed Basmati Rice',
    categoryId: 'cat-rice',
    description: 'Fluffy, aromatic plain steamed basmati rice.',
    pricePaise: rupeesToPaise(120),
    image: FOOD_IMAGES.jeeraRice,
    type: 'veg',
    available: true,
    popular: false,
  },
  {
    id: 'item-31',
    name: 'Mutton Dum Biryani',
    categoryId: 'cat-rice',
    description: 'Tender slow-cooked mutton layered with saffron rice and roasted spices.',
    pricePaise: rupeesToPaise(420),
    image: FOOD_IMAGES.chickenBiryani,
    type: 'non-veg',
    available: true,
    popular: false,
  },

  // South Indian (4)
  {
    id: 'item-32',
    name: 'Masala Dosa',
    categoryId: 'cat-south',
    description: 'Crisp golden fermented crepe filled with spiced potato masala, sambar & chutney.',
    pricePaise: rupeesToPaise(140),
    image: FOOD_IMAGES.dosa,
    type: 'veg',
    available: true,
    popular: true,
  },
  {
    id: 'item-33',
    name: 'Mysore Masala Dosa',
    categoryId: 'cat-south',
    description: 'Crisp dosa smeared with fiery red garlic chutney and stuffed with potato filling.',
    pricePaise: rupeesToPaise(165),
    image: FOOD_IMAGES.dosa,
    type: 'veg',
    available: true,
    popular: false,
  },
  {
    id: 'item-34',
    name: 'Steamed Idli Sambar',
    categoryId: 'cat-south',
    description: 'Soft fluffy rice cakes (3 pcs) served with hot lentil sambar and coconut chutney.',
    pricePaise: rupeesToPaise(110),
    image: FOOD_IMAGES.idli,
    type: 'veg',
    available: true,
    popular: false,
  },
  {
    id: 'item-35',
    name: 'Paneer Uttapam',
    categoryId: 'cat-south',
    description: 'Thick savoury pancake topped with grated paneer, onions, tomatoes, and chillies.',
    pricePaise: rupeesToPaise(170),
    image: FOOD_IMAGES.dosa,
    type: 'veg',
    available: true,
    popular: false,
  },

  // Beverages (5)
  {
    id: 'item-36',
    name: 'Cold Coffee',
    categoryId: 'cat-beverages',
    description: 'Rich espresso blended with chilled milk, chocolate drizzle, and vanilla scoop.',
    pricePaise: rupeesToPaise(120),
    image: FOOD_IMAGES.coldCoffee,
    type: 'veg',
    available: true,
    popular: true,
  },
  {
    id: 'item-37',
    name: 'Fresh Lime Soda',
    categoryId: 'cat-beverages',
    description: 'Refreshing fizzy lime cooler available sweet, salted, or mixed.',
    pricePaise: rupeesToPaise(80),
    image: FOOD_IMAGES.limeSoda,
    type: 'veg',
    available: true,
    popular: true,
  },
  {
    id: 'item-38',
    name: 'Sweet Punjabi Lassi',
    categoryId: 'cat-beverages',
    description: 'Thick churned yoghurt drink scented with cardamom and topped with malai.',
    pricePaise: rupeesToPaise(110),
    image: FOOD_IMAGES.lassi,
    type: 'veg',
    available: true,
    popular: false,
  },
  {
    id: 'item-39',
    name: 'Masala Chai',
    categoryId: 'cat-beverages',
    description: 'Freshly brewed Assam tea infused with crushed ginger, cardamom, and spices.',
    pricePaise: rupeesToPaise(50),
    image: FOOD_IMAGES.chai,
    type: 'veg',
    available: true,
    popular: false,
  },
  {
    id: 'item-40',
    name: 'Mint Mojito',
    categoryId: 'cat-beverages',
    description: 'Chilled mocktail with muddled fresh mint leaves, lime wedges, and sparkling soda.',
    pricePaise: rupeesToPaise(130),
    image: FOOD_IMAGES.limeSoda,
    type: 'veg',
    available: true,
    popular: false,
  },

  // Desserts (4)
  {
    id: 'item-41',
    name: 'Gulab Jamun (2 pcs)',
    categoryId: 'cat-desserts',
    description: 'Warm khoya dumplings soaked in rose and saffron sugar syrup.',
    pricePaise: rupeesToPaise(90),
    image: FOOD_IMAGES.gulabJamun,
    type: 'veg',
    available: true,
    popular: true,
  },
  {
    id: 'item-42',
    name: 'Sizzling Brownie',
    categoryId: 'cat-desserts',
    description: 'Fudgy walnut brownie served on a hot sizzler plate with vanilla ice cream.',
    pricePaise: rupeesToPaise(180),
    image: FOOD_IMAGES.brownie,
    type: 'veg',
    available: true,
    popular: true,
  },
  {
    id: 'item-43',
    name: 'Kesar Pista Kulfi',
    categoryId: 'cat-desserts',
    description: 'Traditional slow-reduced milk ice cream enriched with saffron and pistachios.',
    pricePaise: rupeesToPaise(110),
    image: FOOD_IMAGES.iceCream,
    type: 'veg',
    available: true,
    popular: false,
  },
  {
    id: 'item-44',
    name: 'Rasmalai (2 pcs)',
    categoryId: 'cat-desserts',
    description: 'Chilled cottage cheese patties steeped in delicately sweetened kesar rabri.',
    pricePaise: rupeesToPaise(130),
    image: FOOD_IMAGES.gulabJamun,
    type: 'veg',
    available: true,
    popular: false,
  },
];

// Deterministic pseudo-random helper so demo data feels organic and consistent
function seededRand(seed: number): () => number {
  let s = seed % 2147483647;
  if (s <= 0) s += 2147483646;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

function getLocalDateStr(daysOffset = 0): string {
  const d = new Date();
  d.setDate(d.getDate() + daysOffset);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

function isoAtOffset(daysOffset: number, hoursAgo = 0, minutesAgo = 0): string {
  const d = new Date();
  d.setDate(d.getDate() + daysOffset);
  d.setHours(d.getHours() - hoursAgo, d.getMinutes() - minutesAgo, 0, 0);
  return d.toISOString();
}

function isoAtTodayTime(hour: number, minute: number, daysOffset = 0): string {
  const d = new Date();
  d.setDate(d.getDate() + daysOffset);
  d.setHours(hour, minute, 0, 0);
  return d.toISOString();
}

export function buildInitialSeedData(): {
  tables: RestaurantTable[];
  categories: MenuCategory[];
  menuItems: MenuItem[];
  reservations: Reservation[];
  orders: Order[];
  notifications: NotificationItem[];
  settings: RestaurantSettings;
} {
  const tables: RestaurantTable[] = [
    // Main Hall (8 tables)
    { id: 't-1', number: 'T1', name: 'Table 1', area: 'Main Hall', capacity: 2, shape: 'round', status: 'available', position: { x: 1, y: 1 } },
    { id: 't-2', number: 'T2', name: 'Table 2', area: 'Main Hall', capacity: 4, shape: 'square', status: 'occupied', occupiedSince: isoAtOffset(0, 0, 42), guestCount: 4, customerName: 'Amit Verma', customerPhone: '9826012345', activeOrderId: 'ord-live-1', position: { x: 2, y: 1 } },
    { id: 't-3', number: 'T3', name: 'Table 3', area: 'Main Hall', capacity: 4, shape: 'square', status: 'available', position: { x: 3, y: 1 } },
    { id: 't-4', number: 'T4', name: 'Table 4', area: 'Main Hall', capacity: 6, shape: 'rectangular', status: 'bill_pending', occupiedSince: isoAtOffset(0, 1, 18), guestCount: 5, customerName: 'Priya Joshi', customerPhone: '9893122334', activeOrderId: 'ord-live-2', position: { x: 4, y: 1 } },
    { id: 't-5', number: 'T5', name: 'Table 5', area: 'Main Hall', capacity: 2, shape: 'round', status: 'cleaning', position: { x: 1, y: 2 } },
    { id: 't-6', number: 'T6', name: 'Table 6', area: 'Main Hall', capacity: 4, shape: 'square', status: 'occupied', occupiedSince: isoAtOffset(0, 0, 26), guestCount: 3, customerName: 'Rahul Patidar', customerPhone: '9755443322', activeOrderId: 'ord-live-3', position: { x: 2, y: 2 } },
    { id: 't-7', number: 'T7', name: 'Table 7', area: 'Main Hall', capacity: 4, shape: 'square', status: 'reserved', activeReservationId: 'res-1', position: { x: 3, y: 2 } },
    { id: 't-8', number: 'T8', name: 'Table 8', area: 'Main Hall', capacity: 6, shape: 'rectangular', status: 'available', position: { x: 4, y: 2 } },

    // AC Section (5 tables)
    { id: 't-9', number: 'AC1', name: 'AC 1', area: 'AC Section', capacity: 2, shape: 'round', status: 'available', position: { x: 1, y: 1 } },
    { id: 't-10', number: 'AC2', name: 'AC 2', area: 'AC Section', capacity: 4, shape: 'square', status: 'occupied', occupiedSince: isoAtOffset(0, 0, 55), guestCount: 4, customerName: 'Neha Malhotra', customerPhone: '9826543210', activeOrderId: 'ord-live-4', position: { x: 2, y: 1 } },
    { id: 't-11', number: 'AC3', name: 'AC 3', area: 'AC Section', capacity: 4, shape: 'square', status: 'reserved', activeReservationId: 'res-2', position: { x: 3, y: 1 } },
    { id: 't-12', number: 'AC4', name: 'AC 4', area: 'AC Section', capacity: 6, shape: 'rectangular', status: 'available', position: { x: 1, y: 2 } },
    { id: 't-13', number: 'AC5', name: 'AC 5', area: 'AC Section', capacity: 4, shape: 'round', status: 'bill_pending', occupiedSince: isoAtOffset(0, 1, 5), guestCount: 4, customerName: 'Sandeep Tiwari', customerPhone: '9981122334', activeOrderId: 'ord-live-5', position: { x: 2, y: 2 } },

    // Outdoor (4 tables)
    { id: 't-14', number: 'O1', name: 'Garden 1', area: 'Outdoor', capacity: 2, shape: 'round', status: 'available', position: { x: 1, y: 1 } },
    { id: 't-15', number: 'O2', name: 'Garden 2', area: 'Outdoor', capacity: 4, shape: 'round', status: 'occupied', occupiedSince: isoAtOffset(0, 0, 19), guestCount: 2, customerName: 'Ananya Deshmukh', customerPhone: '9425011223', activeOrderId: 'ord-live-6', position: { x: 2, y: 1 } },
    { id: 't-16', number: 'O3', name: 'Garden 3', area: 'Outdoor', capacity: 4, shape: 'square', status: 'available', position: { x: 3, y: 1 } },
    { id: 't-17', number: 'O4', name: 'Garden 4', area: 'Outdoor', capacity: 6, shape: 'rectangular', status: 'reserved', activeReservationId: 'res-3', position: { x: 4, y: 1 } },

    // Private Dining (3 tables)
    { id: 't-18', number: 'PD1', name: 'Royal Cabin 1', area: 'Private Dining', capacity: 8, shape: 'rectangular', status: 'reserved', activeReservationId: 'res-4', position: { x: 1, y: 1 } },
    { id: 't-19', number: 'PD2', name: 'Royal Cabin 2', area: 'Private Dining', capacity: 6, shape: 'rectangular', status: 'available', position: { x: 2, y: 1 } },
    { id: 't-20', number: 'PD3', name: 'Family Suite', area: 'Private Dining', capacity: 8, shape: 'rectangular', status: 'available', position: { x: 3, y: 1 } },
  ];

  // Reservations relative to today so demos always look alive
  const today = getLocalDateStr(0);
  const tomorrow = getLocalDateStr(1);
  const yesterday = getLocalDateStr(-1);
  const nowHour = new Date().getHours();
  const slot = (hOffset: number) => `${String(Math.min(22, Math.max(12, nowHour + hOffset))).padStart(2, '0')}:30`;

  const reservations: Reservation[] = [
    {
      id: 'res-1',
      customerName: 'Vikramaditya Rao',
      customerPhone: '9826100201',
      date: today,
      time: slot(1),
      durationMinutes: 90,
      guestCount: 4,
      area: 'Main Hall',
      tableId: 't-7',
      tableNumber: 'T7',
      status: 'confirmed',
      specialRequests: 'Corner table preferred',
      createdAt: isoAtOffset(-1, 2),
    },
    {
      id: 'res-2',
      customerName: 'Sneha Kulkarni',
      customerPhone: '9893455667',
      date: today,
      time: slot(1),
      durationMinutes: 90,
      guestCount: 4,
      area: 'AC Section',
      tableId: 't-11',
      tableNumber: 'AC3',
      status: 'confirmed',
      specialRequests: 'Birthday dessert with candle',
      createdAt: isoAtOffset(-1, 4),
    },
    {
      id: 'res-3',
      customerName: 'Rajesh Agrawal',
      customerPhone: '9425099887',
      date: today,
      time: slot(2),
      durationMinutes: 90,
      guestCount: 6,
      area: 'Outdoor',
      tableId: 't-17',
      tableNumber: 'O4',
      status: 'confirmed',
      notes: 'Anniversary dinner',
      createdAt: isoAtOffset(0, 3),
    },
    {
      id: 'res-4',
      customerName: 'Dr. Meenakshi Jain',
      customerPhone: '9827012398',
      date: today,
      time: slot(2),
      durationMinutes: 120,
      guestCount: 8,
      area: 'Private Dining',
      tableId: 't-18',
      tableNumber: 'PD1',
      status: 'confirmed',
      specialRequests: 'Jain food options needed for 3 guests',
      createdAt: isoAtOffset(-2, 1),
    },
    {
      id: 'res-5',
      customerName: 'Karan Singhania',
      customerPhone: '9977112233',
      date: today,
      time: slot(3),
      durationMinutes: 90,
      guestCount: 2,
      area: 'Main Hall',
      tableId: 't-1',
      tableNumber: 'T1',
      status: 'confirmed',
      createdAt: isoAtOffset(0, 1),
    },
    {
      id: 'res-6',
      customerName: 'Pooja Saxena',
      customerPhone: '9752001122',
      date: today,
      time: '13:00',
      durationMinutes: 90,
      guestCount: 4,
      area: 'Main Hall',
      tableId: 't-3',
      tableNumber: 'T3',
      status: 'completed',
      createdAt: isoAtOffset(-1, 5),
    },
    {
      id: 'res-7',
      customerName: 'Harshvardhan Dubey',
      customerPhone: '9826887766',
      date: today,
      time: '13:30',
      durationMinutes: 90,
      guestCount: 6,
      area: 'Private Dining',
      tableId: 't-19',
      tableNumber: 'PD2',
      status: 'completed',
      createdAt: isoAtOffset(-2, 3),
    },
    {
      id: 'res-8',
      customerName: 'Nitin Chouhan',
      customerPhone: '9300114455',
      date: today,
      time: '19:30',
      durationMinutes: 90,
      guestCount: 2,
      area: 'AC Section',
      tableId: 't-9',
      tableNumber: 'AC1',
      status: 'cancelled',
      notes: 'Rescheduled for weekend',
      createdAt: isoAtOffset(-1, 2),
    },
    {
      id: 'res-9',
      customerName: 'Divya Bhargava',
      customerPhone: '9893221144',
      date: today,
      time: '14:00',
      durationMinutes: 90,
      guestCount: 2,
      area: 'Outdoor',
      tableId: 't-14',
      tableNumber: 'O1',
      status: 'no_show',
      createdAt: isoAtOffset(-1, 8),
    },
    {
      id: 'res-10',
      customerName: 'Amit Verma',
      customerPhone: '9826012345',
      date: today,
      time: '18:30',
      durationMinutes: 90,
      guestCount: 4,
      area: 'Main Hall',
      tableId: 't-2',
      tableNumber: 'T2',
      status: 'checked_in',
      linkedOrderId: 'ord-live-1',
      createdAt: isoAtOffset(0, 4),
    },
    {
      id: 'res-11',
      customerName: 'Arjun & Riya Mehta',
      customerPhone: '9826445566',
      date: tomorrow,
      time: '19:30',
      durationMinutes: 90,
      guestCount: 2,
      area: 'Outdoor',
      tableId: 't-14',
      tableNumber: 'O1',
      status: 'confirmed',
      specialRequests: 'Candle light setup if possible',
      createdAt: isoAtOffset(0, 2),
    },
    {
      id: 'res-12',
      customerName: 'Suresh Khandelwal',
      customerPhone: '9425334455',
      date: tomorrow,
      time: '20:00',
      durationMinutes: 120,
      guestCount: 8,
      area: 'Private Dining',
      tableId: 't-20',
      tableNumber: 'PD3',
      status: 'confirmed',
      notes: 'Family get-together',
      createdAt: isoAtOffset(0, 3),
    },
    {
      id: 'res-13',
      customerName: 'Ritu Bansal',
      customerPhone: '9755998877',
      date: tomorrow,
      time: '13:00',
      durationMinutes: 90,
      guestCount: 4,
      area: 'AC Section',
      tableId: 't-10',
      tableNumber: 'AC2',
      status: 'confirmed',
      createdAt: isoAtOffset(0, 1),
    },
    {
      id: 'res-14',
      customerName: 'Gaurav Mahajan',
      customerPhone: '9893778899',
      date: yesterday,
      time: '20:00',
      durationMinutes: 90,
      guestCount: 4,
      area: 'Main Hall',
      tableId: 't-3',
      tableNumber: 'T3',
      status: 'completed',
      createdAt: isoAtOffset(-2, 4),
    },
    {
      id: 'res-15',
      customerName: 'Kavita Sharma',
      customerPhone: '9981665544',
      date: yesterday,
      time: '20:30',
      durationMinutes: 90,
      guestCount: 6,
      area: 'AC Section',
      tableId: 't-12',
      tableNumber: 'AC4',
      status: 'completed',
      createdAt: isoAtOffset(-2, 6),
    },
  ];

  // Helper to create order item snapshot
  const makeItem = (itemId: string, qty: number, kot = 1, note?: string): OrderItem => {
    const m = INITIAL_MENU_ITEMS.find((x) => x.id === itemId)!;
    return {
      id: `oi-${itemId}-${kot}-${Math.random().toString(36).slice(2, 6)}`,
      menuItemId: m.id,
      name: m.name,
      type: m.type,
      unitPricePaise: m.pricePaise,
      quantity: qty,
      note,
      kotNumber: kot,
      submitted: true,
    };
  };

  // Live active orders for currently occupied / bill_pending tables
  const liveSpecs: Array<{
    id: string;
    orderNumber: string;
    tableId: string;
    tableNumber: string;
    customerName: string;
    customerPhone: string;
    guestCount: number;
    items: OrderItem[];
    kitchenStatus: Order['kitchenStatus'];
    paymentStatus: Order['paymentStatus'];
    minutesAgo: number;
    discount?: Order['discount'];
  }> = [
    {
      id: 'ord-live-1',
      orderNumber: 'ORD-1101',
      tableId: 't-2',
      tableNumber: 'T2',
      customerName: 'Amit Verma',
      customerPhone: '9826012345',
      guestCount: 4,
      items: [makeItem('item-1', 1, 1, 'Less spicy'), makeItem('item-8', 1, 1), makeItem('item-10', 1, 1), makeItem('item-16', 4, 1), makeItem('item-37', 2, 1)],
      kitchenStatus: 'served',
      paymentStatus: 'unpaid',
      minutesAgo: 42,
    },
    {
      id: 'ord-live-2',
      orderNumber: 'ORD-1102',
      tableId: 't-4',
      tableNumber: 'T4',
      customerName: 'Priya Joshi',
      customerPhone: '9893122334',
      guestCount: 5,
      items: [makeItem('item-4', 1, 1), makeItem('item-12', 1, 1), makeItem('item-28', 2, 1), makeItem('item-17', 4, 1), makeItem('item-41', 2, 2)],
      kitchenStatus: 'served',
      paymentStatus: 'bill_pending',
      minutesAgo: 78,
      discount: { type: 'percentage', value: 5 },
    },
    {
      id: 'ord-live-3',
      orderNumber: 'ORD-1103',
      tableId: 't-6',
      tableNumber: 'T6',
      customerName: 'Rahul Patidar',
      customerPhone: '9755443322',
      guestCount: 3,
      items: [makeItem('item-22', 1, 1), makeItem('item-23', 1, 1), makeItem('item-36', 2, 1)],
      kitchenStatus: 'preparing',
      paymentStatus: 'unpaid',
      minutesAgo: 26,
    },
    {
      id: 'ord-live-4',
      orderNumber: 'ORD-1104',
      tableId: 't-10',
      tableNumber: 'AC2',
      customerName: 'Neha Malhotra',
      customerPhone: '9826543210',
      guestCount: 4,
      items: [makeItem('item-9', 1, 1), makeItem('item-11', 1, 1), makeItem('item-18', 6, 1), makeItem('item-27', 1, 1), makeItem('item-42', 1, 2)],
      kitchenStatus: 'ready',
      paymentStatus: 'unpaid',
      minutesAgo: 55,
    },
    {
      id: 'ord-live-5',
      orderNumber: 'ORD-1105',
      tableId: 't-13',
      tableNumber: 'AC5',
      customerName: 'Sandeep Tiwari',
      customerPhone: '9981122334',
      guestCount: 4,
      items: [makeItem('item-8', 2, 1), makeItem('item-16', 5, 1), makeItem('item-38', 3, 1)],
      kitchenStatus: 'served',
      paymentStatus: 'bill_pending',
      minutesAgo: 65,
    },
    {
      id: 'ord-live-6',
      orderNumber: 'ORD-1106',
      tableId: 't-15',
      tableNumber: 'O2',
      customerName: 'Ananya Deshmukh',
      customerPhone: '9425011223',
      guestCount: 2,
      items: [makeItem('item-32', 2, 1), makeItem('item-39', 2, 1)],
      kitchenStatus: 'placed',
      paymentStatus: 'unpaid',
      minutesAgo: 19,
    },
  ];

  const liveOrders: Order[] = liveSpecs.map((s) => {
    const discount = s.discount ?? { type: 'none' as const, value: 0 };
    const totals = calculateOrderTotals(s.items, discount, DEFAULT_SETTINGS.cgstRate, DEFAULT_SETTINGS.sgstRate);
    const createdAt = isoAtOffset(0, 0, s.minutesAgo);
    return {
      id: s.id,
      orderNumber: s.orderNumber,
      invoiceNumber: s.paymentStatus === 'bill_pending' ? `INV-DEMO-${s.orderNumber.slice(-4)}` : undefined,
      type: 'dine_in',
      tableId: s.tableId,
      tableNumber: s.tableNumber,
      customerName: s.customerName,
      customerPhone: s.customerPhone,
      guestCount: s.guestCount,
      items: s.items,
      kots: [
        {
          kotNumber: 1,
          createdAt,
          items: s.items.filter((i) => i.kotNumber === 1).map((i) => ({ menuItemId: i.menuItemId, name: i.name, quantity: i.quantity, note: i.note })),
        },
        ...(s.items.some((i) => i.kotNumber === 2)
          ? [
              {
                kotNumber: 2,
                createdAt: isoAtOffset(0, 0, Math.max(5, s.minutesAgo - 25)),
                items: s.items.filter((i) => i.kotNumber === 2).map((i) => ({ menuItemId: i.menuItemId, name: i.name, quantity: i.quantity, note: i.note })),
              },
            ]
          : []),
      ],
      kitchenStatus: s.kitchenStatus,
      paymentStatus: s.paymentStatus,
      discount,
      totals,
      createdAt,
      updatedAt: createdAt,
      waiterName: 'Mahesh Yadav',
    };
  });

  // Historical orders: 100 paid/cancelled orders spread across the last 30 days
  const rand = seededRand(20261226);
  const customerNames = [
    'Aarav Patel', 'Diya Gupta', 'Rohan Kulkarni', 'Shruti Verma', 'Manish Jain',
    'Pallavi Tiwari', 'Siddharth Rao', 'Tanvi Joshi', 'Kunal Sharma', 'Nidhi Agrawal',
    'Varun Singh', 'Isha Deshmukh', 'Harsh Mehta', 'Roshni Dubey', 'Vivek Malhotra',
    'Swati Saxena', 'Akash Chouhan', 'Meera Bansal', 'Pankaj Mahajan', 'Aditi Soni',
  ];
  const methods: PaymentMethod[] = ['upi', 'upi', 'cash', 'card', 'upi', 'cash', 'split'];
  const availableMenu = INITIAL_MENU_ITEMS.filter((m) => m.available);

  const historicalOrders: Order[] = [];
  for (let i = 0; i < 100; i++) {
    // Heavier density in recent 7 days & today so charts look lively
    let daysAgo = 0;
    if (i < 11) {
      daysAgo = 0; // 11 completed orders earlier today
    } else if (i < 42) {
      daysAgo = 1 + Math.floor(rand() * 6); // 31 orders in last 2-7 days
    } else {
      daysAgo = 7 + Math.floor(rand() * 23); // 58 orders in days 8-30
    }

    const hour = daysAgo === 0 ? Math.max(11, Math.min(20, 11 + Math.floor(rand() * 9))) : 12 + Math.floor(rand() * 10);
    const minute = Math.floor(rand() * 60);
    const createdAt = isoAtTodayTime(hour, minute, -daysAgo);

    const itemCount = 2 + Math.floor(rand() * 4);
    const pickedIds = new Set<string>();
    const items: OrderItem[] = [];
    for (let j = 0; j < itemCount; j++) {
      const idx = Math.floor(rand() * availableMenu.length);
      const m = availableMenu[idx];
      if (pickedIds.has(m.id)) continue;
      pickedIds.add(m.id);
      const qty = m.categoryId === 'cat-breads' ? 2 + Math.floor(rand() * 4) : 1 + (rand() > 0.72 ? 1 : 0);
      items.push({
        id: `hist-oi-${i}-${j}`,
        menuItemId: m.id,
        name: m.name,
        type: m.type,
        unitPricePaise: m.pricePaise,
        quantity: qty,
        kotNumber: 1,
        submitted: true,
      });
    }

    const isCancelled = i === 33 || i === 67 || i === 89;
    const isTakeaway = rand() > 0.8;
    const tableObj = tables[Math.floor(rand() * tables.length)];
    const discountPct = !isCancelled && rand() > 0.78 ? (rand() > 0.5 ? 10 : 5) : 0;
    const discount = discountPct > 0 ? { type: 'percentage' as const, value: discountPct } : { type: 'none' as const, value: 0 };
    const totals = calculateOrderTotals(items, discount, DEFAULT_SETTINGS.cgstRate, DEFAULT_SETTINGS.sgstRate);
    const orderNumber = `ORD-${1001 + i}`;
    const invoiceNumber = `INV-2612-${String(i + 1).padStart(4, '0')}`;
    const method = methods[Math.floor(rand() * methods.length)];
    const customerName = customerNames[Math.floor(rand() * customerNames.length)];

    historicalOrders.push({
      id: `ord-hist-${i + 1}`,
      orderNumber,
      invoiceNumber: isCancelled ? undefined : invoiceNumber,
      type: isTakeaway ? 'takeaway' : 'dine_in',
      tableId: isTakeaway ? undefined : tableObj.id,
      tableNumber: isTakeaway ? undefined : tableObj.number,
      customerName,
      customerPhone: `9826${String(100000 + Math.floor(rand() * 899999))}`,
      guestCount: isTakeaway ? undefined : Math.min(tableObj.capacity, 2 + Math.floor(rand() * 4)),
      items,
      kots: [
        {
          kotNumber: 1,
          createdAt,
          items: items.map((x) => ({ menuItemId: x.menuItemId, name: x.name, quantity: x.quantity })),
        },
      ],
      kitchenStatus: isCancelled ? 'cancelled' : 'served',
      paymentStatus: isCancelled ? 'unpaid' : 'paid',
      discount,
      totals,
      payment: isCancelled
        ? undefined
        : {
            id: `pay-hist-${i + 1}`,
            orderId: `ord-hist-${i + 1}`,
            invoiceNumber,
            method,
            totalPaise: totals.grandTotalPaise,
            receivedPaise: method === 'cash' ? Math.ceil(totals.grandTotalPaise / 50000) * 50000 : totals.grandTotalPaise,
            changePaise: method === 'cash' ? Math.ceil(totals.grandTotalPaise / 50000) * 50000 - totals.grandTotalPaise : 0,
            splits:
              method === 'split'
                ? [
                    { method: 'upi', amountPaise: Math.floor(totals.grandTotalPaise / 2) },
                    { method: 'cash', amountPaise: totals.grandTotalPaise - Math.floor(totals.grandTotalPaise / 2) },
                  ]
                : undefined,
            paidAt: createdAt,
          },
      createdAt,
      updatedAt: createdAt,
      waiterName: i % 2 === 0 ? 'Mahesh Yadav' : 'Sunil Verma',
    });
  }

  const notifications: NotificationItem[] = [
    {
      id: 'notif-1',
      title: 'Bill Pending at Table T4',
      message: 'Priya Joshi requested the bill (ORD-1102). Ready for payment.',
      time: isoAtOffset(0, 0, 8),
      read: false,
      type: 'payment',
      link: '/tables',
    },
    {
      id: 'notif-2',
      title: 'Order Ready for Pickup',
      message: 'AC2 (Neha Malhotra) — Order ORD-1104 is ready from kitchen.',
      time: isoAtOffset(0, 0, 14),
      read: false,
      type: 'order',
      link: '/orders',
    },
    {
      id: 'notif-3',
      title: 'Upcoming Reservation',
      message: 'Vikramaditya Rao (4 guests) booked Table T7 in about 1 hour.',
      time: isoAtOffset(0, 0, 22),
      read: false,
      type: 'reservation',
      link: '/reservations',
    },
    {
      id: 'notif-4',
      title: 'Table T5 Needs Cleaning',
      message: 'Previous guests checked out. Mark available once cleaned.',
      time: isoAtOffset(0, 0, 31),
      read: true,
      type: 'table',
      link: '/tables',
    },
  ];

  return {
    tables,
    categories: INITIAL_CATEGORIES,
    menuItems: INITIAL_MENU_ITEMS,
    reservations,
    orders: [...liveOrders, ...historicalOrders].sort(
      (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    ),
    notifications,
    settings: DEFAULT_SETTINGS,
  };
}
