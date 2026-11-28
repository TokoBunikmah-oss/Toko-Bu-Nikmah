import React, { useState } from 'react';
import { Eye, EyeOff, KeyRound, Phone, ShieldCheck, User } from 'lucide-react';
import { StaffAccount, UserRole, UserSession } from '../types/pos';

interface LoginScreenProps {
  staffAccounts: StaffAccount[];
  initialMode?: 'login' | 'register';
  onLogin: (session: UserSession) => void;
  onRegisterStaff: (account: Omit<StaffAccount, 'id' | 'createdAt'>) => StaffAccount;
}

export function LoginScreen({
  staffAccounts,
  initialMode = 'login',
  onLogin,
  onRegisterStaff,
}: LoginScreenProps) {
  const [mode, setMode] = useState<'login' | 'register'>(initialMode);
  const [roleTab, setRoleTab] = useState<UserRole>('kasir');

  // Login fields
  const [username, setUsername] = useState('');
  const [pin, setPin] = useState('');
  const [showPin, setShowPin] = useState(false);

  // Register fields (Screen 4: Tambah Akun Petugas Toko)
  const [regName, setRegName] = useState('');
  const [regPhone, setRegPhone] = useState('');
  const [regRole, setRegRole] = useState<UserRole>('kasir');
  const [regPin, setRegPin] = useState('');
  const [showRegPin, setShowRegPin] = useState(false);
  const [agreeTerms, setAgreeTerms] = useState(true);

  const [error, setError] = useState('');

  const handleLoginSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanInput = username.trim().toLowerCase();
    const cleanPin = pin.trim();

    if (!cleanInput || !cleanPin) {
      setError('Masukkan Username / ID Kasir dan PIN terlebih dahulu.');
      return;
    }

    const found = staffAccounts.find(
      (acc) =>
        (acc.username.toLowerCase() === cleanInput ||
          acc.phone === cleanInput ||
          acc.name.toLowerCase() === cleanInput) &&
        acc.pin === cleanPin
    );

    if (!found) {
      setError('Username / PIN tidak sesuai. Gunakan tombol akses cepat demo di bawah.');
      return;
    }

    setError('');
    onLogin({
      username: found.username,
      name: found.name,
      role: found.role,
    });
  };

  const handleRegisterSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanName = regName.trim();
    const cleanPhone = regPhone.trim();
    const cleanPin = regPin.trim();

    if (!cleanName || !cleanPhone || cleanPin.length < 4) {
      setError('Lengkapi Nama Lengkap, Nomor HP, dan PIN minimal 4 digit.');
      return;
    }
    if (!agreeTerms) {
      setError('Centang persetujuan aturan operasional toko terlebih dahulu.');
      return;
    }

    const generatedUsername =
      cleanName
        .toLowerCase()
        .replace(/[^a-z0-9]/g, '')
        .slice(0, 12) || `petugas${Date.now().toString().slice(-4)}`;

    const created = onRegisterStaff({
      username: generatedUsername,
      name: `${cleanName} (${regRole === 'admin' ? 'Admin' : 'Kasir'})`,
      phone: cleanPhone,
      role: regRole,
      pin: cleanPin,
    });

    setError('');
    onLogin({
      username: created.username,
      name: created.name,
      role: created.role,
    });
  };

  const demoKasir = staffAccounts.find((a) => a.role === 'kasir');
  const demoAdmin = staffAccounts.find((a) => a.role === 'admin');

  const quickLogin = (role: UserRole) => {
    if (role === 'kasir') {
      if (demoKasir) {
        onLogin({ username: demoKasir.username, name: demoKasir.name, role: 'kasir' });
      } else {
        onLogin({ username: 'kasir', name: 'Siti (Kasir)', role: 'kasir' });
      }
    } else {
      if (demoAdmin) {
        onLogin({ username: demoAdmin.username, name: demoAdmin.name, role: 'admin' });
      } else {
        onLogin({ username: 'bunikmah', name: 'Bu Nikmah (Admin)', role: 'admin' });
      }
    }
  };

  return (
    <div className="min-h-screen bg-slate-100 flex items-center justify-center p-0 sm:p-6">
      <div className="w-full sm:max-w-[430px] min-h-screen sm:min-h-[740px] bg-white sm:rounded-[32px] sm:border sm:border-slate-200 sm:shadow-xl overflow-hidden flex flex-col">
        {/* Curved Deep Forest Green Header (Screen 3 & 4 style) */}
        <div className="bg-[#0F6B36] text-white px-7 pt-10 pb-8 rounded-b-[28px] text-center shrink-0">
          <h1 className="text-xl sm:text-2xl font-extrabold tracking-tight leading-snug">
            {mode === 'login' ? (
              <>
                Selamat Datang
                <br />
                di TOKO BU NIKMAH
              </>
            ) : (
              <>
                Tambah Akun
                <br />
                Petugas Toko
              </>
            )}
          </h1>
          <p className="text-xs text-emerald-100 mt-1.5">
            {mode === 'login'
              ? 'Sistem Kasir & Manajemen Stok Toko Kelontong'
              : 'Daftarkan petugas kasir atau admin baru toko'}
          </p>
        </div>

        {/* Form Body */}
        {mode === 'login' ? (
          <div className="p-6 sm:p-7 flex-1 flex flex-col justify-between space-y-5">
            <div className="space-y-4">
              {/* Role Tabs: Kasir | Admin */}
              <div className="grid grid-cols-2 border-b border-slate-200">
                <button
                  type="button"
                  onClick={() => {
                    setRoleTab('kasir');
                    setError('');
                  }}
                  className={`pb-2.5 text-sm font-bold border-b-2 transition-colors cursor-pointer ${
                    roleTab === 'kasir'
                      ? 'border-[#0F6B36] text-[#0F6B36]'
                      : 'border-transparent text-slate-400 hover:text-slate-600'
                  }`}
                >
                  Kasir
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setRoleTab('admin');
                    setError('');
                  }}
                  className={`pb-2.5 text-sm font-bold border-b-2 transition-colors cursor-pointer ${
                    roleTab === 'admin'
                      ? 'border-[#0F6B36] text-[#0F6B36]'
                      : 'border-transparent text-slate-400 hover:text-slate-600'
                  }`}
                >
                  Admin
                </button>
              </div>

              <form onSubmit={handleLoginSubmit} className="space-y-4">
                <div>
                  <label
                    htmlFor="login-id"
                    className="block text-xs font-bold text-slate-700 mb-1.5"
                  >
                    Username / ID Kasir
                  </label>
                  <div className="relative">
                    <User className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      id="login-id"
                      type="text"
                      value={username}
                      onChange={(e) => setUsername(e.target.value)}
                      placeholder={
                        roleTab === 'kasir' ? 'Contoh: kasir' : 'Contoh: bunikmah'
                      }
                      className="w-full h-11 pl-10 pr-4 rounded-xl border border-slate-300 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#0F6B36]"
                    />
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="login-pin"
                    className="block text-xs font-bold text-slate-700 mb-1.5"
                  >
                    PIN / Password
                  </label>
                  <div className="relative">
                    <KeyRound className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      id="login-pin"
                      type={showPin ? 'text' : 'password'}
                      inputMode="numeric"
                      value={pin}
                      onChange={(e) => setPin(e.target.value)}
                      placeholder={roleTab === 'kasir' ? 'PIN: 1234' : 'PIN: 8888'}
                      className="w-full h-11 pl-10 pr-11 rounded-xl border border-slate-300 text-sm font-mono text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#0F6B36]"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPin((v) => !v)}
                      aria-label={showPin ? 'Sembunyikan PIN' : 'Tampilkan PIN'}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 cursor-pointer"
                    >
                      {showPin ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </div>

                {error && (
                  <div
                    role="alert"
                    className="p-3 rounded-xl bg-red-50 border border-red-200 text-xs font-medium text-red-700"
                  >
                    {error}
                  </div>
                )}

                <button
                  type="submit"
                  className="w-full h-11 rounded-xl bg-[#0F6B36] hover:bg-[#0B532A] text-white text-sm font-bold transition-colors cursor-pointer"
                >
                  Login
                </button>
              </form>

              <div className="relative flex py-1 items-center">
                <div className="flex-grow border-t border-slate-200" />
                <span className="shrink mx-3 text-[11px] font-semibold text-slate-400">
                  atau akses cepat demo
                </span>
                <div className="flex-grow border-t border-slate-200" />
              </div>

              {/* 1-Click Demo Buttons */}
              <div className="space-y-2.5">
                <button
                  type="button"
                  onClick={() => quickLogin('kasir')}
                  className="w-full h-11 px-4 rounded-xl border border-slate-300 hover:bg-emerald-50 hover:border-[#0F6B36] text-slate-800 text-xs sm:text-sm font-bold flex items-center justify-center gap-2 transition-colors cursor-pointer"
                >
                  <User className="w-4 h-4 text-[#0F6B36]" />
                  <span>Masuk sebagai {demoKasir ? demoKasir.name : 'Kasir (Siti)'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => quickLogin('admin')}
                  className="w-full h-11 px-4 rounded-xl border border-amber-300 bg-amber-50 hover:bg-amber-100 text-slate-900 text-xs sm:text-sm font-bold flex items-center justify-center gap-2 transition-colors cursor-pointer"
                >
                  <ShieldCheck className="w-4 h-4 text-[#EA580C]" />
                  <span>Masuk sebagai {demoAdmin ? demoAdmin.name : 'Admin (Bu Nikmah)'}</span>
                </button>
              </div>
            </div>

            <div className="text-center pt-2 text-xs text-slate-500">
              Petugas baru?{' '}
              <button
                type="button"
                onClick={() => {
                  setMode('register');
                  setError('');
                }}
                className="font-bold text-[#0F6B36] hover:underline cursor-pointer"
              >
                Tambah Akun Petugas Toko
              </button>
            </div>
          </div>
        ) : (
          /* Layar 4: Tambah Akun Petugas Toko */
          <div className="p-6 sm:p-7 flex-1 flex flex-col justify-between space-y-4">
            <form onSubmit={handleRegisterSubmit} className="space-y-3.5">
              <div>
                <label
                  htmlFor="reg-name"
                  className="block text-xs font-bold text-slate-700 mb-1"
                >
                  Nama Lengkap
                </label>
                <div className="relative">
                  <User className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    id="reg-name"
                    type="text"
                    value={regName}
                    onChange={(e) => setRegName(e.target.value)}
                    placeholder="Masukkan nama lengkap petugas"
                    className="w-full h-11 pl-10 pr-4 rounded-xl border border-slate-300 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#0F6B36]"
                  />
                </div>
              </div>

              <div>
                <label
                  htmlFor="reg-phone"
                  className="block text-xs font-bold text-slate-700 mb-1"
                >
                  Nomor HP
                </label>
                <div className="relative">
                  <Phone className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    id="reg-phone"
                    type="tel"
                    inputMode="numeric"
                    value={regPhone}
                    onChange={(e) => setRegPhone(e.target.value)}
                    placeholder="Contoh: 081234567890"
                    className="w-full h-11 pl-10 pr-4 rounded-xl border border-slate-300 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#0F6B36]"
                  />
                </div>
              </div>

              <div>
                <label
                  htmlFor="reg-role"
                  className="block text-xs font-bold text-slate-700 mb-1"
                >
                  Peran Petugas (Role)
                </label>
                <select
                  id="reg-role"
                  value={regRole}
                  onChange={(e) => setRegRole(e.target.value as UserRole)}
                  className="w-full h-11 px-3.5 rounded-xl border border-slate-300 bg-white text-sm font-semibold text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#0F6B36]"
                >
                  <option value="kasir">Kasir (Operasional POS)</option>
                  <option value="admin">Admin / Pemilik Toko</option>
                </select>
              </div>

              <div>
                <label
                  htmlFor="reg-pin"
                  className="block text-xs font-bold text-slate-700 mb-1"
                >
                  PIN / Password
                </label>
                <div className="relative">
                  <KeyRound className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    id="reg-pin"
                    type={showRegPin ? 'text' : 'password'}
                    inputMode="numeric"
                    value={regPin}
                    onChange={(e) => setRegPin(e.target.value)}
                    placeholder="Minimal 4 digit PIN"
                    className="w-full h-11 pl-10 pr-11 rounded-xl border border-slate-300 text-sm font-mono text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#0F6B36]"
                  />
                  <button
                    type="button"
                    onClick={() => setShowRegPin((v) => !v)}
                    aria-label={showRegPin ? 'Sembunyikan PIN' : 'Tampilkan PIN'}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 cursor-pointer"
                  >
                    {showRegPin ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              <label className="flex items-start gap-2.5 pt-1 cursor-pointer">
                <input
                  type="checkbox"
                  checked={agreeTerms}
                  onChange={(e) => setAgreeTerms(e.target.checked)}
                  className="mt-0.5 w-4 h-4 rounded accent-[#0F6B36]"
                />
                <span className="text-xs text-slate-600">
                  Saya menyetujui aturan operasional kasir &amp; pengelolaan stok{' '}
                  <strong className="text-[#0F6B36]">TOKO BU NIKMAH</strong>.
                </span>
              </label>

              {error && (
                <div
                  role="alert"
                  className="p-3 rounded-xl bg-red-50 border border-red-200 text-xs font-medium text-red-700"
                >
                  {error}
                </div>
              )}

              <button
                type="submit"
                className="w-full h-11 rounded-xl bg-[#0F6B36] hover:bg-[#0B532A] text-white text-sm font-bold transition-colors cursor-pointer"
              >
                Simpan Akun
              </button>
            </form>

            <div className="text-center pt-2 text-xs text-slate-500">
              Sudah punya akun?{' '}
              <button
                type="button"
                onClick={() => {
                  setMode('login');
                  setError('');
                }}
                className="font-bold text-[#0F6B36] hover:underline cursor-pointer"
              >
                Login
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
