import { TuiDay, TuiDayRange } from '@taiga-ui/cdk';
import { HomeBudgetCategory, HomeBudgetPeriod } from '@api';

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

export const HOME_BUDGET_PERIOD_HEADING_ID = 'home-budget-period-heading';

export const HOME_BUDGET_MAX_NAME_LENGTH = 255;
export const HOME_BUDGET_MIN_AMOUNT = 0.01;
export const HOME_BUDGET_MAX_AMOUNT = 9999999999.99;

export function toTuiDay(date: string): TuiDay {
  return TuiDay.jsonParse(date);
}

export function toIsoDate(day: TuiDay): string {
  return day.toJSON();
}

export function formatPeriodLabel(period: Pick<HomeBudgetPeriod, 'startDate' | 'endDate'>): string {
  return `${toTuiDay(period.startDate).toString()} – ${toTuiDay(period.endDate).toString()}`;
}

export function suggestNextPeriodRange(periods: readonly HomeBudgetPeriod[], today: TuiDay): TuiDayRange {
  const last = periods.reduce<TuiDay | null>((latest, period) => {
    const end = toTuiDay(period.endDate);
    return latest === null || end.dayAfter(latest) ? end : latest;
  }, null);
  const from = last ? last.append({ day: 1 }) : today;
  return new TuiDayRange(from, from.append({ month: 1 }).append({ day: -1 }));
}
