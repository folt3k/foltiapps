import { ShoppingCategory } from '@api';

export interface ShoppingCategoryMeta {
  label: string;
  icon: string;
}

export const SHOPPING_CATEGORY_META: Record<ShoppingCategory, ShoppingCategoryMeta> = {
  BREAD: { label: 'Pieczywo', icon: '🍞' },
  VEGETABLES_FRUITS: { label: 'Warzywa i owoce', icon: '🥬' },
  SWEETS: { label: 'Słodycze', icon: '🍫' },
  NUTS: { label: 'Bakalie', icon: '🥜' },
  DAIRY: { label: 'Nabiał', icon: '🥛' },
  MEAT: { label: 'Mięso', icon: '🥩' },
  BULK: { label: 'Artykuły sypkie', icon: '🌾' },
  DRINKS: { label: 'Napoje', icon: '🥤' },
  CHEMICALS: { label: 'Chemia', icon: '🧴' },
  SPICES_LIQUIDS: { label: 'Przyprawy i artykuły płynne', icon: '🧂' },
  OTHER: { label: 'Inne', icon: '📦' },
};

export const SHOPPING_CATEGORIES = Object.keys(SHOPPING_CATEGORY_META) as ShoppingCategory[];

export interface ShoppingItemNameParts {
  text: string;
  badge: string;
}
