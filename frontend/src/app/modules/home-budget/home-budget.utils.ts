import { afterNextRender, EnvironmentInjector } from '@angular/core';
import { TuiDay, TuiDayRange } from '@taiga-ui/cdk';
import { HomeBudgetPeriod } from '@api';
import { HOME_BUDGET_EMPTY_ADD_PERIOD_ID, HOME_BUDGET_PERIOD_HEADING_ID } from './home-budget.const';

export const focusHeadingIfLost = (document: Document, injector: EnvironmentInjector): void => {
  afterNextRender(
    () => {
      const active = document.activeElement;
      if (!active || active === document.body) {
        (
          document.getElementById(HOME_BUDGET_PERIOD_HEADING_ID) ??
          document.getElementById(HOME_BUDGET_EMPTY_ADD_PERIOD_ID)
        )?.focus();
      }
    },
    { injector },
  );
};

export const toDayRanges = (periods: readonly HomeBudgetPeriod[]): TuiDayRange[] =>
  periods.map((e) => new TuiDayRange(toTuiDay(e.startDate), toTuiDay(e.endDate)));

export const isDayInRanges = (day: TuiDay, ranges: readonly TuiDayRange[]): boolean =>
  ranges.some((e) => e.from.daySameOrBefore(day) && day.daySameOrBefore(e.to));

export const toTuiDay = (date: string): TuiDay => TuiDay.jsonParse(date);

export const toIsoDate = (day: TuiDay): string => day.toJSON();

export const formatPeriodLabel = (period: Pick<HomeBudgetPeriod, 'startDate' | 'endDate'>): string =>
  `${toTuiDay(period.startDate).toString()} – ${toTuiDay(period.endDate).toString()}`;

export const suggestNextPeriodRange = (periods: readonly HomeBudgetPeriod[], today: TuiDay): TuiDayRange => {
  const last = periods.reduce<TuiDay | null>((latest, period) => {
    const end = toTuiDay(period.endDate);
    return latest === null || end.dayAfter(latest) ? end : latest;
  }, null);
  const from = last ? last.append({ day: 1 }) : today;
  return new TuiDayRange(from, from.append({ month: 1 }).append({ day: -1 }));
};
