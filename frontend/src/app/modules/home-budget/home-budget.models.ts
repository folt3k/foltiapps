import { HomeBudgetCategory } from '@api';

export interface HomeBudgetCategoryMeta {
  label: string;
  description: string;
  icon: string;
  headerClass: string;
  iconClass: string;
}

export const HOME_BUDGET_CATEGORY_META: Record<HomeBudgetCategory, HomeBudgetCategoryMeta> = {
  FIXED_COSTS: {
    label: 'Koszty stałe',
    description: 'Jedzenie, rachunki, leki, transport, czynsz',
    icon: '@tui.house',
    headerClass: 'border-t-4 border-t-category-fixed',
    iconClass: 'text-category-fixed',
  },
  ENTERTAINMENT: {
    label: 'Zachcianki',
    description: 'Restauracje, kawa na mieście, ubrania, subskrypcje',
    icon: '@tui.coffee',
    headerClass: 'border-t-4 border-t-category-entertainment',
    iconClass: 'text-category-entertainment',
  },
  CULTURE_DEVELOPMENT: {
    label: 'Kultura / Rozwój',
    description: 'Książki, kino, koncerty, kursy, edukacja',
    icon: '@tui.book-open',
    headerClass: 'border-t-4 border-t-category-culture',
    iconClass: 'text-category-culture',
  },
  UNEXPECTED: {
    label: 'Wydatki niespodziewane',
    description: 'Awarie, nagłe wizyty u lekarza, remonty',
    icon: '@tui.triangle-alert',
    headerClass: 'border-t-4 border-t-category-unexpected',
    iconClass: 'text-category-unexpected',
  },
};

export const HOME_BUDGET_CATEGORIES: HomeBudgetCategory[] = [
  HomeBudgetCategory.FIXED_COSTS,
  HomeBudgetCategory.ENTERTAINMENT,
  HomeBudgetCategory.CULTURE_DEVELOPMENT,
  HomeBudgetCategory.UNEXPECTED,
];

export const HOME_BUDGET_MAX_NAME_LENGTH = 255;
export const HOME_BUDGET_MIN_AMOUNT = 0.01;
export const HOME_BUDGET_MAX_AMOUNT = 9999999999.99;

export const HOME_BUDGET_MONTH_LABELS = [
  'Styczeń',
  'Luty',
  'Marzec',
  'Kwiecień',
  'Maj',
  'Czerwiec',
  'Lipiec',
  'Sierpień',
  'Wrzesień',
  'Październik',
  'Listopad',
  'Grudzień',
];
