interface BrandLogoProps {
  variant?: 'light' | 'dark';
  subtitle?: string;
}

export function BrandLogo({ variant = 'dark', subtitle }: BrandLogoProps) {
  const isLight = variant === 'light';

  return (
    <div className="flex items-center gap-3 shrink-0">
      {/* Custom Store & Cart Emblem matching clean Indonesian retail identity */}
      <div
        className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
          isLight
            ? 'bg-emerald-800/90 border border-emerald-700'
            : 'bg-emerald-900 border border-emerald-800'
        }`}
      >
        <svg
          width="24"
          height="24"
          viewBox="0 0 24 24"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          aria-hidden="true"
        >
          <path
            d="M3 4h2.5l2.1 9.5a1.5 1.5 0 0 0 1.47 1.18h8.7a1.5 1.5 0 0 0 1.45-1.13L21 7H6.2"
            stroke="#F59E0B"
            strokeWidth="2.2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path
            d="M9.5 10.5h8.2"
            stroke="#34D399"
            strokeWidth="2"
            strokeLinecap="round"
          />
          <circle cx="9.5" cy="19" r="1.6" fill="#FFFFFF" />
          <circle cx="17.5" cy="19" r="1.6" fill="#FFFFFF" />
        </svg>
      </div>

      <div className="min-w-0">
        <div
          className={`text-base sm:text-lg font-extrabold tracking-tight leading-none whitespace-nowrap ${
            isLight ? 'text-white' : 'text-emerald-950'
          }`}
        >
          TOKO BU NIKMAH
        </div>
        {subtitle && (
          <div
            className={`text-[11px] font-medium mt-1 truncate ${
              isLight ? 'text-emerald-200' : 'text-slate-500'
            }`}
          >
            {subtitle}
          </div>
        )}
      </div>
    </div>
  );
}
