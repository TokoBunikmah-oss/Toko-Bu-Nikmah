import React from 'react';
import {
  BarChart3,
  Boxes,
  LayoutGrid,
  LogOut,
  Receipt,
  ShoppingCart,
  User,
} from 'lucide-react';
import { UserRole, UserSession } from '../types/pos';
import { BrandLogo } from './BrandLogo';

export type AppTab = 'pos' | 'categories' | 'history' | 'inventory' | 'profile' | 'dashboard';

interface AppShellProps {
  session: UserSession;
  activeTab: AppTab;
  onSelectTab: (tab: AppTab) => void;
  onSwitchRole: (role: UserRole) => void;
  onLogout: () => void;
  lowStockCount: number;
  children: React.ReactNode;
}

export function AppShell({
  session,
  activeTab,
  onSelectTab,
  onSwitchRole,
  onLogout,
  lowStockCount,
  children,
}: AppShellProps) {
  const bottomTabs: Array<{
    id: AppTab;
    label: string;
    icon: typeof ShoppingCart;
    badge?: number;
  }> = [
    { id: 'pos', label: 'Kasir (POS)', icon: ShoppingCart },
    { id: 'categories', label: 'Kategori', icon: LayoutGrid },
    { id: 'history', label: 'Transaksi', icon: Receipt },
    {
      id: 'inventory',
      label: 'Stok',
      icon: Boxes,
      badge: lowStockCount > 0 ? lowStockCount : undefined,
    },
    { id: 'profile', label: 'Profil', icon: User },
  ];

  return (
    <div className="min-h-screen bg-[#F3F6F4] text-slate-900 flex flex-col">
      {/* Desktop / Tablet Landscape Top Header Bar */}
      <header className="hidden lg:block sticky top-0 z-30 bg-[#0F6B36] text-white border-b border-white/10 shadow-xs no-print">
        <div className="max-w-[1600px] mx-auto px-6 h-16 flex items-center justify-between gap-6">
          <BrandLogo variant="light" subtitle="Sistem Kasir & Manajemen Stok" />

          {/* Primary 5 Navigation Tabs + Admin Dashboard */}
          <nav className="flex items-center gap-1" aria-label="Navigasi Utama">
            {bottomTabs.map((item) => {
              const Icon = item.icon;
              const isActive = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onSelectTab(item.id)}
                  className={`h-10 px-3.5 rounded-xl text-xs font-bold flex items-center gap-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    isActive
                      ? 'bg-white text-[#0F6B36] shadow-xs'
                      : 'text-emerald-100 hover:bg-white/10 hover:text-white'
                  }`}
                >
                  <Icon className="w-4 h-4 shrink-0" />
                  <span>{item.label}</span>
                  {item.badge !== undefined && (
                    <span className="px-1.5 py-0.5 rounded bg-[#EA580C] text-white text-[10px] font-mono font-bold">
                      {item.badge}
                    </span>
                  )}
                </button>
              );
            })}

            <button
              type="button"
              onClick={() => onSelectTab('dashboard')}
              className={`h-10 px-3.5 rounded-xl text-xs font-bold flex items-center gap-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                activeTab === 'dashboard'
                  ? 'bg-amber-400 text-slate-950 shadow-xs'
                  : 'text-amber-200 hover:bg-white/10 hover:text-amber-100'
              }`}
            >
              <BarChart3 className="w-4 h-4 shrink-0" />
              <span>Admin Overview</span>
            </button>
          </nav>

          {/* Role Switcher & Logout */}
          <div className="flex items-center gap-2.5 shrink-0">
            <div
              className="flex items-center p-1 bg-white/10 rounded-xl border border-white/15"
              role="group"
              aria-label="Ganti Peran"
            >
              <button
                type="button"
                onClick={() => onSwitchRole('kasir')}
                className={`px-2.5 py-1 text-xs font-bold rounded-lg transition-colors cursor-pointer ${
                  session.role === 'kasir'
                    ? 'bg-white text-[#0F6B36]'
                    : 'text-emerald-100 hover:text-white'
                }`}
              >
                Kasir
              </button>
              <button
                type="button"
                onClick={() => onSwitchRole('admin')}
                className={`px-2.5 py-1 text-xs font-bold rounded-lg transition-colors cursor-pointer ${
                  session.role === 'admin'
                    ? 'bg-white text-[#0F6B36]'
                    : 'text-emerald-100 hover:text-white'
                }`}
              >
                Admin
              </button>
            </div>

            <button
              type="button"
              onClick={onLogout}
              title="Keluar"
              className="h-9 px-3 rounded-xl bg-white/10 hover:bg-white/15 text-white text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>Keluar</span>
            </button>
          </div>
        </div>
      </header>

      {/* Main Content Viewport */}
      <main className="flex-1 pb-20 lg:pb-0">{children}</main>

      {/* Mobile / Tablet Portrait 5-Tab Bottom Navigation Bar (Exact Reference Structure) */}
      <nav
        aria-label="Menu Bawah"
        className="lg:hidden fixed bottom-0 left-0 right-0 z-30 bg-white border-t border-slate-200 shadow-[0_-2px_10px_rgba(15,23,42,0.06)] no-print"
      >
        <div className="max-w-md mx-auto grid grid-cols-5 h-16 items-center">
          {bottomTabs.map((item) => {
            const Icon = item.icon;
            const isActive =
              activeTab === item.id ||
              (item.id === 'profile' && activeTab === 'dashboard');
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onSelectTab(item.id)}
                className={`relative h-full flex flex-col items-center justify-center gap-1 transition-colors cursor-pointer ${
                  isActive ? 'text-[#0F6B36]' : 'text-slate-500 hover:text-slate-800'
                }`}
              >
                <div className="relative">
                  <Icon className="w-5 h-5" strokeWidth={isActive ? 2.4 : 1.9} />
                  {item.badge !== undefined && (
                    <span className="absolute -top-1.5 -right-2.5 min-w-[16px] h-[16px] px-1 rounded-full bg-[#EA580C] text-white text-[9px] font-mono font-bold flex items-center justify-center">
                      {item.badge}
                    </span>
                  )}
                </div>
                <span
                  className={`text-[10px] leading-none truncate max-w-[68px] ${
                    isActive ? 'font-extrabold text-[#0F6B36]' : 'font-medium'
                  }`}
                >
                  {item.label}
                </span>
              </button>
            );
          })}
        </div>
      </nav>
    </div>
  );
}
