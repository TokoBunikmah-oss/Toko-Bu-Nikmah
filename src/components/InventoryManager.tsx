import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  Barcode,
  Camera,
  Edit3,
  ImagePlus,
  Loader2,
  PackagePlus,
  Plus,
  Search,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react';
import { PRODUCT_UNITS } from '../data/initialData';
import { Category, Product, RestockLog, UnitType } from '../types/pos';
import { formatDateTime, formatRupiah, generateBarcode } from '../utils/format';
import { LiveProductScanner } from './LiveProductScanner';
import { ProductThumbnail } from './ProductThumbnail';

interface InventoryManagerProps {
  products: Product[];
  restockLogs: RestockLog[];
  categories: string[];
  initialStockFilter?: 'all' | 'low';
  onAddCategory: (name: string) => boolean;
  onSaveProduct: (productData: Omit<Product, 'id' | 'updatedAt'>, editingId?: string) => void;
  onDeleteProduct: (productId: string) => void;
  onOpenRestock: (product: Product) => void;
  onDeleteRestockLog: (logId: string) => void;
  onClearRestockLogs: () => void;
}

export function InventoryManager({
  products,
  restockLogs,
  categories,
  initialStockFilter = 'all',
  onAddCategory,
  onSaveProduct,
  onDeleteProduct,
  onOpenRestock,
  onDeleteRestockLog,
  onClearRestockLogs,
}: InventoryManagerProps) {
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<'Semua' | Category>('Semua');
  const [stockFilter, setStockFilter] = useState<'all' | 'low' | 'safe'>(initialStockFilter);

  const [isProductModalOpen, setIsProductModalOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [deletingProduct, setDeletingProduct] = useState<Product | null>(null);
  const [deletingRestockLog, setDeletingRestockLog] = useState<RestockLog | null>(null);
  const [isClearRestockConfirmOpen, setIsClearRestockConfirmOpen] = useState(false);

  // Product Form State
  const [barcode, setBarcode] = useState('');
  const [name, setName] = useState('');
  const [category, setCategory] = useState<Category>('Sembako');
  const [unit, setUnit] = useState<UnitType>('Pcs');
  const [costPrice, setCostPrice] = useState('');
  const [sellPrice, setSellPrice] = useState('');
  const [stock, setStock] = useState('');
  const [minStock, setMinStock] = useState('5');
  const [imageUrl, setImageUrl] = useState('');
  const [formError, setFormError] = useState('');
  const [isAnalyzingImage, setIsAnalyzingImage] = useState(false);
  const [isLiveScannerOpen, setIsLiveScannerOpen] = useState(false);
  const [aiStatusMessage, setAiStatusMessage] = useState('');
  const [aiError, setAiError] = useState('');
  const [isAddingInlineCategory, setIsAddingInlineCategory] = useState(false);
  const [inlineCategoryName, setInlineCategoryName] = useState('');

  const availableCategories = useMemo(() => {
    const merged = [...categories];
    if (category && !merged.includes(category)) {
      merged.push(category);
    }
    products.forEach((p) => {
      if (p.category && !merged.includes(p.category)) {
        merged.push(p.category);
      }
    });
    return merged;
  }, [categories, category, products]);

  const costPriceInputRef = useRef<HTMLInputElement>(null);
  const fallbackCameraInputRef = useRef<HTMLInputElement>(null);
  const analysisRequestIdRef = useRef(0);

  useEffect(() => {
    setStockFilter(initialStockFilter);
  }, [initialStockFilter]);

  const closeProductModal = () => {
    analysisRequestIdRef.current += 1;
    setIsLiveScannerOpen(false);
    setIsAnalyzingImage(false);
    setAiStatusMessage('');
    setAiError('');
    setIsAddingInlineCategory(false);
    setInlineCategoryName('');
    setIsProductModalOpen(false);
  };

  const openAddModal = () => {
    analysisRequestIdRef.current += 1;
    setEditingProduct(null);
    setBarcode(generateBarcode());
    setName('');
    setCategory(categories[0] ?? 'Sembako');
    setUnit('Pcs');
    setCostPrice('');
    setSellPrice('');
    setStock('');
    setMinStock('5');
    setImageUrl('');
    setFormError('');
    setIsLiveScannerOpen(false);
    setIsAnalyzingImage(false);
    setAiStatusMessage('');
    setAiError('');
    setIsAddingInlineCategory(false);
    setInlineCategoryName('');
    setIsProductModalOpen(true);
  };

  const openEditModal = (prod: Product) => {
    analysisRequestIdRef.current += 1;
    setEditingProduct(prod);
    setBarcode(prod.barcode);
    setName(prod.name);
    setCategory(prod.category);
    setUnit(prod.unit);
    setCostPrice(String(prod.costPrice));
    setSellPrice(String(prod.sellPrice));
    setStock(String(prod.stock));
    setMinStock(String(prod.minStock));
    setImageUrl(prod.imageUrl ?? '');
    setFormError('');
    setIsLiveScannerOpen(false);
    setIsAnalyzingImage(false);
    setAiStatusMessage('');
    setAiError('');
    setIsAddingInlineCategory(false);
    setInlineCategoryName('');
    setIsProductModalOpen(true);
  };

  const handleSaveInlineCategory = () => {
    const clean = inlineCategoryName.trim();
    if (!clean) return;
    const existing = availableCategories.find((c) => c.toLowerCase() === clean.toLowerCase());
    if (existing) {
      setCategory(existing);
      setIsAddingInlineCategory(false);
      setInlineCategoryName('');
      return;
    }
    const ok = onAddCategory(clean);
    if (ok) {
      setCategory(clean);
      setIsAddingInlineCategory(false);
      setInlineCategoryName('');
    }
  };

  const analyzeProductPhoto = async (imageDataUrl: string, liveDetectedBarcode?: string) => {
    const requestId = ++analysisRequestIdRef.current;
    setIsAnalyzingImage(true);
    setAiStatusMessage('');
    setAiError('');
    setFormError('');

    try {
      const response = await fetch('/api/analyze-product', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ imageDataUrl, customCategories: categories }),
      });

      const payload = (await response.json().catch(() => ({}))) as {
        name?: unknown;
        category?: unknown;
        unit?: unknown;
        barcode?: unknown;
        error?: unknown;
      };

      if (requestId !== analysisRequestIdRef.current) return;

      if (!response.ok) {
        if (response.status === 404) {
          setAiError(
            'Layanan AI (/api/analyze-product) belum aktif pada server deployment ini. Pastikan fungsi API & GEMINI_API_KEY sudah dikonfigurasi, atau isi data manual.'
          );
          return;
        }
        const errMsg =
          typeof payload.error === 'string' && payload.error.trim()
            ? payload.error
            : 'Gagal menganalisis foto produk. Silakan isi data secara manual.';
        setAiError(errMsg);
        return;
      }

      if (typeof payload.name === 'string' && payload.name.trim()) {
        setName(payload.name.trim());
      }

      if (
        typeof payload.category === 'string' &&
        categories.includes(payload.category)
      ) {
        setCategory(payload.category as Category);
      }

      if (
        typeof payload.unit === 'string' &&
        (PRODUCT_UNITS as readonly string[]).includes(payload.unit)
      ) {
        setUnit(payload.unit as UnitType);
      }

      const aiBarcode =
        typeof payload.barcode === 'string'
          ? payload.barcode.replace(/\D/g, '')
          : '';
      const cleanLiveBarcode = (liveDetectedBarcode ?? '').replace(/\D/g, '');
      const resolvedBarcode =
        cleanLiveBarcode.length >= 6
          ? cleanLiveBarcode
          : aiBarcode.length >= 6
          ? aiBarcode
          : '';

      if (resolvedBarcode) {
        setBarcode(resolvedBarcode);
      } else {
        setBarcode(generateBarcode());
      }

      setAiStatusMessage(
        'Data produk berhasil diisi otomatis oleh AI. Silakan periksa & ketik Harga Modal, Harga Jual, serta Stok.'
      );

      setTimeout(() => {
        if (requestId === analysisRequestIdRef.current) {
          costPriceInputRef.current?.focus();
          costPriceInputRef.current?.select();
        }
      }, 80);
    } catch {
      if (requestId !== analysisRequestIdRef.current) return;
      setAiError(
        'Koneksi ke layanan analisis foto gagal. Silakan periksa jaringan atau isi data produk secara manual.'
      );
    } finally {
      if (requestId === analysisRequestIdRef.current) {
        setIsAnalyzingImage(false);
      }
    }
  };

  const handleImageFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = async () => {
        const maxSide = 640;
        const scale = Math.min(1, maxSide / Math.max(img.width, img.height));
        const canvas = document.createElement('canvas');
        canvas.width = Math.max(1, Math.round(img.width * scale));
        canvas.height = Math.max(1, Math.round(img.height * scale));
        const ctx = canvas.getContext('2d');
        if (!ctx) return;
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);

        let localBarcode: string | undefined;
        if (window.BarcodeDetector) {
          try {
            const detector = new window.BarcodeDetector({
              formats: ['ean_13', 'ean_8', 'upc_a', 'upc_e', 'code_128', 'code_39'],
            });
            const found = await detector.detect(canvas);
            const match = found.find(
              (item) => typeof item.rawValue === 'string' && item.rawValue.replace(/\D/g, '').length >= 6
            );
            if (match?.rawValue) {
              localBarcode = match.rawValue.replace(/\D/g, '');
            }
          } catch {
            // Ignore unsupported bitmap barcode detection
          }
        }

        const compressedDataUrl = canvas.toDataURL('image/jpeg', 0.84);
        setIsLiveScannerOpen(false);
        setImageUrl(compressedDataUrl);
        void analyzeProductPhoto(compressedDataUrl, localBarcode);
      };
      if (typeof reader.result === 'string') {
        img.src = reader.result;
      }
    };
    reader.readAsDataURL(file);
  };

  const handleProductFormSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanName = name.trim();
    const cleanBarcode = barcode.trim() || generateBarcode();
    const numCost = parseInt(costPrice.replace(/\D/g, ''), 10) || 0;
    const numSell = parseInt(sellPrice.replace(/\D/g, ''), 10) || 0;
    const numStock = Math.max(0, parseInt(stock.replace(/\D/g, ''), 10) || 0);
    const numMinStock = Math.max(0, parseInt(minStock.replace(/\D/g, ''), 10) || 0);

    if (!cleanName) {
      setFormError('Nama produk wajib diisi.');
      return;
    }
    if (numSell <= 0) {
      setFormError('Harga jual harus lebih besar dari Rp 0.');
      return;
    }

    onSaveProduct(
      {
        barcode: cleanBarcode,
        name: cleanName,
        category,
        unit,
        costPrice: numCost,
        sellPrice: numSell,
        stock: numStock,
        minStock: numMinStock,
        imageUrl: imageUrl.trim() || undefined,
      },
      editingProduct?.id
    );
    closeProductModal();
  };

  const filteredProducts = useMemo(() => {
    const q = search.trim().toLowerCase();
    return products.filter((p) => {
      if (categoryFilter !== 'Semua' && p.category !== categoryFilter) return false;
      if (stockFilter === 'low' && p.stock > p.minStock) return false;
      if (stockFilter === 'safe' && p.stock <= p.minStock) return false;
      if (!q) return true;
      return (
        p.name.toLowerCase().includes(q) ||
        p.barcode.toLowerCase().includes(q) ||
        p.category.toLowerCase().includes(q)
      );
    });
  }, [products, search, categoryFilter, stockFilter]);

  const lowStockTotal = useMemo(
    () => products.filter((p) => p.stock <= p.minStock).length,
    [products]
  );

  const previewCost = parseInt(costPrice.replace(/\D/g, ''), 10) || 0;
  const previewSell = parseInt(sellPrice.replace(/\D/g, ''), 10) || 0;
  const previewMargin = previewSell - previewCost;
  const previewMarginPct =
    previewCost > 0 ? Math.round((previewMargin / previewCost) * 100) : 0;

  return (
    <div className="max-w-[1600px] mx-auto px-4 lg:px-6 py-6 space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight text-slate-900">
            Manajemen Produk &amp; Stok
          </h1>
          <p className="text-sm text-slate-500 mt-0.5 tabular-nums">
            Total {products.length} produk terdaftar ·{' '}
            <span className={lowStockTotal > 0 ? 'text-red-600 font-semibold' : ''}>
              {lowStockTotal} perlu restock
            </span>
          </p>
        </div>

        <button
          type="button"
          onClick={openAddModal}
          className="h-11 px-4 rounded-xl bg-[#0F6B36] hover:bg-[#0B532A] text-white text-sm font-bold flex items-center justify-center gap-2 transition-colors cursor-pointer shrink-0"
        >
          <Plus className="w-4 h-4" />
          <span>Tambah Produk Baru</span>
        </button>
      </div>

      {/* Filters Toolbar */}
      <div className="bg-white border border-slate-200 rounded-2xl p-4 flex flex-col lg:flex-row gap-3 items-stretch lg:items-center justify-between">
        <div className="relative flex-1 max-w-md">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Cari nama barang atau kode barcode..."
            className="w-full h-11 pl-10 pr-4 rounded-xl border border-slate-300 bg-slate-50 focus:bg-white text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-600"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <select
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value as 'Semua' | Category)}
            aria-label="Filter kategori"
            className="h-11 px-3.5 rounded-xl border border-slate-300 bg-white text-sm font-semibold text-slate-700 focus:outline-none focus:ring-2 focus:ring-emerald-600"
          >
            <option value="Semua">Semua Kategori</option>
            {availableCategories.map((cat) => (
              <option key={cat} value={cat}>
                {cat}
              </option>
            ))}
          </select>

          <div className="flex items-center p-1 bg-slate-100 rounded-xl border border-slate-200">
            {(
              [
                { id: 'all', label: 'Semua' },
                { id: 'low', label: `Menipis / Habis (${lowStockTotal})` },
                { id: 'safe', label: 'Stok Aman' },
              ] as const
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => setStockFilter(opt.id)}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                  stockFilter === opt.id
                    ? 'bg-white text-emerald-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Product List (Mobile Cards + Desktop Table) */}
      <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden">
        {filteredProducts.length === 0 ? (
          <div className="p-12 text-center">
            <p className="text-base font-bold text-slate-800">Tidak ada produk yang sesuai filter</p>
            <p className="text-sm text-slate-500 mt-1">
              Ubah kata kunci pencarian atau reset filter kategori dan status stok.
            </p>
          </div>
        ) : (
          <>
            {/* Mobile Card View (< md) */}
            <div className="md:hidden divide-y divide-slate-100">
              {filteredProducts.map((prod) => {
                const isZero = prod.stock <= 0;
                const isLow = prod.stock > 0 && prod.stock <= prod.minStock;
                return (
                  <div key={`mob-${prod.id}`} className="p-4 space-y-3">
                    <div className="flex items-start gap-3">
                      <ProductThumbnail product={prod} size="md" />
                      <div className="flex-1 min-w-0">
                        <div className="text-sm font-bold text-slate-900 leading-snug">
                          {prod.name}
                        </div>
                        <div className="text-xs text-slate-500 mt-0.5">
                          {prod.category} · <span className="font-mono">{prod.barcode}</span>
                        </div>
                        <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
                          <span className="text-sm font-extrabold font-mono tabular-nums text-emerald-900">
                            {formatRupiah(prod.sellPrice)}
                            <span className="text-[11px] font-normal text-slate-500">
                              {' '}
                              / {prod.unit}
                            </span>
                          </span>
                          {isZero ? (
                            <span className="text-xs font-bold text-red-700">
                              Stok Habis (0)
                            </span>
                          ) : isLow ? (
                            <span className="inline-flex items-center gap-1 text-xs font-bold text-red-600 tabular-nums">
                              <AlertTriangle className="w-3.5 h-3.5" />
                              Sisa {prod.stock} (Min. {prod.minStock})
                            </span>
                          ) : (
                            <span className="text-xs font-semibold text-slate-600 tabular-nums">
                              Stok: {prod.stock} {prod.unit}
                            </span>
                          )}
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 pt-1">
                      <button
                        type="button"
                        onClick={() => onOpenRestock(prod)}
                        className="flex-1 h-10 px-3 rounded-xl bg-emerald-50 hover:bg-emerald-100 text-emerald-900 text-xs font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer"
                      >
                        <PackagePlus className="w-3.5 h-3.5" />
                        <span>Stok Masuk</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => openEditModal(prod)}
                        className="h-10 px-3.5 rounded-xl border border-slate-200 hover:bg-slate-100 text-slate-700 text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                      >
                        <Edit3 className="w-3.5 h-3.5" />
                        <span>Edit</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => setDeletingProduct(prod)}
                        aria-label={`Hapus ${prod.name}`}
                        className="w-10 h-10 rounded-xl border border-slate-200 hover:bg-red-50 text-slate-500 hover:text-red-600 inline-flex items-center justify-center cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Desktop / Tablet Table View (md+) */}
            <div className="hidden md:block overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50 text-[11px] font-bold text-slate-500 uppercase tracking-wider">
                    <th className="py-3.5 px-5">Produk &amp; Barcode</th>
                    <th className="py-3.5 px-4">Kategori</th>
                    <th className="py-3.5 px-4 text-right">Harga Beli</th>
                    <th className="py-3.5 px-4 text-right">Harga Jual</th>
                    <th className="py-3.5 px-4 text-right">Stok Saat Ini</th>
                    <th className="py-3.5 px-5 text-right">Aksi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-sm">
                  {filteredProducts.map((prod) => {
                    const isZero = prod.stock <= 0;
                    const isLow = prod.stock > 0 && prod.stock <= prod.minStock;
                    const marginRp = prod.sellPrice - prod.costPrice;

                    return (
                      <tr key={prod.id} className="hover:bg-slate-50/70 transition-colors">
                        <td className="py-3.5 px-5">
                          <div className="flex items-center gap-3">
                            <ProductThumbnail product={prod} size="md" />
                            <div className="min-w-[140px]">
                              <div className="font-bold text-slate-900">{prod.name}</div>
                              <div className="text-xs font-mono text-slate-500 mt-0.5">
                                {prod.barcode} · Satuan: {prod.unit}
                              </div>
                            </div>
                          </div>
                        </td>
                        <td className="py-3.5 px-4 text-xs font-semibold text-slate-700 whitespace-nowrap">
                          {prod.category}
                        </td>
                        <td className="py-3.5 px-4 text-right font-mono text-xs text-slate-600 tabular-nums whitespace-nowrap">
                          {formatRupiah(prod.costPrice)}
                        </td>
                        <td className="py-3.5 px-4 text-right whitespace-nowrap">
                          <div className="font-mono font-bold text-slate-900 tabular-nums">
                            {formatRupiah(prod.sellPrice)}
                          </div>
                          <div className="text-[11px] font-mono text-emerald-700 tabular-nums">
                            Laba {formatRupiah(marginRp)}
                          </div>
                        </td>
                        <td className="py-3.5 px-4 text-right whitespace-nowrap tabular-nums">
                          {isZero ? (
                            <div className="inline-flex flex-col items-end">
                              <span className="text-sm font-extrabold font-mono text-red-700">
                                0 {prod.unit}
                              </span>
                              <span className="text-[11px] font-bold text-red-600">
                                Habis (Min. {prod.minStock})
                              </span>
                            </div>
                          ) : isLow ? (
                            <div className="inline-flex flex-col items-end">
                              <span className="inline-flex items-center gap-1 text-sm font-extrabold font-mono text-amber-700">
                                <AlertTriangle className="w-3.5 h-3.5 text-red-600" />
                                {prod.stock} {prod.unit}
                              </span>
                              <span className="text-[11px] font-semibold text-red-600">
                                Menipis (Min. {prod.minStock})
                              </span>
                            </div>
                          ) : (
                            <div className="inline-flex flex-col items-end">
                              <span className="text-sm font-bold font-mono text-slate-900">
                                {prod.stock} {prod.unit}
                              </span>
                              <span className="text-[11px] text-slate-500">
                                Min. {prod.minStock}
                              </span>
                            </div>
                          )}
                        </td>
                        <td className="py-3.5 px-5 text-right whitespace-nowrap">
                          <div className="inline-flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => onOpenRestock(prod)}
                              className="h-9 px-3 rounded-lg bg-emerald-50 hover:bg-emerald-100 text-emerald-900 text-xs font-bold inline-flex items-center gap-1.5 transition-colors cursor-pointer"
                            >
                              <PackagePlus className="w-3.5 h-3.5" />
                              <span>Stok Masuk</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => openEditModal(prod)}
                              aria-label={`Edit ${prod.name}`}
                              className="w-9 h-9 rounded-lg border border-slate-200 hover:bg-slate-100 text-slate-600 inline-flex items-center justify-center transition-colors cursor-pointer"
                            >
                              <Edit3 className="w-4 h-4" />
                            </button>
                            <button
                              type="button"
                              onClick={() => setDeletingProduct(prod)}
                              aria-label={`Hapus ${prod.name}`}
                              className="w-9 h-9 rounded-lg border border-slate-200 hover:bg-red-50 hover:border-red-200 text-slate-500 hover:text-red-600 inline-flex items-center justify-center transition-colors cursor-pointer"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </>
        )}
      </div>

      {/* Recent Restock Logs */}
      {restockLogs.length > 0 && (
        <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-base font-bold text-slate-900">Riwayat Stok Masuk Terbaru</h2>
              <p className="text-xs text-slate-500">
                Catatan penambahan stok barang dari supplier
              </p>
            </div>
            <button
              type="button"
              onClick={() => setIsClearRestockConfirmOpen(true)}
              className="h-9 px-3 rounded-xl border border-red-200 bg-red-50 hover:bg-red-100 text-red-700 text-xs font-bold inline-flex items-center gap-1.5 transition-colors cursor-pointer shrink-0"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>Hapus Riwayat</span>
            </button>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50 text-[11px] font-bold text-slate-500 uppercase tracking-wider">
                  <th className="py-2.5 px-5">Waktu</th>
                  <th className="py-2.5 px-4">Nama Produk</th>
                  <th className="py-2.5 px-4 text-right">Stok Masuk</th>
                  <th className="py-2.5 px-4 text-right">Stok Akhir</th>
                  <th className="py-2.5 px-4">Catatan Supplier</th>
                  <th className="py-2.5 px-4">Dicatat Oleh</th>
                  <th className="py-2.5 px-5 text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {restockLogs.slice(0, 8).map((log) => (
                  <tr key={log.id}>
                    <td className="py-2.5 px-5 text-slate-500 tabular-nums whitespace-nowrap">
                      {formatDateTime(log.createdAt)}
                    </td>
                    <td className="py-2.5 px-4 font-semibold text-slate-900">
                      {log.productName}
                    </td>
                    <td className="py-2.5 px-4 text-right font-mono font-bold text-emerald-700 tabular-nums">
                      +{log.quantityAdded}
                    </td>
                    <td className="py-2.5 px-4 text-right font-mono font-semibold text-slate-800 tabular-nums">
                      {log.newStock}
                    </td>
                    <td className="py-2.5 px-4 text-slate-600">{log.supplierNote}</td>
                    <td className="py-2.5 px-4 text-slate-600 whitespace-nowrap">
                      {log.recordedBy}
                    </td>
                    <td className="py-2.5 px-5 text-right whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => setDeletingRestockLog(log)}
                        aria-label={`Hapus riwayat ${log.productName}`}
                        className="w-8 h-8 rounded-lg border border-slate-200 hover:bg-red-50 hover:border-red-200 text-slate-500 hover:text-red-600 inline-flex items-center justify-center transition-colors cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Modal Add / Edit Product */}
      {isProductModalOpen && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="product-form-title"
        >
          <div className="bg-white w-full max-w-lg rounded-2xl border border-slate-200 shadow-xl overflow-hidden flex flex-col max-h-[92vh]">
            <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between bg-slate-50">
              <h2 id="product-form-title" className="text-base font-bold text-slate-900">
                {editingProduct ? 'Edit Data Produk' : 'Tambah Produk Baru'}
              </h2>
              <button
                type="button"
                onClick={closeProductModal}
                aria-label="Tutup form produk"
                className="w-9 h-9 rounded-lg flex items-center justify-center text-slate-500 hover:bg-slate-200/70 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form
              onSubmit={handleProductFormSubmit}
              className="p-6 overflow-y-auto space-y-4 pos-scroll"
            >
              {/* Upload / Live Kamera Pencarian AI + Preview Foto Produk */}
              {isLiveScannerOpen ? (
                <LiveProductScanner
                  onCapture={(capturedDataUrl, detectedBarcode) => {
                    setIsLiveScannerOpen(false);
                    setImageUrl(capturedDataUrl);
                    void analyzeProductPhoto(capturedDataUrl, detectedBarcode);
                  }}
                  onClose={() => setIsLiveScannerOpen(false)}
                  onFallbackFilePick={() => {
                    setIsLiveScannerOpen(false);
                    fallbackCameraInputRef.current?.click();
                  }}
                />
              ) : (
                <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 space-y-3">
                  <div className="flex items-center gap-4">
                    <div className="relative w-16 h-16 rounded-xl border border-slate-200 bg-white overflow-hidden flex items-center justify-center shrink-0">
                      {imageUrl ? (
                        <img
                          src={imageUrl}
                          alt="Pratinjau produk"
                          referrerPolicy="no-referrer"
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <ImagePlus className="w-6 h-6 text-slate-400" />
                      )}
                      {isAnalyzingImage && (
                        <div className="absolute inset-0 bg-emerald-950/60 flex items-center justify-center">
                          <Loader2 className="w-5 h-5 text-white animate-spin" />
                        </div>
                      )}
                    </div>
                    <div className="flex-1 min-w-0 space-y-2">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-bold text-slate-700">
                          Foto Produk (Auto-Fill AI)
                        </span>
                        <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-700">
                          <Sparkles className="w-3 h-3" />
                          Otomatis
                        </span>
                      </div>
                      <div className="flex flex-wrap items-center gap-2">
                        <button
                          type="button"
                          disabled={isAnalyzingImage}
                          onClick={() => {
                            setAiError('');
                            setIsLiveScannerOpen(true);
                          }}
                          className="h-9 px-3 rounded-lg bg-[#0F6B36] hover:bg-[#0B532A] disabled:opacity-60 text-xs font-bold text-white inline-flex items-center gap-1.5 cursor-pointer"
                        >
                          <Camera className="w-3.5 h-3.5" />
                          <span>Kamera AI</span>
                        </button>
                        <label
                          className={`h-9 px-3 rounded-lg bg-white border border-slate-300 hover:bg-slate-100 text-xs font-semibold text-slate-700 inline-flex items-center gap-1.5 ${
                            isAnalyzingImage ? 'opacity-60 pointer-events-none' : 'cursor-pointer'
                          }`}
                        >
                          <ImagePlus className="w-3.5 h-3.5" />
                          <span>Pilih Foto</span>
                          <input
                            type="file"
                            accept="image/*"
                            disabled={isAnalyzingImage}
                            onChange={handleImageFileChange}
                            className="sr-only"
                          />
                        </label>
                        {imageUrl && (
                          <button
                            type="button"
                            onClick={() => {
                              analysisRequestIdRef.current += 1;
                              setIsAnalyzingImage(false);
                              setAiStatusMessage('');
                              setAiError('');
                              setImageUrl('');
                            }}
                            className="h-9 px-3 rounded-lg text-xs font-semibold text-red-600 hover:bg-red-50 cursor-pointer"
                          >
                            Hapus Foto
                          </button>
                        )}
                      </div>
                    </div>
                  </div>

                  {isAnalyzingImage && (
                    <div
                      role="status"
                      aria-live="polite"
                      className="flex items-center gap-2.5 px-3 py-2.5 rounded-lg bg-emerald-50 border border-emerald-200 text-xs font-semibold text-emerald-900"
                    >
                      <Loader2 className="w-4 h-4 text-[#0F6B36] animate-spin shrink-0" />
                      <span>AI sedang menganalisis produk...</span>
                    </div>
                  )}

                  {!isAnalyzingImage && aiStatusMessage && (
                    <div className="flex items-start gap-2 px-3 py-2 rounded-lg bg-emerald-50 border border-emerald-200 text-xs font-medium text-emerald-900">
                      <Sparkles className="w-4 h-4 text-[#0F6B36] shrink-0 mt-0.5" />
                      <span>{aiStatusMessage}</span>
                    </div>
                  )}

                  {!isAnalyzingImage && aiError && (
                    <div className="px-3 py-2 rounded-lg bg-amber-50 border border-amber-200 text-xs font-medium text-amber-900">
                      {aiError}
                    </div>
                  )}
                </div>
              )}

              <input
                ref={fallbackCameraInputRef}
                type="file"
                accept="image/*"
                capture="environment"
                disabled={isAnalyzingImage}
                onChange={handleImageFileChange}
                className="sr-only"
              />

              <div>
                <label htmlFor="prod-barcode" className="block text-xs font-bold text-slate-700 mb-1">
                  Kode Barcode
                </label>
                <div className="flex gap-2">
                  <div className="relative flex-1">
                    <Barcode className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      id="prod-barcode"
                      type="text"
                      value={barcode}
                      onChange={(e) => setBarcode(e.target.value)}
                      placeholder="Scan atau ketik kode barcode"
                      className="w-full h-11 pl-9 pr-3 rounded-xl border border-slate-300 text-sm font-mono text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-600"
                    />
                  </div>
                  <button
                    type="button"
                    onClick={() => setBarcode(generateBarcode())}
                    className="h-11 px-3.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-xs font-semibold text-slate-700 cursor-pointer shrink-0"
                  >
                    Buat Acak
                  </button>
                </div>
              </div>

              <div>
                <label htmlFor="prod-name" className="block text-xs font-bold text-slate-700 mb-1">
                  Nama Produk *
                </label>
                <input
                  id="prod-name"
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Contoh: Minyak Goreng Bimoli 2L"
                  className="w-full h-11 px-3.5 rounded-xl border border-slate-300 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-600"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <div className="flex items-center justify-between gap-2 mb-1">
                    <label htmlFor="prod-category" className="block text-xs font-bold text-slate-700">
                      Kategori
                    </label>
                    <button
                      type="button"
                      onClick={() => {
                        setIsAddingInlineCategory((prev) => !prev);
                        setInlineCategoryName('');
                      }}
                      className="text-[11px] font-bold text-[#0F6B36] hover:underline cursor-pointer"
                    >
                      {isAddingInlineCategory ? 'Batal' : '+ Tambah'}
                    </button>
                  </div>
                  {isAddingInlineCategory ? (
                    <div className="flex gap-1.5">
                      <input
                        type="text"
                        maxLength={40}
                        value={inlineCategoryName}
                        onChange={(e) => setInlineCategoryName(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') {
                            e.preventDefault();
                            handleSaveInlineCategory();
                          }
                        }}
                        placeholder="Kategori baru..."
                        className="w-full h-11 px-3 rounded-xl border border-emerald-500 bg-white text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-600"
                      />
                      <button
                        type="button"
                        onClick={handleSaveInlineCategory}
                        className="h-11 px-3 rounded-xl bg-[#0F6B36] hover:bg-[#0B532A] text-white text-xs font-bold shrink-0 cursor-pointer"
                      >
                        OK
                      </button>
                    </div>
                  ) : (
                    <select
                      id="prod-category"
                      value={category}
                      onChange={(e) => setCategory(e.target.value as Category)}
                      className="w-full h-11 px-3 rounded-xl border border-slate-300 bg-white text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-600"
                    >
                      {availableCategories.map((cat) => (
                        <option key={cat} value={cat}>
                          {cat}
                        </option>
                      ))}
                    </select>
                  )}
                </div>

                <div>
                  <label htmlFor="prod-unit" className="block text-xs font-bold text-slate-700 mb-1">
                    Satuan
                  </label>
                  <select
                    id="prod-unit"
                    value={unit}
                    onChange={(e) => setUnit(e.target.value as UnitType)}
                    className="w-full h-11 px-3 rounded-xl border border-slate-300 bg-white text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-600"
                  >
                    {PRODUCT_UNITS.map((u) => (
                      <option key={u} value={u}>
                        {u}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label htmlFor="prod-cost" className="block text-xs font-bold text-slate-700 mb-1">
                    Harga Modal / Beli (Rp)
                  </label>
                  <input
                    ref={costPriceInputRef}
                    id="prod-cost"
                    type="text"
                    inputMode="numeric"
                    value={costPrice ? Number(costPrice).toLocaleString('id-ID') : ''}
                    onChange={(e) => setCostPrice(e.target.value.replace(/\D/g, ''))}
                    placeholder="0"
                    className="w-full h-11 px-3.5 rounded-xl border border-slate-300 text-sm font-mono tabular-nums text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-600"
                  />
                </div>

                <div>
                  <label htmlFor="prod-sell" className="block text-xs font-bold text-slate-700 mb-1">
                    Harga Jual (Rp) *
                  </label>
                  <input
                    id="prod-sell"
                    type="text"
                    inputMode="numeric"
                    value={sellPrice ? Number(sellPrice).toLocaleString('id-ID') : ''}
                    onChange={(e) => setSellPrice(e.target.value.replace(/\D/g, ''))}
                    placeholder="0"
                    className="w-full h-11 px-3.5 rounded-xl border border-slate-300 text-sm font-mono tabular-nums text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-600"
                  />
                </div>
              </div>

              {previewSell > 0 && (
                <div className="px-3.5 py-2 rounded-xl bg-slate-50 border border-slate-200 flex items-center justify-between text-xs">
                  <span className="text-slate-600">Estimasi Margin Laba per {unit}</span>
                  <span
                    className={`font-mono font-bold tabular-nums ${
                      previewMargin >= 0 ? 'text-emerald-700' : 'text-red-600'
                    }`}
                  >
                    {formatRupiah(previewMargin)} ({previewMarginPct}%)
                  </span>
                </div>
              )}

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label htmlFor="prod-stock" className="block text-xs font-bold text-slate-700 mb-1">
                    Stok Saat Ini
                  </label>
                  <input
                    id="prod-stock"
                    type="number"
                    min={0}
                    value={stock}
                    onChange={(e) => setStock(e.target.value)}
                    placeholder="0"
                    className="w-full h-11 px-3.5 rounded-xl border border-slate-300 text-sm font-mono tabular-nums text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-600"
                  />
                </div>

                <div>
                  <label htmlFor="prod-min-stock" className="block text-xs font-bold text-slate-700 mb-1">
                    Batas Stok Minimum Alert
                  </label>
                  <input
                    id="prod-min-stock"
                    type="number"
                    min={0}
                    value={minStock}
                    onChange={(e) => setMinStock(e.target.value)}
                    className="w-full h-11 px-3.5 rounded-xl border border-slate-300 text-sm font-mono tabular-nums text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-600"
                  />
                </div>
              </div>

              {formError && (
                <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-xs font-semibold text-red-700">
                  {formError}
                </div>
              )}

              <div className="pt-2 flex gap-2.5">
                <button
                  type="button"
                  onClick={closeProductModal}
                  className="h-11 px-5 rounded-xl border border-slate-300 text-slate-700 hover:bg-slate-50 text-sm font-semibold cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={isAnalyzingImage}
                  className="flex-1 h-11 px-5 rounded-xl bg-[#0F6B36] hover:bg-[#0B532A] disabled:opacity-60 disabled:cursor-not-allowed text-white text-sm font-bold cursor-pointer"
                >
                  {editingProduct ? 'Simpan Perubahan' : 'Simpan Produk'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal Delete Confirmation */}
      {deletingProduct && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="bg-white w-full max-w-sm rounded-2xl border border-slate-200 shadow-xl p-6 space-y-4">
            <h3 className="text-base font-bold text-slate-900">Hapus Produk?</h3>
            <p className="text-sm text-slate-600">
              Produk <strong className="text-slate-900">{deletingProduct.name}</strong> akan dihapus dari katalog kasir dan daftar stok.
            </p>
            <div className="flex gap-2.5 pt-1">
              <button
                type="button"
                onClick={() => setDeletingProduct(null)}
                className="flex-1 h-11 rounded-xl border border-slate-300 text-slate-700 hover:bg-slate-50 text-sm font-semibold cursor-pointer"
              >
                Batal
              </button>
              <button
                type="button"
                onClick={() => {
                  onDeleteProduct(deletingProduct.id);
                  setDeletingProduct(null);
                }}
                className="flex-1 h-11 rounded-xl bg-red-600 hover:bg-red-700 text-white text-sm font-bold cursor-pointer"
              >
                Ya, Hapus
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal Konfirmasi Hapus 1 Riwayat Stok Masuk */}
      {deletingRestockLog && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="bg-white w-full max-w-sm rounded-2xl border border-slate-200 shadow-xl p-6 space-y-4">
            <h3 className="text-base font-bold text-slate-900">Hapus Catatan Stok Masuk?</h3>
            <p className="text-sm text-slate-600">
              Catatan stok masuk{' '}
              <strong className="text-slate-900">{deletingRestockLog.productName}</strong> (+
              {deletingRestockLog.quantityAdded}) akan dihapus dari riwayat. Jumlah stok produk saat
              ini tidak berubah.
            </p>
            <div className="flex gap-2.5 pt-1">
              <button
                type="button"
                onClick={() => setDeletingRestockLog(null)}
                className="flex-1 h-11 rounded-xl border border-slate-300 text-slate-700 hover:bg-slate-50 text-sm font-semibold cursor-pointer"
              >
                Batal
              </button>
              <button
                type="button"
                onClick={() => {
                  onDeleteRestockLog(deletingRestockLog.id);
                  setDeletingRestockLog(null);
                }}
                className="flex-1 h-11 rounded-xl bg-red-600 hover:bg-red-700 text-white text-sm font-bold cursor-pointer"
              >
                Ya, Hapus
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal Konfirmasi Hapus Semua Riwayat Stok Masuk */}
      {isClearRestockConfirmOpen && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="bg-white w-full max-w-sm rounded-2xl border border-slate-200 shadow-xl p-6 space-y-4">
            <h3 className="text-base font-bold text-slate-900">Hapus Riwayat Stok Masuk?</h3>
            <p className="text-sm text-slate-600">
              Seluruh{' '}
              <strong className="text-slate-900">
                {restockLogs.length} catatan stok masuk
              </strong>{' '}
              akan dihapus dari daftar riwayat. Data produk dan stok saat ini tetap aman.
            </p>
            <div className="flex gap-2.5 pt-1">
              <button
                type="button"
                onClick={() => setIsClearRestockConfirmOpen(false)}
                className="flex-1 h-11 rounded-xl border border-slate-300 text-slate-700 hover:bg-slate-50 text-sm font-semibold cursor-pointer"
              >
                Batal
              </button>
              <button
                type="button"
                onClick={() => {
                  onClearRestockLogs();
                  setIsClearRestockConfirmOpen(false);
                }}
                className="flex-1 h-11 rounded-xl bg-red-600 hover:bg-red-700 text-white text-sm font-bold cursor-pointer"
              >
                Ya, Hapus Semua
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
