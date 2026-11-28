import { useEffect, useState } from 'react';
import { ArrowRight } from 'lucide-react';

interface SplashScreenProps {
  onFinish: () => void;
}

export function SplashScreen({ onFinish }: SplashScreenProps) {
  useEffect(() => {
    const timer = setTimeout(onFinish, 1500);
    return () => clearTimeout(timer);
  }, [onFinish]);

  return (
    <div
      onClick={onFinish}
      className="min-h-screen bg-slate-100 flex items-center justify-center p-0 sm:p-6 cursor-pointer"
    >
      <div className="w-full sm:max-w-[420px] min-h-screen sm:min-h-[740px] bg-white sm:rounded-[32px] sm:border sm:border-slate-200 sm:shadow-xl flex flex-col justify-between overflow-hidden relative">
        <div className="pt-16 px-8 text-center flex-1 flex flex-col items-center justify-center">
          {/* Orange & Green Cart Emblem (Screen 1 style) */}
          <div className="w-24 h-24 rounded-3xl bg-emerald-50 border border-emerald-100 flex items-center justify-center mb-5 shadow-xs">
            <svg width="56" height="56" viewBox="0 0 24 24" fill="none" aria-hidden="true">
              <path
                d="M3 4h2.5l2.1 9.5a1.5 1.5 0 0 0 1.47 1.18h8.7a1.5 1.5 0 0 0 1.45-1.13L21 7H6.2"
                stroke="#EA580C"
                strokeWidth="2.3"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              <path
                d="M9.5 10.5h8.2"
                stroke="#0F6B36"
                strokeWidth="2.4"
                strokeLinecap="round"
              />
              <circle cx="9.5" cy="19" r="1.7" fill="#0F6B36" />
              <circle cx="17.5" cy="19" r="1.7" fill="#0F6B36" />
            </svg>
          </div>

          <h1 className="text-2xl font-extrabold tracking-tight text-[#0F6B36]">
            TOKO <span className="text-[#EA580C]">BU NIKMAH</span>
          </h1>
          <p className="text-sm font-medium text-slate-600 mt-1.5">
            Kasir Cepat, Stok Terpantau
          </p>

          {/* Loading Progress Bar */}
          <div className="mt-10 w-44">
            <div className="h-1.5 w-full bg-slate-200 rounded-full overflow-hidden">
              <div className="h-full bg-[#0F6B36] rounded-full animate-[pulse_1s_ease-in-out_infinite] w-3/4" />
            </div>
            <p className="text-xs font-medium text-slate-500 mt-2">Memuat...</p>
          </div>
        </div>

        {/* Soft Bottom Produce / Grocery Illustration */}
        <div className="h-32 bg-gradient-to-t from-emerald-100/80 via-amber-50/50 to-white flex items-end justify-center pb-5 px-6">
          <svg viewBox="0 0 320 80" className="w-full max-w-[280px] h-20" aria-hidden="true">
            <ellipse cx="160" cy="70" rx="135" ry="8" fill="#D1FAE5" />
            <circle cx="95" cy="52" r="18" fill="#F97316" />
            <circle cx="130" cy="48" r="20" fill="#16A34A" />
            <rect x="155" y="28" width="28" height="40" rx="4" fill="#FACC15" />
            <rect x="190" y="34" width="24" height="34" rx="4" fill="#0F6B36" />
            <circle cx="232" cy="54" r="15" fill="#EF4444" />
          </svg>
        </div>
      </div>
    </div>
  );
}

interface OnboardingScreenProps {
  onStart: () => void;
}

const SLIDES = [
  {
    title: 'Kasir Toko Jadi Lebih Mudah',
    subtitle:
      'Catat transaksi kasir lebih cepat dan pantau stok barang langsung dari layar Anda',
  },
  {
    title: 'Stok Otomatis & Peringatan Dini',
    subtitle:
      'Setiap penjualan langsung mengurangi stok barang dan memberi peringatan saat barang hampir habis',
  },
  {
    title: 'Struk Digital & Laporan Harian',
    subtitle:
      'Terima pembayaran Tunai, QRIS, E-Wallet, atau Kartu dan cetak struk instan untuk pelanggan',
  },
];

export function OnboardingScreen({ onStart }: OnboardingScreenProps) {
  const [slideIdx, setSlideIdx] = useState(0);
  const activeSlide = SLIDES[slideIdx];

  return (
    <div className="min-h-screen bg-slate-100 flex items-center justify-center p-0 sm:p-6">
      <div className="w-full sm:max-w-[420px] min-h-screen sm:min-h-[740px] bg-white sm:rounded-[32px] sm:border sm:border-slate-200 sm:shadow-xl p-7 flex flex-col justify-between">
        {/* Top Progress Dots */}
        <div className="flex items-center justify-between pt-2">
          <div className="flex items-center gap-1.5">
            {SLIDES.map((_, idx) => (
              <button
                key={idx}
                type="button"
                onClick={() => setSlideIdx(idx)}
                aria-label={`Slide ${idx + 1}`}
                className={`h-2 rounded-full transition-all cursor-pointer ${
                  slideIdx === idx ? 'w-6 bg-[#EA580C]' : 'w-2 bg-slate-200'
                }`}
              />
            ))}
          </div>
          <button
            type="button"
            onClick={onStart}
            className="text-xs font-bold text-[#0F6B36] hover:underline cursor-pointer"
          >
            Lewati
          </button>
        </div>

        {/* Headline + Basket Illustration */}
        <div className="text-center space-y-4 my-auto py-6">
          <h1 className="text-2xl sm:text-[26px] font-extrabold text-[#0F6B36] leading-tight text-balance">
            {activeSlide.title}
          </h1>
          <p className="text-sm text-slate-500 leading-relaxed max-w-xs mx-auto">
            {activeSlide.subtitle}
          </p>

          {/* Green Grocery Basket Illustration (Screen 2 style) */}
          <div className="pt-4 flex justify-center">
            <svg viewBox="0 0 220 180" className="w-52 h-44" aria-hidden="true">
              <ellipse cx="110" cy="162" rx="76" ry="10" fill="#E2E8F0" />
              {/* Items inside basket */}
              <rect x="64" y="34" width="26" height="58" rx="5" fill="#FACC15" />
              <rect x="94" y="26" width="28" height="66" rx="5" fill="#38BDF8" />
              <rect x="126" y="38" width="28" height="54" rx="5" fill="#EF4444" />
              <circle cx="80" cy="70" r="14" fill="#FB923C" />
              {/* Green Basket Body */}
              <path
                d="M42 82h136l-14 70a10 10 0 0 1-10 8H66a10 10 0 0 1-10-8L42 82z"
                fill="#0F6B36"
              />
              <rect x="36" y="74" width="148" height="14" rx="7" fill="#15803D" />
              {/* Basket Slats */}
              <rect x="66" y="96" width="8" height="48" rx="4" fill="#064E3B" />
              <rect x="86" y="96" width="8" height="48" rx="4" fill="#064E3B" />
              <rect x="106" y="96" width="8" height="48" rx="4" fill="#064E3B" />
              <rect x="126" y="96" width="8" height="48" rx="4" fill="#064E3B" />
              <rect x="146" y="96" width="8" height="48" rx="4" fill="#064E3B" />
            </svg>
          </div>

          {/* Slide Dots Indicator */}
          <div className="flex items-center justify-center gap-2 pt-2">
            {SLIDES.map((_, idx) => (
              <span
                key={idx}
                className={`h-2 w-2 rounded-full ${
                  slideIdx === idx ? 'bg-[#0F6B36]' : 'bg-slate-200'
                }`}
              />
            ))}
          </div>
        </div>

        {/* Bottom Primary Green Button */}
        <div className="space-y-2.5 pb-2">
          <button
            type="button"
            onClick={onStart}
            className="w-full h-12 rounded-xl bg-[#0F6B36] hover:bg-[#0B532A] text-white text-sm font-bold flex items-center justify-center gap-2 shadow-sm transition-colors cursor-pointer"
          >
            <span>Mulai Sekarang</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );
}
