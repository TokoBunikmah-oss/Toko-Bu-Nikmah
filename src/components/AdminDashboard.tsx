import { useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  Award,
  PackageCheck,
  PackagePlus,
  Receipt,
  TrendingUp,
  UserCog,
  Wallet,
} from 'lucide-react';
import { Product, Transaction } from '../types/pos';
import {
  formatDateOnly,
  formatRupiah,
  formatTimeOnly,
  toLocalDateKey,
} from '../utils/format';

interface AdminDashboardProps {
  products: Product[];
  transactions: Transaction[];
  onOpenInventory: (filterLowStock?: boolean) => void;
  onOpenHistory: () => void;
  onOpenPos: () => void;
  onOpenAccounts: () => void;
  onViewReceipt: (trx: Transaction) => void;
  onOpenRestock: (product: Product) => void;
}

export function AdminDashboard({
  products,
  transactions,
  onOpenInventory,
  onOpenHistory,
  onOpenPos,
  onOpenAccounts,
  onViewReceipt,
  onOpenRestock,
}: AdminDashboardProps) {
  const [chartMode, setChartMode] = useState<'weekly' | 'daily'>('weekly');
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);

  const todayKey = toLocalDateKey(new Date().toISOString());
  const yesterdayDate = new Date();
  yesterdayDate.setDate(yesterdayDate.getDate() - 1);
  const yesterdayKey = toLocalDateKey(yesterdayDate.toISOString());

  const todayTransactions = useMemo(
    () => transactions.filter((t) => toLocalDateKey(t.createdAt) === todayKey),
    [transactions, todayKey]
  );

  const yesterdayTransactions = useMemo(
    () => transactions.filter((t) => toLocalDateKey(t.createdAt) === yesterdayKey),
    [transactions, yesterdayKey]
  );

  const todayRevenue = useMemo(
    () => todayTransactions.reduce((sum, t) => sum + t.total, 0),
    [todayTransactions]
  );

  const yesterdayRevenue = useMemo(
    () => yesterdayTransactions.reduce((sum, t) => sum + t.total, 0),
    [yesterdayTransactions]
  );

  const revenueDeltaPct = useMemo(() => {
    if (yesterdayRevenue <= 0) return null;
    return Math.round(((todayRevenue - yesterdayRevenue) / yesterdayRevenue) * 100);
  }, [todayRevenue, yesterdayRevenue]);

  const todayItemsSold = useMemo(
    () =>
      todayTransactions.reduce(
        (sum, t) => sum + t.items.reduce((s, item) => s + item.quantity, 0),
        0
      ),
    [todayTransactions]
  );

  const bestSellerToday = useMemo(() => {
    const counts = new Map<string, { name: string; qty: number; unit: string }>();
    todayTransactions.forEach((t) => {
      t.items.forEach((item) => {
        const prev = counts.get(item.productId);
        if (prev) {
          prev.qty += item.quantity;
        } else {
          counts.set(item.productId, {
            name: item.name,
            qty: item.quantity,
            unit: item.unit,
          });
        }
      });
    });
    const sorted = Array.from(counts.values()).sort((a, b) => b.qty - a.qty);
    return sorted[0] ?? null;
  }, [todayTransactions]);

  // Low stock & out-of-stock products
  const lowStockProducts = useMemo(
    () =>
      products
        .filter((p) => p.stock <= p.minStock)
        .sort((a, b) => a.stock - b.stock),
    [products]
  );

  // Chart data: Weekly (last 7 days) or Daily (hourly buckets 07:00 - 21:00 today)
  const chartData = useMemo(() => {
    if (chartMode === 'weekly') {
      const days: Array<{ label: string; subLabel: string; revenue: number; count: number }> = [];
      for (let i = 6; i >= 0; i--) {
        const d = new Date();
        d.setDate(d.getDate() - i);
        const key = toLocalDateKey(d.toISOString());
        const dayTrx = transactions.filter((t) => toLocalDateKey(t.createdAt) === key);
        const rev = dayTrx.reduce((s, t) => s + t.total, 0);
        const label =
          i === 0
            ? 'Hari Ini'
            : i === 1
              ? 'Kemarin'
              : d.toLocaleDateString('id-ID', { weekday: 'short' });
        days.push({
          label,
          subLabel: formatDateOnly(d.toISOString()),
          revenue: rev,
          count: dayTrx.length,
        });
      }
      return days;
    } else {
      const buckets = [
        { label: '06-09', start: 6, end: 9 },
        { label: '09-12', start: 9, end: 12 },
        { label: '12-15', start: 12, end: 15 },
        { label: '15-18', start: 15, end: 18 },
        { label: '18-22', start: 18, end: 23 },
      ];
      return buckets.map((b) => {
        const bucketTrx = todayTransactions.filter((t) => {
          const h = new Date(t.createdAt).getHours();
          return h >= b.start && h < b.end;
        });
        return {
          label: b.label,
          subLabel: `Jam ${b.label}.00 WIB`,
          revenue: bucketTrx.reduce((s, t) => s + t.total, 0),
          count: bucketTrx.length,
        };
      });
    }
  }, [chartMode, transactions, todayTransactions]);

  const maxChartRevenue = useMemo(
    () => Math.max(100000, ...chartData.map((d) => d.revenue)),
    [chartData]
  );

  const recentTransactions = useMemo(() => transactions.slice(0, 6), [transactions]);

  return (
    <div className="max-w-[1600px] mx-auto px-4 lg:px-6 py-6 space-y-6">
      {/* Page Title & Quick Action */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight text-slate-900">
            Ringkasan Operasional Toko
          </h1>
          <p className="text-sm text-slate-500 mt-0.5">
            Pantau omzet penjualan harian, stok barang menipis, dan transaksi kasir secara langsung.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={onOpenAccounts}
            className="h-11 px-4 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-slate-800 text-sm font-bold flex items-center gap-2 transition-colors cursor-pointer"
          >
            <UserCog className="w-4 h-4 text-[#0F6B36]" />
            <span>Kelola Akun</span>
          </button>
          <button
            type="button"
            onClick={onOpenPos}
            className="h-11 px-4 rounded-xl bg-[#0F6B36] hover:bg-[#0B532A] text-white text-sm font-bold flex items-center gap-2 transition-colors cursor-pointer"
          >
            <span>Buka Layar Kasir</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* 4 KPI Cards Row */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        {/* KPI 1: Omzet Hari Ini */}
        <div className="bg-white border border-slate-200 rounded-2xl p-5 flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500">Total Omzet Hari Ini</span>
            <div className="w-9 h-9 rounded-xl bg-emerald-50 text-emerald-700 flex items-center justify-center">
              <Wallet className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-3">
            <div className="text-2xl font-extrabold font-mono tabular-nums text-slate-900">
              {formatRupiah(todayRevenue)}
            </div>
            <p className="text-xs text-slate-500 mt-1 tabular-nums">
              {revenueDeltaPct !== null ? (
                <span
                  className={`font-semibold ${
                    revenueDeltaPct >= 0 ? 'text-emerald-700' : 'text-red-600'
                  }`}
                >
                  {revenueDeltaPct >= 0 ? `+${revenueDeltaPct}%` : `${revenueDeltaPct}%`}
                </span>
              ) : (
                <span className="font-semibold text-slate-700">Hari ini</span>
              )}{' '}
              dibanding kemarin ({formatRupiah(yesterdayRevenue)})
            </p>
          </div>
        </div>

        {/* KPI 2: Total Transaksi Berhasil */}
        <div className="bg-white border border-slate-200 rounded-2xl p-5 flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500">Transaksi Berhasil Hari Ini</span>
            <div className="w-9 h-9 rounded-xl bg-amber-50 text-amber-700 flex items-center justify-center">
              <Receipt className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-3">
            <div className="text-2xl font-extrabold font-mono tabular-nums text-slate-900">
              {todayTransactions.length} Struk
            </div>
            <p className="text-xs text-slate-500 mt-1 tabular-nums">
              Rata-rata{' '}
              <span className="font-mono font-semibold text-slate-700">
                {todayTransactions.length > 0
                  ? formatRupiah(todayRevenue / todayTransactions.length)
                  : 'Rp 0'}
              </span>{' '}
              per transaksi
            </p>
          </div>
        </div>

        {/* KPI 3: Jumlah Item Terjual */}
        <div className="bg-white border border-slate-200 rounded-2xl p-5 flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500">Item Terjual Hari Ini</span>
            <div className="w-9 h-9 rounded-xl bg-sky-50 text-sky-700 flex items-center justify-center">
              <PackageCheck className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-3">
            <div className="text-2xl font-extrabold font-mono tabular-nums text-slate-900">
              {todayItemsSold} Unit
            </div>
            <p className="text-xs text-slate-500 mt-1 tabular-nums">
              Dari {products.length} produk aktif di katalog toko
            </p>
          </div>
        </div>

        {/* KPI 4: Produk Terlaris */}
        <div className="bg-white border border-slate-200 rounded-2xl p-5 flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500">Produk Terlaris Hari Ini</span>
            <div className="w-9 h-9 rounded-xl bg-emerald-50 text-emerald-700 flex items-center justify-center">
              <Award className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-3">
            {bestSellerToday ? (
              <>
                <div className="text-base font-extrabold text-slate-900 line-clamp-1">
                  {bestSellerToday.name}
                </div>
                <p className="text-xs text-emerald-700 font-semibold mt-1 tabular-nums">
                  Terjual {bestSellerToday.qty} {bestSellerToday.unit} hari ini
                </p>
              </>
            ) : (
              <>
                <div className="text-base font-bold text-slate-400">Belum ada penjualan</div>
                <p className="text-xs text-slate-500 mt-1">Transaksi baru akan muncul otomatis</p>
              </>
            )}
          </div>
        </div>
      </div>

      {/* Main Content Split: Sales Chart + Low Stock Alert Panel */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Interactive Sales Trend Chart */}
        <div className="lg:col-span-7 xl:col-span-8 bg-white border border-slate-200 rounded-2xl p-5 sm:p-6 flex flex-col justify-between">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-6">
            <div className="flex items-center gap-2.5">
              <TrendingUp className="w-5 h-5 text-emerald-700" />
              <div>
                <h2 className="text-base font-bold text-slate-900">Grafik Tren Penjualan</h2>
                <p className="text-xs text-slate-500">
                  {chartMode === 'weekly'
                    ? 'Omzet harian 7 hari terakhir'
                    : 'Distribusi omzet per jam hari ini'}
                </p>
              </div>
            </div>

            <div className="flex items-center p-1 bg-slate-100 rounded-xl border border-slate-200 self-start">
              <button
                type="button"
                onClick={() => {
                  setChartMode('weekly');
                  setHoveredIdx(null);
                }}
                className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors cursor-pointer ${
                  chartMode === 'weekly'
                    ? 'bg-white text-emerald-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Mingguan (7 Hari)
              </button>
              <button
                type="button"
                onClick={() => {
                  setChartMode('daily');
                  setHoveredIdx(null);
                }}
                className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors cursor-pointer ${
                  chartMode === 'daily'
                    ? 'bg-white text-emerald-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Harian (Per Jam)
              </button>
            </div>
          </div>

          {/* Interactive Smooth Area & Line Chart (Screen 15 style) */}
          <div className="relative pt-2 pb-1">
            {/* Hovered Detail Banner */}
            <div className="h-8 mb-3 flex items-center justify-between text-xs px-3.5 rounded-xl bg-slate-50 border border-slate-200/80">
              {hoveredIdx !== null && chartData[hoveredIdx] ? (
                <>
                  <span className="font-bold text-slate-800">
                    {chartData[hoveredIdx].subLabel}
                  </span>
                  <span className="font-mono font-bold text-emerald-800 tabular-nums">
                    {formatRupiah(chartData[hoveredIdx].revenue)} · {chartData[hoveredIdx].count}{' '}
                    transaksi
                  </span>
                </>
              ) : (
                <span className="text-slate-500">
                  Sentuh atau arahkan kursor ke titik grafik untuk melihat rincian omzet
                </span>
              )}
            </div>

            {(() => {
              const svgW = 640;
              const svgH = 220;
              const padL = 16;
              const padR = 16;
              const padT = 18;
              const padB = 18;
              const plotW = svgW - padL - padR;
              const plotH = svgH - padT - padB;
              const count = chartData.length;

              const pts = chartData.map((d, i) => {
                const x = count > 1 ? padL + (i / (count - 1)) * plotW : padL + plotW / 2;
                const y = padT + plotH - (d.revenue / maxChartRevenue) * plotH;
                return { x, y, ...d };
              });

              const linePath = pts
                .map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`)
                .join(' ');

              const areaPath =
                pts.length > 0
                  ? `${linePath} L ${pts[pts.length - 1].x.toFixed(1)} ${(padT + plotH).toFixed(1)} L ${pts[0].x.toFixed(1)} ${(padT + plotH).toFixed(1)} Z`
                  : '';

              return (
                <div>
                  <svg
                    viewBox={`0 0 ${svgW} ${svgH}`}
                    className="w-full h-56 overflow-visible"
                    role="img"
                    aria-label="Grafik tren penjualan"
                  >
                    <defs>
                      <linearGradient id="emeraldAreaFill" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stopColor="#10B981" stopOpacity="0.28" />
                        <stop offset="100%" stopColor="#10B981" stopOpacity="0.02" />
                      </linearGradient>
                    </defs>

                    {/* Horizontal Gridlines */}
                    {[0, 0.25, 0.5, 0.75, 1].map((ratio) => {
                      const yLine = padT + plotH * ratio;
                      return (
                        <line
                          key={ratio}
                          x1={padL}
                          y1={yLine}
                          x2={svgW - padR}
                          y2={yLine}
                          stroke="#E2E8F0"
                          strokeDasharray={ratio === 1 ? undefined : '4 4'}
                          strokeWidth="1"
                        />
                      );
                    })}

                    {/* Area Gradient */}
                    {areaPath && <path d={areaPath} fill="url(#emeraldAreaFill)" />}

                    {/* Smooth Line */}
                    {linePath && (
                      <path
                        d={linePath}
                        fill="none"
                        stroke="#059669"
                        strokeWidth="3"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      />
                    )}

                    {/* Interactive Points & Columns */}
                    {pts.map((pt, idx) => {
                      const isActive = hoveredIdx === idx;
                      return (
                        <g
                          key={pt.label}
                          onMouseEnter={() => setHoveredIdx(idx)}
                          onMouseLeave={() => setHoveredIdx(null)}
                          onClick={() => setHoveredIdx(idx)}
                          className="cursor-pointer"
                        >
                          {/* Invisible wide hit column */}
                          <rect
                            x={pt.x - plotW / Math.max(count * 2, 2)}
                            y={0}
                            width={plotW / Math.max(count, 1)}
                            height={svgH}
                            fill="transparent"
                          />

                          {isActive && (
                            <line
                              x1={pt.x}
                              y1={padT}
                              x2={pt.x}
                              y2={padT + plotH}
                              stroke="#10B981"
                              strokeWidth="1.5"
                              strokeDasharray="3 3"
                            />
                          )}

                          <circle
                            cx={pt.x}
                            cy={pt.y}
                            r={isActive ? 6.5 : 4.5}
                            fill={isActive ? '#F59E0B' : '#FFFFFF'}
                            stroke={isActive ? '#B45309' : '#059669'}
                            strokeWidth="2.5"
                          />
                        </g>
                      );
                    })}
                  </svg>

                  {/* X-Axis Labels */}
                  <div
                    className="grid gap-1 pt-2 border-t border-slate-200 text-center"
                    style={{ gridTemplateColumns: `repeat(${chartData.length}, minmax(0, 1fr))` }}
                  >
                    {chartData.map((point, idx) => (
                      <button
                        key={`lbl-${point.label}`}
                        type="button"
                        onClick={() => setHoveredIdx(idx)}
                        className={`text-[11px] sm:text-xs font-semibold truncate cursor-pointer py-1 rounded ${
                          hoveredIdx === idx
                            ? 'text-emerald-900 bg-emerald-50'
                            : 'text-slate-600 hover:text-slate-900'
                        }`}
                      >
                        {point.label}
                      </button>
                    ))}
                  </div>
                </div>
              );
            })()}
          </div>
        </div>

        {/* Low Stock Alert Panel */}
        <div className="lg:col-span-5 xl:col-span-4 bg-white border border-slate-200 rounded-2xl p-5 sm:p-6 flex flex-col">
          <div className="flex items-center justify-between gap-2 mb-4">
            <div className="flex items-center gap-2">
              <AlertTriangle className="w-5 h-5 text-red-600 shrink-0" />
              <h2 className="text-base font-bold text-slate-900">Peringatan Stok Menipis</h2>
            </div>
            <span className="text-xs font-mono font-bold text-red-700 tabular-nums">
              {lowStockProducts.length} barang
            </span>
          </div>

          {lowStockProducts.length === 0 ? (
            <div className="flex-1 flex flex-col items-center justify-center text-center py-10">
              <p className="text-sm font-bold text-emerald-800">Semua stok aman</p>
              <p className="text-xs text-slate-500 mt-1">
                Tidak ada barang di bawah batas minimum alert.
              </p>
            </div>
          ) : (
            <div className="flex-1 divide-y divide-slate-100 overflow-y-auto max-h-[300px] pos-scroll">
              {lowStockProducts.map((product) => {
                const isZero = product.stock <= 0;
                return (
                  <div
                    key={product.id}
                    className="py-3 flex items-center justify-between gap-3"
                  >
                    <div className="min-w-0">
                      <div className="text-sm font-semibold text-slate-900 truncate">
                        {product.name}
                      </div>
                      <div className="text-xs mt-0.5 tabular-nums flex items-center gap-2">
                        <span
                          className={`font-bold ${isZero ? 'text-red-700' : 'text-amber-700'}`}
                        >
                          {isZero ? 'Stok Habis (0)' : `Sisa ${product.stock} ${product.unit}`}
                        </span>
                        <span className="text-slate-400">·</span>
                        <span className="text-slate-500">Min. {product.minStock}</span>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => onOpenRestock(product)}
                      className="h-9 px-3 rounded-lg bg-emerald-50 hover:bg-emerald-100 text-emerald-900 text-xs font-bold flex items-center gap-1.5 shrink-0 transition-colors cursor-pointer"
                    >
                      <PackagePlus className="w-3.5 h-3.5" />
                      <span>Restock</span>
                    </button>
                  </div>
                );
              })}
            </div>
          )}

          <button
            type="button"
            onClick={() => onOpenInventory(true)}
            className="mt-4 w-full h-10 rounded-xl border border-slate-200 hover:bg-slate-50 text-xs font-bold text-slate-700 flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
          >
            <span>Kelola Semua Stok Barang</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Recent Transactions Table */}
      <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden">
        <div className="px-5 sm:px-6 py-4 border-b border-slate-200 flex items-center justify-between">
          <div>
            <h2 className="text-base font-bold text-slate-900">Transaksi Kasir Terbaru</h2>
            <p className="text-xs text-slate-500">
              Daftar transaksi yang baru saja diproses di Toko Bu Nikmah
            </p>
          </div>
          <button
            type="button"
            onClick={onOpenHistory}
            className="text-xs font-bold text-emerald-800 hover:text-emerald-900 flex items-center gap-1 cursor-pointer"
          >
            <span>Lihat Semua Laporan</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50 text-[11px] font-bold text-slate-500 uppercase tracking-wider">
                <th className="py-3 px-5">No. Transaksi</th>
                <th className="py-3 px-4">Waktu</th>
                <th className="py-3 px-4">Kasir</th>
                <th className="py-3 px-4">Item</th>
                <th className="py-3 px-4">Metode</th>
                <th className="py-3 px-4 text-right">Total Bayar</th>
                <th className="py-3 px-5 text-right">Struk</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-sm">
              {recentTransactions.map((trx) => {
                const qtySum = trx.items.reduce((s, i) => s + i.quantity, 0);
                return (
                  <tr key={trx.id} className="hover:bg-slate-50/80 transition-colors">
                    <td className="py-3 px-5 font-mono text-xs font-bold text-slate-900 whitespace-nowrap">
                      {trx.invoiceNumber}
                    </td>
                    <td className="py-3 px-4 text-xs text-slate-600 tabular-nums whitespace-nowrap">
                      {formatDateOnly(trx.createdAt)} · {formatTimeOnly(trx.createdAt)}
                    </td>
                    <td className="py-3 px-4 text-xs font-medium text-slate-700 whitespace-nowrap">
                      {trx.cashierName}
                    </td>
                    <td className="py-3 px-4 text-xs text-slate-600 max-w-[260px] truncate">
                      {qtySum} item ({trx.items.map((i) => i.name).join(', ')})
                    </td>
                    <td className="py-3 px-4 text-xs font-semibold text-slate-800 whitespace-nowrap">
                      {trx.paymentMethod}
                      {trx.eWalletProvider ? ` (${trx.eWalletProvider})` : ''}
                    </td>
                    <td className="py-3 px-4 text-right font-mono font-bold text-emerald-900 tabular-nums whitespace-nowrap">
                      {formatRupiah(trx.total)}
                    </td>
                    <td className="py-3 px-5 text-right whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => onViewReceipt(trx)}
                        className="px-3 py-1.5 rounded-lg border border-slate-200 hover:bg-slate-100 text-xs font-semibold text-slate-700 cursor-pointer"
                      >
                        Detail
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
