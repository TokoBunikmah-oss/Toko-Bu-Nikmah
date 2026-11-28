import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  Barcode,
  Bell,
  ChevronRight,
  FolderPlus,
  Minus,
  Plus,
  Search,
  ShoppingBag,
  ShoppingCart,
  Trash2,
  X,
} from 'lucide-react';
import {
  CartItem,
  Category,
  DiscountType,
  EWalletProvider,
  PaymentMethod,
  Product,
  Transaction,
  UserRole,
  UserSession,
} from '../types/pos';
import { formatRupiah, toLocalDateKey } from '../utils/format';
import { CategoryVisual } from './CategoryVisual';
import { PaymentModal } from './PaymentModal';
import { ProductThumbnail } from './ProductThumbnail';

export type PosSubView = 'home' | 'categories' | 'products';

interface PosTerminalProps {
  session: UserSession;
  products: Product[];
  transactions: Transaction[];
  categories: string[];
  customCategories: string[];
  subView: PosSubView;
  onChangeSubView: (view: PosSubView) => void;
  onAddCategory: (name: string) => boolean;
  onDeleteCategory: (name: string) => void;
  onSwitchRole: (role: UserRole) => void;
  onOpenNotifications: () => void;
  onOpenInventory: (onlyLow?: boolean) => void;
  onOpenHistory: () => void;
  onCompleteTransaction: (payload: {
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
  }) => void;
  onNotify: (message: string, type?: 'success' | 'error' | 'info') => void;
}

export function PosTerminal({
  session,
  products,
  transactions,
  categories,
  customCategories,
  subView,
  onChangeSubView,
  onAddCategory,
  onDeleteCategory,
  onSwitchRole,
  onOpenNotifications,
  onOpenInventory,
  onOpenHistory,
  onCompleteTransaction,
  onNotify,
}: PosTerminalProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [categorySearch, setCategorySearch] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<'Semua' | Category>('Semua');
  const [subFilter, setSubFilter] = useState<string>('Semua');
  const [isAddCategoryOpen, setIsAddCategoryOpen] = useState(false);
  const [newCategoryName, setNewCategoryName] = useState('');
  const [categoryFormError, setCategoryFormError] = useState('');

  const [cart, setCart] = useState<CartItem[]>([]);
  const [discountType, setDiscountType] = useState<DiscountType>('nominal');
  const [discountInput, setDiscountInput] = useState<string>('');
  const [note, setNote] = useState('');
  const [isPaymentOpen, setIsPaymentOpen] = useState(false);
  const [preferredMethod, setPreferredMethod] = useState<PaymentMethod>('Tunai');
  const [isMobileCartOpen, setIsMobileCartOpen] = useState(false);

  const searchInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'F2') {
        e.preventDefault();
        searchInputRef.current?.focus();
        searchInputRef.current?.select();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  const syncedCart = useMemo(() => {
    return cart
      .map((item) => {
        const latest = products.find((p) => p.id === item.product.id);
        if (!latest || latest.stock <= 0) return null;
        return {
          product: latest,
          quantity: Math.min(item.quantity, latest.stock),
        };
      })
      .filter((x): x is CartItem => x !== null);
  }, [cart, products]);

  const cartMap = useMemo(() => {
    const map = new Map<string, number>();
    syncedCart.forEach((item) => map.set(item.product.id, item.quantity));
    return map;
  }, [syncedCart]);

  const lowStockCount = useMemo(
    () => products.filter((p) => p.stock <= p.minStock).length,
    [products]
  );

  // Today's summary for Screen 5 banner
  const todayStats = useMemo(() => {
    const todayKey = toLocalDateKey(new Date().toISOString());
    const todayTrx = transactions.filter((t) => toLocalDateKey(t.createdAt) === todayKey);
    const revenue = todayTrx.reduce((s, t) => s + t.total, 0);
    return { count: todayTrx.length, revenue };
  }, [transactions]);

  // Top-selling products for Screen 5 "Produk Terlaris"
  const bestSellerProducts = useMemo(() => {
    const soldQty = new Map<string, number>();
    transactions.forEach((t) => {
      t.items.forEach((item) => {
        soldQty.set(item.productId, (soldQty.get(item.productId) ?? 0) + item.quantity);
      });
    });
    return [...products]
      .sort((a, b) => (soldQty.get(b.id) ?? 0) - (soldQty.get(a.id) ?? 0))
      .slice(0, 6);
  }, [products, transactions]);

  const filteredProducts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return products.filter((p) => {
      const matchCat = selectedCategory === 'Semua' || p.category === selectedCategory;
      if (!matchCat) return false;

      if (subFilter === 'Stok Aman' && p.stock <= p.minStock) return false;
      if (subFilter === 'Stok Menipis' && p.stock > p.minStock) return false;
      if (
        subFilter !== 'Semua' &&
        subFilter !== 'Stok Aman' &&
        subFilter !== 'Stok Menipis' &&
        !p.name.toLowerCase().includes(subFilter.toLowerCase())
      ) {
        return false;
      }

      if (!q) return true;
      return (
        p.name.toLowerCase().includes(q) ||
        p.barcode.toLowerCase().includes(q) ||
        p.category.toLowerCase().includes(q)
      );
    });
  }, [products, searchQuery, selectedCategory, subFilter]);

  const filteredCategories = useMemo(() => {
    const q = categorySearch.trim().toLowerCase();
    return categories
      .filter((cat) => cat.toLowerCase().includes(q))
      .map((cat) => ({
        name: cat,
        count: products.filter((p) => p.category === cat).length,
        isCustom: customCategories.includes(cat),
      }));
  }, [categories, customCategories, categorySearch, products]);

  const handleOpenAddCategory = () => {
    setNewCategoryName('');
    setCategoryFormError('');
    setIsAddCategoryOpen(true);
  };

  const handleSubmitAddCategory = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = newCategoryName.trim();
    if (!trimmed) {
      setCategoryFormError('Nama kategori wajib diisi.');
      return;
    }
    if (categories.some((c) => c.toLowerCase() === trimmed.toLowerCase())) {
      setCategoryFormError(`Kategori "${trimmed}" sudah ada.`);
      return;
    }
    const added = onAddCategory(trimmed);
    if (added) {
      setIsAddCategoryOpen(false);
      setNewCategoryName('');
      setCategoryFormError('');
    }
  };

  const addToCart = (product: Product) => {
    if (product.stock <= 0) {
      onNotify(`Stok "${product.name}" sedang habis.`, 'error');
      return;
    }

    setCart((prev) => {
      const existing = prev.find((i) => i.product.id === product.id);
      if (existing) {
        if (existing.quantity >= product.stock) {
          onNotify(`Maksimal stok tersedia (${product.stock} ${product.unit}) tercapai.`, 'info');
          return prev;
        }
        return prev.map((i) =>
          i.product.id === product.id ? { ...i, quantity: i.quantity + 1 } : i
        );
      }
      return [...prev, { product, quantity: 1 }];
    });
  };

  const updateCartQuantity = (productId: string, nextQty: number) => {
    const prod = products.find((p) => p.id === productId);
    if (!prod) return;

    if (nextQty <= 0) {
      setCart((prev) => prev.filter((i) => i.product.id !== productId));
      return;
    }

    const clampedQty = Math.min(nextQty, prod.stock);
    if (nextQty > prod.stock) {
      onNotify(`Stok ${prod.name} hanya tersisa ${prod.stock} ${prod.unit}.`, 'info');
    }

    setCart((prev) =>
      prev.map((i) => (i.product.id === productId ? { ...i, quantity: clampedQty } : i))
    );
  };

  const removeFromCart = (productId: string) => {
    setCart((prev) => prev.filter((i) => i.product.id !== productId));
  };

  const clearCart = () => {
    setCart([]);
    setDiscountInput('');
    setNote('');
  };

  const handleSearchKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key !== 'Enter') return;
    const q = searchQuery.trim().toLowerCase();
    if (!q) return;

    const exactBarcode = products.find((p) => p.barcode.toLowerCase() === q);
    if (exactBarcode) {
      e.preventDefault();
      addToCart(exactBarcode);
      setSearchQuery('');
      return;
    }

    if (filteredProducts.length === 1) {
      e.preventDefault();
      addToCart(filteredProducts[0]);
      setSearchQuery('');
      return;
    }

    if (subView === 'home') {
      setSelectedCategory('Semua');
      setSubFilter('Semua');
      onChangeSubView('products');
    }
  };

  const openCategoryProducts = (cat: 'Semua' | Category) => {
    setSelectedCategory(cat);
    setSubFilter('Semua');
    onChangeSubView('products');
  };

  const subtotal = useMemo(
    () => syncedCart.reduce((sum, item) => sum + item.product.sellPrice * item.quantity, 0),
    [syncedCart]
  );

  const totalItemsCount = useMemo(
    () => syncedCart.reduce((sum, item) => sum + item.quantity, 0),
    [syncedCart]
  );

  const rawDiscountVal = Number(discountInput.replace(/\D/g, '')) || 0;
  const discountAmount = useMemo(() => {
    if (subtotal <= 0 || rawDiscountVal <= 0) return 0;
    if (discountType === 'percent') {
      const pct = Math.min(100, rawDiscountVal);
      return Math.round((subtotal * pct) / 100);
    }
    return Math.min(subtotal, rawDiscountVal);
  }, [subtotal, discountType, rawDiscountVal]);

  const totalPayable = Math.max(0, subtotal - discountAmount);

  const openPaymentWithMethod = (method: PaymentMethod) => {
    setPreferredMethod(method);
    setIsPaymentOpen(true);
  };

  const handleConfirmPayment = (paymentDetails: {
    paymentMethod: PaymentMethod;
    eWalletProvider?: EWalletProvider;
    cardLast4?: string;
    cashReceived: number;
    changeAmount: number;
  }) => {
    onCompleteTransaction({
      items: syncedCart,
      subtotal,
      discountType,
      discountValue: rawDiscountVal,
      discountAmount,
      total: totalPayable,
      ...paymentDetails,
      note: note.trim() || undefined,
    });

    setIsPaymentOpen(false);
    setIsMobileCartOpen(false);
    clearCart();
  };

  // Sub-filter chips for Screen 7
  const productFilterChips = useMemo(() => {
    if (selectedCategory === 'Sembako') {
      return ['Semua', 'Beras', 'Minyak', 'Gula', 'Tepung', 'Telur', 'Stok Menipis'];
    }
    return ['Semua', 'Stok Aman', 'Stok Menipis'];
  }, [selectedCategory]);

  // Cart Panel Renderer (shared between Desktop Right Column and Mobile Drawer)
  const renderCartContent = () => (
    <div className="flex flex-col h-full bg-white">
      <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between shrink-0">
        <div className="flex items-center gap-2.5">
          <ShoppingCart className="w-5 h-5 text-[#0F6B36]" />
          <div>
            <h2 className="text-base font-bold text-slate-900">Keranjang Kasir</h2>
            <p className="text-xs text-slate-500 tabular-nums">
              {syncedCart.length} jenis · {totalItemsCount} item
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          {syncedCart.length > 0 && (
            <button
              type="button"
              onClick={clearCart}
              className="h-9 px-3 rounded-lg text-xs font-semibold text-red-600 hover:bg-red-50 transition-colors cursor-pointer"
            >
              Kosongkan
            </button>
          )}
          <button
            type="button"
            onClick={() => setIsMobileCartOpen(false)}
            aria-label="Tutup keranjang"
            className="lg:hidden w-9 h-9 rounded-lg flex items-center justify-center text-slate-500 hover:bg-slate-100"
          >
            <X className="w-5 h-5" />
          </button>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto px-5 py-3 divide-y divide-slate-100 pos-scroll">
        {syncedCart.length === 0 ? (
          <div className="h-full min-h-[200px] flex flex-col items-center justify-center text-center px-4">
            <div className="w-14 h-14 rounded-2xl bg-slate-100 text-slate-400 flex items-center justify-center mb-3">
              <ShoppingBag className="w-7 h-7" />
            </div>
            <p className="text-sm font-bold text-slate-700">Keranjang masih kosong</p>
            <p className="text-xs text-slate-500 mt-1 max-w-[230px]">
              Tekan tombol + pada produk atau scan barcode untuk memulai transaksi kasir.
            </p>
          </div>
        ) : (
          syncedCart.map(({ product, quantity }) => (
            <div key={product.id} className="py-3 flex flex-col gap-2">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <div className="text-sm font-bold text-slate-900 leading-snug">
                    {product.name}
                  </div>
                  <div className="text-xs text-slate-500 font-mono tabular-nums mt-0.5">
                    {formatRupiah(product.sellPrice)} / {product.unit}
                  </div>
                </div>
                <div className="text-sm font-extrabold text-[#0F6B36] font-mono tabular-nums shrink-0">
                  {formatRupiah(product.sellPrice * quantity)}
                </div>
              </div>

              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => updateCartQuantity(product.id, quantity - 1)}
                    aria-label={`Kurangi ${product.name}`}
                    className="w-9 h-9 rounded-lg border border-slate-200 bg-slate-50 hover:bg-slate-100 flex items-center justify-center text-slate-700 cursor-pointer"
                  >
                    <Minus className="w-4 h-4" />
                  </button>
                  <input
                    type="number"
                    min={1}
                    max={product.stock}
                    value={quantity}
                    onChange={(e) => {
                      const val = parseInt(e.target.value, 10);
                      if (!Number.isNaN(val)) {
                        updateCartQuantity(product.id, val);
                      }
                    }}
                    aria-label={`Jumlah ${product.name}`}
                    className="w-12 h-9 text-center rounded-lg border border-slate-300 text-sm font-bold font-mono tabular-nums text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#0F6B36]"
                  />
                  <button
                    type="button"
                    onClick={() => updateCartQuantity(product.id, quantity + 1)}
                    disabled={quantity >= product.stock}
                    aria-label={`Tambah ${product.name}`}
                    className="w-9 h-9 rounded-lg border border-slate-200 bg-slate-50 hover:bg-slate-100 disabled:opacity-40 flex items-center justify-center text-slate-700 cursor-pointer disabled:cursor-not-allowed"
                  >
                    <Plus className="w-4 h-4" />
                  </button>
                </div>

                <button
                  type="button"
                  onClick={() => removeFromCart(product.id)}
                  aria-label={`Hapus ${product.name}`}
                  className="w-9 h-9 rounded-lg text-slate-400 hover:text-red-600 hover:bg-red-50 flex items-center justify-center cursor-pointer"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          ))
        )}
      </div>

      <div className="p-4 sm:p-5 border-t border-slate-200 bg-slate-50/90 space-y-3.5 shrink-0">
        <div className="grid grid-cols-2 gap-2.5">
          <div>
            <label className="block text-[11px] font-semibold text-slate-600 mb-1">
              Diskon Transaksi
            </label>
            <div className="flex h-10 rounded-lg border border-slate-300 bg-white overflow-hidden focus-within:ring-2 focus-within:ring-[#0F6B36]">
              <button
                type="button"
                onClick={() => {
                  setDiscountType((prev) => (prev === 'nominal' ? 'percent' : 'nominal'));
                  setDiscountInput('');
                }}
                className="px-2.5 bg-slate-100 border-r border-slate-200 text-xs font-bold text-slate-700 hover:bg-slate-200 cursor-pointer shrink-0"
              >
                {discountType === 'nominal' ? 'Rp' : '%'}
              </button>
              <input
                type="text"
                inputMode="numeric"
                value={discountInput}
                onChange={(e) => {
                  const digits = e.target.value.replace(/\D/g, '');
                  if (discountType === 'percent' && Number(digits) > 100) {
                    setDiscountInput('100');
                  } else {
                    setDiscountInput(digits);
                  }
                }}
                placeholder="0"
                className="w-full px-2.5 text-sm font-mono tabular-nums text-slate-900 focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label htmlFor="pos-note" className="block text-[11px] font-semibold text-slate-600 mb-1">
              Catatan (Opsional)
            </label>
            <input
              id="pos-note"
              type="text"
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="Catatan struk"
              className="w-full h-10 px-3 rounded-lg border border-slate-300 bg-white text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#0F6B36]"
            />
          </div>
        </div>

        <div className="space-y-1 pt-1">
          <div className="flex items-center justify-between text-xs text-slate-600">
            <span>Subtotal</span>
            <span className="font-mono tabular-nums font-semibold text-slate-800">
              {formatRupiah(subtotal)}
            </span>
          </div>
          {discountAmount > 0 && (
            <div className="flex items-center justify-between text-xs text-red-600">
              <span>Diskon</span>
              <span className="font-mono tabular-nums font-semibold">
                -{formatRupiah(discountAmount)}
              </span>
            </div>
          )}
          <div className="flex items-center justify-between pt-2 border-t border-slate-200">
            <span className="text-sm font-bold text-slate-900">Total Bayar</span>
            <span className="text-2xl font-extrabold font-mono tabular-nums text-[#0F6B36]">
              {formatRupiah(totalPayable)}
            </span>
          </div>
        </div>

        <div className="space-y-2">
          <button
            type="button"
            disabled={syncedCart.length === 0}
            onClick={() => openPaymentWithMethod('Tunai')}
            className="w-full h-12 rounded-xl bg-[#0F6B36] hover:bg-[#0B532A] disabled:bg-slate-200 disabled:text-slate-400 text-white text-sm sm:text-base font-extrabold tracking-wide shadow-xs transition-all cursor-pointer disabled:cursor-not-allowed"
          >
            BAYAR SEKARANG
          </button>

          <div className="grid grid-cols-4 gap-1.5">
            {(['Tunai', 'QRIS', 'E-Wallet', 'Kartu'] as const).map((pm) => (
              <button
                key={pm}
                type="button"
                disabled={syncedCart.length === 0}
                onClick={() => openPaymentWithMethod(pm)}
                className="h-9 rounded-lg border border-slate-300 bg-white hover:bg-emerald-50 hover:border-[#0F6B36] hover:text-[#0F6B36] disabled:opacity-45 text-xs font-bold text-slate-700 transition-colors cursor-pointer disabled:cursor-not-allowed"
              >
                {pm}
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );

  return (
    <div className="max-w-[1600px] mx-auto lg:px-6 lg:py-4">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 lg:h-[calc(100vh-5.5rem)]">
        {/* LEFT COLUMN: Mobile App Screens 5, 6, 7 */}
        <section className="lg:col-span-7 xl:col-span-8 flex flex-col min-h-0 bg-white lg:rounded-2xl lg:border lg:border-slate-200 overflow-hidden shadow-xs">
          {/* SCREEN 5: BERANDA KASIR / RINGKASAN OPERASIONAL */}
          {subView === 'home' && (
            <div className="flex-1 overflow-y-auto pos-scroll pb-24 lg:pb-6">
              {/* Green App Header (Screen 5 style) */}
              <div className="bg-[#0F6B36] text-white px-4 sm:px-5 pt-4 pb-5 rounded-b-3xl lg:rounded-b-none space-y-4">
                <div className="flex items-center justify-between gap-3">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div className="w-10 h-10 rounded-xl bg-white/15 border border-white/20 flex items-center justify-center shrink-0">
                      <ShoppingCart className="w-5 h-5 text-amber-300" />
                    </div>
                    <div className="min-w-0">
                      <div className="text-base font-extrabold tracking-tight leading-none truncate">
                        TOKO <span className="text-amber-300">BU NIKMAH</span>
                      </div>
                      <div className="text-[11px] text-emerald-100 mt-1 truncate">
                        Kasir Toko · Penjualan Langsung
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    {/* Mobile Cart Button */}
                    <button
                      type="button"
                      onClick={() => setIsMobileCartOpen(true)}
                      aria-label="Buka keranjang kasir"
                      className="lg:hidden relative w-10 h-10 rounded-xl bg-white/15 hover:bg-white/20 flex items-center justify-center transition-colors cursor-pointer"
                    >
                      <ShoppingCart className="w-5 h-5 text-white" />
                      {totalItemsCount > 0 && (
                        <span className="absolute -top-1 -right-1 min-w-[18px] h-[18px] px-1 rounded-full bg-amber-400 text-slate-950 text-[10px] font-mono font-extrabold flex items-center justify-center">
                          {totalItemsCount}
                        </span>
                      )}
                    </button>

                    {/* Bell Notification for Low Stock */}
                    <button
                      type="button"
                      onClick={onOpenNotifications}
                      aria-label="Notifikasi stok menipis"
                      className="relative w-10 h-10 rounded-xl bg-white/15 hover:bg-white/20 flex items-center justify-center transition-colors cursor-pointer"
                    >
                      <Bell className="w-5 h-5 text-white" />
                      {lowStockCount > 0 && (
                        <span className="absolute -top-1 -right-1 min-w-[18px] h-[18px] px-1 rounded-full bg-[#EA580C] text-white text-[10px] font-mono font-bold flex items-center justify-center">
                          {lowStockCount}
                        </span>
                      )}
                    </button>

                    {/* Quick Role Switcher */}
                    <button
                      type="button"
                      onClick={() => onSwitchRole(session.role === 'kasir' ? 'admin' : 'kasir')}
                      className="h-10 px-3 rounded-xl bg-white/15 hover:bg-white/20 text-xs font-bold text-white cursor-pointer"
                    >
                      {session.role === 'admin' ? 'Admin' : 'Kasir'}
                    </button>
                  </div>
                </div>

                {/* Search Input inside Header */}
                <div className="relative">
                  <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    ref={searchInputRef}
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    onKeyDown={handleSearchKeyDown}
                    placeholder="Cari nama barang atau kode barcode..."
                    className="w-full h-11 pl-10 pr-16 rounded-xl bg-white text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-amber-400"
                  />
                  <span className="hidden sm:inline-flex items-center gap-1 absolute right-3 top-1/2 -translate-y-1/2 text-[10px] font-mono text-slate-500 bg-slate-100 px-2 py-0.5 rounded">
                    <Barcode className="w-3 h-3" />
                    F2
                  </span>
                </div>
              </div>

              {/* Instant Search Results Preview if typing on Home */}
              {searchQuery.trim() ? (
                <div className="p-4 sm:p-5 space-y-3">
                  <div className="flex items-center justify-between">
                    <h2 className="text-sm font-bold text-slate-900">
                      Hasil Pencarian ({filteredProducts.length})
                    </h2>
                    <button
                      type="button"
                      onClick={() => setSearchQuery('')}
                      className="text-xs font-bold text-[#0F6B36] cursor-pointer"
                    >
                      Reset
                    </button>
                  </div>
                  <div className="space-y-2.5">
                    {filteredProducts.map((product) => {
                      const isOut = product.stock <= 0;
                      const inCartQty = cartMap.get(product.id) ?? 0;
                      return (
                        <div
                          key={product.id}
                          className="p-3 rounded-2xl border border-slate-200 bg-white flex items-center justify-between gap-3"
                        >
                          <ProductThumbnail product={product} size="md" />
                          <div className="flex-1 min-w-0">
                            <div className="text-sm font-bold text-slate-900 truncate">
                              {product.name}
                            </div>
                            <div className="flex items-center gap-2 mt-0.5">
                              <span className="text-sm font-extrabold font-mono text-[#0F6B36]">
                                {formatRupiah(product.sellPrice)}
                              </span>
                              <span className="text-[11px] text-slate-500">
                                · {isOut ? 'Habis' : `Stok ${product.stock}`}
                              </span>
                            </div>
                          </div>
                          {inCartQty > 0 ? (
                            <div className="flex items-center gap-1 bg-emerald-50 border border-emerald-200 rounded-xl p-1 shrink-0">
                              <button
                                type="button"
                                onClick={() => updateCartQuantity(product.id, inCartQty - 1)}
                                aria-label={`Kurangi ${product.name}`}
                                className="w-8 h-8 rounded-lg bg-white border border-slate-200 hover:bg-red-50 hover:text-red-600 text-slate-700 flex items-center justify-center cursor-pointer"
                              >
                                <Minus className="w-4 h-4" />
                              </button>
                              <span className="min-w-[26px] text-center text-xs font-mono font-extrabold text-emerald-950 tabular-nums">
                                {inCartQty}
                              </span>
                              <button
                                type="button"
                                disabled={isOut || inCartQty >= product.stock}
                                onClick={() => addToCart(product)}
                                aria-label={`Tambah ${product.name}`}
                                className="w-8 h-8 rounded-lg bg-[#0F6B36] hover:bg-[#0B532A] disabled:bg-slate-200 disabled:text-slate-400 text-white flex items-center justify-center cursor-pointer disabled:cursor-not-allowed"
                              >
                                <Plus className="w-4 h-4" />
                              </button>
                            </div>
                          ) : (
                            <button
                              type="button"
                              disabled={isOut}
                              onClick={() => addToCart(product)}
                              aria-label={`Tambah ${product.name} ke keranjang`}
                              className="w-10 h-10 rounded-xl bg-[#0F6B36] hover:bg-[#0B532A] disabled:bg-slate-200 text-white flex items-center justify-center shrink-0 cursor-pointer disabled:cursor-not-allowed"
                            >
                              <Plus className="w-5 h-5" />
                            </button>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>
              ) : (
                <div className="p-4 sm:p-5 space-y-6">
                  {/* Daily Store Operational Summary Banner (Screen 5 Promo Card visual replacement - NO delivery) */}
                  <div className="rounded-2xl bg-gradient-to-r from-[#0F6B36] via-[#157347] to-[#D97706] p-4 sm:p-5 text-white shadow-sm flex items-center justify-between gap-4">
                    <div className="space-y-1.5 min-w-0">
                      <div className="text-[11px] font-bold uppercase tracking-wider text-amber-200">
                        Ringkasan Operasional Hari Ini
                      </div>
                      <div className="text-2xl sm:text-3xl font-extrabold font-mono tabular-nums">
                        {formatRupiah(todayStats.revenue)}
                      </div>
                      <div className="text-xs text-white/90 tabular-nums">
                        <strong>{todayStats.count}</strong> transaksi berhasil ·{' '}
                        <strong className="text-amber-200">{lowStockCount}</strong> stok menipis
                      </div>
                      <div className="flex flex-wrap gap-2 pt-1.5">
                        <button
                          type="button"
                          onClick={onOpenHistory}
                          className="h-8 px-3 rounded-lg bg-white text-[#0F6B36] text-xs font-bold cursor-pointer"
                        >
                          Laporan Kasir
                        </button>
                        <button
                          type="button"
                          onClick={() => onOpenInventory(true)}
                          className="h-8 px-3 rounded-lg bg-amber-400 hover:bg-amber-300 text-slate-950 text-xs font-bold cursor-pointer"
                        >
                          Cek Stok Menipis
                        </button>
                      </div>
                    </div>

                    <div className="hidden sm:flex w-20 h-20 rounded-2xl bg-white/15 border border-white/20 items-center justify-center shrink-0">
                      <ShoppingBag className="w-10 h-10 text-amber-300" />
                    </div>
                  </div>

                  {/* Bagian Kategori (Screen 5) */}
                  <div>
                    <div className="flex items-center justify-between mb-3">
                      <h2 className="text-base font-extrabold text-slate-900">Kategori</h2>
                      <button
                        type="button"
                        onClick={() => onChangeSubView('categories')}
                        className="text-xs font-bold text-[#0F6B36] hover:underline flex items-center gap-0.5 cursor-pointer"
                      >
                        <span>Lihat Semua</span>
                        <ChevronRight className="w-3.5 h-3.5" />
                      </button>
                    </div>

                    <div className="grid grid-cols-4 gap-2.5">
                      {categories.slice(0, 8).map((cat) => (
                        <button
                          key={cat}
                          type="button"
                          onClick={() => openCategoryProducts(cat)}
                          className="p-2.5 rounded-2xl border border-slate-200 bg-white hover:border-[#0F6B36] hover:bg-emerald-50/40 flex flex-col items-center text-center gap-1.5 transition-colors cursor-pointer"
                        >
                          <CategoryVisual category={cat} size="md" />
                          <span className="text-[11px] font-semibold text-slate-700 leading-tight line-clamp-2">
                            {cat}
                          </span>
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Bagian Produk Terlaris (Screen 5) */}
                  <div>
                    <div className="flex items-center justify-between mb-3">
                      <h2 className="text-base font-extrabold text-slate-900">Produk Terlaris</h2>
                      <button
                        type="button"
                        onClick={() => openCategoryProducts('Semua')}
                        className="text-xs font-bold text-[#0F6B36] hover:underline flex items-center gap-0.5 cursor-pointer"
                      >
                        <span>Lihat Semua</span>
                        <ChevronRight className="w-3.5 h-3.5" />
                      </button>
                    </div>

                    {bestSellerProducts.length === 0 ? (
                      <div className="p-6 rounded-2xl border border-dashed border-slate-300 bg-slate-50/70 text-center space-y-3">
                        <div className="w-12 h-12 rounded-2xl bg-emerald-50 text-[#0F6B36] flex items-center justify-center mx-auto">
                          <ShoppingBag className="w-6 h-6" />
                        </div>
                        <div>
                          <p className="text-sm font-bold text-slate-800">Belum ada produk terdaftar</p>
                          <p className="text-xs text-slate-500 mt-1 max-w-xs mx-auto">
                            Silakan tambahkan data produk, harga, dan stok barang toko Anda sendiri melalui menu Stok.
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => onOpenInventory(false)}
                          className="h-10 px-4 rounded-xl bg-[#0F6B36] hover:bg-[#0B532A] text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
                        >
                          <Plus className="w-4 h-4" />
                          <span>Tambah Produk Pertama</span>
                        </button>
                      </div>
                    ) : (
                      <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                      {bestSellerProducts.map((product) => {
                        const isOut = product.stock <= 0;
                        const isLow = product.stock > 0 && product.stock <= product.minStock;
                        const inCartQty = cartMap.get(product.id) ?? 0;

                        return (
                          <div
                            key={product.id}
                            onClick={() => !isOut && inCartQty === 0 && addToCart(product)}
                            className={`p-3 rounded-2xl border transition-all flex flex-col justify-between gap-2 ${
                              isOut
                                ? 'bg-slate-100 border-slate-200 opacity-60 cursor-not-allowed'
                                : inCartQty > 0
                                  ? 'bg-emerald-50/40 border-[#0F6B36] ring-1 ring-[#0F6B36]'
                                  : 'bg-white border-slate-200 hover:border-[#0F6B36] cursor-pointer'
                            }`}
                          >
                            <div className="relative">
                              <ProductThumbnail product={product} size="lg" />
                              {inCartQty > 0 && (
                                <span className="absolute top-1.5 right-1.5 px-2 py-0.5 rounded-md bg-[#0F6B36] text-white text-[11px] font-mono font-bold">
                                  {inCartQty}x
                                </span>
                              )}
                            </div>

                            <div>
                              <h3 className="text-xs sm:text-sm font-bold text-slate-900 line-clamp-2 leading-snug">
                                {product.name}
                              </h3>
                              <div className="text-[11px] text-slate-500 mt-0.5">
                                {isOut ? (
                                  <span className="font-bold text-red-600">Habis</span>
                                ) : isLow ? (
                                  <span className="font-bold text-[#EA580C]">
                                    Sisa {product.stock} {product.unit}
                                  </span>
                                ) : (
                                  <span>
                                    Stok {product.stock} {product.unit}
                                  </span>
                                )}
                              </div>
                            </div>

                            <div className="flex items-center justify-between gap-1.5 pt-1">
                              <span className="text-sm font-extrabold font-mono text-[#0F6B36] tabular-nums truncate">
                                {formatRupiah(product.sellPrice)}
                              </span>
                              {inCartQty > 0 ? (
                                <div
                                  onClick={(e) => e.stopPropagation()}
                                  className="flex items-center gap-1 bg-white border border-emerald-300 rounded-lg p-0.5 shrink-0"
                                >
                                  <button
                                    type="button"
                                    onClick={() => updateCartQuantity(product.id, inCartQty - 1)}
                                    aria-label={`Kurangi ${product.name}`}
                                    className="w-7 h-7 rounded-md bg-slate-100 hover:bg-red-50 hover:text-red-600 text-slate-700 flex items-center justify-center cursor-pointer"
                                  >
                                    <Minus className="w-3.5 h-3.5" />
                                  </button>
                                  <span className="min-w-[20px] text-center text-xs font-mono font-extrabold text-emerald-950 tabular-nums">
                                    {inCartQty}
                                  </span>
                                  <button
                                    type="button"
                                    disabled={isOut || inCartQty >= product.stock}
                                    onClick={() => addToCart(product)}
                                    aria-label={`Tambah ${product.name}`}
                                    className="w-7 h-7 rounded-md bg-[#0F6B36] hover:bg-[#0B532A] disabled:bg-slate-200 disabled:text-slate-400 text-white flex items-center justify-center cursor-pointer disabled:cursor-not-allowed"
                                  >
                                    <Plus className="w-3.5 h-3.5" />
                                  </button>
                                </div>
                              ) : (
                                <button
                                  type="button"
                                  disabled={isOut}
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    addToCart(product);
                                  }}
                                  aria-label={`Tambah ${product.name} ke keranjang`}
                                  className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 ${
                                    isOut
                                      ? 'bg-slate-200 text-slate-400 cursor-not-allowed'
                                      : 'bg-[#0F6B36] hover:bg-[#0B532A] text-white cursor-pointer'
                                  }`}
                                >
                                  <Plus className="w-4 h-4" />
                                </button>
                              )}
                            </div>
                          </div>
                        );
                      })}
                      </div>
                    )}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* SCREEN 6: KATEGORI PRODUK */}
          {subView === 'categories' && (
            <div className="flex-1 overflow-y-auto pos-scroll pb-24 lg:pb-6">
              <div className="bg-[#0F6B36] text-white px-4 sm:px-5 py-4 flex items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <button
                    type="button"
                    onClick={() => onChangeSubView('home')}
                    aria-label="Kembali ke Beranda"
                    className="w-9 h-9 rounded-xl bg-white/10 hover:bg-white/20 flex items-center justify-center cursor-pointer"
                  >
                    <ArrowLeft className="w-5 h-5" />
                  </button>
                  <h1 className="text-base sm:text-lg font-extrabold">Kategori</h1>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setIsMobileCartOpen(true)}
                    aria-label="Buka keranjang kasir"
                    className="lg:hidden relative w-9 h-9 rounded-xl bg-white/10 hover:bg-white/20 flex items-center justify-center cursor-pointer"
                  >
                    <ShoppingCart className="w-4 h-4" />
                    {totalItemsCount > 0 && (
                      <span className="absolute -top-1 -right-1 min-w-[16px] h-[16px] px-1 rounded-full bg-amber-400 text-slate-950 text-[10px] font-mono font-extrabold flex items-center justify-center">
                        {totalItemsCount}
                      </span>
                    )}
                  </button>

                  <button
                    type="button"
                    onClick={onOpenNotifications}
                    aria-label="Notifikasi stok menipis"
                    className="relative w-9 h-9 rounded-xl bg-white/10 hover:bg-white/20 flex items-center justify-center cursor-pointer"
                  >
                    <Bell className="w-4 h-4" />
                    {lowStockCount > 0 && (
                      <span className="absolute -top-1 -right-1 min-w-[16px] h-[16px] px-1 rounded-full bg-[#EA580C] text-[10px] font-bold flex items-center justify-center">
                        {lowStockCount}
                      </span>
                    )}
                  </button>
                </div>
              </div>

              <div className="p-4 sm:p-5 space-y-4">
                <div className="flex items-center gap-2.5">
                  <div className="relative flex-1">
                    <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      value={categorySearch}
                      onChange={(e) => setCategorySearch(e.target.value)}
                      placeholder="Cari kategori..."
                      className="w-full h-11 pl-10 pr-4 rounded-xl border border-slate-300 bg-slate-50 focus:bg-white text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#0F6B36]"
                    />
                  </div>
                  <button
                    type="button"
                    onClick={handleOpenAddCategory}
                    className="h-11 px-3.5 rounded-xl bg-[#0F6B36] hover:bg-[#0B532A] text-white text-xs sm:text-sm font-bold inline-flex items-center gap-1.5 shrink-0 transition-colors cursor-pointer"
                  >
                    <Plus className="w-4 h-4" />
                    <span>Tambah Kategori</span>
                  </button>
                </div>

                <div className="grid grid-cols-3 sm:grid-cols-4 gap-3">
                  <button
                    type="button"
                    onClick={() => openCategoryProducts('Semua')}
                    className="p-3.5 rounded-2xl border border-emerald-200 bg-emerald-50/50 hover:border-[#0F6B36] flex flex-col items-center text-center gap-2 cursor-pointer"
                  >
                    <div className="w-11 h-11 rounded-xl bg-[#0F6B36] text-white flex items-center justify-center font-extrabold text-xs">
                      ALL
                    </div>
                    <div>
                      <div className="text-xs font-bold text-slate-900">Semua</div>
                      <div className="text-[11px] text-slate-500">{products.length} produk</div>
                    </div>
                  </button>

                  {filteredCategories.map((cat) => (
                    <div
                      key={cat.name}
                      className="relative group"
                    >
                      <button
                        type="button"
                        onClick={() => openCategoryProducts(cat.name)}
                        className="w-full h-full p-3.5 rounded-2xl border border-slate-200 bg-white hover:border-[#0F6B36] hover:bg-emerald-50/30 flex flex-col items-center text-center gap-2 transition-colors cursor-pointer"
                      >
                        <CategoryVisual category={cat.name} size="md" />
                        <div>
                          <div className="text-xs font-bold text-slate-900 leading-tight">
                            {cat.name}
                          </div>
                          <div className="text-[11px] text-slate-500 mt-0.5">
                            {cat.count} barang
                          </div>
                        </div>
                      </button>
                      {cat.isCustom && (
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            if (selectedCategory === cat.name) {
                              setSelectedCategory('Semua');
                            }
                            onDeleteCategory(cat.name);
                          }}
                          aria-label={`Hapus kategori ${cat.name}`}
                          className="absolute top-1.5 right-1.5 w-6 h-6 rounded-lg bg-slate-100 hover:bg-red-50 text-slate-400 hover:text-red-600 flex items-center justify-center transition-colors cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  ))}

                  <button
                    type="button"
                    onClick={handleOpenAddCategory}
                    className="p-3.5 rounded-2xl border border-dashed border-emerald-400 bg-emerald-50/30 hover:bg-emerald-50 hover:border-[#0F6B36] flex flex-col items-center justify-center text-center gap-2 transition-colors cursor-pointer"
                  >
                    <div className="w-11 h-11 rounded-xl bg-emerald-100 text-[#0F6B36] flex items-center justify-center">
                      <FolderPlus className="w-5 h-5" />
                    </div>
                    <div>
                      <div className="text-xs font-bold text-[#0F6B36] leading-tight">
                        Tambah Kategori
                      </div>
                      <div className="text-[11px] text-slate-500 mt-0.5">Buat baru</div>
                    </div>
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* SCREEN 7: DAFTAR PRODUK & TAMBAH KE TRANSAKSI KASIR */}
          {subView === 'products' && (
            <div className="flex-1 flex flex-col min-h-0">
              <div className="bg-[#0F6B36] text-white px-4 sm:px-5 py-3.5 space-y-3 shrink-0">
                <div className="flex items-center justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <button
                      type="button"
                      onClick={() => onChangeSubView('categories')}
                      aria-label="Kembali ke Kategori"
                      className="w-9 h-9 rounded-xl bg-white/10 hover:bg-white/20 flex items-center justify-center shrink-0 cursor-pointer"
                    >
                      <ArrowLeft className="w-5 h-5" />
                    </button>
                    <h1 className="text-base sm:text-lg font-extrabold truncate">
                      {selectedCategory === 'Semua' ? 'Semua Produk' : selectedCategory}
                    </h1>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => setIsMobileCartOpen(true)}
                      aria-label="Buka keranjang kasir"
                      className="lg:hidden relative w-9 h-9 rounded-xl bg-white/15 hover:bg-white/20 flex items-center justify-center cursor-pointer"
                    >
                      <ShoppingCart className="w-4 h-4 text-white" />
                      {totalItemsCount > 0 && (
                        <span className="absolute -top-1 -right-1 min-w-[16px] h-[16px] px-1 rounded-full bg-amber-400 text-slate-950 text-[10px] font-mono font-extrabold flex items-center justify-center">
                          {totalItemsCount}
                        </span>
                      )}
                    </button>

                    <button
                      type="button"
                      onClick={() => onOpenInventory(false)}
                      className="h-9 px-3 rounded-xl bg-white/15 hover:bg-white/20 text-xs font-bold text-white shrink-0 cursor-pointer"
                    >
                      Kelola Stok
                    </button>
                  </div>
                </div>

                {/* Search / Barcode input */}
                <div className="relative">
                  <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    ref={searchInputRef}
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    onKeyDown={handleSearchKeyDown}
                    placeholder="Cari produk atau scan barcode..."
                    className="w-full h-10 pl-10 pr-10 rounded-xl bg-white text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-amber-400"
                  />
                  {searchQuery && (
                    <button
                      type="button"
                      onClick={() => setSearchQuery('')}
                      aria-label="Hapus pencarian"
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 cursor-pointer"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  )}
                </div>
              </div>

              {/* Sub-category / Status Filter Bar (Screen 7) */}
              <div className="px-4 sm:px-5 py-2.5 border-b border-slate-200 bg-slate-50 flex items-center gap-2 overflow-x-auto pos-scroll shrink-0">
                {productFilterChips.map((chip) => {
                  const active = subFilter === chip;
                  return (
                    <button
                      key={chip}
                      type="button"
                      onClick={() => setSubFilter(chip)}
                      className={`h-8 px-3.5 rounded-lg text-xs font-bold whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                        active
                          ? 'bg-[#0F6B36] text-white'
                          : 'bg-white border border-slate-200 text-slate-700 hover:bg-slate-100'
                      }`}
                    >
                      {chip}
                    </button>
                  );
                })}
              </div>

              {/* Horizontal Row Product List (exact Screen 7 layout) */}
              <div className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-2.5 pos-scroll pb-24 lg:pb-6">
                {filteredProducts.length === 0 ? (
                  <div className="p-10 text-center border border-slate-200 rounded-2xl">
                    {products.length === 0 ? (
                      <>
                        <p className="text-sm font-bold text-slate-800">
                          Belum ada produk di katalog toko
                        </p>
                        <p className="text-xs text-slate-500 mt-1">
                          Mulai tambahkan produk Anda sendiri melalui halaman Manajemen Stok.
                        </p>
                        <button
                          type="button"
                          onClick={() => onOpenInventory(false)}
                          className="mt-3 h-9 px-4 rounded-xl bg-[#0F6B36] text-white text-xs font-bold cursor-pointer"
                        >
                          Tambah Produk Baru
                        </button>
                      </>
                    ) : (
                      <>
                        <p className="text-sm font-bold text-slate-800">Produk tidak ditemukan</p>
                        <button
                          type="button"
                          onClick={() => {
                            setSearchQuery('');
                            setSelectedCategory('Semua');
                            setSubFilter('Semua');
                          }}
                          className="mt-3 h-9 px-4 rounded-xl bg-[#0F6B36] text-white text-xs font-bold cursor-pointer"
                        >
                          Tampilkan Semua Produk
                        </button>
                      </>
                    )}
                  </div>
                ) : (
                  filteredProducts.map((product) => {
                    const isOut = product.stock <= 0;
                    const isLow = product.stock > 0 && product.stock <= product.minStock;
                    const inCartQty = cartMap.get(product.id) ?? 0;

                    return (
                      <div
                        key={product.id}
                        className={`p-3 rounded-2xl border flex items-center justify-between gap-3 transition-colors ${
                          isOut
                            ? 'bg-slate-100 border-slate-200 opacity-65'
                            : inCartQty > 0
                              ? 'bg-emerald-50/40 border-[#0F6B36]'
                              : 'bg-white border-slate-200 hover:border-[#0F6B36]'
                        }`}
                      >
                        <ProductThumbnail product={product} size="md" />

                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2">
                            <h3 className="text-sm font-bold text-slate-900 truncate">
                              {product.name}
                            </h3>
                            {inCartQty > 0 && (
                              <span className="px-1.5 py-0.5 rounded bg-[#0F6B36] text-white text-[10px] font-mono font-bold shrink-0">
                                {inCartQty}x
                              </span>
                            )}
                          </div>

                          <div className="text-sm font-extrabold font-mono text-[#0F6B36] tabular-nums mt-0.5">
                            {formatRupiah(product.sellPrice)}
                          </div>

                          <div className="text-[11px] text-slate-500 mt-0.5 flex items-center gap-1.5">
                            <span>{product.category}</span>
                            <span aria-hidden="true">·</span>
                            {isOut ? (
                              <span className="font-bold text-red-700">Stok Habis</span>
                            ) : isLow ? (
                              <span className="inline-flex items-center gap-0.5 font-bold text-[#EA580C]">
                                <AlertTriangle className="w-3 h-3" />
                                Sisa {product.stock} {product.unit}
                              </span>
                            ) : (
                              <span>
                                Stok: {product.stock} {product.unit}
                              </span>
                            )}
                          </div>
                        </div>

                        {inCartQty > 0 ? (
                          <div className="flex items-center gap-1 bg-white border border-emerald-300 rounded-xl p-1 shrink-0">
                            <button
                              type="button"
                              onClick={() => updateCartQuantity(product.id, inCartQty - 1)}
                              aria-label={`Kurangi ${product.name}`}
                              className="w-8 h-8 rounded-lg bg-slate-100 hover:bg-red-50 hover:text-red-600 text-slate-700 flex items-center justify-center cursor-pointer"
                            >
                              <Minus className="w-4 h-4" />
                            </button>
                            <span className="min-w-[26px] text-center text-xs font-mono font-extrabold text-emerald-950 tabular-nums">
                              {inCartQty}
                            </span>
                            <button
                              type="button"
                              disabled={isOut || inCartQty >= product.stock}
                              onClick={() => addToCart(product)}
                              aria-label={`Tambah ${product.name}`}
                              className="w-8 h-8 rounded-lg bg-[#0F6B36] hover:bg-[#0B532A] disabled:bg-slate-200 disabled:text-slate-400 text-white flex items-center justify-center cursor-pointer disabled:cursor-not-allowed"
                            >
                              <Plus className="w-4 h-4" />
                            </button>
                          </div>
                        ) : (
                          <button
                            type="button"
                            disabled={isOut}
                            onClick={() => addToCart(product)}
                            aria-label={`Tambah ${product.name} ke keranjang`}
                            className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 transition-colors ${
                              isOut
                                ? 'bg-slate-200 text-slate-400 cursor-not-allowed'
                                : 'bg-[#0F6B36] hover:bg-[#0B532A] active:scale-95 text-white cursor-pointer'
                            }`}
                          >
                            <Plus className="w-5 h-5" />
                          </button>
                        )}
                      </div>
                    );
                  })
                )}
              </div>
            </div>
          )}
        </section>

        {/* RIGHT COLUMN: Docked Cashier Cart on Desktop/Tablet Landscape */}
        <aside className="hidden lg:flex lg:col-span-5 xl:col-span-4 border border-slate-200 rounded-2xl overflow-hidden shadow-xs min-h-0">
          <div className="w-full h-full">{renderCartContent()}</div>
        </aside>
      </div>

      {/* MOBILE CART DRAWER */}
      {isMobileCartOpen && (
        <div className="lg:hidden fixed inset-0 z-40 bg-slate-950/60 flex justify-end">
          <div className="w-full max-w-md h-full bg-white shadow-2xl">
            {renderCartContent()}
          </div>
        </div>
      )}

      {/* MODAL TAMBAH KATEGORI BARU */}
      {isAddCategoryOpen && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="add-category-title"
        >
          <div className="bg-white w-full max-w-sm rounded-2xl border border-slate-200 shadow-xl overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between bg-slate-50">
              <h2 id="add-category-title" className="text-base font-bold text-slate-900">
                Tambah Kategori Baru
              </h2>
              <button
                type="button"
                onClick={() => setIsAddCategoryOpen(false)}
                aria-label="Tutup modal kategori"
                className="w-8 h-8 rounded-lg flex items-center justify-center text-slate-500 hover:bg-slate-200/70 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSubmitAddCategory} className="p-5 space-y-4">
              <div>
                <label
                  htmlFor="new-category-input"
                  className="block text-xs font-bold text-slate-700 mb-1.5"
                >
                  Nama Kategori
                </label>
                <input
                  id="new-category-input"
                  type="text"
                  autoFocus
                  maxLength={40}
                  value={newCategoryName}
                  onChange={(e) => {
                    setNewCategoryName(e.target.value);
                    if (categoryFormError) setCategoryFormError('');
                  }}
                  placeholder="Contoh: Rokok, Kosmetik, Obat..."
                  className="w-full h-11 px-3.5 rounded-xl border border-slate-300 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#0F6B36]"
                />
                {categoryFormError && (
                  <p className="text-xs font-semibold text-red-600 mt-1.5">
                    {categoryFormError}
                  </p>
                )}
              </div>

              <div className="flex gap-2.5 pt-1">
                <button
                  type="button"
                  onClick={() => setIsAddCategoryOpen(false)}
                  className="flex-1 h-11 rounded-xl border border-slate-300 text-slate-700 hover:bg-slate-50 text-sm font-semibold cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="flex-1 h-11 rounded-xl bg-[#0F6B36] hover:bg-[#0B532A] text-white text-sm font-bold cursor-pointer"
                >
                  Simpan Kategori
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* PAYMENT MODAL */}
      <PaymentModal
        isOpen={isPaymentOpen}
        total={totalPayable}
        itemCount={totalItemsCount}
        initialMethod={preferredMethod}
        onClose={() => setIsPaymentOpen(false)}
        onConfirmPayment={handleConfirmPayment}
      />
    </div>
  );
}
