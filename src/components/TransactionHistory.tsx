import { useMemo, useState } from 'react';
import {
  Banknote,
  Calendar,
  CreditCard,
  Download,
  Printer,
  QrCode,
  Search,
  Smartphone,
  Trash2,
} from 'lucide-react';
import { PaymentMethod, Transaction } from '../types/pos';
import {
  exportTransactionsToCSV,
  formatDateTime,
  formatRupiah,
  toLocalDateKey,
} from '../utils/format';

interface TransactionHistoryProps {
  transactions: Transaction[];
  onViewReceipt: (trx: Transaction) => void;
  onDeleteTransaction: (transactionId: string) => void;
  onClearAllTransactions: () => void;
  onNotify: (msg: string, type?: 'success' | 'error' | 'info') => void;
}

type DateFilterPreset = 'all' | 'today' | 'yesterday' | '7days' | 'custom';

export function TransactionHistory({
  transactions,
  onViewReceipt,
  onDeleteTransaction,
  onClearAllTransactions,
  onNotify,
}: TransactionHistoryProps) {
  const [datePreset, setDatePreset] = useState<DateFilterPreset>('all');
  const [customDate, setCustomDate] = useState<string>(toLocalDateKey(new Date().toISOString()));
  const [methodFilter, setMethodFilter] = useState<'Semua' | PaymentMethod>('Semua');
  const [search, setSearch] = useState('');
  const [deletingTransaction, setDeletingTransaction] = useState<Transaction | null>(null);
  const [isClearAllConfirmOpen, setIsClearAllConfirmOpen] = useState(false);

  const todayKey = toLocalDateKey(new Date().toISOString());
  const yesterdayDate = new Date();
  yesterdayDate.setDate(yesterdayDate.getDate() - 1);
  const yesterdayKey = toLocalDateKey(yesterdayDate.toISOString());

  const sevenDaysAgo = new Date();
  sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 6);
  sevenDaysAgo.setHours(0, 0, 0, 0);

  const filteredTransactions = useMemo(() => {
    const q = search.trim().toLowerCase();
    return transactions.filter((trx) => {
      const trxKey = toLocalDateKey(trx.createdAt);

      if (datePreset === 'today' && trxKey !== todayKey) return false;
      if (datePreset === 'yesterday' && trxKey !== yesterdayKey) return false;
      if (datePreset === '7days' && new Date(trx.createdAt) < sevenDaysAgo) return false;
      if (datePreset === 'custom' && customDate && trxKey !== customDate) return false;

      if (methodFilter !== 'Semua' && trx.paymentMethod !== methodFilter) return false;

      if (!q) return true;
      return (
        trx.invoiceNumber.toLowerCase().includes(q) ||
        trx.cashierName.toLowerCase().includes(q) ||
        trx.items.some((i) => i.name.toLowerCase().includes(q))
      );
    });
  }, [transactions, datePreset, customDate, methodFilter, search, todayKey, yesterdayKey, sevenDaysAgo]);

  // Payment method summary & Gross Profit calculation
  const summary = useMemo(() => {
    let totalRevenue = 0;
    let totalCost = 0;
    let totalDiscount = 0;
    const byMethod: Record<PaymentMethod, { total: number; count: number }> = {
      Tunai: { total: 0, count: 0 },
      QRIS: { total: 0, count: 0 },
      'E-Wallet': { total: 0, count: 0 },
      Kartu: { total: 0, count: 0 },
    };

    filteredTransactions.forEach((trx) => {
      totalRevenue += trx.total;
      totalDiscount += trx.discountAmount;
      trx.items.forEach((i) => {
        totalCost += i.costPrice * i.quantity;
      });
      byMethod[trx.paymentMethod].total += trx.total;
      byMethod[trx.paymentMethod].count += 1;
    });

    const grossProfit = totalRevenue - totalCost;
    return { totalRevenue, grossProfit, totalDiscount, byMethod };
  }, [filteredTransactions]);

  const handleExport = () => {
    if (filteredTransactions.length === 0) {
      onNotify('Tidak ada transaksi untuk diekspor.', 'info');
      return;
    }
    exportTransactionsToCSV(filteredTransactions);
    onNotify(`Berhasil mengunduh ${filteredTransactions.length} transaksi ke CSV.`, 'success');
  };

  return (
    <div className="max-w-[1600px] mx-auto px-4 lg:px-6 py-6 space-y-6">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight text-slate-900">
            Riwayat Transaksi &amp; Laporan Penjualan
          </h1>
          <p className="text-sm text-slate-500 mt-0.5">
            Rekap omzet per metode pembayaran untuk tutup kasir dan riwayat struk penjualan.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          {transactions.length > 0 && (
            <button
              type="button"
              onClick={() => setIsClearAllConfirmOpen(true)}
              className="h-11 px-4 rounded-xl border border-red-200 bg-red-50 hover:bg-red-100 text-red-700 text-sm font-bold flex items-center justify-center gap-2 transition-colors cursor-pointer"
            >
              <Trash2 className="w-4 h-4" />
              <span>Hapus Riwayat</span>
            </button>
          )}
          <button
            type="button"
            onClick={handleExport}
            className="h-11 px-4 rounded-xl bg-[#0F6B36] hover:bg-[#0B532A] text-white text-sm font-bold flex items-center justify-center gap-2 transition-colors cursor-pointer"
          >
            <Download className="w-4 h-4" />
            <span>Export CSV ({filteredTransactions.length})</span>
          </button>
        </div>
      </div>

      {/* Payment Method Recap Strip (Tutup Kasir) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-3.5">
        <div className="lg:col-span-2 bg-gradient-to-br from-[#0F6B36] via-[#157347] to-[#0B532A] text-white rounded-2xl p-5 flex flex-col justify-between shadow-xs">
          <div className="flex items-center justify-between text-xs text-emerald-200 font-semibold">
            <span>Total Omzet Terfilter</span>
            <span className="font-mono">{filteredTransactions.length} Transaksi</span>
          </div>
          <div className="mt-2">
            <div className="text-2xl font-extrabold font-mono tabular-nums">
              {formatRupiah(summary.totalRevenue)}
            </div>
            <div className="text-xs text-emerald-200 mt-1 font-mono tabular-nums">
              Est. Laba Kotor: {formatRupiah(summary.grossProfit)}
            </div>
          </div>
        </div>

        {(
          [
            { id: 'Tunai', label: 'Tunai', Icon: Banknote, tint: 'text-emerald-700 bg-emerald-50' },
            { id: 'QRIS', label: 'QRIS', Icon: QrCode, tint: 'text-sky-700 bg-sky-50' },
            { id: 'E-Wallet', label: 'E-Wallet', Icon: Smartphone, tint: 'text-amber-700 bg-amber-50' },
            { id: 'Kartu', label: 'Kartu', Icon: CreditCard, tint: 'text-indigo-700 bg-indigo-50' },
          ] as const
        ).map(({ id, label, Icon, tint }) => (
          <div
            key={id}
            className="bg-white border border-slate-200 rounded-2xl p-4 flex flex-col justify-between"
          >
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-slate-500">{label}</span>
              <div className={`w-8 h-8 rounded-lg ${tint} flex items-center justify-center`}>
                <Icon className="w-4 h-4" />
              </div>
            </div>
            <div className="mt-2">
              <div className="text-lg font-extrabold font-mono tabular-nums text-slate-900">
                {formatRupiah(summary.byMethod[id].total)}
              </div>
              <div className="text-[11px] text-slate-500 tabular-nums">
                {summary.byMethod[id].count} transaksi
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Filter Bar */}
      <div className="bg-white border border-slate-200 rounded-2xl p-4 space-y-3">
        <div className="flex flex-col xl:flex-row gap-3 justify-between">
          {/* Date Presets */}
          <div className="flex flex-wrap items-center gap-2">
            <div className="flex items-center p-1 bg-slate-100 rounded-xl border border-slate-200 overflow-x-auto">
              {(
                [
                  { id: 'all', label: 'Semua' },
                  { id: 'today', label: 'Hari Ini' },
                  { id: 'yesterday', label: 'Kemarin' },
                  { id: '7days', label: '7 Hari' },
                  { id: 'custom', label: 'Pilih Tanggal' },
                ] as const
              ).map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setDatePreset(opt.id)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap transition-colors cursor-pointer ${
                    datePreset === opt.id
                      ? 'bg-white text-emerald-900 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>

            {datePreset === 'custom' && (
              <div className="relative">
                <Calendar className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="date"
                  value={customDate}
                  onChange={(e) => setCustomDate(e.target.value)}
                  className="h-10 pl-9 pr-3 rounded-xl border border-slate-300 text-xs font-mono text-slate-800 focus:outline-none focus:ring-2 focus:ring-emerald-600"
                />
              </div>
            )}
          </div>

          {/* Search & Payment Filter */}
          <div className="flex flex-col sm:flex-row gap-2.5 flex-1 xl:max-w-xl justify-end">
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Cari no. struk, kasir, atau nama produk..."
                className="w-full h-10 pl-10 pr-3 rounded-xl border border-slate-300 bg-slate-50 focus:bg-white text-xs sm:text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-600"
              />
            </div>

            <select
              value={methodFilter}
              onChange={(e) => setMethodFilter(e.target.value as 'Semua' | PaymentMethod)}
              aria-label="Filter metode pembayaran"
              className="h-10 px-3.5 rounded-xl border border-slate-300 bg-white text-xs sm:text-sm font-semibold text-slate-700 focus:outline-none focus:ring-2 focus:ring-emerald-600"
            >
              <option value="Semua">Semua Metode</option>
              <option value="Tunai">Tunai</option>
              <option value="QRIS">QRIS</option>
              <option value="E-Wallet">E-Wallet</option>
              <option value="Kartu">Kartu Debit/Kredit</option>
            </select>
          </div>
        </div>
      </div>

      {/* Transactions List (Mobile Cards + Desktop Table) */}
      <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden">
        {filteredTransactions.length === 0 ? (
          <div className="p-12 text-center">
            <p className="text-base font-bold text-slate-800">Tidak ada transaksi ditemukan</p>
            <p className="text-sm text-slate-500 mt-1">
              Coba pilih rentang tanggal lain atau ubah filter metode pembayaran.
            </p>
          </div>
        ) : (
          <>
            {/* Mobile Cards (< md) */}
            <div className="md:hidden divide-y divide-slate-100">
              {filteredTransactions.map((trx) => {
                const totalQty = trx.items.reduce((s, i) => s + i.quantity, 0);
                return (
                  <div key={`mob-${trx.id}`} className="p-4 space-y-2.5">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <div className="font-mono text-xs font-extrabold text-slate-900">
                          {trx.invoiceNumber}
                        </div>
                        <div className="text-[11px] text-slate-500 tabular-nums mt-0.5">
                          {formatDateTime(trx.createdAt)} · {trx.cashierName}
                        </div>
                      </div>
                      <span className="px-2 py-0.5 rounded bg-slate-100 text-slate-700 text-[11px] font-bold">
                        {trx.paymentMethod}
                        {trx.eWalletProvider ? ` (${trx.eWalletProvider})` : ''}
                      </span>
                    </div>

                    <div className="text-xs text-slate-600 line-clamp-2">
                      <strong className="text-slate-800">{totalQty} item:</strong>{' '}
                      {trx.items.map((i) => `${i.name} (${i.quantity})`).join(', ')}
                    </div>

                    <div className="flex items-center justify-between gap-2 pt-1">
                      <div className="font-mono text-base font-extrabold text-emerald-900 tabular-nums">
                        {formatRupiah(trx.total)}
                      </div>
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => onViewReceipt(trx)}
                          className="h-9 px-3 rounded-xl border border-slate-200 hover:bg-slate-100 text-xs font-semibold text-slate-700 inline-flex items-center gap-1.5 cursor-pointer"
                        >
                          <Printer className="w-3.5 h-3.5" />
                          <span>Lihat Struk</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => setDeletingTransaction(trx)}
                          aria-label={`Hapus transaksi ${trx.invoiceNumber}`}
                          className="w-9 h-9 rounded-xl border border-slate-200 hover:bg-red-50 hover:border-red-200 text-slate-500 hover:text-red-600 inline-flex items-center justify-center cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Desktop Table (md+) */}
            <div className="hidden md:block overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50 text-[11px] font-bold text-slate-500 uppercase tracking-wider">
                    <th className="py-3.5 px-5">No. Transaksi</th>
                    <th className="py-3.5 px-4">Tanggal &amp; Jam</th>
                    <th className="py-3.5 px-4">Kasir</th>
                    <th className="py-3.5 px-4">Rincian Item</th>
                    <th className="py-3.5 px-4">Metode Bayar</th>
                    <th className="py-3.5 px-4 text-right">Diskon</th>
                    <th className="py-3.5 px-4 text-right">Total Bayar</th>
                    <th className="py-3.5 px-5 text-right">Aksi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-sm">
                  {filteredTransactions.map((trx) => {
                    const totalQty = trx.items.reduce((s, i) => s + i.quantity, 0);
                    return (
                      <tr key={trx.id} className="hover:bg-slate-50/70 transition-colors">
                        <td className="py-3.5 px-5 font-mono text-xs font-bold text-slate-900 whitespace-nowrap">
                          {trx.invoiceNumber}
                        </td>
                        <td className="py-3.5 px-4 text-xs text-slate-600 tabular-nums whitespace-nowrap">
                          {formatDateTime(trx.createdAt)}
                        </td>
                        <td className="py-3.5 px-4 text-xs font-semibold text-slate-700 whitespace-nowrap">
                          {trx.cashierName}
                        </td>
                        <td className="py-3.5 px-4 text-xs text-slate-600 max-w-[280px]">
                          <div className="font-semibold text-slate-800">{totalQty} item</div>
                          <div className="truncate text-slate-500">
                            {trx.items.map((i) => `${i.name} (${i.quantity})`).join(', ')}
                          </div>
                        </td>
                        <td className="py-3.5 px-4 text-xs font-semibold text-slate-800 whitespace-nowrap">
                          <div>{trx.paymentMethod}</div>
                          {trx.eWalletProvider && (
                            <div className="text-[11px] text-slate-500">{trx.eWalletProvider}</div>
                          )}
                          {trx.cardLast4 && (
                            <div className="text-[11px] font-mono text-slate-500">
                              **** {trx.cardLast4}
                            </div>
                          )}
                        </td>
                        <td className="py-3.5 px-4 text-right font-mono text-xs tabular-nums whitespace-nowrap">
                          {trx.discountAmount > 0 ? (
                            <span className="text-red-600 font-semibold">
                              -{formatRupiah(trx.discountAmount)}
                            </span>
                          ) : (
                            <span className="text-slate-400">-</span>
                          )}
                        </td>
                        <td className="py-3.5 px-4 text-right font-mono font-bold text-emerald-900 tabular-nums whitespace-nowrap">
                          {formatRupiah(trx.total)}
                        </td>
                        <td className="py-3.5 px-5 text-right whitespace-nowrap">
                          <div className="inline-flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => onViewReceipt(trx)}
                              className="h-9 px-3 rounded-lg border border-slate-200 hover:bg-slate-100 text-xs font-semibold text-slate-700 inline-flex items-center gap-1.5 transition-colors cursor-pointer"
                            >
                              <Printer className="w-3.5 h-3.5" />
                              <span>Lihat / Cetak</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => setDeletingTransaction(trx)}
                              aria-label={`Hapus transaksi ${trx.invoiceNumber}`}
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

      {/* Modal Konfirmasi Hapus 1 Transaksi */}
      {deletingTransaction && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="bg-white w-full max-w-sm rounded-2xl border border-slate-200 shadow-xl p-6 space-y-4">
            <h3 className="text-base font-bold text-slate-900">Hapus Transaksi Ini?</h3>
            <p className="text-sm text-slate-600">
              Riwayat transaksi{' '}
              <strong className="font-mono text-slate-900">
                {deletingTransaction.invoiceNumber}
              </strong>{' '}
              senilai{' '}
              <strong className="font-mono text-slate-900">
                {formatRupiah(deletingTransaction.total)}
              </strong>{' '}
              akan dihapus dari laporan dan omzet harian.
            </p>
            <div className="flex gap-2.5 pt-1">
              <button
                type="button"
                onClick={() => setDeletingTransaction(null)}
                className="flex-1 h-11 rounded-xl border border-slate-300 text-slate-700 hover:bg-slate-50 text-sm font-semibold cursor-pointer"
              >
                Batal
              </button>
              <button
                type="button"
                onClick={() => {
                  onDeleteTransaction(deletingTransaction.id);
                  setDeletingTransaction(null);
                }}
                className="flex-1 h-11 rounded-xl bg-red-600 hover:bg-red-700 text-white text-sm font-bold cursor-pointer"
              >
                Ya, Hapus
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal Konfirmasi Hapus Semua Riwayat Transaksi */}
      {isClearAllConfirmOpen && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="bg-white w-full max-w-sm rounded-2xl border border-slate-200 shadow-xl p-6 space-y-4">
            <h3 className="text-base font-bold text-slate-900">Hapus Semua Riwayat Transaksi?</h3>
            <p className="text-sm text-slate-600">
              Seluruh <strong className="text-slate-900">{transactions.length} riwayat transaksi</strong>{' '}
              akan dihapus permanen. Data produk, stok barang, dan akun petugas tetap aman.
            </p>
            <div className="flex gap-2.5 pt-1">
              <button
                type="button"
                onClick={() => setIsClearAllConfirmOpen(false)}
                className="flex-1 h-11 rounded-xl border border-slate-300 text-slate-700 hover:bg-slate-50 text-sm font-semibold cursor-pointer"
              >
                Batal
              </button>
              <button
                type="button"
                onClick={() => {
                  onClearAllTransactions();
                  setIsClearAllConfirmOpen(false);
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
