import { AlertTriangle, Bell, PackageCheck, PackagePlus, X } from 'lucide-react';
import { Product } from '../types/pos';

interface LowStockNotificationModalProps {
  isOpen: boolean;
  products: Product[];
  onClose: () => void;
  onRestock: (product: Product) => void;
}

export function LowStockNotificationModal({
  isOpen,
  products,
  onClose,
  onRestock,
}: LowStockNotificationModalProps) {
  if (!isOpen) return null;

  const alerts = products
    .filter((p) => p.stock <= p.minStock)
    .sort((a, b) => a.stock - b.stock);

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="notif-modal-title"
    >
      <div className="bg-white w-full max-w-md rounded-2xl border border-slate-200 shadow-xl overflow-hidden flex flex-col max-h-[85vh]">
        <div className="px-5 py-4 bg-[#0F6B36] text-white flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <Bell className="w-5 h-5 text-amber-300" />
            <div>
              <h2 id="notif-modal-title" className="text-sm font-bold">
                Peringatan Stok Toko
              </h2>
              <p className="text-[11px] text-emerald-100">
                {alerts.length} barang perlu perhatian stok
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup notifikasi"
            className="w-9 h-9 rounded-lg flex items-center justify-center text-emerald-100 hover:bg-white/10 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-4 overflow-y-auto space-y-2.5 pos-scroll bg-slate-50 flex-1">
          {alerts.length === 0 ? (
            <div className="bg-white rounded-xl border border-slate-200 p-8 text-center">
              <PackageCheck className="w-10 h-10 text-[#0F6B36] mx-auto mb-2" />
              <div className="text-sm font-bold text-slate-900">Semua Stok Aman</div>
              <p className="text-xs text-slate-500 mt-1">
                Tidak ada barang dengan stok di bawah batas minimum.
              </p>
            </div>
          ) : (
            alerts.map((prod) => {
              const isZero = prod.stock <= 0;
              return (
                <div
                  key={prod.id}
                  className="bg-white rounded-xl border border-slate-200 p-3.5 flex items-center justify-between gap-3"
                >
                  <div className="flex items-start gap-3 min-w-0">
                    <div
                      className={`w-9 h-9 rounded-lg flex items-center justify-center shrink-0 ${
                        isZero ? 'bg-red-50 text-red-600' : 'bg-amber-50 text-amber-600'
                      }`}
                    >
                      <AlertTriangle className="w-4 h-4" />
                    </div>
                    <div className="min-w-0">
                      <div className="text-xs font-bold text-slate-900 truncate">
                        {prod.name}
                      </div>
                      <div className="text-[11px] text-slate-500 mt-0.5 tabular-nums">
                        {isZero ? (
                          <span className="font-bold text-red-700">Stok Habis (0)</span>
                        ) : (
                          <span className="font-bold text-[#EA580C]">
                            Sisa {prod.stock} {prod.unit}
                          </span>
                        )}{' '}
                        · Min. {prod.minStock} {prod.unit}
                      </div>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      onRestock(prod);
                    }}
                    className="h-9 px-3 rounded-lg bg-[#0F6B36] hover:bg-[#0B532A] text-white text-xs font-bold flex items-center gap-1.5 shrink-0 cursor-pointer"
                  >
                    <PackagePlus className="w-3.5 h-3.5" />
                    <span>Restock</span>
                  </button>
                </div>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
}
