import { HomeBudgetCategory } from '@api';
import { HomeBudgetCategoryMeta } from './home-budget.models';

export const HOME_BUDGET_CATEGORY_META: Record<HomeBudgetCategory, HomeBudgetCategoryMeta> = {
  FIXED_COSTS: {
    label: 'Koszty stałe',
    description: 'Jedzenie, rachunki, leki, transport, czynsz',
    icon: '@tui.house',
    iconClass: 'text-category-fixed',
    tileClass: 'bg-category-fixed-pale',
  },
  ENTERTAINMENT: {
    label: 'Zachcianki',
    description: 'Restauracje, kawa na mieście, ubrania, subskrypcje',
    icon: '@tui.coffee',
    iconClass: 'text-category-entertainment',
    tileClass: 'bg-category-entertainment-pale',
  },
  CULTURE_DEVELOPMENT: {
    label: 'Kultura / Rozwój',
    description: 'Książki, kino, koncerty, kursy, edukacja',
    icon: '@tui.book-open',
    iconClass: 'text-category-culture',
    tileClass: 'bg-category-culture-pale',
  },
  UNEXPECTED: {
    label: 'Wydatki niespodziewane',
    description: 'Awarie, nagłe wizyty u lekarza, remonty',
    icon: '@tui.triangle-alert',
    iconClass: 'text-category-unexpected',
    tileClass: 'bg-category-unexpected-pale',
  },
};

export const HOME_BUDGET_CATEGORIES: HomeBudgetCategory[] = [
  HomeBudgetCategory.FIXED_COSTS,
  HomeBudgetCategory.ENTERTAINMENT,
  HomeBudgetCategory.CULTURE_DEVELOPMENT,
  HomeBudgetCategory.UNEXPECTED,
];

export const HOME_BUDGET_PERIOD_HEADING_ID = 'home-budget-period-heading';
export const HOME_BUDGET_EMPTY_ADD_PERIOD_ID = 'home-budget-empty-add-period';

export const HOME_BUDGET_PERIOD_OVERLAP_MESSAGE = 'Wybrany zakres nakłada się na istniejący okres.';

export const HOME_BUDGET_MAX_NAME_LENGTH = 255;
export const HOME_BUDGET_MIN_AMOUNT = 0.01;
export const HOME_BUDGET_MAX_AMOUNT = 9999999999.99;
