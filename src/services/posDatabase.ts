import { INITIAL_STAFF_ACCOUNTS } from '../data/initialData';
import { isSupabaseConfigured, supabase } from '../lib/supabase';
import {
  Category,
  DiscountType,
  EWalletProvider,
  PaymentMethod,
  Product,
  RestockLog,
  StaffAccount,
  Transaction,
  TransactionItem,
  UnitType,
  UserRole,
} from '../types/pos';

interface StaffAccountRow {
  id: string;
  username: string;
  name: string;
  phone: string;
  role: UserRole;
  pin: string;
  created_at: string;
}

interface ProductRow {
  id: string;
  barcode: string;
  name: string;
  category: Category;
  cost_price: number;
  sell_price: number;
  stock: number;
  min_stock: number;
  unit: UnitType;
  image_url: string | null;
  updated_at: string;
}

interface TransactionRow {
  id: string;
  invoice_number: string;
  created_at: string;
  cashier_name: string;
  items: TransactionItem[];
  subtotal: number;
  discount_type: DiscountType;
  discount_value: number;
  discount_amount: number;
  total: number;
  payment_method: PaymentMethod;
  e_wallet_provider: EWalletProvider | null;
  card_last4: string | null;
  cash_received: number;
  change_amount: number;
  note: string | null;
}

interface RestockLogRow {
  id: string;
  product_id: string;
  product_name: string;
  quantity_added: number;
  previous_stock: number;
  new_stock: number;
  supplier_note: string;
  created_at: string;
  recorded_by: string;
}

function rowToStaff(row: StaffAccountRow): StaffAccount {
  return {
    id: row.id,
    username: row.username,
    name: row.name,
    phone: row.phone,
    role: row.role,
    pin: row.pin,
    createdAt: row.created_at,
  };
}

function staffToRow(staff: StaffAccount): StaffAccountRow {
  return {
    id: staff.id,
    username: staff.username,
    name: staff.name,
    phone: staff.phone,
    role: staff.role,
    pin: staff.pin,
    created_at: staff.createdAt,
  };
}

function rowToProduct(row: ProductRow): Product {
  return {
    id: row.id,
    barcode: row.barcode,
    name: row.name,
    category: row.category,
    costPrice: Number(row.cost_price) || 0,
    sellPrice: Number(row.sell_price) || 0,
    stock: Number(row.stock) || 0,
    minStock: Number(row.min_stock) || 0,
    unit: row.unit,
    imageUrl: row.image_url ?? undefined,
    updatedAt: row.updated_at,
  };
}

function productToRow(prod: Product): ProductRow {
  return {
    id: prod.id,
    barcode: prod.barcode,
    name: prod.name,
    category: prod.category,
    cost_price: prod.costPrice,
    sell_price: prod.sellPrice,
    stock: prod.stock,
    min_stock: prod.minStock,
    unit: prod.unit,
    image_url: prod.imageUrl ?? null,
    updated_at: prod.updatedAt,
  };
}

function rowToTransaction(row: TransactionRow): Transaction {
  return {
    id: row.id,
    invoiceNumber: row.invoice_number,
    createdAt: row.created_at,
    cashierName: row.cashier_name,
    items: Array.isArray(row.items) ? row.items : [],
    subtotal: Number(row.subtotal) || 0,
    discountType: row.discount_type,
    discountValue: Number(row.discount_value) || 0,
    discountAmount: Number(row.discount_amount) || 0,
    total: Number(row.total) || 0,
    paymentMethod: row.payment_method,
    eWalletProvider: row.e_wallet_provider ?? undefined,
    cardLast4: row.card_last4 ?? undefined,
    cashReceived: Number(row.cash_received) || 0,
    changeAmount: Number(row.change_amount) || 0,
    note: row.note ?? undefined,
  };
}

function transactionToRow(trx: Transaction): TransactionRow {
  return {
    id: trx.id,
    invoice_number: trx.invoiceNumber,
    created_at: trx.createdAt,
    cashier_name: trx.cashierName,
    items: trx.items,
    subtotal: trx.subtotal,
    discount_type: trx.discountType,
    discount_value: trx.discountValue,
    discount_amount: trx.discountAmount,
    total: trx.total,
    payment_method: trx.paymentMethod,
    e_wallet_provider: trx.eWalletProvider ?? null,
    card_last4: trx.cardLast4 ?? null,
    cash_received: trx.cashReceived,
    change_amount: trx.changeAmount,
    note: trx.note ?? null,
  };
}

function rowToRestockLog(row: RestockLogRow): RestockLog {
  return {
    id: row.id,
    productId: row.product_id,
    productName: row.product_name,
    quantityAdded: Number(row.quantity_added) || 0,
    previousStock: Number(row.previous_stock) || 0,
    newStock: Number(row.new_stock) || 0,
    supplierNote: row.supplier_note,
    createdAt: row.created_at,
    recordedBy: row.recorded_by,
  };
}

function restockLogToRow(log: RestockLog): RestockLogRow {
  return {
    id: log.id,
    product_id: log.productId,
    product_name: log.productName,
    quantity_added: log.quantityAdded,
    previous_stock: log.previousStock,
    new_stock: log.newStock,
    supplier_note: log.supplierNote,
    created_at: log.createdAt,
    recorded_by: log.recordedBy,
  };
}

export interface LoadedPosData {
  staffAccounts: StaffAccount[];
  products: Product[];
  transactions: Transaction[];
  restockLogs: RestockLog[];
  customCategories: string[];
  error: string | null;
}

export async function loadAllPosDataFromSupabase(): Promise<LoadedPosData | null> {
  if (!isSupabaseConfigured || !supabase) return null;

  try {
    const [staffRes, productsRes, trxRes, restockRes, catRes] = await Promise.all([
      supabase.from('staff_accounts').select('*').order('created_at', { ascending: true }),
      supabase.from('products').select('*').order('name', { ascending: true }),
      supabase.from('transactions').select('*').order('created_at', { ascending: false }),
      supabase.from('restock_logs').select('*').order('created_at', { ascending: false }),
      supabase.from('product_categories').select('name').order('created_at', { ascending: true }),
    ]);

    const firstError =
      staffRes.error || productsRes.error || trxRes.error || restockRes.error;
    if (firstError) {
      return {
        staffAccounts: INITIAL_STAFF_ACCOUNTS,
        products: [],
        transactions: [],
        restockLogs: [],
        customCategories: [],
        error: firstError.message,
      };
    }

    let staffRows = (staffRes.data ?? []) as StaffAccountRow[];
    const productRows = (productsRes.data ?? []) as ProductRow[];
    const trxRows = (trxRes.data ?? []) as TransactionRow[];
    const restockRows = (restockRes.data ?? []) as RestockLogRow[];
    const customCategories =
      !catRes.error && Array.isArray(catRes.data)
        ? (catRes.data as Array<{ name?: unknown }>)
            .map((r) => (typeof r.name === 'string' ? r.name.trim() : ''))
            .filter((name) => name.length > 0)
        : [];

    // Seed initial data into Supabase automatically if tables are freshly created & empty
    if (staffRows.length === 0) {
      const seedRows = INITIAL_STAFF_ACCOUNTS.map(staffToRow);
      const { error: seedStaffErr } = await supabase
        .from('staff_accounts')
        .upsert(seedRows, { onConflict: 'id', ignoreDuplicates: true });
      if (!seedStaffErr) {
        staffRows = seedRows;
      }
    }

    return {
      staffAccounts: staffRows.map(rowToStaff),
      products: productRows.map(rowToProduct),
      transactions: trxRows.map(rowToTransaction),
      restockLogs: restockRows.map(rowToRestockLog),
      customCategories,
      error: null,
    };
  } catch (err) {
    return {
      staffAccounts: INITIAL_STAFF_ACCOUNTS,
      products: [],
      transactions: [],
      restockLogs: [],
      customCategories: [],
      error: err instanceof Error ? err.message : 'Gagal terhubung ke Supabase.',
    };
  }
}

export async function dbInsertStaffAccount(
  staff: StaffAccount
): Promise<{ error: string | null }> {
  if (!isSupabaseConfigured || !supabase) return { error: null };
  const { error } = await supabase.from('staff_accounts').insert(staffToRow(staff));
  return { error: error ? error.message : null };
}

export async function dbUpdateStaffAccount(
  id: string,
  updates: Pick<StaffAccount, 'name' | 'username' | 'phone' | 'role' | 'pin'>
): Promise<{ error: string | null }> {
  if (!isSupabaseConfigured || !supabase) return { error: null };
  const { error } = await supabase
    .from('staff_accounts')
    .update({
      name: updates.name,
      username: updates.username,
      phone: updates.phone,
      role: updates.role,
      pin: updates.pin,
    })
    .eq('id', id);
  return { error: error ? error.message : null };
}

export async function dbDeleteStaffAccount(id: string): Promise<{ error: string | null }> {
  if (!isSupabaseConfigured || !supabase) return { error: null };
  const { error } = await supabase.from('staff_accounts').delete().eq('id', id);
  return { error: error ? error.message : null };
}

export async function dbUpsertProduct(product: Product): Promise<{ error: string | null }> {
  if (!isSupabaseConfigured || !supabase) return { error: null };
  const { error } = await supabase
    .from('products')
    .upsert(productToRow(product), { onConflict: 'id' });
  return { error: error ? error.message : null };
}

export async function dbDeleteProduct(id: string): Promise<{ error: string | null }> {
  if (!isSupabaseConfigured || !supabase) return { error: null };
  const { error } = await supabase.from('products').delete().eq('id', id);
  return { error: error ? error.message : null };
}

export async function dbCompleteTransaction(
  trx: Transaction,
  stockUpdates: Array<{ productId: string; newStock: number; updatedAt: string }>
): Promise<{ error: string | null }> {
  if (!isSupabaseConfigured || !supabase) return { error: null };

  const { error: trxErr } = await supabase
    .from('transactions')
    .insert(transactionToRow(trx));

  if (trxErr) {
    return { error: trxErr.message };
  }

  const updateResults = await Promise.all(
    stockUpdates.map((upd) =>
      supabase!
        .from('products')
        .update({ stock: upd.newStock, updated_at: upd.updatedAt })
        .eq('id', upd.productId)
    )
  );

  const failedUpdate = updateResults.find((r) => r.error);
  return { error: failedUpdate?.error ? failedUpdate.error.message : null };
}

export async function dbRecordRestock(
  log: RestockLog,
  productUpdate: { productId: string; newStock: number; costPrice: number; updatedAt: string }
): Promise<{ error: string | null }> {
  if (!isSupabaseConfigured || !supabase) return { error: null };

  const [prodRes, logRes] = await Promise.all([
    supabase
      .from('products')
      .update({
        stock: productUpdate.newStock,
        cost_price: productUpdate.costPrice,
        updated_at: productUpdate.updatedAt,
      })
      .eq('id', productUpdate.productId),
    supabase.from('restock_logs').insert(restockLogToRow(log)),
  ]);

  const err = prodRes.error || logRes.error;
  return { error: err ? err.message : null };
}

export async function dbImportBackupData(payload: {
  products: Product[];
  transactions: Transaction[];
  restockLogs: RestockLog[];
  staffAccounts: StaffAccount[];
}): Promise<{ error: string | null }> {
  if (!isSupabaseConfigured || !supabase) return { error: null };

  const tasks: PromiseLike<{ error: { message: string } | null }>[] = [];

  if (payload.staffAccounts.length > 0) {
    tasks.push(
      supabase
        .from('staff_accounts')
        .upsert(payload.staffAccounts.map(staffToRow), { onConflict: 'id' })
        .then((res) => ({ error: res.error }))
    );
  }

  if (payload.products.length > 0) {
    tasks.push(
      supabase
        .from('products')
        .upsert(payload.products.map(productToRow), { onConflict: 'id' })
        .then((res) => ({ error: res.error }))
    );
  }

  // transactions & restock_logs use append-only RLS (INSERT only), so ignoreDuplicates avoids UPDATE
  if (payload.transactions.length > 0) {
    tasks.push(
      supabase
        .from('transactions')
        .upsert(payload.transactions.map(transactionToRow), {
          onConflict: 'id',
          ignoreDuplicates: true,
        })
        .then((res) => ({ error: res.error }))
    );
  }

  if (payload.restockLogs.length > 0) {
    tasks.push(
      supabase
        .from('restock_logs')
        .upsert(payload.restockLogs.map(restockLogToRow), {
          onConflict: 'id',
          ignoreDuplicates: true,
        })
        .then((res) => ({ error: res.error }))
    );
  }

  const results = await Promise.all(tasks);
  const firstErr = results.find((r) => r.error)?.error;
  return { error: firstErr ? firstErr.message : null };
}

export async function dbDeleteTransaction(id: string): Promise<{ error: string | null }> {
  if (!isSupabaseConfigured || !supabase) return { error: null };
  const { data, error } = await supabase
    .from('transactions')
    .delete()
    .eq('id', id)
    .select('id');
  if (error) return { error: error.message };
  if (!data || data.length === 0) {
    return {
      error:
        'Transaksi belum terhapus di Supabase (periksa kebijakan RLS DELETE pada tabel transactions).',
    };
  }
  return { error: null };
}

export async function dbClearAllTransactions(
  expectedCount: number
): Promise<{ error: string | null }> {
  if (!isSupabaseConfigured || !supabase) return { error: null };
  const { data, error } = await supabase
    .from('transactions')
    .delete()
    .neq('id', '')
    .select('id');
  if (error) return { error: error.message };
  if (expectedCount > 0 && (!data || data.length === 0)) {
    return {
      error:
        'Kebijakan RLS Supabase belum mengizinkan DELETE pada tabel transactions. Jalankan policy pos_transactions_delete di SQL Editor.',
    };
  }
  return { error: null };
}

export async function dbDeleteRestockLog(id: string): Promise<{ error: string | null }> {
  if (!isSupabaseConfigured || !supabase) return { error: null };
  const { data, error } = await supabase
    .from('restock_logs')
    .delete()
    .eq('id', id)
    .select('id');
  if (error) return { error: error.message };
  if (!data || data.length === 0) {
    return {
      error:
        'Riwayat stok belum terhapus di Supabase (periksa kebijakan RLS DELETE pada tabel restock_logs).',
    };
  }
  return { error: null };
}

export async function dbClearAllRestockLogs(
  expectedCount = 0
): Promise<{ error: string | null }> {
  if (!isSupabaseConfigured || !supabase) return { error: null };
  const { data, error } = await supabase
    .from('restock_logs')
    .delete()
    .neq('id', '')
    .select('id');
  if (error) return { error: error.message };
  if (expectedCount > 0 && (!data || data.length === 0)) {
    return {
      error:
        'Kebijakan RLS Supabase belum mengizinkan DELETE pada tabel restock_logs. Jalankan policy pos_restock_logs_delete di SQL Editor.',
    };
  }
  return { error: null };
}

export async function dbClearAllProducts(): Promise<{ error: string | null }> {
  if (!isSupabaseConfigured || !supabase) return { error: null };
  const { error } = await supabase.from('products').delete().neq('id', '');
  return { error: error ? error.message : null };
}

export async function dbUpsertCustomCategory(name: string): Promise<{ error: string | null }> {
  if (!isSupabaseConfigured || !supabase) return { error: null };
  const clean = name.trim();
  if (!clean) return { error: null };
  const { error } = await supabase
    .from('product_categories')
    .upsert({ name: clean }, { onConflict: 'name', ignoreDuplicates: true });
  return { error: error ? error.message : null };
}

export async function dbDeleteCustomCategory(name: string): Promise<{ error: string | null }> {
  if (!isSupabaseConfigured || !supabase) return { error: null };
  const { error } = await supabase.from('product_categories').delete().eq('name', name);
  return { error: error ? error.message : null };
}

