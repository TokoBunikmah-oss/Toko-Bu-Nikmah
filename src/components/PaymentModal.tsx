import React, { useEffect, useState } from 'react';
import {
  Banknote,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  CreditCard,
  QrCode,
  Smartphone,
  X,
  ZoomIn,
} from 'lucide-react';
import { EWalletProvider, PaymentMethod } from '../types/pos';
import { formatRupiah } from '../utils/format';

interface PaymentModalProps {
  isOpen: boolean;
  total: number;
  itemCount: number;
  initialMethod?: PaymentMethod;
  onClose: () => void;
  onConfirmPayment: (details: {
    paymentMethod: PaymentMethod;
    eWalletProvider?: EWalletProvider;
    cardLast4?: string;
    cashReceived: number;
    changeAmount: number;
  }) => void;
}

const QUICK_AMOUNTS = [10000, 20000, 50000, 100000];
const EWALLET_PROVIDERS: EWalletProvider[] = ['OVO', 'DANA', 'GoPay'];

const QRIS_IMAGE_SRC = '/assets/aistudio/IMG-20261202-WA0001_5d95b753.jpg';

export function PaymentModal({
  isOpen,
  total,
  itemCount,
  initialMethod = 'Tunai',
  onClose,
  onConfirmPayment,
}: PaymentModalProps) {
  const [method, setMethod] = useState<PaymentMethod>(initialMethod);
  const [showMethodPicker, setShowMethodPicker] = useState(false);
  const [isQrisZoomOpen, setIsQrisZoomOpen] = useState(false);
  const [cashInput, setCashInput] = useState<string>('');
  const [eWalletProvider, setEWalletProvider] = useState<EWalletProvider>('GoPay');
  const [cardLast4, setCardLast4] = useState<string>('');

  useEffect(() => {
    if (isOpen) {
      setMethod(initialMethod);
      setShowMethodPicker(false);
      setIsQrisZoomOpen(false);
      setCashInput(String(total));
      setEWalletProvider('GoPay');
      setCardLast4('');
    }
  }, [isOpen, total, initialMethod]);

  if (!isOpen) return null;

  const numericCash = Number(cashInput.replace(/\D/g, '')) || 0;
  const changeAmount = numericCash - total;
  const isCashValid = method !== 'Tunai' || numericCash >= total;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!isCashValid) return;

    onConfirmPayment({
      paymentMethod: method,
      eWalletProvider: method === 'E-Wallet' ? eWalletProvider : undefined,
      cardLast4: method === 'Kartu' && cardLast4.trim() ? cardLast4.trim() : undefined,
      cashReceived: method === 'Tunai' ? numericCash : total,
      changeAmount: method === 'Tunai' ? Math.max(0, changeAmount) : 0,
    });
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="payment-modal-title"
    >
      <div className="bg-white w-full max-w-xl rounded-2xl border border-slate-200 shadow-xl overflow-hidden flex flex-col max-h-[92vh]">
        {/* Header */}
        <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between bg-slate-50">
          <div>
            <h2 id="payment-modal-title" className="text-lg font-bold text-slate-900">
              Pembayaran Transaksi
            </h2>
            <p className="text-xs text-slate-500">
              {itemCount} item barang di keranjang
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup modal pembayaran"
            className="w-10 h-10 rounded-xl flex items-center justify-center text-slate-500 hover:bg-slate-200/70 hover:text-slate-900 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 overflow-y-auto space-y-5 pos-scroll">
          {/* Total Tagihan Banner */}
          <div className="p-4 rounded-xl bg-gradient-to-r from-[#063D28] to-[#084B32] text-white flex items-center justify-between">
            <span className="text-sm font-medium text-emerald-100">Total yang Harus Dibayar</span>
            <span className="text-2xl sm:text-3xl font-extrabold font-mono tabular-nums">
              {formatRupiah(total)}
            </span>
          </div>

          {/* Tombol Pilihan Metode Pembayaran */}
          <div className="space-y-2.5">
            <button
              type="button"
              onClick={() => setShowMethodPicker((prev) => !prev)}
              aria-expanded={showMethodPicker}
              className={`w-full px-4 py-3 rounded-xl border flex items-center justify-between gap-3 transition-colors cursor-pointer ${
                showMethodPicker
                  ? 'border-[#0F6B36] bg-emerald-50/70'
                  : 'border-slate-300 bg-slate-50 hover:bg-emerald-50/50 hover:border-[#0F6B36]'
              }`}
            >
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-9 h-9 rounded-lg bg-emerald-100 text-[#0F6B36] flex items-center justify-center shrink-0">
                  {method === 'Tunai' && <Banknote className="w-5 h-5" />}
                  {method === 'QRIS' && <QrCode className="w-5 h-5" />}
                  {method === 'E-Wallet' && <Smartphone className="w-5 h-5" />}
                  {method === 'Kartu' && <CreditCard className="w-5 h-5" />}
                </div>
                <div className="text-left min-w-0">
                  <div className="text-[11px] font-semibold text-slate-500 leading-none">
                    Metode Pembayaran
                  </div>
                  <div className="text-sm font-extrabold text-slate-900 mt-1 truncate">
                    {method}
                  </div>
                </div>
              </div>

              <span className="px-3 py-1.5 rounded-lg bg-white border border-slate-200 shadow-2xs text-xs font-bold text-[#0F6B36] inline-flex items-center gap-1.5 shrink-0">
                <span>{showMethodPicker ? 'Tutup Pilihan' : 'Pilih Pembayaran'}</span>
                {showMethodPicker ? (
                  <ChevronUp className="w-4 h-4" />
                ) : (
                  <ChevronDown className="w-4 h-4" />
                )}
              </span>
            </button>

            {showMethodPicker && (
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 pt-1">
                {(
                  [
                    { id: 'Tunai', label: 'Tunai', Icon: Banknote },
                    { id: 'QRIS', label: 'QRIS', Icon: QrCode },
                    { id: 'E-Wallet', label: 'E-Wallet', Icon: Smartphone },
                    { id: 'Kartu', label: 'Kartu', Icon: CreditCard },
                  ] as const
                ).map(({ id, label, Icon }) => {
                  const active = method === id;
                  return (
                    <button
                      key={id}
                      type="button"
                      onClick={() => {
                        setMethod(id);
                        setShowMethodPicker(false);
                      }}
                      className={`min-h-[56px] p-3 rounded-xl border text-sm font-semibold flex flex-col items-center justify-center gap-1.5 transition-all cursor-pointer ${
                        active
                          ? 'bg-emerald-50 border-emerald-700 text-emerald-900 ring-1 ring-emerald-700'
                          : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
                      }`}
                    >
                      <Icon className={`w-5 h-5 ${active ? 'text-emerald-700' : 'text-slate-500'}`} />
                      <span>{label}</span>
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          {/* Detail Metode: Tunai */}
          {method === 'Tunai' && (
            <div className="space-y-4">
              <div>
                <label htmlFor="cash-received" className="block text-sm font-semibold text-slate-700 mb-1.5">
                  Uang Diterima dari Pelanggan (Rp)
                </label>
                <input
                  id="cash-received"
                  type="text"
                  inputMode="numeric"
                  value={cashInput ? Number(cashInput).toLocaleString('id-ID') : ''}
                  onChange={(e) => setCashInput(e.target.value.replace(/\D/g, ''))}
                  placeholder="Masukkan nominal uang"
                  autoFocus
                  className="w-full h-13 px-4 rounded-xl border border-slate-300 text-xl font-bold font-mono tabular-nums text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-600 focus:border-emerald-600"
                />
              </div>

              {/* Tombol Pecahan Cepat */}
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => setCashInput(String(total))}
                  className="h-10 px-3.5 rounded-lg bg-emerald-100 hover:bg-emerald-200 text-emerald-900 text-xs font-bold transition-colors cursor-pointer"
                >
                  Uang Pas
                </button>
                {QUICK_AMOUNTS.map((amt) => (
                  <button
                    key={amt}
                    type="button"
                    onClick={() => setCashInput(String(amt))}
                    className="h-10 px-3.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-semibold font-mono tabular-nums transition-colors cursor-pointer"
                  >
                    {formatRupiah(amt)}
                  </button>
                ))}
                <button
                  type="button"
                  onClick={() => setCashInput(String(numericCash + 10000))}
                  className="h-10 px-3.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold transition-colors cursor-pointer"
                >
                  +10rb
                </button>
              </div>

              {/* Kalkulasi Kembalian */}
              <div
                className={`p-4 rounded-xl border flex items-center justify-between ${
                  isCashValid
                    ? 'bg-slate-50 border-slate-200'
                    : 'bg-red-50 border-red-200'
                }`}
              >
                <span className={`text-sm font-semibold ${isCashValid ? 'text-slate-700' : 'text-red-700'}`}>
                  {isCashValid ? 'Kembalian' : 'Uang Kurang'}
                </span>
                <span
                  className={`text-xl font-extrabold font-mono tabular-nums ${
                    isCashValid ? 'text-emerald-800' : 'text-red-700'
                  }`}
                >
                  {formatRupiah(Math.abs(changeAmount))}
                </span>
              </div>
            </div>
          )}

          {/* Detail Metode: QRIS */}
          {method === 'QRIS' && (
            <div className="p-4 sm:p-5 rounded-xl border border-slate-200 bg-slate-50 flex flex-col items-center text-center space-y-3">
              <button
                type="button"
                onClick={() => setIsQrisZoomOpen(true)}
                aria-label="Perbesar QRIS TOKO BU NIKMAH"
                className="relative group bg-white p-2 rounded-2xl border border-slate-200 shadow-xs overflow-hidden cursor-zoom-in"
              >
                <img
                  src={QRIS_IMAGE_SRC}
                  alt="QRIS GoPay Merchant TOKO BU NIKMAH, MAKANAN & MINUMAN (NMID: ID1026652841721)"
                  className="w-56 sm:w-64 h-auto rounded-xl object-contain mx-auto"
                />
                <span className="mt-2 inline-flex items-center gap-1.5 text-[11px] font-semibold text-[#0F6B36]">
                  <ZoomIn className="w-3.5 h-3.5" />
                  <span>Ketuk untuk perbesar QRIS</span>
                </span>
              </button>

              <div>
                <p className="text-sm font-bold text-slate-900">
                  TOKO BU NIKMAH, MAKANAN &amp; MINUMAN
                </p>
                <p className="text-[11px] font-mono text-slate-500 mt-0.5">
                  NMID: ID1026652841721 · A01
                </p>
                <p className="text-xs text-slate-500 mt-1.5 max-w-xs mx-auto">
                  Minta pelanggan memindai kode QRIS sebesar{' '}
                  <strong className="font-mono text-slate-800">{formatRupiah(total)}</strong>, lalu
                  pastikan pembayaran berhasil sebelum konfirmasi.
                </p>
              </div>
            </div>
          )}

          {/* Detail Metode: E-Wallet */}
          {method === 'E-Wallet' && (
            <div className="space-y-3">
              <label className="block text-sm font-semibold text-slate-700">
                Pilih Aplikasi E-Wallet Pelanggan
              </label>
              <div className="grid grid-cols-3 gap-3">
                {EWALLET_PROVIDERS.map((provider) => {
                  const selected = eWalletProvider === provider;
                  return (
                    <button
                      key={provider}
                      type="button"
                      onClick={() => setEWalletProvider(provider)}
                      className={`h-12 rounded-xl border text-sm font-bold transition-all cursor-pointer ${
                        selected
                          ? 'bg-emerald-800 border-emerald-800 text-white'
                          : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
                      }`}
                    >
                      {provider}
                    </button>
                  );
                })}
              </div>
              <p className="text-xs text-slate-500">
                Pastikan saldo masuk melalui aplikasi {eWalletProvider} kasir sebesar{' '}
                <strong className="font-mono text-slate-800">{formatRupiah(total)}</strong>.
              </p>
            </div>
          )}

          {/* Detail Metode: Kartu Debit/Kredit */}
          {method === 'Kartu' && (
            <div className="space-y-3">
              <label htmlFor="card-last4" className="block text-sm font-semibold text-slate-700">
                4 Digit Terakhir Kartu / No. Ref EDC (Opsional)
              </label>
              <input
                id="card-last4"
                type="text"
                maxLength={8}
                value={cardLast4}
                onChange={(e) => setCardLast4(e.target.value.replace(/[^a-zA-Z0-9]/g, ''))}
                placeholder="Contoh: 4821"
                className="w-full h-11 px-4 rounded-xl border border-slate-300 text-sm font-mono text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-600 focus:border-emerald-600"
              />
              <p className="text-xs text-slate-500">
                Proses transaksi pada mesin EDC sebesar{' '}
                <strong className="font-mono text-slate-800">{formatRupiah(total)}</strong> terlebih dahulu.
              </p>
            </div>
          )}

          {/* Action Footer */}
          <div className="pt-2 flex items-center gap-3">
            <button
              type="button"
              onClick={onClose}
              className="h-12 px-5 rounded-xl border border-slate-300 text-slate-700 hover:bg-slate-50 text-sm font-semibold transition-colors cursor-pointer"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={!isCashValid}
              className="flex-1 h-12 px-6 rounded-xl bg-amber-500 hover:bg-amber-600 disabled:bg-slate-200 disabled:text-slate-400 text-slate-950 text-sm font-extrabold flex items-center justify-center gap-2 transition-colors cursor-pointer disabled:cursor-not-allowed"
            >
              <CheckCircle2 className="w-5 h-5" />
              <span>
                {method === 'Tunai'
                  ? 'Selesaikan Pembayaran Tunai'
                  : `Konfirmasi Bayar (${method})`}
              </span>
            </button>
          </div>
        </form>
      </div>

      {/* Fullscreen QRIS Lightbox */}
      {isQrisZoomOpen && (
        <div
          className="fixed inset-0 z-[60] bg-black/95 flex flex-col items-center justify-between p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Tampilan QRIS Layar Penuh"
          onClick={() => setIsQrisZoomOpen(false)}
        >
          <div className="w-full max-w-md flex items-center justify-between text-white">
            <div>
              <div className="text-xs text-slate-300">Total Tagihan QRIS</div>
              <div className="text-xl font-extrabold font-mono text-emerald-400 tabular-nums">
                {formatRupiah(total)}
              </div>
            </div>
            <button
              type="button"
              onClick={() => setIsQrisZoomOpen(false)}
              aria-label="Tutup tampilan penuh QRIS"
              className="w-10 h-10 rounded-full bg-white/15 hover:bg-white/25 flex items-center justify-center cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          <div
            className="flex-1 flex items-center justify-center w-full max-w-md py-3"
            onClick={(e) => e.stopPropagation()}
          >
            <img
              src={QRIS_IMAGE_SRC}
              alt="QRIS TOKO BU NIKMAH"
              className="max-h-[78vh] w-auto max-w-full rounded-2xl shadow-2xl object-contain bg-white"
            />
          </div>

          <button
            type="button"
            onClick={() => setIsQrisZoomOpen(false)}
            className="h-11 px-6 rounded-xl bg-white text-slate-900 text-sm font-bold cursor-pointer"
          >
            Kembali ke Konfirmasi Bayar
          </button>
        </div>
      )}
    </div>
  );
}
