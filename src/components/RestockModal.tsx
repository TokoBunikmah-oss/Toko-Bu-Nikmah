import React, { useEffect, useState } from 'react';
import { PackagePlus, X } from 'lucide-react';
import { Product } from '../types/pos';
import { formatRupiah } from '../utils/format';

interface RestockModalProps {
  product: Product | null;
  onClose: () => void;
  onConfirmRestock: (payload: {
    productId: string;
    quantityAdded: number;
    newCostPrice?: number;
    supplierNote: string;
  }) => void;
}

export function RestockModal({ product, onClose, onConfirmRestock }: RestockModalProps) {
  const [qtyInput, setQtyInput] = useState('10');
  const [costPriceInput, setCostPriceInput] = useState('');
  const [supplierNote, setSupplierNote] = useState('');

  useEffect(() => {
    if (product) {
      setQtyInput('10');
      setCostPriceInput(String(product.costPrice));
      setSupplierNote('');
    }
  }, [product]);

  if (!product) return null;

  const qtyAdded = Math.max(0, parseInt(qtyInput.replace(/\D/g, ''), 10) || 0);
  const parsedCost = parseInt(costPriceInput.replace(/\D/g, ''), 10) || product.costPrice;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (qtyAdded <= 0) return;
    onConfirmRestock({
      productId: product.id,
      quantityAdded: qtyAdded,
      newCostPrice: parsedCost !== product.costPrice ? parsedCost : undefined,
      supplierNote: supplierNote.trim() || 'Pembelian stok supplier',
    });
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="restock-modal-title"
    >
      <div className="bg-white w-full max-w-md rounded-2xl border border-slate-200 shadow-xl overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between bg-slate-50">
          <div className="flex items-center gap-2.5">
            <PackagePlus className="w-5 h-5 text-emerald-700" />
            <h2 id="restock-modal-title" className="text-base font-bold text-slate-900">
              Tambah Stok Masuk
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup modal stok masuk"
            className="w-9 h-9 rounded-lg flex items-center justify-center text-slate-500 hover:bg-slate-200/70 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200">
            <div className="text-sm font-bold text-slate-900">{product.name}</div>
            <div className="text-xs text-slate-500 mt-1 flex items-center justify-between tabular-nums">
              <span>Stok saat ini: <strong className="text-slate-900">{product.stock} {product.unit}</strong></span>
              <span>Min. Alert: {product.minStock} {product.unit}</span>
            </div>
          </div>

          <div>
            <label htmlFor="restock-qty" className="block text-sm font-semibold text-slate-700 mb-1.5">
              Jumlah Stok Masuk ({product.unit})
            </label>
            <input
              id="restock-qty"
              type="number"
              min={1}
              value={qtyInput}
              onChange={(e) => setQtyInput(e.target.value)}
              autoFocus
              className="w-full h-11 px-4 rounded-xl border border-slate-300 text-base font-bold font-mono tabular-nums text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-600"
            />
            <div className="flex gap-2 mt-2">
              {[5, 10, 20, 50].map((preset) => (
                <button
                  key={preset}
                  type="button"
                  onClick={() => setQtyInput(String(preset))}
                  className="px-3 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-xs font-semibold font-mono text-slate-700 cursor-pointer"
                >
                  +{preset}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label htmlFor="restock-cost" className="block text-sm font-semibold text-slate-700 mb-1.5">
              Harga Modal / Beli Terbaru (Rp)
            </label>
            <input
              id="restock-cost"
              type="text"
              inputMode="numeric"
              value={costPriceInput ? Number(costPriceInput).toLocaleString('id-ID') : ''}
              onChange={(e) => setCostPriceInput(e.target.value.replace(/\D/g, ''))}
              className="w-full h-11 px-4 rounded-xl border border-slate-300 text-sm font-mono tabular-nums text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-600"
            />
            <p className="text-[11px] text-slate-500 mt-1">
              Harga jual saat ini: <span className="font-mono">{formatRupiah(product.sellPrice)}</span>
            </p>
          </div>

          <div>
            <label htmlFor="restock-note" className="block text-sm font-semibold text-slate-700 mb-1.5">
              Catatan Supplier / Pembelian (Opsional)
            </label>
            <input
              id="restock-note"
              type="text"
              value={supplierNote}
              onChange={(e) => setSupplierNote(e.target.value)}
              placeholder="Contoh: Agen Beras Makmur (Nota #104)"
              className="w-full h-11 px-3.5 rounded-xl border border-slate-300 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-600"
            />
          </div>

          <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 flex items-center justify-between text-xs">
            <span className="font-medium text-emerald-900">Estimasi Stok Setelah Masuk</span>
            <span className="text-sm font-extrabold font-mono tabular-nums text-emerald-800">
              {product.stock + qtyAdded} {product.unit}
            </span>
          </div>

          <div className="pt-1 flex gap-2.5">
            <button
              type="button"
              onClick={onClose}
              className="h-11 px-4 rounded-xl border border-slate-300 text-slate-700 hover:bg-slate-50 text-sm font-semibold cursor-pointer"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={qtyAdded <= 0}
              className="flex-1 h-11 px-5 rounded-xl bg-emerald-800 hover:bg-emerald-900 disabled:bg-slate-200 disabled:text-slate-400 text-white text-sm font-bold cursor-pointer disabled:cursor-not-allowed"
            >
              Simpan Stok Masuk
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
