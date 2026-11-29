import {
  Baby,
  BookOpen,
  Cigarette,
  Coffee,
  Cookie,
  Droplets,
  Flame,
  Gem,
  Package,
  PawPrint,
  Pill,
  Shirt,
  Snowflake,
  Sparkles,
  Tag,
  Utensils,
  UtensilsCrossed,
  Wrench,
  Zap,
} from 'lucide-react';
import { Category } from '../types/pos';

interface CategoryVisualProps {
  category: Category;
  size?: 'sm' | 'md' | 'lg';
}

const CATEGORY_STYLE: Record<
  Category,
  {
    bg: string;
    text: string;
    Icon: typeof Package;
  }
> = {
  Sembako: {
    bg: 'bg-emerald-50',
    text: 'text-emerald-700',
    Icon: Package,
  },
  Minuman: {
    bg: 'bg-sky-50',
    text: 'text-sky-700',
    Icon: Coffee,
  },
  Makanan: {
    bg: 'bg-orange-50',
    text: 'text-orange-700',
    Icon: UtensilsCrossed,
  },
  Snack: {
    bg: 'bg-amber-50',
    text: 'text-amber-700',
    Icon: Cookie,
  },
  'Bumbu Dapur': {
    bg: 'bg-red-50',
    text: 'text-red-700',
    Icon: Utensils,
  },
  'Perawatan Tubuh': {
    bg: 'bg-teal-50',
    text: 'text-teal-700',
    Icon: Droplets,
  },
  'Perawatan Rumah': {
    bg: 'bg-indigo-50',
    text: 'text-indigo-700',
    Icon: Sparkles,
  },
  'Frozen Food': {
    bg: 'bg-cyan-50',
    text: 'text-cyan-700',
    Icon: Snowflake,
  },
  'Kebutuhan Bayi': {
    bg: 'bg-pink-50',
    text: 'text-pink-700',
    Icon: Baby,
  },
  ATK: {
    bg: 'bg-slate-100',
    text: 'text-slate-700',
    Icon: BookOpen,
  },
  'Pulsa & Token': {
    bg: 'bg-yellow-50',
    text: 'text-amber-700',
    Icon: Zap,
  },
};

const CUSTOM_CATEGORY_STYLE = {
  bg: 'bg-emerald-50',
  text: 'text-[#0F6B36]',
  Icon: Tag,
};

function getCustomCategoryStyle(category: string) {
  const lower = category.trim().toLowerCase();
  if (lower.includes('rokok') || lower.includes('tembakau')) {
    return {
      bg: 'bg-slate-100',
      text: 'text-slate-700',
      Icon: Cigarette,
    };
  }
  if (
    lower.includes('kosmetik') ||
    lower.includes('kecantikan') ||
    lower.includes('skincare') ||
    lower.includes('makeup') ||
    lower.includes('parfum')
  ) {
    return {
      bg: 'bg-rose-50',
      text: 'text-rose-600',
      Icon: Gem,
    };
  }
  if (
    lower.includes('obat') ||
    lower.includes('kesehatan') ||
    lower.includes('farmasi') ||
    lower.includes('vitamin') ||
    lower.includes('jamu') ||
    lower.includes('p3k')
  ) {
    return {
      bg: 'bg-red-50',
      text: 'text-red-600',
      Icon: Pill,
    };
  }
  if (lower.includes('gas') || lower.includes('elpiji') || lower.includes('lpg')) {
    return {
      bg: 'bg-orange-50',
      text: 'text-orange-600',
      Icon: Flame,
    };
  }
  if (lower.includes('galon') || lower.includes('air')) {
    return {
      bg: 'bg-sky-50',
      text: 'text-sky-600',
      Icon: Droplets,
    };
  }
  if (lower.includes('pakan') || lower.includes('hewan') || lower.includes('kucing')) {
    return {
      bg: 'bg-amber-50',
      text: 'text-amber-700',
      Icon: PawPrint,
    };
  }
  if (lower.includes('baju') || lower.includes('pakaian') || lower.includes('sandal')) {
    return {
      bg: 'bg-indigo-50',
      text: 'text-indigo-700',
      Icon: Shirt,
    };
  }
  if (lower.includes('perkakas') || lower.includes('alat') || lower.includes('bangunan')) {
    return {
      bg: 'bg-slate-100',
      text: 'text-slate-700',
      Icon: Wrench,
    };
  }
  return CUSTOM_CATEGORY_STYLE;
}

export function CategoryVisual({ category, size = 'md' }: CategoryVisualProps) {
  const style = CATEGORY_STYLE[category] ?? getCustomCategoryStyle(category);
  const Icon = style.Icon;

  const boxSize =
    size === 'sm'
      ? 'w-9 h-9 rounded-lg'
      : size === 'lg'
        ? 'w-14 h-14 rounded-xl'
        : 'w-11 h-11 rounded-xl';

  const iconSize = size === 'sm' ? 'w-4 h-4' : size === 'lg' ? 'w-6 h-6' : 'w-5 h-5';

  return (
    <div
      className={`${boxSize} ${style.bg} ${style.text} flex items-center justify-center shrink-0`}
      aria-hidden="true"
    >
      <Icon className={iconSize} strokeWidth={2} />
    </div>
  );
}
