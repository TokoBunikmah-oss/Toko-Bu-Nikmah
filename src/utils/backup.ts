import { PRODUCT_CATEGORIES, PRODUCT_UNITS } from '../data/initialData';
import {
  Category,
  DiscountType,
  PaymentMethod,
  Product,
  RestockLog,
  StaffAccount,
  Transaction,
  UnitType,
  UserRole,
} from '../types/pos';

export interface PosBackupData {
  products: Product[];
  transactions: Transaction[];
  restockLogs: RestockLog[];
  staffAccounts: StaffAccount[];
}

export interface PosBackupPayload {
  appName: 'TOKO BU NIKMAH';
  backupVersion: 1;
  exportedAt: string;
  data: PosBackupData;
}

export type BackupRestoreMode = 'merge' | 'replace';

const VALID_CATEGORIES = new Set<string>(PRODUCT_CATEGORIES);
const VALID_UNITS = new Set<string>(PRODUCT_UNITS);
const VALID_ROLES = new Set<string>(['kasir', 'admin']);
const VALID_PAYMENT_METHODS = new Set<string>(['Tunai', 'QRIS', 'E-Wallet', 'Kartu']);
const VALID_DISCOUNT_TYPES = new Set<string>(['nominal', 'percent']);

function sanitizeImageUrl(url: unknown): string | undefined {
  if (typeof url !== 'string') return undefined;
  const trimmed = url.trim();
  if (
    trimmed.startsWith('/') ||
    trimmed.startsWith('https://') ||
    trimmed.startsWith('http://') ||
    trimmed.startsWith('data:image/')
  ) {
    return trimmed;
  }
  return undefined;
}

export function createBackupPayload(data: PosBackupData): PosBackupPayload {
  return {
    appName: 'TOKO BU NIKMAH',
    backupVersion: 1,
    exportedAt: new Date().toISOString(),
    data,
  };
}

export function downloadBackupFile(data: PosBackupData): string {
  const payload = createBackupPayload(data);
  const jsonText = JSON.stringify(payload, null, 2);
  const blob = new Blob([jsonText], { type: 'application/json;charset=utf-8;' });
  const url = URL.createObjectURL(blob);

  const now = new Date();
  const pad = (n: number) => String(n).padStart(2, '0');
  const stamp = `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}-${pad(now.getHours())}${pad(now.getMinutes())}`;

  const link = document.createElement('a');
  link.href = url;
  link.download = `backup-toko-bu-nikmah-${stamp}.json`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);

  return payload.exportedAt;
}

export function parseAndValidateBackupJson(rawText: string): {
  payload: PosBackupPayload | null;
  error: string | null;
} {
  let parsed: unknown;
  try {
    parsed = JSON.parse(rawText);
  } catch {
    return {
      payload: null,
      error: 'Format file bukan JSON yang valid. Pilih file hasil backup .json aplikasi ini.',
    };
  }

  if (!parsed || typeof parsed !== 'object') {
    return { payload: null, error: 'Struktur file backup tidak dikenali.' };
  }

  const root = parsed as Record<string, unknown>;
  const dataSource =
    root.data && typeof root.data === 'object'
      ? (root.data as Record<string, unknown>)
      : root;

  const rawProducts = dataSource.products;
  const rawTransactions = dataSource.transactions;
  const rawRestockLogs = dataSource.restockLogs;
  const rawStaff = dataSource.staffAccounts;

  if (
    !Array.isArray(rawProducts) &&
    !Array.isArray(rawTransactions) &&
    !Array.isArray(rawRestockLogs) &&
    !Array.isArray(rawStaff)
  ) {
    return {
      payload: null,
      error: 'File backup tidak memiliki data produk, transaksi, stok, atau akun petugas.',
    };
  }

  const products: Product[] = Array.isArray(rawProducts)
    ? rawProducts
        .filter((item): item is Record<string, unknown> => Boolean(item && typeof item === 'object'))
        .filter((item) => typeof item.id === 'string' && typeof item.name === 'string' && item.name.trim().length > 0)
        .map((item) => {
          const category = VALID_CATEGORIES.has(String(item.category))
            ? (String(item.category) as Category)
            : 'Sembako';
          const unit = VALID_UNITS.has(String(item.unit))
            ? (String(item.unit) as UnitType)
            : 'Pcs';

          return {
            id: String(item.id),
            barcode: typeof item.barcode === 'string' && item.barcode.trim() ? item.barcode.trim() : String(item.id),
            name: String(item.name).trim(),
            category,
            costPrice: Math.max(0, Math.round(Number(item.costPrice) || 0)),
            sellPrice: Math.max(0, Math.round(Number(item.sellPrice) || 0)),
            stock: Math.max(0, Math.round(Number(item.stock) || 0)),
            minStock: Math.max(0, Math.round(Number(item.minStock) || 0)),
            unit,
            imageUrl: sanitizeImageUrl(item.imageUrl),
            updatedAt:
              typeof item.updatedAt === 'string' ? item.updatedAt : new Date().toISOString(),
          };
        })
    : [];

  const transactions: Transaction[] = Array.isArray(rawTransactions)
    ? rawTransactions
        .filter((item): item is Record<string, unknown> => Boolean(item && typeof item === 'object'))
        .filter(
          (item) =>
            typeof item.id === 'string' &&
            typeof item.invoiceNumber === 'string' &&
            Array.isArray(item.items)
        )
        .map((item) => {
          const discountType: DiscountType = VALID_DISCOUNT_TYPES.has(String(item.discountType))
            ? (String(item.discountType) as DiscountType)
            : 'nominal';
          const paymentMethod: PaymentMethod = VALID_PAYMENT_METHODS.has(String(item.paymentMethod))
            ? (String(item.paymentMethod) as PaymentMethod)
            : 'Tunai';

          return {
            id: String(item.id),
            invoiceNumber: String(item.invoiceNumber),
            createdAt:
              typeof item.createdAt === 'string' ? item.createdAt : new Date().toISOString(),
            cashierName:
              typeof item.cashierName === 'string' ? item.cashierName : 'Kasir Toko',
            items: (item.items as Transaction['items']).map((line) => ({
              productId: String(line.productId ?? ''),
              barcode: String(line.barcode ?? ''),
              name: String(line.name ?? 'Produk'),
              unit: VALID_UNITS.has(String(line.unit)) ? (String(line.unit) as UnitType) : 'Pcs',
              costPrice: Math.max(0, Math.round(Number(line.costPrice) || 0)),
              sellPrice: Math.max(0, Math.round(Number(line.sellPrice) || 0)),
              quantity: Math.max(1, Math.round(Number(line.quantity) || 1)),
              subtotal: Math.max(0, Math.round(Number(line.subtotal) || 0)),
            })),
            subtotal: Math.max(0, Math.round(Number(item.subtotal) || 0)),
            discountType,
            discountValue: Math.max(0, Math.round(Number(item.discountValue) || 0)),
            discountAmount: Math.max(0, Math.round(Number(item.discountAmount) || 0)),
            total: Math.max(0, Math.round(Number(item.total) || 0)),
            paymentMethod,
            eWalletProvider:
              item.eWalletProvider === 'OVO' ||
              item.eWalletProvider === 'DANA' ||
              item.eWalletProvider === 'GoPay'
                ? item.eWalletProvider
                : undefined,
            cardLast4: typeof item.cardLast4 === 'string' ? item.cardLast4 : undefined,
            cashReceived: Math.max(0, Math.round(Number(item.cashReceived) || 0)),
            changeAmount: Math.max(0, Math.round(Number(item.changeAmount) || 0)),
            note: typeof item.note === 'string' ? item.note : undefined,
          };
        })
    : [];

  const restockLogs: RestockLog[] = Array.isArray(rawRestockLogs)
    ? rawRestockLogs
        .filter((item): item is Record<string, unknown> => Boolean(item && typeof item === 'object'))
        .filter((item) => typeof item.id === 'string' && typeof item.productName === 'string')
        .map((item) => ({
          id: String(item.id),
          productId: typeof item.productId === 'string' ? item.productId : '',
          productName: String(item.productName),
          quantityAdded: Math.max(1, Math.round(Number(item.quantityAdded) || 1)),
          previousStock: Math.max(0, Math.round(Number(item.previousStock) || 0)),
          newStock: Math.max(0, Math.round(Number(item.newStock) || 0)),
          supplierNote: typeof item.supplierNote === 'string' ? item.supplierNote : '-',
          createdAt:
            typeof item.createdAt === 'string' ? item.createdAt : new Date().toISOString(),
          recordedBy: typeof item.recordedBy === 'string' ? item.recordedBy : 'Admin',
        }))
    : [];

  const staffAccounts: StaffAccount[] = Array.isArray(rawStaff)
    ? rawStaff
        .filter((item): item is Record<string, unknown> => Boolean(item && typeof item === 'object'))
        .filter(
          (item) =>
            typeof item.id === 'string' &&
            typeof item.username === 'string' &&
            typeof item.name === 'string' &&
            typeof item.pin === 'string' &&
            item.pin.length >= 4
        )
        .map((item) => ({
          id: String(item.id),
          username: String(item.username).trim(),
          name: String(item.name).trim(),
          phone: typeof item.phone === 'string' ? item.phone : '-',
          role: VALID_ROLES.has(String(item.role)) ? (String(item.role) as UserRole) : 'kasir',
          pin: String(item.pin),
          createdAt:
            typeof item.createdAt === 'string' ? item.createdAt : new Date().toISOString(),
        }))
    : [];

  if (
    products.length === 0 &&
    transactions.length === 0 &&
    restockLogs.length === 0 &&
    staffAccounts.length === 0
  ) {
    return {
      payload: null,
      error: 'Tidak ditemukan data valid di dalam file backup ini.',
    };
  }

  return {
    payload: {
      appName: 'TOKO BU NIKMAH',
      backupVersion: 1,
      exportedAt:
        typeof root.exportedAt === 'string' ? root.exportedAt : new Date().toISOString(),
      data: {
        products,
        transactions,
        restockLogs,
        staffAccounts,
      },
    },
    error: null,
  };
}

export function mergeById<T extends { id: string }>(current: T[], incoming: T[]): T[] {
  const map = new Map<string, T>();
  current.forEach((item) => map.set(item.id, item));
  incoming.forEach((item) => map.set(item.id, item));
  return Array.from(map.values());
}
