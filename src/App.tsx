import { useEffect, useMemo, useState } from 'react';
import { CheckCircle2, Info, XCircle } from 'lucide-react';
import { AdminDashboard } from './components/AdminDashboard';
import { InventoryManager } from './components/InventoryManager';
import { LoginScreen } from './components/LoginScreen';
import { LowStockNotificationModal } from './components/LowStockNotificationModal';
import { AppShell, AppTab } from './components/Navbar';
import { PosSubView, PosTerminal } from './components/PosTerminal';
import { ProfileView } from './components/ProfileView';
import { ReceiptModal } from './components/ReceiptModal';
import { RestockModal } from './components/RestockModal';
import { OnboardingScreen, SplashScreen } from './components/SplashAndOnboarding';
import { TransactionHistory } from './components/TransactionHistory';
import { INITIAL_STAFF_ACCOUNTS, PRODUCT_CATEGORIES } from './data/initialData';
import { isSupabaseConfigured } from './lib/supabase';
import {
  dbClearAllProducts,
  dbClearAllRestockLogs,
  dbClearAllTransactions,
  dbCompleteTransaction,
  dbDeleteCustomCategory,
  dbDeleteProduct,
  dbDeleteRestockLog,
  dbDeleteStaffAccount,
  dbDeleteTransaction,
  dbImportBackupData,
  dbInsertStaffAccount,
  dbRecordRestock,
  dbUpdateStaffAccount,
  dbUpsertCustomCategory,
  dbUpsertProduct,
  loadAllPosDataFromSupabase,
} from './services/posDatabase';
import {
  CartItem,
  DiscountType,
  EWalletProvider,
  PaymentMethod,
  Product,
  RestockLog,
  StaffAccount,
  Transaction,
  UserRole,
  UserSession,
} from './types/pos';
import {
  BackupRestoreMode,
  PosBackupPayload,
  downloadBackupFile,
  mergeById,
} from './utils/backup';
import { generateInvoiceNumber, toLocalDateKey } from './utils/format';

const STORAGE_KEYS = {
  products: 'bunikmah_pos_products_v3',
  transactions: 'bunikmah_pos_transactions_v4',
  restockLogs: 'bunikmah_pos_restocks_v4',
  customCategories: 'bunikmah_pos_custom_categories_v1',
  staff: 'bunikmah_pos_staff_v1',
  session: 'bunikmah_pos_session_v1',
  lastBackup: 'bunikmah_pos_last_backup_v1',
};

function loadFromStorage<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

type AuthStage = 'splash' | 'onboarding' | 'auth' | 'app';

interface ToastState {
  id: number;
  message: string;
  type: 'success' | 'error' | 'info';
}

export default function App() {
  const [session, setSession] = useState<UserSession | null>(() =>
    loadFromStorage<UserSession | null>(STORAGE_KEYS.session, null)
  );
  const [authStage, setAuthStage] = useState<AuthStage>(() =>
    session ? 'app' : 'splash'
  );

  const [activeTab, setActiveTab] = useState<AppTab>('pos');
  const [posSubView, setPosSubView] = useState<PosSubView>('home');
  const [inventoryFilter, setInventoryFilter] = useState<'all' | 'low'>('all');

  const [staffAccounts, setStaffAccounts] = useState<StaffAccount[]>(() =>
    loadFromStorage<StaffAccount[]>(STORAGE_KEYS.staff, INITIAL_STAFF_ACCOUNTS)
  );

  const [products, setProducts] = useState<Product[]>(() =>
    loadFromStorage<Product[]>(STORAGE_KEYS.products, [])
  );

  const [transactions, setTransactions] = useState<Transaction[]>(() =>
    loadFromStorage<Transaction[]>(STORAGE_KEYS.transactions, [])
  );
  const [restockLogs, setRestockLogs] = useState<RestockLog[]>(() =>
    loadFromStorage<RestockLog[]>(STORAGE_KEYS.restockLogs, [])
  );
  const [customCategories, setCustomCategories] = useState<string[]>(() => {
    const raw = loadFromStorage<unknown>(STORAGE_KEYS.customCategories, []);
    if (!Array.isArray(raw)) return [];
    return raw.filter((item): item is string => typeof item === 'string' && item.trim().length > 0);
  });

  const [activeReceipt, setActiveReceipt] = useState<{
    trx: Transaction;
    isReprint: boolean;
  } | null>(null);
  const [restockTarget, setRestockTarget] = useState<Product | null>(null);
  const [isNotifOpen, setIsNotifOpen] = useState(false);
  const [loginInitialMode, setLoginInitialMode] = useState<'login' | 'register'>('login');
  const [lastBackupAt, setLastBackupAt] = useState<string | null>(() =>
    loadFromStorage<string | null>(STORAGE_KEYS.lastBackup, null)
  );
  const [toast, setToast] = useState<ToastState | null>(null);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.products, JSON.stringify(products));
    } catch {
      // Ignore quota errors
    }
  }, [products]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.transactions, JSON.stringify(transactions));
    } catch {
      // Ignore quota errors
    }
  }, [transactions]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.restockLogs, JSON.stringify(restockLogs));
    } catch {
      // Ignore quota errors
    }
  }, [restockLogs]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.staff, JSON.stringify(staffAccounts));
    } catch {
      // Ignore quota errors
    }
  }, [staffAccounts]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.customCategories, JSON.stringify(customCategories));
    } catch {
      // Ignore quota errors
    }
  }, [customCategories]);

  useEffect(() => {
    try {
      if (session) {
        localStorage.setItem(STORAGE_KEYS.session, JSON.stringify(session));
      } else {
        localStorage.removeItem(STORAGE_KEYS.session);
      }
    } catch {
      // Ignore quota errors
    }
  }, [session]);

  const notify = (message: string, type: 'success' | 'error' | 'info' = 'success') => {
    const id = Date.now();
    setToast({ id, message, type });
    setTimeout(() => {
      setToast((prev) => (prev?.id === id ? null : prev));
    }, 3400);
  };

  useEffect(() => {
    if (!isSupabaseConfigured) return;

    let cancelled = false;
    void loadAllPosDataFromSupabase().then((data) => {
      if (cancelled || !data) return;
      if (data.error) {
        notify(`Gagal sinkronisasi Supabase: ${data.error}`, 'error');
        return;
      }
      setStaffAccounts(data.staffAccounts);
      setProducts(data.products);
      setTransactions(data.transactions);
      setRestockLogs(data.restockLogs);

      if (data.customCategories.length > 0 || data.products.length > 0) {
        setCustomCategories((prev) => {
          const merged = [...prev];
          const addIfMissing = (catName: string) => {
            const clean = catName.trim();
            if (!clean) return;
            const isDefault = PRODUCT_CATEGORIES.some(
              (d) => d.toLowerCase() === clean.toLowerCase()
            );
            const alreadyInMerged = merged.some(
              (m) => m.toLowerCase() === clean.toLowerCase()
            );
            if (!isDefault && !alreadyInMerged) {
              merged.push(clean);
            }
          };
          data.customCategories.forEach(addIfMissing);
          data.products.forEach((p) => addIfMissing(p.category));
          return merged;
        });
      }

      setSession((prevSession) => {
        if (!prevSession) return prevSession;
        const matched = data.staffAccounts.find(
          (st) => st.username.toLowerCase() === prevSession.username.toLowerCase()
        );
        if (!matched) return prevSession;
        return {
          username: matched.username,
          name: matched.name,
          role: matched.role,
        };
      });
    });

    return () => {
      cancelled = true;
    };
  }, []);

  const lowStockCount = useMemo(
    () => products.filter((p) => p.stock <= p.minStock).length,
    [products]
  );

  const categories = useMemo(() => {
    const merged: string[] = [...PRODUCT_CATEGORIES];
    const pushUnique = (cat: string) => {
      const clean = cat.trim();
      if (!clean) return;
      if (!merged.some((m) => m.toLowerCase() === clean.toLowerCase())) {
        merged.push(clean);
      }
    };
    customCategories.forEach(pushUnique);
    products.forEach((p) => pushUnique(p.category));
    return merged;
  }, [customCategories, products]);

  const handleAddCategory = (rawName: string): boolean => {
    const clean = rawName.trim();
    if (!clean) {
      notify('Nama kategori tidak boleh kosong.', 'error');
      return false;
    }
    const exists = categories.some((c) => c.toLowerCase() === clean.toLowerCase());
    if (exists) {
      notify(`Kategori "${clean}" sudah ada.`, 'info');
      return false;
    }
    setCustomCategories((prev) => [...prev, clean]);
    notify(`Kategori "${clean}" berhasil ditambahkan.`, 'success');

    void dbUpsertCustomCategory(clean);
    return true;
  };

  const handleDeleteCategory = (name: string) => {
    setCustomCategories((prev) => prev.filter((c) => c !== name));
    notify(`Kategori "${name}" dihapus.`, 'info');
    void dbDeleteCustomCategory(name);
  };

  const handleLogin = (newSession: UserSession) => {
    setSession(newSession);
    setAuthStage('app');
    if (newSession.role === 'admin') {
      setActiveTab('dashboard');
    } else {
      setActiveTab('pos');
      setPosSubView('home');
    }
    notify(`Selamat datang, ${newSession.name}`, 'success');
  };

  const handleRegisterStaff = (accountData: Omit<StaffAccount, 'id' | 'createdAt'>): StaffAccount => {
    const newAccount: StaffAccount = {
      ...accountData,
      id: `stf-${Date.now()}`,
      createdAt: new Date().toISOString(),
    };
    setStaffAccounts((prev) => [...prev, newAccount]);
    notify(`Akun petugas "${newAccount.name}" berhasil disimpan.`, 'success');

    void dbInsertStaffAccount(newAccount).then(({ error }) => {
      if (error) {
        notify(`Gagal menyimpan akun ke Supabase: ${error}`, 'error');
      }
    });

    return newAccount;
  };

  const handleUpdateStaffAccount = (
    accountId: string,
    updates: Pick<StaffAccount, 'name' | 'username' | 'phone' | 'role' | 'pin'>
  ) => {
    const prevAcc = staffAccounts.find((a) => a.id === accountId);
    setStaffAccounts((prev) =>
      prev.map((acc) => (acc.id === accountId ? { ...acc, ...updates } : acc))
    );

    if (
      session &&
      prevAcc &&
      prevAcc.username.toLowerCase() === session.username.toLowerCase()
    ) {
      setSession({
        username: updates.username,
        name: updates.name,
        role: updates.role,
      });
    }

    notify(`Data akun "${updates.name}" berhasil diperbarui.`, 'success');

    void dbUpdateStaffAccount(accountId, updates).then(({ error }) => {
      if (error) {
        notify(`Gagal memperbarui akun di Supabase: ${error}`, 'error');
      }
    });
  };

  const handleDeleteStaffAccount = (accountId: string) => {
    const target = staffAccounts.find((a) => a.id === accountId);
    if (!target) return;
    setStaffAccounts((prev) => prev.filter((a) => a.id !== accountId));
    notify(`Akun "${target.name}" berhasil dihapus.`, 'info');

    void dbDeleteStaffAccount(accountId).then(({ error }) => {
      if (error) {
        notify(`Gagal menghapus akun di Supabase: ${error}`, 'error');
      }
    });
  };

  const handleSwitchToAccount = (account: StaffAccount) => {
    setSession({
      username: account.username,
      name: account.name,
      role: account.role,
    });
    if (account.role === 'kasir') {
      setActiveTab('pos');
      setPosSubView('home');
    }
    notify(`Beralih ke akun ${account.name}`, 'info');
  };

  const handleSwitchRole = (role: UserRole) => {
    if (!session) return;
    const matched = staffAccounts.find((a) => a.role === role);
    if (role === 'kasir') {
      setSession({
        username: matched?.username ?? 'kasir',
        name: matched?.name ?? 'Siti (Kasir)',
        role: 'kasir',
      });
      setActiveTab('pos');
      setPosSubView('home');
      notify('Beralih ke mode Kasir (POS)', 'info');
    } else {
      setSession({
        username: matched?.username ?? 'bunikmah',
        name: matched?.name ?? 'Bu Nikmah (Admin)',
        role: 'admin',
      });
      notify('Beralih ke mode Admin / Pemilik Toko', 'info');
    }
  };

  const handleSelectTab = (tab: AppTab) => {
    if (tab === 'pos') {
      setActiveTab('pos');
      setPosSubView('home');
    } else if (tab === 'categories') {
      setActiveTab('categories');
      setPosSubView('categories');
    } else if (tab === 'inventory') {
      setInventoryFilter('all');
      setActiveTab('inventory');
    } else {
      setActiveTab(tab);
    }
  };

  const handleLogout = () => {
    setLoginInitialMode('login');
    setSession(null);
    setAuthStage('auth');
  };

  const handleCompleteTransaction = (payload: {
    items: CartItem[];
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
  }) => {
    const nowIso = new Date().toISOString();
    const todayKey = toLocalDateKey(nowIso);
    const todayCount = transactions.filter((t) => toLocalDateKey(t.createdAt) === todayKey).length;
    const invoiceNumber = generateInvoiceNumber(todayCount + 1);

    const newTrx: Transaction = {
      id: `trx-${Date.now()}`,
      invoiceNumber,
      createdAt: nowIso,
      cashierName: session?.name ?? 'Siti (Kasir)',
      items: payload.items.map((item) => ({
        productId: item.product.id,
        barcode: item.product.barcode,
        name: item.product.name,
        unit: item.product.unit,
        costPrice: item.product.costPrice,
        sellPrice: item.product.sellPrice,
        quantity: item.quantity,
        subtotal: item.product.sellPrice * item.quantity,
      })),
      subtotal: payload.subtotal,
      discountType: payload.discountType,
      discountValue: payload.discountValue,
      discountAmount: payload.discountAmount,
      total: payload.total,
      paymentMethod: payload.paymentMethod,
      eWalletProvider: payload.eWalletProvider,
      cardLast4: payload.cardLast4,
      cashReceived: payload.cashReceived,
      changeAmount: payload.changeAmount,
      note: payload.note,
    };

    const soldMap = new Map<string, number>();
    payload.items.forEach((item) => {
      soldMap.set(item.product.id, (soldMap.get(item.product.id) ?? 0) + item.quantity);
    });

    const stockUpdates: Array<{ productId: string; newStock: number; updatedAt: string }> = [];
    products.forEach((prod) => {
      const soldQty = soldMap.get(prod.id);
      if (soldQty) {
        stockUpdates.push({
          productId: prod.id,
          newStock: Math.max(0, prod.stock - soldQty),
          updatedAt: nowIso,
        });
      }
    });

    setProducts((prev) =>
      prev.map((prod) => {
        const soldQty = soldMap.get(prod.id);
        if (!soldQty) return prod;
        return {
          ...prod,
          stock: Math.max(0, prod.stock - soldQty),
          updatedAt: nowIso,
        };
      })
    );

    setTransactions((prev) => [newTrx, ...prev]);
    setActiveReceipt({ trx: newTrx, isReprint: false });
    notify(`Transaksi ${invoiceNumber} berhasil disimpan.`, 'success');

    void dbCompleteTransaction(newTrx, stockUpdates).then(({ error }) => {
      if (error) {
        notify(`Gagal menyimpan transaksi ke Supabase: ${error}`, 'error');
      }
    });
  };

  const handleDeleteTransaction = (transactionId: string) => {
    const target = transactions.find((t) => t.id === transactionId);
    setTransactions((prev) => prev.filter((t) => t.id !== transactionId));
    if (target) {
      notify(`Transaksi ${target.invoiceNumber} dihapus.`, 'info');
    }

    void dbDeleteTransaction(transactionId).then(({ error }) => {
      if (error) {
        notify(error, 'error');
      }
    });
  };

  const handleClearAllTransactions = () => {
    const countBefore = transactions.length;
    setTransactions([]);
    notify('Seluruh riwayat transaksi berhasil dihapus.', 'info');

    void dbClearAllTransactions(countBefore).then(({ error }) => {
      if (error) {
        notify(error, 'error');
      }
    });
  };

  const handleSaveProduct = (
    productData: Omit<Product, 'id' | 'updatedAt'>,
    editingId?: string
  ) => {
    const nowIso = new Date().toISOString();
    let savedProduct: Product;
    if (editingId) {
      savedProduct = {
        ...productData,
        id: editingId,
        updatedAt: nowIso,
      };
      setProducts((prev) =>
        prev.map((p) => (p.id === editingId ? savedProduct : p))
      );
      notify(`Produk "${productData.name}" diperbarui.`, 'success');
    } else {
      savedProduct = {
        ...productData,
        id: `prd-${Date.now()}`,
        updatedAt: nowIso,
      };
      setProducts((prev) => [savedProduct, ...prev]);
      notify(`Produk baru "${productData.name}" ditambahkan.`, 'success');
    }

    void dbUpsertProduct(savedProduct).then(({ error }) => {
      if (error) {
        notify(`Gagal menyimpan produk ke Supabase: ${error}`, 'error');
      }
    });
  };

  const handleDeleteProduct = (productId: string) => {
    const target = products.find((p) => p.id === productId);
    setProducts((prev) => prev.filter((p) => p.id !== productId));
    if (target) {
      notify(`Produk "${target.name}" dihapus.`, 'info');
    }

    void dbDeleteProduct(productId).then(({ error }) => {
      if (error) {
        notify(`Gagal menghapus produk di Supabase: ${error}`, 'error');
      }
    });
  };

  const handleConfirmRestock = (payload: {
    productId: string;
    quantityAdded: number;
    newCostPrice?: number;
    supplierNote: string;
  }) => {
    const target = products.find((p) => p.id === payload.productId);
    if (!target) return;

    const nowIso = new Date().toISOString();
    const newStock = target.stock + payload.quantityAdded;
    const nextCostPrice = payload.newCostPrice ?? target.costPrice;

    setProducts((prev) =>
      prev.map((p) =>
        p.id === payload.productId
          ? {
              ...p,
              stock: newStock,
              costPrice: nextCostPrice,
              updatedAt: nowIso,
            }
          : p
      )
    );

    const newLog: RestockLog = {
      id: `rst-${Date.now()}`,
      productId: target.id,
      productName: target.name,
      quantityAdded: payload.quantityAdded,
      previousStock: target.stock,
      newStock,
      supplierNote: payload.supplierNote,
      createdAt: nowIso,
      recordedBy: session?.name ?? 'Bu Nikmah (Admin)',
    };

    setRestockLogs((prev) => [newLog, ...prev]);
    notify(
      `Stok "${target.name}" bertambah +${payload.quantityAdded} ${target.unit} (Total: ${newStock}).`,
      'success'
    );

    void dbRecordRestock(newLog, {
      productId: target.id,
      newStock,
      costPrice: nextCostPrice,
      updatedAt: nowIso,
    }).then(({ error }) => {
      if (error) {
        notify(`Gagal menyimpan stok masuk ke Supabase: ${error}`, 'error');
      }
    });
  };

  const handleDeleteRestockLog = (logId: string) => {
    setRestockLogs((prev) => prev.filter((l) => l.id !== logId));
    notify('Catatan stok masuk dihapus.', 'info');

    void dbDeleteRestockLog(logId).then(({ error }) => {
      if (error) {
        notify(error, 'error');
      }
    });
  };

  const handleClearRestockLogs = () => {
    const countBefore = restockLogs.length;
    setRestockLogs([]);
    notify('Seluruh riwayat stok masuk berhasil dihapus.', 'info');

    void dbClearAllRestockLogs(countBefore).then(({ error }) => {
      if (error) {
        notify(error, 'error');
      }
    });
  };

  const handleExportBackup = () => {
    const exportedAt = downloadBackupFile({
      products,
      transactions,
      restockLogs,
      staffAccounts,
    });
    setLastBackupAt(exportedAt);
    try {
      localStorage.setItem(STORAGE_KEYS.lastBackup, JSON.stringify(exportedAt));
    } catch {
      // Ignore quota errors
    }
    notify('File backup JSON berhasil diunduh.', 'success');
  };

  const handleImportBackup = (payload: PosBackupPayload, mode: BackupRestoreMode) => {
    const incoming = payload.data;

    const nextProducts =
      mode === 'merge'
        ? mergeById(products, incoming.products)
        : incoming.products.length > 0
          ? incoming.products
          : products;

    const nextTransactions =
      mode === 'merge'
        ? mergeById(transactions, incoming.transactions).sort(
            (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
          )
        : incoming.transactions;

    const nextRestockLogs =
      mode === 'merge'
        ? mergeById(restockLogs, incoming.restockLogs).sort(
            (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
          )
        : incoming.restockLogs;

    const nextStaff =
      mode === 'merge'
        ? mergeById(staffAccounts, incoming.staffAccounts)
        : incoming.staffAccounts.length > 0
          ? incoming.staffAccounts
          : staffAccounts;

    setProducts(nextProducts);
    setTransactions(nextTransactions);
    setRestockLogs(nextRestockLogs);
    setStaffAccounts(nextStaff);

    notify(
      mode === 'merge'
        ? `Data berhasil digabungkan (${nextProducts.length} produk, ${nextTransactions.length} transaksi).`
        : `Data berhasil dipulihkan dari backup (${nextProducts.length} produk, ${nextTransactions.length} transaksi).`,
      'success'
    );

    void dbImportBackupData({
      products: nextProducts,
      transactions: nextTransactions,
      restockLogs: nextRestockLogs,
      staffAccounts: nextStaff,
    }).then(({ error }) => {
      if (error) {
        notify(`Data dipulihkan lokal, namun gagal sinkron ke Supabase: ${error}`, 'error');
      }
    });
  };

  const handleClearStoreData = () => {
    const trxCountBefore = transactions.length;
    const restockCountBefore = restockLogs.length;
    setProducts([]);
    setTransactions([]);
    setRestockLogs([]);
    notify('Seluruh data produk, stok, dan transaksi berhasil dikosongkan.', 'info');

    void Promise.all([
      dbClearAllProducts(),
      dbClearAllTransactions(trxCountBefore),
      dbClearAllRestockLogs(restockCountBefore),
    ]).then((results) => {
      const firstErr = results.find((r) => r.error)?.error;
      if (firstErr) {
        notify(`Data lokal kosong, namun sinkronisasi Supabase perlu dicek: ${firstErr}`, 'error');
      }
    });
  };

  // Screen 1: Splash Screen
  if (authStage === 'splash') {
    return (
      <SplashScreen
        onFinish={() => setAuthStage('onboarding')}
      />
    );
  }

  // Screen 2: Onboarding
  if (authStage === 'onboarding') {
    return (
      <OnboardingScreen
        onStart={() => setAuthStage(session ? 'app' : 'auth')}
      />
    );
  }

  // Screen 3 & 4: Login & Staff Registration
  if (!session || authStage === 'auth') {
    return (
      <LoginScreen
        staffAccounts={staffAccounts}
        initialMode={loginInitialMode}
        onLogin={handleLogin}
        onRegisterStaff={handleRegisterStaff}
      />
    );
  }

  const isPosOrCategories = activeTab === 'pos' || activeTab === 'categories';

  return (
    <>
      <AppShell
        session={session}
        activeTab={activeTab}
        onSelectTab={handleSelectTab}
        onSwitchRole={handleSwitchRole}
        onLogout={handleLogout}
        lowStockCount={lowStockCount}
      >
        {isPosOrCategories && (
          <PosTerminal
            session={session}
            products={products}
            transactions={transactions}
            categories={categories}
            customCategories={customCategories}
            subView={posSubView}
            onChangeSubView={(sub) => {
              setPosSubView(sub);
              setActiveTab(sub === 'categories' ? 'categories' : 'pos');
            }}
            onAddCategory={handleAddCategory}
            onDeleteCategory={handleDeleteCategory}
            onSwitchRole={handleSwitchRole}
            onOpenNotifications={() => setIsNotifOpen(true)}
            onOpenInventory={(onlyLow) => {
              setInventoryFilter(onlyLow ? 'low' : 'all');
              setActiveTab('inventory');
            }}
            onOpenHistory={() => setActiveTab('history')}
            onCompleteTransaction={handleCompleteTransaction}
            onNotify={notify}
          />
        )}

        {activeTab === 'dashboard' && (
          <AdminDashboard
            products={products}
            transactions={transactions}
            onOpenInventory={(onlyLow) => {
              setInventoryFilter(onlyLow ? 'low' : 'all');
              setActiveTab('inventory');
            }}
            onOpenHistory={() => setActiveTab('history')}
            onOpenPos={() => {
              setActiveTab('pos');
              setPosSubView('home');
            }}
            onOpenAccounts={() => setActiveTab('profile')}
            onViewReceipt={(trx) => setActiveReceipt({ trx, isReprint: true })}
            onOpenRestock={(prod) => setRestockTarget(prod)}
          />
        )}

        {activeTab === 'inventory' && (
          <InventoryManager
            products={products}
            restockLogs={restockLogs}
            categories={categories}
            initialStockFilter={inventoryFilter}
            onAddCategory={handleAddCategory}
            onSaveProduct={handleSaveProduct}
            onDeleteProduct={handleDeleteProduct}
            onOpenRestock={(prod) => setRestockTarget(prod)}
            onDeleteRestockLog={handleDeleteRestockLog}
            onClearRestockLogs={handleClearRestockLogs}
          />
        )}

        {activeTab === 'history' && (
          <TransactionHistory
            transactions={transactions}
            onViewReceipt={(trx) => setActiveReceipt({ trx, isReprint: true })}
            onDeleteTransaction={handleDeleteTransaction}
            onClearAllTransactions={handleClearAllTransactions}
            onNotify={notify}
          />
        )}

        {activeTab === 'profile' && (
          <ProfileView
            session={session}
            staffAccounts={staffAccounts}
            lowStockCount={lowStockCount}
            backupStats={{
              productsCount: products.length,
              transactionsCount: transactions.length,
              restockLogsCount: restockLogs.length,
              staffCount: staffAccounts.length,
              lastBackupAt,
            }}
            onExportBackup={handleExportBackup}
            onImportBackup={handleImportBackup}
            onClearStoreData={handleClearStoreData}
            onNotify={notify}
            onSwitchRole={handleSwitchRole}
            onSwitchToAccount={handleSwitchToAccount}
            onAddAccount={(accData) => {
              handleRegisterStaff(accData);
            }}
            onUpdateAccount={handleUpdateStaffAccount}
            onDeleteAccount={handleDeleteStaffAccount}
            onOpenAdminDashboard={() => setActiveTab('dashboard')}
            onOpenInventory={() => {
              setInventoryFilter('all');
              setActiveTab('inventory');
            }}
            onOpenHistory={() => setActiveTab('history')}
            onOpenNotifications={() => setIsNotifOpen(true)}
            onPreviewOnboarding={() => setAuthStage('splash')}
            onLogout={handleLogout}
          />
        )}
      </AppShell>

      {/* Low Stock Notification Modal */}
      <LowStockNotificationModal
        isOpen={isNotifOpen}
        products={products}
        onClose={() => setIsNotifOpen(false)}
        onRestock={(prod) => setRestockTarget(prod)}
      />

      {/* Digital Receipt Modal */}
      <ReceiptModal
        transaction={activeReceipt?.trx ?? null}
        isReprint={activeReceipt?.isReprint ?? false}
        onClose={() => setActiveReceipt(null)}
      />

      {/* Quick Restock Modal */}
      <RestockModal
        product={restockTarget}
        onClose={() => setRestockTarget(null)}
        onConfirmRestock={handleConfirmRestock}
      />

      {/* Toast Notification */}
      {toast && (
        <div
          role="status"
          className="fixed bottom-32 lg:bottom-6 left-1/2 -translate-x-1/2 z-50 no-print"
        >
          <div
            className={`px-4 py-3 rounded-xl shadow-lg border flex items-center gap-2.5 text-xs sm:text-sm font-semibold whitespace-nowrap ${
              toast.type === 'success'
                ? 'bg-[#0F6B36] border-emerald-800 text-white'
                : toast.type === 'error'
                  ? 'bg-red-700 border-red-800 text-white'
                  : 'bg-slate-900 border-slate-800 text-white'
            }`}
          >
            {toast.type === 'success' && (
              <CheckCircle2 className="w-4 h-4 text-amber-300 shrink-0" />
            )}
            {toast.type === 'error' && <XCircle className="w-4 h-4 text-red-200 shrink-0" />}
            {toast.type === 'info' && <Info className="w-4 h-4 text-sky-300 shrink-0" />}
            <span>{toast.message}</span>
          </div>
        </div>
      )}
    </>
  );
}
