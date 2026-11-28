import React, { useEffect, useState } from 'react';
import { Banknote, CheckCircle2, CreditCard, QrCode, Smartphone, X } from 'lucide-react';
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
  const [cashInput, setCashInput] = useState<string>('');
  const [eWalletProvider, setEWalletProvider] = useState<EWalletProvider>('GoPay');
  const [cardLast4, setCardLast4] = useState<string>('');

  useEffect(() => {
    if (isOpen) {
      setMethod(initialMethod);
      setShowMethodPicker(false);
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
            <p className="text-xs text-slate-500 flex items-center gap-1.5">
              <span>{itemCount} item barang di keranjang</span>
              <span aria-hidden="true">·</span>
              <button
                type="button"
                onClick={() => setShowMethodPicker((prev) => !prev)}
                className="font-semibold text-[#0F6B36] hover:underline cursor-pointer"
              >
                {showMethodPicker ? 'Sembunyikan Metode' : `${method} (Ganti)`}
              </button>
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

        <form onSubmit={handleSubmit} className="p-6 overflow-y-auto space-y-6 pos-scroll">
          {/* Total Tagihan Banner */}
          <div className="p-4 rounded-xl bg-gradient-to-r from-[#063D28] to-[#084B32] text-white flex items-center justify-between">
            <span className="text-sm font-medium text-emerald-100">Total yang Harus Dibayar</span>
            <span className="text-2xl sm:text-3xl font-extrabold font-mono tabular-nums">
              {formatRupiah(total)}
            </span>
          </div>

          {/* 4 Metode Pembayaran (disembunyikan secara default) */}
          {showMethodPicker && (
            <div>
              <label className="block text-sm font-semibold text-slate-700 mb-2.5">
                Pilih Metode Pembayaran
              </label>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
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
            </div>
          )}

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
            <div className="p-5 rounded-xl border border-slate-200 bg-slate-50 flex flex-col items-center text-center">
              <div className="bg-white p-3 rounded-xl border border-slate-200 mb-3">
                {/* Crisp simulated QRIS SVG matrix */}
                <svg
                  width="132"
                  height="132"
                  viewBox="0 0 21 21"
                  fill="none"
                  xmlns="http://www.w3.org/2000/svg"
                  aria-label="Kode QRIS TOKO BU NIKMAH"
                >
                  <rect width="21" height="21" fill="white" />
                  <path
                    fill="#0f172a"
                    d="M1 1h7v7H1V1zm1 1v5h5V2H2zm1 1h3v3H3V3zm10-2h7v7h-7V1zm1 1v5h5V2h-5zm1 1h3v3h-3V3zM1 13h7v7H1v-7zm1 1v5h5v-5H2zm1 1h3v3H3v-3zm7-13h2v2h-2V2zm0 4h2v2h-2V6zm-1 3h2v2H9V9zm4 0h3v2h-3V9zm4 1h3v2h-3v-2zm-8 3h3v2H9v-2zm4 2h2v3h-2v-3zm3 1h4v2h-4v-2zm-2 3h2v2h-2v-2zm4 0h2v2h-2v-2zm-7-2h2v3h-2v-3z"
                  />
                </svg>
              </div>
              <p className="text-sm font-bold text-slate-900">QRIS TOKO BU NIKMAH</p>
              <p className="text-xs text-slate-500 mt-1 max-w-xs">
                Minta pelanggan memindai kode QRIS di meja kasir, lalu pastikan notifikasi pembayaran masuk sebelum konfirmasi.
              </p>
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
    </div>
  );
}
