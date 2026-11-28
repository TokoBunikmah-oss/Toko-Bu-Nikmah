export type UserRole = 'kasir' | 'admin';

export interface UserSession {
  username: string;
  name: string;
  role: UserRole;
}

export interface StaffAccount {
  id: string;
  username: string;
  name: string;
  phone: string;
  role: UserRole;
  pin: string;
  createdAt: string;
}

export type Category =
  | 'Sembako'
  | 'Minuman'
  | 'Makanan'
  | 'Snack'
  | 'Bumbu Dapur'
  | 'Perawatan Tubuh'
  | 'Perawatan Rumah'
  | 'Frozen Food'
  | 'Kebutuhan Bayi'
  | 'ATK'
  | 'Pulsa & Token'
  | 'Rokok';

export type UnitType = 'Pcs' | 'Kg' | 'Liter' | 'Dus' | 'Bungkus' | 'Botol' | 'Pack' | 'Sachet';

export interface Product {
  id: string;
  barcode: string;
  name: string;
  category: Category;
  costPrice: number;
  sellPrice: number;
  stock: number;
  minStock: number;
  unit: UnitType;
  imageUrl?: string;
  updatedAt: string;
}

export interface CartItem {
  product: Product;
  quantity: number;
}

export type DiscountType = 'nominal' | 'percent';

export type PaymentMethod = 'Tunai' | 'QRIS' | 'E-Wallet' | 'Kartu';

export type EWalletProvider = 'OVO' | 'DANA' | 'GoPay';

export interface TransactionItem {
  productId: string;
  barcode: string;
  name: string;
  unit: UnitType;
  costPrice: number;
  sellPrice: number;
  quantity: number;
  subtotal: number;
}

export interface Transaction {
  id: string;
  invoiceNumber: string;
  createdAt: string; // ISO string
  cashierName: string;
  items: TransactionItem[];
  subtotal: number;
  discountType: DiscountType;
  discountValue: number;
  discountAmount: number;
  total: number;
  paymentMethod: PaymentMethod;
  eWalletProvider?: EWalletProvider;
  cardLast4?: string;
  cashReceived: number;
  changeAmount: number;
  note?: string;
}

export interface RestockLog {
  id: string;
  productId: string;
  productName: string;
  quantityAdded: number;
  previousStock: number;
  newStock: number;
  supplierNote: string;
  createdAt: string;
  recordedBy: string;
}
