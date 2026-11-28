import React, { useRef, useState } from 'react';
import {
  ArrowRightLeft,
  BarChart3,
  Bell,
  ChevronRight,
  DatabaseBackup,
  Download,
  Edit3,
  Eye,
  EyeOff,
  FileCheck2,
  KeyRound,
  Lock,
  LogOut,
  Package,
  Phone,
  Receipt,
  RefreshCw,
  ShieldCheck,
  Sparkles,
  Store,
  Trash2,
  Upload,
  User,
  UserPlus,
  X,
} from 'lucide-react';
import { StaffAccount, UserRole, UserSession } from '../types/pos';
import {
  BackupRestoreMode,
  PosBackupPayload,
  parseAndValidateBackupJson,
} from '../utils/backup';
import { formatDateTime } from '../utils/format';

interface ProfileViewProps {
  session: UserSession;
  staffAccounts: StaffAccount[];
  lowStockCount: number;
  backupStats: {
    productsCount: number;
    transactionsCount: number;
    restockLogsCount: number;
    staffCount: number;
    lastBackupAt: string | null;
  };
  onExportBackup: () => void;
  onImportBackup: (payload: PosBackupPayload, mode: BackupRestoreMode) => void;
  onClearStoreData: () => void;
  onNotify: (message: string, type?: 'success' | 'error' | 'info') => void;
  onSwitchRole: (role: UserRole) => void;
  onSwitchToAccount: (account: StaffAccount) => void;
  onAddAccount: (accountData: Omit<StaffAccount, 'id' | 'createdAt'>) => void;
  onUpdateAccount: (
    accountId: string,
    updates: Pick<StaffAccount, 'name' | 'username' | 'phone' | 'role' | 'pin'>
  ) => void;
  onDeleteAccount: (accountId: string) => void;
  onOpenAdminDashboard: () => void;
  onOpenInventory: () => void;
  onOpenHistory: () => void;
  onOpenNotifications: () => void;
  onPreviewOnboarding: () => void;
  onLogout: () => void;
}

export function ProfileView({
  session,
  staffAccounts,
  lowStockCount,
  backupStats,
  onExportBackup,
  onImportBackup,
  onClearStoreData,
  onNotify,
  onSwitchRole,
  onSwitchToAccount,
  onAddAccount,
  onUpdateAccount,
  onDeleteAccount,
  onOpenAdminDashboard,
  onOpenInventory,
  onOpenHistory,
  onOpenNotifications,
  onPreviewOnboarding,
  onLogout,
}: ProfileViewProps) {
  const isAdmin = session.role === 'admin';

  // Account Add / Edit Modal State
  const [isAccountModalOpen, setIsAccountModalOpen] = useState(false);
  const [editingAccount, setEditingAccount] = useState<StaffAccount | null>(null);
  const [formName, setFormName] = useState('');
  const [formUsername, setFormUsername] = useState('');
  const [formPhone, setFormPhone] = useState('');
  const [formRole, setFormRole] = useState<UserRole>('kasir');
  const [formPin, setFormPin] = useState('');
  const [showPin, setShowPin] = useState(false);
  const [formError, setFormError] = useState('');

  // Delete Confirmation Modal State
  const [deletingAccount, setDeletingAccount] = useState<StaffAccount | null>(null);

  // Backup / Import State
  const importInputRef = useRef<HTMLInputElement>(null);
  const [pendingImport, setPendingImport] = useState<PosBackupPayload | null>(null);
  const [restoreMode, setRestoreMode] = useState<BackupRestoreMode>('merge');
  const [isClearConfirmOpen, setIsClearConfirmOpen] = useState(false);

  const handleImportFileSelected = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    if (file.size > 15 * 1024 * 1024) {
      onNotify('Ukuran file backup terlalu besar (maksimal 15 MB).', 'error');
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result !== 'string') {
        onNotify('Gagal membaca isi file backup.', 'error');
        return;
      }
      const { payload, error } = parseAndValidateBackupJson(reader.result);
      if (error || !payload) {
        onNotify(error ?? 'File backup tidak valid.', 'error');
        return;
      }
      setRestoreMode('merge');
      setPendingImport(payload);
    };
    reader.onerror = () => {
      onNotify('Terjadi kesalahan saat membaca file backup.', 'error');
    };
    reader.readAsText(file, 'utf-8');
  };

  const adminCount = staffAccounts.filter((st) => st.role === 'admin').length;

  const openCreateModal = () => {
    setEditingAccount(null);
    setFormName('');
    setFormUsername('');
    setFormPhone('');
    setFormRole('kasir');
    setFormPin('');
    setShowPin(false);
    setFormError('');
    setIsAccountModalOpen(true);
  };

  const openEditModal = (account: StaffAccount) => {
    setEditingAccount(account);
    setFormName(account.name);
    setFormUsername(account.username);
    setFormPhone(account.phone);
    setFormRole(account.role);
    setFormPin(account.pin);
    setShowPin(false);
    setFormError('');
    setIsAccountModalOpen(true);
  };

  const handleAccountSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanName = formName.trim();
    const cleanUsername = formUsername
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9._-]/g, '');
    const cleanPhone = formPhone.trim();
    const cleanPin = formPin.trim();

    if (!cleanName) {
      setFormError('Nama lengkap wajib diisi.');
      return;
    }
    if (!cleanUsername || cleanUsername.length < 3) {
      setFormError('Username login minimal 3 karakter (huruf/angka).');
      return;
    }
    if (!cleanPhone) {
      setFormError('Nomor HP wajib diisi.');
      return;
    }
    if (cleanPin.length < 4) {
      setFormError('PIN / Password minimal 4 digit.');
      return;
    }

    const duplicate = staffAccounts.find(
      (st) =>
        st.username.toLowerCase() === cleanUsername &&
        (!editingAccount || st.id !== editingAccount.id)
    );
    if (duplicate) {
      setFormError(`Username "${cleanUsername}" sudah digunakan akun lain.`);
      return;
    }

    if (
      editingAccount &&
      editingAccount.role === 'admin' &&
      formRole !== 'admin' &&
      adminCount <= 1
    ) {
      setFormError('Minimal harus ada 1 akun Admin aktif di toko.');
      return;
    }

    if (editingAccount) {
      onUpdateAccount(editingAccount.id, {
        name: cleanName,
        username: cleanUsername,
        phone: cleanPhone,
        role: formRole,
        pin: cleanPin,
      });
    } else {
      onAddAccount({
        name: cleanName,
        username: cleanUsername,
        phone: cleanPhone,
        role: formRole,
        pin: cleanPin,
      });
    }

    setIsAccountModalOpen(false);
  };

  return (
    <div className="max-w-2xl mx-auto pb-24 lg:pb-8">
      {/* Green Profile Header */}
      <div className="bg-[#0F6B36] text-white px-5 pt-6 pb-8 rounded-b-[28px] lg:rounded-2xl lg:mt-5">
        <div className="text-center text-sm font-bold text-emerald-100 mb-4">
          Profil &amp; Pengaturan Toko
        </div>

        <div className="flex items-center gap-4">
          <div className="w-14 h-14 rounded-2xl bg-white/15 border border-white/25 flex items-center justify-center shrink-0">
            {isAdmin ? (
              <ShieldCheck className="w-7 h-7 text-amber-300" />
            ) : (
              <User className="w-7 h-7 text-emerald-200" />
            )}
          </div>
          <div className="min-w-0 flex-1">
            <h1 className="text-lg font-extrabold text-white truncate">{session.name}</h1>
            <p className="text-xs text-emerald-100 mt-0.5">
              ID: <span className="font-mono">{session.username}</span> ·{' '}
              <span className="uppercase font-bold text-amber-200">{session.role}</span> · TOKO BU
              NIKMAH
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

      {/* Menu List Rows */}
      <div className="px-4 lg:px-0 mt-5 space-y-4">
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
                <div className="text-xs text-slate-500">
                  Rekap Tunai, QRIS, E-Wallet, Kartu &amp; CSV
                </div>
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
                <div className="text-xs text-slate-500">
                  Tambah produk, edit harga, &amp; stok masuk
                </div>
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
                <div className="text-sm font-bold text-slate-900">
                  Lihat Layar Pembuka (Splash &amp; Panduan)
                </div>
                <div className="text-xs text-slate-500">Putar ulang tampilan awal aplikasi toko</div>
              </div>
            </div>
            <ChevronRight className="w-4 h-4 text-slate-400" />
          </button>
        </div>

        {/* Kelola Akun Petugas Toko (Editable by Admin) */}
        <div className="bg-white border border-slate-200 rounded-2xl p-4 sm:p-5 space-y-3.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <div className="flex items-center gap-2 text-sm font-extrabold text-slate-900">
                <Store className="w-4 h-4 text-[#0F6B36]" />
                <span>Kelola Akun Petugas ({staffAccounts.length})</span>
              </div>
              <p className="text-xs text-slate-500 mt-0.5">
                {isAdmin
                  ? 'Admin dapat mengedit nama, username, peran, PIN, atau mengganti akun aktif.'
                  : 'Aktifkan Mode Admin untuk mengedit, menambah, atau mengubah data akun.'}
              </p>
            </div>

            {isAdmin ? (
              <button
                type="button"
                onClick={openCreateModal}
                className="h-9 px-3 rounded-xl bg-[#0F6B36] hover:bg-[#0B532A] text-white text-xs font-bold inline-flex items-center gap-1.5 transition-colors cursor-pointer"
              >
                <UserPlus className="w-3.5 h-3.5" />
                <span>Tambah Akun</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={() => onSwitchRole('admin')}
                className="h-9 px-3 rounded-xl bg-amber-50 border border-amber-300 hover:bg-amber-100 text-slate-900 text-xs font-bold inline-flex items-center gap-1.5 transition-colors cursor-pointer"
              >
                <Lock className="w-3.5 h-3.5 text-[#EA580C]" />
                <span>Buka Mode Admin</span>
              </button>
            )}
          </div>

          <div className="divide-y divide-slate-100">
            {staffAccounts.map((st) => {
              const isCurrentSession =
                st.username.toLowerCase() === session.username.toLowerCase();
              const isOnlyAdmin = st.role === 'admin' && adminCount <= 1;

              return (
                <div
                  key={st.id}
                  className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5"
                >
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="text-sm font-bold text-slate-900 truncate">{st.name}</span>
                      <span
                        className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase ${
                          st.role === 'admin'
                            ? 'bg-amber-100 text-amber-800'
                            : 'bg-emerald-100 text-[#0F6B36]'
                        }`}
                      >
                        {st.role}
                      </span>
                      {isCurrentSession && (
                        <span className="px-2 py-0.5 rounded bg-slate-900 text-white text-[10px] font-bold">
                          Aktif
                        </span>
                      )}
                    </div>
                    <div className="text-xs text-slate-500 mt-0.5 flex flex-wrap items-center gap-x-2">
                      <span className="font-mono">ID: {st.username}</span>
                      <span>·</span>
                      <span>HP: {st.phone}</span>
                      {isAdmin && (
                        <>
                          <span>·</span>
                          <span className="font-mono">PIN: {st.pin}</span>
                        </>
                      )}
                    </div>
                  </div>

                  {isAdmin && (
                    <div className="flex items-center gap-1.5 shrink-0">
                      {!isCurrentSession && (
                        <button
                          type="button"
                          onClick={() => onSwitchToAccount(st)}
                          title="Ganti sesi aktif ke akun ini"
                          className="h-8 px-2.5 rounded-lg border border-slate-200 hover:bg-emerald-50 hover:border-[#0F6B36] text-slate-700 hover:text-[#0F6B36] text-xs font-semibold inline-flex items-center gap-1 cursor-pointer"
                        >
                          <ArrowRightLeft className="w-3.5 h-3.5" />
                          <span>Pakai</span>
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => openEditModal(st)}
                        className="h-8 px-2.5 rounded-lg bg-emerald-50 hover:bg-emerald-100 text-[#0F6B36] text-xs font-bold inline-flex items-center gap-1 cursor-pointer"
                      >
                        <Edit3 className="w-3.5 h-3.5" />
                        <span>Edit</span>
                      </button>
                      <button
                        type="button"
                        disabled={isCurrentSession || isOnlyAdmin}
                        onClick={() => setDeletingAccount(st)}
                        title={
                          isCurrentSession
                            ? 'Akun sedang aktif dipakai'
                            : isOnlyAdmin
                              ? 'Minimal 1 Admin harus tetap ada'
                              : `Hapus ${st.name}`
                        }
                        aria-label={`Hapus akun ${st.name}`}
                        className="w-8 h-8 rounded-lg border border-slate-200 hover:bg-red-50 hover:border-red-200 text-slate-500 hover:text-red-600 disabled:opacity-35 disabled:cursor-not-allowed inline-flex items-center justify-center cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>

        {/* Backup & Import Data Toko */}
        <div className="bg-white border border-slate-200 rounded-2xl p-4 sm:p-5 space-y-3.5">
          <div className="flex items-start justify-between gap-3">
            <div>
              <div className="flex items-center gap-2 text-sm font-extrabold text-slate-900">
                <DatabaseBackup className="w-4 h-4 text-[#0F6B36]" />
                <span>Backup &amp; Import Data Toko</span>
              </div>
              <p className="text-xs text-slate-500 mt-0.5">
                Simpan cadangan seluruh produk, stok, transaksi, dan akun ke file JSON agar data aman.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-center">
            <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-200/80">
              <div className="text-sm font-extrabold font-mono text-slate-900 tabular-nums">
                {backupStats.productsCount}
              </div>
              <div className="text-[11px] text-slate-500">Produk</div>
            </div>
            <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-200/80">
              <div className="text-sm font-extrabold font-mono text-slate-900 tabular-nums">
                {backupStats.transactionsCount}
              </div>
              <div className="text-[11px] text-slate-500">Transaksi</div>
            </div>
            <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-200/80">
              <div className="text-sm font-extrabold font-mono text-slate-900 tabular-nums">
                {backupStats.restockLogsCount}
              </div>
              <div className="text-[11px] text-slate-500">Stok Masuk</div>
            </div>
            <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-200/80">
              <div className="text-sm font-extrabold font-mono text-slate-900 tabular-nums">
                {backupStats.staffCount}
              </div>
              <div className="text-[11px] text-slate-500">Akun</div>
            </div>
          </div>

          {backupStats.lastBackupAt && (
            <div className="text-[11px] text-emerald-800 bg-emerald-50 border border-emerald-200/70 rounded-xl px-3 py-2 font-medium">
              Backup terakhir: <span className="font-mono font-bold">{formatDateTime(backupStats.lastBackupAt)}</span>
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={onExportBackup}
              className="h-11 px-4 rounded-xl bg-[#0F6B36] hover:bg-[#0B532A] text-white text-xs sm:text-sm font-bold flex items-center justify-center gap-2 transition-colors cursor-pointer"
            >
              <Download className="w-4 h-4 shrink-0" />
              <span>Unduh Backup (.json)</span>
            </button>

            {isAdmin ? (
              <>
                <input
                  ref={importInputRef}
                  type="file"
                  accept=".json,application/json"
                  onChange={handleImportFileSelected}
                  className="sr-only"
                />
                <button
                  type="button"
                  onClick={() => importInputRef.current?.click()}
                  className="h-11 px-4 rounded-xl border border-[#0F6B36] bg-emerald-50 hover:bg-emerald-100 text-[#0F6B36] text-xs sm:text-sm font-bold flex items-center justify-center gap-2 transition-colors cursor-pointer"
                >
                  <Upload className="w-4 h-4 shrink-0" />
                  <span>Import / Pulihkan (.json)</span>
                </button>
              </>
            ) : (
              <button
                type="button"
                onClick={() => onSwitchRole('admin')}
                className="h-11 px-4 rounded-xl border border-amber-300 bg-amber-50 hover:bg-amber-100 text-slate-900 text-xs sm:text-sm font-bold flex items-center justify-center gap-2 transition-colors cursor-pointer"
              >
                <Lock className="w-4 h-4 text-[#EA580C] shrink-0" />
                <span>Mode Admin untuk Import</span>
              </button>
            )}
          </div>

          {isAdmin && (backupStats.productsCount > 0 || backupStats.transactionsCount > 0) && (
            <button
              type="button"
              onClick={() => setIsClearConfirmOpen(true)}
              className="w-full h-10 px-4 rounded-xl border border-red-200 bg-red-50/60 hover:bg-red-50 text-red-700 text-xs font-bold flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>Kosongkan Data Produk &amp; Transaksi</span>
            </button>
          )}
        </div>

        {/* Logout Button */}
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

      {/* Modal Tambah / Edit Akun */}
      {isAccountModalOpen && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="account-modal-title"
        >
          <div className="bg-white w-full max-w-md rounded-2xl border border-slate-200 shadow-xl overflow-hidden flex flex-col max-h-[90vh]">
            <div className="px-5 py-4 bg-[#0F6B36] text-white flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <User className="w-5 h-5 text-amber-300" />
                <h2 id="account-modal-title" className="text-sm sm:text-base font-bold">
                  {editingAccount ? 'Edit & Ubah Data Akun' : 'Tambah Akun Petugas Baru'}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setIsAccountModalOpen(false)}
                aria-label="Tutup form akun"
                className="w-9 h-9 rounded-lg flex items-center justify-center text-emerald-100 hover:bg-white/10 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleAccountSubmit} className="p-5 overflow-y-auto space-y-3.5 pos-scroll">
              <div>
                <label htmlFor="acc-name" className="block text-xs font-bold text-slate-700 mb-1">
                  Nama Tampilan Akun *
                </label>
                <div className="relative">
                  <User className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    id="acc-name"
                    type="text"
                    value={formName}
                    onChange={(e) => setFormName(e.target.value)}
                    placeholder="Contoh: Siti (Kasir) atau Bu Nikmah (Admin)"
                    className="w-full h-11 pl-10 pr-4 rounded-xl border border-slate-300 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#0F6B36]"
                  />
                </div>
              </div>

              <div>
                <label htmlFor="acc-username" className="block text-xs font-bold text-slate-700 mb-1">
                  Username / ID Login *
                </label>
                <input
                  id="acc-username"
                  type="text"
                  value={formUsername}
                  onChange={(e) => setFormUsername(e.target.value)}
                  placeholder="Contoh: kasir atau bunikmah"
                  className="w-full h-11 px-3.5 rounded-xl border border-slate-300 text-sm font-mono text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#0F6B36]"
                />
              </div>

              <div>
                <label htmlFor="acc-phone" className="block text-xs font-bold text-slate-700 mb-1">
                  Nomor HP *
                </label>
                <div className="relative">
                  <Phone className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    id="acc-phone"
                    type="tel"
                    inputMode="numeric"
                    value={formPhone}
                    onChange={(e) => setFormPhone(e.target.value)}
                    placeholder="Contoh: 081234567890"
                    className="w-full h-11 pl-10 pr-4 rounded-xl border border-slate-300 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#0F6B36]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label htmlFor="acc-role" className="block text-xs font-bold text-slate-700 mb-1">
                    Peran (Role)
                  </label>
                  <select
                    id="acc-role"
                    value={formRole}
                    onChange={(e) => setFormRole(e.target.value as UserRole)}
                    className="w-full h-11 px-3 rounded-xl border border-slate-300 bg-white text-sm font-semibold text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#0F6B36]"
                  >
                    <option value="kasir">Kasir (POS)</option>
                    <option value="admin">Admin / Pemilik</option>
                  </select>
                </div>

                <div>
                  <label htmlFor="acc-pin" className="block text-xs font-bold text-slate-700 mb-1">
                    PIN / Password *
                  </label>
                  <div className="relative">
                    <KeyRound className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      id="acc-pin"
                      type={showPin ? 'text' : 'password'}
                      inputMode="numeric"
                      value={formPin}
                      onChange={(e) => setFormPin(e.target.value)}
                      placeholder="Min. 4 digit"
                      className="w-full h-11 pl-9 pr-9 rounded-xl border border-slate-300 text-sm font-mono text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#0F6B36]"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPin((v) => !v)}
                      aria-label={showPin ? 'Sembunyikan PIN' : 'Tampilkan PIN'}
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 cursor-pointer"
                    >
                      {showPin ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </div>
              </div>

              {formError && (
                <div
                  role="alert"
                  className="p-3 rounded-xl bg-red-50 border border-red-200 text-xs font-semibold text-red-700"
                >
                  {formError}
                </div>
              )}

              <div className="pt-2 flex gap-2.5">
                <button
                  type="button"
                  onClick={() => setIsAccountModalOpen(false)}
                  className="h-11 px-5 rounded-xl border border-slate-300 text-slate-700 hover:bg-slate-50 text-sm font-semibold cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="flex-1 h-11 px-5 rounded-xl bg-[#0F6B36] hover:bg-[#0B532A] text-white text-sm font-bold cursor-pointer"
                >
                  {editingAccount ? 'Simpan Perubahan' : 'Tambah Akun'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal Konfirmasi Hapus Akun */}
      {deletingAccount && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="bg-white w-full max-w-sm rounded-2xl border border-slate-200 shadow-xl p-6 space-y-4">
            <h3 className="text-base font-bold text-slate-900">Hapus Akun Petugas?</h3>
            <p className="text-sm text-slate-600">
              Akun <strong className="text-slate-900">{deletingAccount.name}</strong> (ID:{' '}
              <span className="font-mono">{deletingAccount.username}</span>) akan dihapus dari daftar
              petugas toko.
            </p>
            <div className="flex gap-2.5 pt-1">
              <button
                type="button"
                onClick={() => setDeletingAccount(null)}
                className="flex-1 h-11 rounded-xl border border-slate-300 text-slate-700 hover:bg-slate-50 text-sm font-semibold cursor-pointer"
              >
                Batal
              </button>
              <button
                type="button"
                onClick={() => {
                  onDeleteAccount(deletingAccount.id);
                  setDeletingAccount(null);
                }}
                className="flex-1 h-11 rounded-xl bg-red-600 hover:bg-red-700 text-white text-sm font-bold cursor-pointer"
              >
                Ya, Hapus
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal Konfirmasi Import / Pulihkan Backup */}
      {pendingImport && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="import-modal-title"
        >
          <div className="bg-white w-full max-w-md rounded-2xl border border-slate-200 shadow-xl overflow-hidden flex flex-col max-h-[90vh]">
            <div className="px-5 py-4 bg-[#0F6B36] text-white flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <FileCheck2 className="w-5 h-5 text-amber-300" />
                <div>
                  <h2 id="import-modal-title" className="text-sm sm:text-base font-bold">
                    Konfirmasi Import Backup
                  </h2>
                  <p className="text-[11px] text-emerald-100">
                    Dibuat: {formatDateTime(pendingImport.exportedAt)}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setPendingImport(null)}
                aria-label="Tutup dialog import"
                className="w-9 h-9 rounded-lg flex items-center justify-center text-emerald-100 hover:bg-white/10 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-5 overflow-y-auto space-y-4 pos-scroll">
              <div className="grid grid-cols-2 gap-2 text-xs">
                <div className="p-3 rounded-xl bg-slate-50 border border-slate-200">
                  <div className="text-slate-500">Produk &amp; Stok</div>
                  <div className="text-base font-extrabold font-mono text-slate-900 mt-0.5 tabular-nums">
                    {pendingImport.data.products.length} item
                  </div>
                </div>
                <div className="p-3 rounded-xl bg-slate-50 border border-slate-200">
                  <div className="text-slate-500">Transaksi Kasir</div>
                  <div className="text-base font-extrabold font-mono text-slate-900 mt-0.5 tabular-nums">
                    {pendingImport.data.transactions.length} struk
                  </div>
                </div>
                <div className="p-3 rounded-xl bg-slate-50 border border-slate-200">
                  <div className="text-slate-500">Riwayat Stok Masuk</div>
                  <div className="text-base font-extrabold font-mono text-slate-900 mt-0.5 tabular-nums">
                    {pendingImport.data.restockLogs.length} catatan
                  </div>
                </div>
                <div className="p-3 rounded-xl bg-slate-50 border border-slate-200">
                  <div className="text-slate-500">Akun Petugas</div>
                  <div className="text-base font-extrabold font-mono text-slate-900 mt-0.5 tabular-nums">
                    {pendingImport.data.staffAccounts.length} akun
                  </div>
                </div>
              </div>

              <div className="space-y-2">
                <div className="text-xs font-bold text-slate-700">Pilih Metode Pemulihan:</div>

                <label
                  className={`flex items-start gap-3 p-3 rounded-xl border cursor-pointer transition-colors ${
                    restoreMode === 'merge'
                      ? 'border-[#0F6B36] bg-emerald-50/50'
                      : 'border-slate-200 hover:bg-slate-50'
                  }`}
                >
                  <input
                    type="radio"
                    name="restoreMode"
                    checked={restoreMode === 'merge'}
                    onChange={() => setRestoreMode('merge')}
                    className="mt-0.5 accent-[#0F6B36]"
                  />
                  <div>
                    <div className="text-xs font-bold text-slate-900">
                      Gabungkan Data (Disarankan)
                    </div>
                    <div className="text-[11px] text-slate-600 mt-0.5">
                      Menambahkan &amp; memperbarui data dari file backup tanpa menghapus data terbaru yang sudah ada.
                    </div>
                  </div>
                </label>

                <label
                  className={`flex items-start gap-3 p-3 rounded-xl border cursor-pointer transition-colors ${
                    restoreMode === 'replace'
                      ? 'border-[#EA580C] bg-amber-50/60'
                      : 'border-slate-200 hover:bg-slate-50'
                  }`}
                >
                  <input
                    type="radio"
                    name="restoreMode"
                    checked={restoreMode === 'replace'}
                    onChange={() => setRestoreMode('replace')}
                    className="mt-0.5 accent-[#EA580C]"
                  />
                  <div>
                    <div className="text-xs font-bold text-slate-900">
                      Timpa Penuh (Pulihkan Persis File Backup)
                    </div>
                    <div className="text-[11px] text-slate-600 mt-0.5">
                      Mengganti daftar saat ini agar sama persis dengan isi file backup.
                    </div>
                  </div>
                </label>
              </div>

              <div className="flex gap-2.5 pt-1">
                <button
                  type="button"
                  onClick={() => setPendingImport(null)}
                  className="h-11 px-5 rounded-xl border border-slate-300 text-slate-700 hover:bg-slate-50 text-sm font-semibold cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onImportBackup(pendingImport, restoreMode);
                    setPendingImport(null);
                  }}
                  className="flex-1 h-11 px-5 rounded-xl bg-[#0F6B36] hover:bg-[#0B532A] text-white text-sm font-bold cursor-pointer"
                >
                  Pulihkan Data Sekarang
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Modal Konfirmasi Kosongkan Data Toko */}
      {isClearConfirmOpen && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="bg-white w-full max-w-sm rounded-2xl border border-slate-200 shadow-xl p-6 space-y-4">
            <h3 className="text-base font-bold text-slate-900">Kosongkan Data Toko?</h3>
            <p className="text-sm text-slate-600">
              Seluruh daftar produk, riwayat transaksi, dan riwayat stok masuk akan dihapus agar Anda
              dapat mendata ulang dari nol. Akun petugas Admin &amp; Kasir tetap aman.
            </p>
            <div className="flex gap-2.5 pt-1">
              <button
                type="button"
                onClick={() => setIsClearConfirmOpen(false)}
                className="flex-1 h-11 rounded-xl border border-slate-300 text-slate-700 hover:bg-slate-50 text-sm font-semibold cursor-pointer"
              >
                Batal
              </button>
              <button
                type="button"
                onClick={() => {
                  onClearStoreData();
                  setIsClearConfirmOpen(false);
                }}
                className="flex-1 h-11 rounded-xl bg-red-600 hover:bg-red-700 text-white text-sm font-bold cursor-pointer"
              >
                Ya, Kosongkan
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
