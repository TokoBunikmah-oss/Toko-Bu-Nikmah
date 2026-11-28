import React, { useEffect, useState } from 'react';
import {
  AlertTriangle,
  Barcode,
  Maximize2,
  Minus,
  Plus,
  ShoppingCart,
  X,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import { Product } from '../types/pos';
import { formatRupiah } from '../utils/format';
import { ProductThumbnail } from './ProductThumbnail';

interface ProductQuickViewModalProps {
  product: Product | null;
  inCartQty: number;
  cartTotalCount: number;
  onClose: () => void;
  onAddQuantityToCart: (product: Product, quantity: number) => void;
  onBuyNow: (product: Product, quantity: number) => void;
  onOpenCart: () => void;
}

function isSafeImageUrl(url?: string): boolean {
  if (!url) return false;
  const trimmed = url.trim();
  return (
    trimmed.startsWith('/') ||
    trimmed.startsWith('https://') ||
    trimmed.startsWith('http://') ||
    trimmed.startsWith('data:image/')
  );
}

export function ProductQuickViewModal({
  product,
  inCartQty,
  cartTotalCount,
  onClose,
  onAddQuantityToCart,
  onBuyNow,
  onOpenCart,
}: ProductQuickViewModalProps) {
  const [quantity, setQuantity] = useState(1);
  const [isZoomOpen, setIsZoomOpen] = useState(false);
  const [zoomScale, setZoomScale] = useState<number>(2);
  const [imgError, setImgError] = useState(false);

  useEffect(() => {
    if (!product) return;
    const maxAddable = Math.max(0, product.stock - inCartQty);
    setQuantity(maxAddable > 0 ? 1 : 0);
    setIsZoomOpen(false);
    setZoomScale(2);
    setImgError(false);
  }, [product, inCartQty]);

  useEffect(() => {
    if (!product) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (isZoomOpen) {
          setIsZoomOpen(false);
        } else {
          onClose();
        }
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [product, isZoomOpen, onClose]);

  if (!product) return null;

  const hasPhoto = isSafeImageUrl(product.imageUrl) && !imgError;
  const isOut = product.stock <= 0;
  const isLow = product.stock > 0 && product.stock <= product.minStock;
  const maxAddable = Math.max(0, product.stock - inCartQty);
  const canAdd = maxAddable > 0 && quantity > 0;

  const handleOpenZoom = () => {
    setZoomScale(2);
    setIsZoomOpen(true);
  };

  const handleConfirmAdd = () => {
    if (!canAdd) return;
    onAddQuantityToCart(product, quantity);
    onClose();
  };

  const handleConfirmBuyNow = () => {
    if (canAdd) {
      onBuyNow(product, quantity);
      onClose();
    } else if (inCartQty > 0) {
      onClose();
      onOpenCart();
    }
  };

  return (
    <>
      <div
        className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-end sm:items-center justify-center sm:p-4"
        role="dialog"
        aria-modal="true"
        aria-labelledby="quick-view-product-title"
        onClick={onClose}
      >
        <div
          className="bg-white w-full sm:max-w-md rounded-t-3xl sm:rounded-2xl border border-slate-200 shadow-2xl overflow-hidden flex flex-col max-h-[92vh]"
          onClick={(e) => e.stopPropagation()}
        >
          {/* Top Visual Preview Area (Tap to Zoom) */}
          <div className="relative bg-slate-50 border-b border-slate-200">
            <button
              type="button"
              onClick={handleOpenZoom}
              aria-label={`Perbesar gambar ${product.name}`}
              className="w-full h-56 sm:h-64 flex items-center justify-center p-4 cursor-zoom-in group relative overflow-hidden"
            >
              {hasPhoto ? (
                <img
                  src={product.imageUrl}
                  alt={product.name}
                  referrerPolicy="no-referrer"
                  onError={() => setImgError(true)}
                  className="max-h-full max-w-full object-contain rounded-xl transition-transform duration-200 group-hover:scale-105"
                />
              ) : (
                <div className="w-32 h-32">
                  <ProductThumbnail product={product} size="lg" />
                </div>
              )}

              <span className="absolute bottom-3 left-3 inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-slate-900/75 text-white text-[11px] font-semibold backdrop-blur-xs">
                <ZoomIn className="w-3.5 h-3.5" />
                <span>Ketuk gambar untuk zoom</span>
              </span>

              <span className="absolute bottom-3 right-3 w-8 h-8 rounded-full bg-white/95 border border-slate-200 shadow-xs text-slate-700 flex items-center justify-center">
                <Maximize2 className="w-4 h-4" />
              </span>
            </button>

            <button
              type="button"
              onClick={onClose}
              aria-label="Tutup detail produk"
              className="absolute top-3 right-3 w-9 h-9 rounded-full bg-white/95 border border-slate-200 shadow-xs text-slate-600 hover:bg-slate-100 flex items-center justify-center cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Product Details & Quantity Selector */}
          <div className="p-4 sm:p-5 space-y-4 overflow-y-auto pos-scroll">
            <div className="space-y-1.5">
              <div className="flex flex-wrap items-center gap-2 text-[11px] font-semibold">
                <span className="px-2 py-0.5 rounded-md bg-emerald-50 text-[#0F6B36] border border-emerald-200">
                  {product.category}
                </span>
                {product.barcode && (
                  <span className="inline-flex items-center gap-1 text-slate-500 font-mono">
                    <Barcode className="w-3.5 h-3.5" />
                    {product.barcode}
                  </span>
                )}
              </div>

              <h2
                id="quick-view-product-title"
                className="text-base sm:text-lg font-extrabold text-slate-900 leading-snug"
              >
                {product.name}
              </h2>

              <div className="flex items-baseline justify-between gap-3 pt-0.5">
                <div className="text-2xl font-extrabold font-mono text-[#0F6B36] tabular-nums">
                  {formatRupiah(product.sellPrice)}
                  <span className="text-xs font-sans font-semibold text-slate-500 ml-1">
                    / {product.unit}
                  </span>
                </div>

                <div className="text-xs font-semibold shrink-0">
                  {isOut ? (
                    <span className="text-red-600 font-bold">Stok Habis</span>
                  ) : isLow ? (
                    <span className="inline-flex items-center gap-1 text-[#EA580C] font-bold">
                      <AlertTriangle className="w-3.5 h-3.5" />
                      Stok: {product.stock} {product.unit}
                    </span>
                  ) : (
                    <span className="text-slate-600">
                      Stok: <strong className="text-slate-900">{product.stock}</strong> {product.unit}
                    </span>
                  )}
                </div>
              </div>

              {inCartQty > 0 && (
                <div className="text-xs font-semibold text-[#0F6B36] bg-emerald-50 border border-emerald-200 rounded-lg px-2.5 py-1.5 inline-block">
                  Sudah ada {inCartQty} {product.unit} di keranjang
                </div>
              )}
            </div>

            {/* Shopee-style Quantity Stepper Row */}
            <div className="pt-3 border-t border-slate-200 flex items-center justify-between gap-4">
              <div>
                <div className="text-sm font-bold text-slate-800">Jumlah</div>
                {!isOut && maxAddable > 0 && (
                  <div className="text-[11px] text-slate-500 tabular-nums">
                    Subtotal: <strong className="font-mono text-slate-800">{formatRupiah(product.sellPrice * quantity)}</strong>
                  </div>
                )}
                {!isOut && maxAddable === 0 && (
                  <div className="text-[11px] font-semibold text-amber-700">
                    Maksimal stok sudah di keranjang
                  </div>
                )}
              </div>

              <div className="flex items-center border border-slate-300 rounded-xl overflow-hidden bg-white">
                <button
                  type="button"
                  disabled={!canAdd || quantity <= 1}
                  onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                  aria-label="Kurangi jumlah"
                  className="w-10 h-10 bg-slate-50 hover:bg-slate-100 disabled:opacity-40 flex items-center justify-center text-slate-700 cursor-pointer disabled:cursor-not-allowed"
                >
                  <Minus className="w-4 h-4" />
                </button>
                <input
                  type="number"
                  min={maxAddable > 0 ? 1 : 0}
                  max={maxAddable}
                  disabled={maxAddable <= 0}
                  value={quantity}
                  onChange={(e) => {
                    const parsed = parseInt(e.target.value, 10);
                    if (Number.isNaN(parsed)) {
                      setQuantity(maxAddable > 0 ? 1 : 0);
                    } else {
                      setQuantity(Math.min(maxAddable, Math.max(1, parsed)));
                    }
                  }}
                  aria-label="Jumlah beli"
                  className="w-12 h-10 text-center text-sm font-mono font-extrabold text-slate-900 border-x border-slate-200 focus:outline-none tabular-nums"
                />
                <button
                  type="button"
                  disabled={!canAdd || quantity >= maxAddable}
                  onClick={() => setQuantity((q) => Math.min(maxAddable, q + 1))}
                  aria-label="Tambah jumlah"
                  className="w-10 h-10 bg-slate-50 hover:bg-slate-100 disabled:opacity-40 flex items-center justify-center text-slate-700 cursor-pointer disabled:cursor-not-allowed"
                >
                  <Plus className="w-4 h-4" />
                </button>
              </div>
            </div>
          </div>

          {/* Bottom Shopee-style Action Bar */}
          <div className="p-4 border-t border-slate-200 bg-slate-50 flex items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={() => {
                onClose();
                onOpenCart();
              }}
              aria-label="Lihat keranjang kasir"
              className="relative w-12 h-12 rounded-xl border border-slate-300 bg-white hover:bg-slate-100 text-slate-700 flex items-center justify-center shrink-0 cursor-pointer"
            >
              <ShoppingCart className="w-5 h-5 text-[#0F6B36]" />
              {cartTotalCount > 0 && (
                <span className="absolute -top-1.5 -right-1.5 min-w-[18px] h-[18px] px-1 rounded-full bg-amber-400 text-slate-950 text-[10px] font-mono font-extrabold flex items-center justify-center">
                  {cartTotalCount}
                </span>
              )}
            </button>

            <button
              type="button"
              disabled={!canAdd}
              onClick={handleConfirmAdd}
              className="flex-1 h-12 px-4 rounded-xl bg-[#0F6B36] hover:bg-[#0B532A] disabled:bg-slate-200 disabled:text-slate-400 text-white text-sm font-extrabold inline-flex items-center justify-center gap-2 transition-colors cursor-pointer disabled:cursor-not-allowed"
            >
              <Plus className="w-4 h-4" />
              <span>{isOut ? 'Stok Habis' : 'Masukkan Keranjang'}</span>
            </button>

            {!isOut && (
              <button
                type="button"
                disabled={!canAdd && inCartQty <= 0}
                onClick={handleConfirmBuyNow}
                className="h-12 px-4 rounded-xl bg-amber-400 hover:bg-amber-300 disabled:bg-slate-200 disabled:text-slate-400 text-slate-950 text-sm font-extrabold shrink-0 transition-colors cursor-pointer disabled:cursor-not-allowed"
              >
                Bayar
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Fullscreen Photo Zoom Lightbox */}
      {isZoomOpen && (
        <div
          className="fixed inset-0 z-[60] bg-black/95 flex flex-col"
          role="dialog"
          aria-modal="true"
          aria-label={`Zoom gambar ${product.name}`}
        >
          <div className="px-4 py-3 flex items-center justify-between gap-3 text-white border-b border-white/10 shrink-0">
            <div className="min-w-0">
              <div className="text-sm font-bold truncate">{product.name}</div>
              <div className="text-xs font-mono font-bold text-emerald-400">
                {formatRupiah(product.sellPrice)} · Zoom {zoomScale}x
              </div>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => setZoomScale((z) => Math.max(1, Number((z - 0.5).toFixed(1))))}
                disabled={zoomScale <= 1}
                aria-label="Perkecil gambar"
                className="w-9 h-9 rounded-xl bg-white/15 hover:bg-white/25 disabled:opacity-40 flex items-center justify-center cursor-pointer"
              >
                <ZoomOut className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => setZoomScale((z) => Math.min(3.5, Number((z + 0.5).toFixed(1))))}
                disabled={zoomScale >= 3.5}
                aria-label="Perbesar gambar"
                className="w-9 h-9 rounded-xl bg-white/15 hover:bg-white/25 disabled:opacity-40 flex items-center justify-center cursor-pointer"
              >
                <ZoomIn className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => setIsZoomOpen(false)}
                aria-label="Tutup zoom gambar"
                className="w-9 h-9 rounded-xl bg-white/15 hover:bg-white/25 flex items-center justify-center cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
          </div>

          <div
            className="flex-1 overflow-auto flex items-center justify-center p-6 touch-pan-x touch-pan-y"
            onClick={() => setZoomScale((z) => (z >= 3 ? 1 : Number((z + 1).toFixed(1))))}
          >
            {hasPhoto ? (
              <img
                src={product.imageUrl}
                alt={product.name}
                referrerPolicy="no-referrer"
                style={{ transform: `scale(${zoomScale})` }}
                className="max-h-[75vh] max-w-[90vw] object-contain rounded-xl transition-transform duration-200 origin-center select-none"
              />
            ) : (
              <div
                style={{ transform: `scale(${zoomScale})` }}
                className="w-48 h-48 bg-white rounded-2xl p-4 flex items-center justify-center transition-transform duration-200 origin-center"
              >
                <ProductThumbnail product={product} size="lg" />
              </div>
            )}
          </div>

          <div className="px-4 py-3 bg-black/80 border-t border-white/10 flex items-center justify-between gap-3 shrink-0">
            <span className="text-xs text-slate-300">
              Ketuk gambar untuk ubah zoom ({zoomScale}x)
            </span>
            <button
              type="button"
              disabled={!canAdd}
              onClick={() => {
                setIsZoomOpen(false);
                handleConfirmAdd();
              }}
              className="h-10 px-4 rounded-xl bg-[#0F6B36] hover:bg-[#0B532A] disabled:bg-slate-700 disabled:text-slate-400 text-white text-xs font-extrabold inline-flex items-center gap-1.5 cursor-pointer"
            >
              <ShoppingCart className="w-4 h-4" />
              <span>Masukkan Keranjang</span>
            </button>
          </div>
        </div>
      )}
    </>
  );
}
