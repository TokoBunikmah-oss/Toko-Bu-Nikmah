import {
  Category,
  Product,
  RestockLog,
  StaffAccount,
  Transaction,
} from '../types/pos';

export const PRODUCT_CATEGORIES: Category[] = [
  'Sembako',
  'Minuman',
  'Makanan',
  'Snack',
  'Perawatan Tubuh',
  'Perawatan Rumah',
  'Bumbu Dapur',
  'Frozen Food',
  'Kebutuhan Bayi',
  'ATK',
  'Pulsa & Token',
  'Rokok',
];

export const PRODUCT_UNITS = [
  'Pcs',
  'Kg',
  'Liter',
  'Dus',
  'Bungkus',
  'Botol',
  'Pack',
  'Sachet',
] as const;

const isoNow = new Date().toISOString();

export const INITIAL_STAFF_ACCOUNTS: StaffAccount[] = [
  {
    id: 'stf-01',
    username: 'kasir',
    name: 'Siti (Kasir)',
    phone: '081234567890',
    role: 'kasir',
    pin: '1234',
    createdAt: isoNow,
  },
  {
    id: 'stf-02',
    username: 'bunikmah',
    name: 'Bu Nikmah (Admin)',
    phone: '081298765432',
    role: 'admin',
    pin: '8888',
    createdAt: isoNow,
  },
];

export const INITIAL_PRODUCTS: Product[] = [];

export const INITIAL_TRANSACTIONS: Transaction[] = [];

export const INITIAL_RESTOCK_LOGS: RestockLog[] = [];
