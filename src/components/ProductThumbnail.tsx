import { useState } from 'react';
import { Product } from '../types/pos';
import { CategoryVisual } from './CategoryVisual';

interface ProductThumbnailProps {
  product: Product;
  size?: 'sm' | 'md' | 'lg';
}

function CustomProductArtwork({ productId }: { productId: string }) {
  switch (productId) {
    case 'prd-05': // Tepung Terigu Segitiga Biru 1kg
      return (
        <svg viewBox="0 0 64 64" className="w-full h-full" aria-hidden="true">
          <rect width="64" height="64" rx="10" fill="#EFF6FF" />
          <path d="M18 14h28l4 36H14l4-36z" fill="#FFFFFF" stroke="#2563EB" strokeWidth="2.5" />
          <path d="M22 24h20v12H22z" fill="#1D4ED8" rx="2" />
          <polygon points="32,26 36,33 28,33" fill="#FFFFFF" />
          <rect x="23" y="40" width="18" height="3" rx="1.5" fill="#93C5FD" />
        </svg>
      );
    case 'prd-07': // Indomie Soto Mie 70gr
      return (
        <svg viewBox="0 0 64 64" className="w-full h-full" aria-hidden="true">
          <rect width="64" height="64" rx="10" fill="#ECFDF5" />
          <rect x="13" y="15" width="38" height="34" rx="4" fill="#16A34A" />
          <rect x="13" y="21" width="38" height="7" fill="#FACC15" />
          <circle cx="32" cy="37" r="8" fill="#FEF08A" stroke="#FFFFFF" strokeWidth="2" />
          <path d="M27 37c2-2 8-2 10 0" stroke="#B45309" strokeWidth="2" fill="none" />
        </svg>
      );
    case 'prd-09': // Teh Pucuk Harum 350ml
      return (
        <svg viewBox="0 0 64 64" className="w-full h-full" aria-hidden="true">
          <rect width="64" height="64" rx="10" fill="#FEFCE8" />
          <rect x="27" y="9" width="10" height="5" rx="1.5" fill="#15803D" />
          <path d="M25 14h14l4 10v27a4 4 0 0 1-4 4H25a4 4 0 0 1-4-4V24l4-10z" fill="#92400E" />
          <rect x="21" y="26" width="22" height="14" fill="#DCFCE7" />
          <path d="M32 29c4 0 6 3 6 6-4 0-6-2-6-6z" fill="#16A34A" />
        </svg>
      );
    case 'prd-10': // Kopi Kapal Api Special 165gr
      return (
        <svg viewBox="0 0 64 64" className="w-full h-full" aria-hidden="true">
          <rect width="64" height="64" rx="10" fill="#FEF2F2" />
          <rect x="16" y="12" width="32" height="40" rx="4" fill="#1E293B" />
          <rect x="16" y="12" width="32" height="12" rx="4" fill="#B91C1C" />
          <circle cx="32" cy="36" r="8" fill="#78350F" stroke="#F59E0B" strokeWidth="2" />
          <path d="M29 36c0-2 3-3 3-5" stroke="#FEF3C7" strokeWidth="1.5" fill="none" />
        </svg>
      );
    case 'prd-11': // Teh Celup Sariwangi Isi 25
      return (
        <svg viewBox="0 0 64 64" className="w-full h-full" aria-hidden="true">
          <rect width="64" height="64" rx="10" fill="#FFFBEB" />
          <rect x="14" y="17" width="36" height="30" rx="4" fill="#DC2626" />
          <rect x="19" y="23" width="26" height="10" rx="2" fill="#FFFFFF" />
          <circle cx="32" cy="39" r="5" fill="#FDE047" />
        </svg>
      );
    case 'prd-12': // Susu Kental Manis Frisian Flag
      return (
        <svg viewBox="0 0 64 64" className="w-full h-full" aria-hidden="true">
          <rect width="64" height="64" rx="10" fill="#EFF6FF" />
          <rect x="19" y="14" width="26" height="36" rx="3" fill="#FFFFFF" stroke="#1D4ED8" strokeWidth="2.5" />
          <rect x="19" y="22" width="26" height="18" fill="#1D4ED8" />
          <circle cx="32" cy="31" r="5" fill="#FACC15" />
        </svg>
      );
    case 'prd-13': // Chitato Sapi Panggang
      return (
        <svg viewBox="0 0 64 64" className="w-full h-full" aria-hidden="true">
          <rect width="64" height="64" rx="10" fill="#FEF2F2" />
          <path d="M16 12h32l-2 40H18l-2-40z" fill="#DC2626" />
          <ellipse cx="32" cy="34" rx="9" ry="7" fill="#FACC15" stroke="#B45309" strokeWidth="1.5" />
          <rect x="20" y="17" width="24" height="6" rx="2" fill="#FFFFFF" />
        </svg>
      );
    case 'prd-14': // Biskuit Roma Kelapa
      return (
        <svg viewBox="0 0 64 64" className="w-full h-full" aria-hidden="true">
          <rect width="64" height="64" rx="10" fill="#FEF3C7" />
          <rect x="12" y="20" width="40" height="24" rx="5" fill="#B91C1C" />
          <circle cx="26" cy="32" r="7" fill="#FDE68A" stroke="#D97706" strokeWidth="1.5" />
          <circle cx="38" cy="32" r="7" fill="#FDE68A" stroke="#D97706" strokeWidth="1.5" />
        </svg>
      );
    case 'prd-15': // Kacang Garuda
      return (
        <svg viewBox="0 0 64 64" className="w-full h-full" aria-hidden="true">
          <rect width="64" height="64" rx="10" fill="#FFF7ED" />
          <rect x="17" y="13" width="30" height="38" rx="5" fill="#EA580C" />
          <ellipse cx="32" cy="34" rx="8" ry="11" fill="#FDE68A" />
          <path d="M27 34h10" stroke="#B45309" strokeWidth="2" />
        </svg>
      );
    case 'prd-16': // Kecap Manis Bango
      return (
        <svg viewBox="0 0 64 64" className="w-full h-full" aria-hidden="true">
          <rect width="64" height="64" rx="10" fill="#F0FDF4" />
          <rect x="27" y="9" width="10" height="5" rx="1.5" fill="#16A34A" />
          <path d="M25 14h14l5 12v25a3 3 0 0 1-3 3H23a3 3 0 0 1-3-3V26l5-12z" fill="#1E293B" />
          <rect x="22" y="27" width="20" height="14" rx="2" fill="#15803D" />
          <circle cx="32" cy="34" r="4" fill="#FFFFFF" />
        </svg>
      );
    case 'prd-17': // Garam Dapur Refina
      return (
        <svg viewBox="0 0 64 64" className="w-full h-full" aria-hidden="true">
          <rect width="64" height="64" rx="10" fill="#EFF6FF" />
          <rect x="17" y="14" width="30" height="36" rx="4" fill="#FFFFFF" stroke="#0284C7" strokeWidth="2.5" />
          <rect x="17" y="14" width="30" height="12" rx="3" fill="#0284C7" />
          <circle cx="32" cy="37" r="6" fill="#E0F2FE" />
        </svg>
      );
    case 'prd-18': // Saos Sambal ABC
      return (
        <svg viewBox="0 0 64 64" className="w-full h-full" aria-hidden="true">
          <rect width="64" height="64" rx="10" fill="#FEF2F2" />
          <rect x="28" y="8" width="8" height="6" rx="1.5" fill="#DC2626" />
          <path d="M26 14h12l4 13v24a3 3 0 0 1-3 3H25a3 3 0 0 1-3-3V27l4-13z" fill="#B91C1C" />
          <rect x="23" y="28" width="18" height="13" rx="2" fill="#FACC15" />
          <circle cx="32" cy="34.5" r="3.5" fill="#DC2626" />
        </svg>
      );
    case 'prd-19': // Sabun Mandi Lifebuoy
      return (
        <svg viewBox="0 0 64 64" className="w-full h-full" aria-hidden="true">
          <rect width="64" height="64" rx="10" fill="#FEF2F2" />
          <path d="M27 10h12v3h-5v5h-4v-5h-3v-3z" fill="#DC2626" />
          <rect x="20" y="18" width="24" height="35" rx="6" fill="#DC2626" />
          <rect x="24" y="26" width="16" height="16" rx="3" fill="#FFFFFF" />
          <path d="M32 29v10M27 34h10" stroke="#DC2626" strokeWidth="2.5" />
        </svg>
      );
    case 'prd-20': // Pasta Gigi Pepsodent
      return (
        <svg viewBox="0 0 64 64" className="w-full h-full" aria-hidden="true">
          <rect width="64" height="64" rx="10" fill="#EFF6FF" />
          <rect x="11" y="23" width="42" height="18" rx="3" fill="#FFFFFF" stroke="#1D4ED8" strokeWidth="2.5" />
          <rect x="11" y="23" width="14" height="18" fill="#DC2626" />
          <rect x="29" y="29" width="19" height="6" rx="2" fill="#2563EB" />
        </svg>
      );
    case 'prd-21': // Deterjen Rinso
      return (
        <svg viewBox="0 0 64 64" className="w-full h-full" aria-hidden="true">
          <rect width="64" height="64" rx="10" fill="#EFF6FF" />
          <rect x="15" y="13" width="34" height="38" rx="5" fill="#1D4ED8" />
          <circle cx="32" cy="32" r="10" fill="#FFFFFF" />
          <circle cx="32" cy="32" r="5" fill="#38BDF8" />
        </svg>
      );
    case 'prd-22': // Sunlight
      return (
        <svg viewBox="0 0 64 64" className="w-full h-full" aria-hidden="true">
          <rect width="64" height="64" rx="10" fill="#ECFDF5" />
          <rect x="27" y="9" width="10" height="5" rx="1.5" fill="#FACC15" />
          <path d="M23 14h18l5 12v24a4 4 0 0 1-4 4H22a4 4 0 0 1-4-4V26l5-12z" fill="#16A34A" />
          <circle cx="32" cy="34" r="7" fill="#FDE047" />
        </svg>
      );
    case 'prd-23': // Buku Tulis Sinar Dunia
      return (
        <svg viewBox="0 0 64 64" className="w-full h-full" aria-hidden="true">
          <rect width="64" height="64" rx="10" fill="#F1F5F9" />
          <rect x="16" y="12" width="32" height="40" rx="3" fill="#2563EB" />
          <rect x="16" y="12" width="6" height="40" fill="#1E40AF" />
          <rect x="26" y="20" width="16" height="10" rx="1.5" fill="#FFFFFF" />
        </svg>
      );
    case 'prd-24': // Pulpen AE7
      return (
        <svg viewBox="0 0 64 64" className="w-full h-full" aria-hidden="true">
          <rect width="64" height="64" rx="10" fill="#F1F5F9" />
          <g transform="rotate(-35 32 32)">
            <rect x="28" y="10" width="8" height="36" rx="2" fill="#0F172A" />
            <polygon points="28,46 36,46 32,55" fill="#94A3B8" />
            <rect x="28" y="10" width="8" height="12" rx="2" fill="#0284C7" />
          </g>
        </svg>
      );
    case 'prd-25': // Nugget Fiesta
      return (
        <svg viewBox="0 0 64 64" className="w-full h-full" aria-hidden="true">
          <rect width="64" height="64" rx="10" fill="#ECFEFF" />
          <rect x="13" y="14" width="38" height="36" rx="5" fill="#DC2626" />
          <rect x="18" y="20" width="28" height="10" rx="2" fill="#FFFFFF" />
          <circle cx="26" cy="39" r="5" fill="#FBBF24" />
          <circle cx="38" cy="39" r="5" fill="#F59E0B" />
        </svg>
      );
    case 'prd-26': // Popok MamyPoko
      return (
        <svg viewBox="0 0 64 64" className="w-full h-full" aria-hidden="true">
          <rect width="64" height="64" rx="10" fill="#EFF6FF" />
          <rect x="14" y="14" width="36" height="36" rx="5" fill="#3B82F6" />
          <rect x="19" y="19" width="26" height="12" rx="3" fill="#FFFFFF" />
          <circle cx="32" cy="40" r="6" fill="#FDE047" />
        </svg>
      );
    case 'prd-27': // Token Listrik PLN
      return (
        <svg viewBox="0 0 64 64" className="w-full h-full" aria-hidden="true">
          <rect width="64" height="64" rx="10" fill="#FEFCE8" />
          <circle cx="32" cy="32" r="20" fill="#FACC15" />
          <polygon points="34,16 22,34 31,34 29,48 42,30 33,30" fill="#0F172A" />
        </svg>
      );
    default:
      return null;
  }
}

function isSafeImageUrl(url?: string): boolean {
  if (!url) return false;
  const trimmed = url.trim();
  return (
    trimmed.startsWith('/') ||
    trimmed.startsWith('https://') ||
    trimmed.startsWith('http://') ||
    trimmed.startsWith('data:image/')
  );
}

export function ProductThumbnail({ product, size = 'md' }: ProductThumbnailProps) {
  const [imgError, setImgError] = useState(false);

  const boxClass =
    size === 'sm'
      ? 'w-10 h-10 rounded-lg'
      : size === 'lg'
        ? 'w-full h-28 rounded-xl'
        : 'w-12 h-12 rounded-xl';

  if (isSafeImageUrl(product.imageUrl) && !imgError) {
    return (
      <div
        className={`${boxClass} overflow-hidden border border-slate-200 bg-white flex items-center justify-center shrink-0`}
      >
        <img
          src={product.imageUrl}
          alt={product.name}
          referrerPolicy="no-referrer"
          onError={() => setImgError(true)}
          className={`w-full h-full ${size === 'lg' ? 'object-contain p-1.5' : 'object-cover'}`}
        />
      </div>
    );
  }

  const customArtwork = CustomProductArtwork({ productId: product.id });
  if (customArtwork) {
    return (
      <div
        className={`${boxClass} overflow-hidden border border-slate-200/80 bg-white flex items-center justify-center shrink-0`}
      >
        <div className={size === 'lg' ? 'w-20 h-20' : 'w-full h-full'}>{customArtwork}</div>
      </div>
    );
  }

  return (
    <div
      className={
        size === 'lg'
          ? 'w-full h-28 rounded-xl bg-slate-50 border border-slate-200/80 flex items-center justify-center'
          : 'shrink-0'
      }
    >
      <CategoryVisual category={product.category} size={size === 'lg' ? 'lg' : size} />
    </div>
  );
}
