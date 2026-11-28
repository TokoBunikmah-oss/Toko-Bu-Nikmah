import {
  BarChart3,
  Bell,
  ChevronRight,
  LogOut,
  Package,
  Receipt,
  RefreshCw,
  ShieldCheck,
  Sparkles,
  Store,
  User,
  UserPlus,
} from 'lucide-react';
import { StaffAccount, UserRole, UserSession } from '../types/pos';

interface ProfileViewProps {
  session: UserSession;
  staffAccounts: StaffAccount[];
  lowStockCount: number;
  onSwitchRole: (role: UserRole) => void;
  onOpenAdminDashboard: () => void;
  onOpenInventory: () => void;
  onOpenHistory: () => void;
  onOpenNotifications: () => void;
  onPreviewOnboarding: () => void;
  onAddStaff: () => void;
  onLogout: () => void;
}

export function ProfileView({
  session,
  staffAccounts,
  lowStockCount,
  onSwitchRole,
  onOpenAdminDashboard,
  onOpenInventory,
  onOpenHistory,
  onOpenNotifications,
  onPreviewOnboarding,
  onAddStaff,
  onLogout,
}: ProfileViewProps) {
  return (
    <div className="max-w-2xl mx-auto pb-24 lg:pb-8">
      {/* Green Profile Header (Screen 12 style) */}
      <div className="bg-[#0F6B36] text-white px-5 pt-6 pb-8 rounded-b-[28px] lg:rounded-2xl lg:mt-5">
        <div className="text-center text-sm font-bold text-emerald-100 mb-4">
          Profil &amp; Pengaturan Toko
        </div>

        <div className="flex items-center gap-4">
          <div className="w-14 h-14 rounded-2xl bg-white/15 border border-white/25 flex items-center justify-center shrink-0">
            {session.role === 'admin' ? (
              <ShieldCheck className="w-7 h-7 text-amber-300" />
            ) : (
              <User className="w-7 h-7 text-emerald-200" />
            )}
          </div>
          <div className="min-w-0 flex-1">
            <h1 className="text-lg font-extrabold text-white truncate">{session.name}</h1>
            <p className="text-xs text-emerald-100 mt-0.5">
              ID: <span className="font-mono">{session.username}</span> · TOKO BU NIKMAH
            </p>
          </div>
        </div>

        {/* Role Switcher inside Profile */}
        <div className="mt-5 p-1 bg-white/10 rounded-xl border border-white/15 grid grid-cols-2 gap-1">
          <button
            type="button"
            onClick={() => onSwitchRole('kasir')}
            className={`h-9 rounded-lg text-xs font-bold transition-colors cursor-pointer ${
              session.role === 'kasir'
                ? 'bg-white text-[#0F6B36] shadow-xs'
                : 'text-emerald-100 hover:text-white'
            }`}
          >
            Mode Kasir (POS)
          </button>
          <button
            type="button"
            onClick={() => onSwitchRole('admin')}
            className={`h-9 rounded-lg text-xs font-bold transition-colors cursor-pointer ${
              session.role === 'admin'
                ? 'bg-white text-[#0F6B36] shadow-xs'
                : 'text-emerald-100 hover:text-white'
            }`}
          >
            Mode Admin / Pemilik
          </button>
        </div>
      </div>

      {/* Menu List Rows (Screen 12 style) */}
      <div className="px-4 lg:px-0 mt-5 space-y-3">
        <div className="bg-white border border-slate-200 rounded-2xl divide-y divide-slate-100 overflow-hidden">
          <button
            type="button"
            onClick={onOpenAdminDashboard}
            className="w-full px-4 py-3.5 flex items-center justify-between gap-3 hover:bg-slate-50 text-left cursor-pointer"
          >
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-xl bg-emerald-50 text-[#0F6B36] flex items-center justify-center">
                <BarChart3 className="w-4 h-4" />
              </div>
              <div>
                <div className="text-sm font-bold text-slate-900">Dashboard Ringkasan Admin</div>
                <div className="text-xs text-slate-500">KPI harian &amp; grafik tren penjualan</div>
              </div>
            </div>
            <ChevronRight className="w-4 h-4 text-slate-400" />
          </button>

          <button
            type="button"
            onClick={onOpenHistory}
            className="w-full px-4 py-3.5 flex items-center justify-between gap-3 hover:bg-slate-50 text-left cursor-pointer"
          >
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-xl bg-sky-50 text-sky-700 flex items-center justify-center">
                <Receipt className="w-4 h-4" />
              </div>
              <div>
                <div className="text-sm font-bold text-slate-900">Laporan &amp; Tutup Kasir</div>
                <div className="text-xs text-slate-500">Rekap Tunai, QRIS, E-Wallet, Kartu &amp; CSV</div>
              </div>
            </div>
            <ChevronRight className="w-4 h-4 text-slate-400" />
          </button>

          <button
            type="button"
            onClick={onOpenInventory}
            className="w-full px-4 py-3.5 flex items-center justify-between gap-3 hover:bg-slate-50 text-left cursor-pointer"
          >
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-xl bg-amber-50 text-[#EA580C] flex items-center justify-center">
                <Package className="w-4 h-4" />
              </div>
              <div>
                <div className="text-sm font-bold text-slate-900">Kelola Produk &amp; Stok</div>
                <div className="text-xs text-slate-500">Tambah produk, edit harga, &amp; stok masuk</div>
              </div>
            </div>
            <ChevronRight className="w-4 h-4 text-slate-400" />
          </button>

          <button
            type="button"
            onClick={onOpenNotifications}
            className="w-full px-4 py-3.5 flex items-center justify-between gap-3 hover:bg-slate-50 text-left cursor-pointer"
          >
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-xl bg-red-50 text-red-600 flex items-center justify-center">
                <Bell className="w-4 h-4" />
              </div>
              <div>
                <div className="text-sm font-bold text-slate-900">Peringatan Stok Menipis</div>
                <div className="text-xs text-slate-500">
                  {lowStockCount > 0
                    ? `${lowStockCount} produk perlu segera restock`
                    : 'Semua stok barang aman'}
                </div>
              </div>
            </div>
            <div className="flex items-center gap-2">
              {lowStockCount > 0 && (
                <span className="px-2 py-0.5 rounded-md bg-red-100 text-red-700 text-xs font-mono font-bold">
                  {lowStockCount}
                </span>
              )}
              <ChevronRight className="w-4 h-4 text-slate-400" />
            </div>
          </button>

          <button
            type="button"
            onClick={onPreviewOnboarding}
            className="w-full px-4 py-3.5 flex items-center justify-between gap-3 hover:bg-slate-50 text-left cursor-pointer"
          >
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-xl bg-slate-100 text-slate-700 flex items-center justify-center">
                <Sparkles className="w-4 h-4" />
              </div>
              <div>
                <div className="text-sm font-bold text-slate-900">Lihat Layar Pembuka (Splash &amp; Panduan)</div>
                <div className="text-xs text-slate-500">Putar ulang tampilan awal aplikasi toko</div>
              </div>
            </div>
            <ChevronRight className="w-4 h-4 text-slate-400" />
          </button>
        </div>

        {/* Registered Staff List Summary */}
        <div className="bg-white border border-slate-200 rounded-2xl p-4 space-y-2.5">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 text-xs font-bold text-slate-700">
              <Store className="w-4 h-4 text-[#0F6B36]" />
              <span>Petugas Toko Terdaftar ({staffAccounts.length})</span>
            </div>
            <button
              type="button"
              onClick={onAddStaff}
              className="text-xs font-bold text-[#0F6B36] hover:underline flex items-center gap-1 cursor-pointer"
            >
              <UserPlus className="w-3.5 h-3.5" />
              <span>Tambah Petugas</span>
            </button>
          </div>
          <div className="divide-y divide-slate-100">
            {staffAccounts.map((st) => (
              <div key={st.id} className="py-2 flex items-center justify-between text-xs">
                <div>
                  <span className="font-bold text-slate-800">{st.name}</span>
                  <span className="text-slate-400 mx-1.5">·</span>
                  <span className="font-mono text-slate-500">{st.username}</span>
                </div>
                <span className="text-[11px] font-semibold text-slate-500 uppercase">
                  {st.role}
                </span>
              </div>
            ))}
          </div>
        </div>

        {/* Logout Button (Screen 12 style) */}
        <button
          type="button"
          onClick={onLogout}
          className="w-full h-12 rounded-2xl bg-white border border-red-200 hover:bg-red-50 text-red-600 text-sm font-bold flex items-center justify-center gap-2 transition-colors cursor-pointer"
        >
          <LogOut className="w-4 h-4" />
          <span>Keluar / Ganti Akun</span>
        </button>

        <div className="text-center text-[11px] text-slate-400 pt-1 flex items-center justify-center gap-1.5">
          <RefreshCw className="w-3 h-3" />
          <span>TOKO BU NIKMAH · Penjualan Langsung di Toko</span>
        </div>
      </div>
    </div>
  );
}
