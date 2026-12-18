import { TuiDay } from '@taiga-ui/cdk';
import { HomeBudgetPeriod } from '@api';
import { HOME_BUDGET_PERIOD_HEADING_ID } from './home-budget.const';
import { formatPeriodLabel, suggestNextPeriodRange, toIsoDate, toTuiDay } from './home-budget.utils';

function period(id: number, startDate: string, endDate: string): HomeBudgetPeriod {
  return { id, startDate, endDate };
}

describe('home-budget.utils', () => {
  it('toTuiDay and toIsoDate convert yyyy-MM-dd dates both ways', () => {
    const day = toTuiDay('2026-01-05');
    expect(day.year).toBe(2026);
    expect(day.month).toBe(0);
    expect(day.day).toBe(5);
    expect(toIsoDate(day)).toBe('2026-01-05');
    expect(toIsoDate(new TuiDay(2025, 11, 31))).toBe('2025-12-31');
  });

  it('formatPeriodLabel formats the range as dd.mm.yyyy – dd.mm.yyyy', () => {
    expect(formatPeriodLabel({ startDate: '2026-10-13', endDate: '2026-11-14' })).toBe(
      '13.10.2026 – 14.11.2026',
    );
  });

  it('HOME_BUDGET_PERIOD_HEADING_ID is a non-empty id without spaces', () => {
    expect(HOME_BUDGET_PERIOD_HEADING_ID).toMatch(/^\S+$/);
  });

  describe('suggestNextPeriodRange', () => {
    const today = new TuiDay(2026, 10, 16);

    it('without periods suggests a month starting today', () => {
      const range = suggestNextPeriodRange([], today);
      expect(range.from.daySame(today)).toBe(true);
      expect(range.to.daySame(new TuiDay(2026, 11, 15))).toBe(true);
    });

    it('suggests a start one day after the latest ending period', () => {
      const range = suggestNextPeriodRange(
        [period(2, '2026-11-15', '2026-12-14'), period(1, '2026-10-13', '2026-11-14')],
        today,
      );
      expect(range.from.daySame(new TuiDay(2026, 11, 15))).toBe(true);
      expect(range.to.daySame(new TuiDay(2027, 0, 14))).toBe(true);
    });

    it('suggests the day after the last period end, even if it ended long ago', () => {
      const range = suggestNextPeriodRange([period(1, '2026-09-01', '2026-09-30')], today);
      expect(range.from.daySame(new TuiDay(2026, 9, 1))).toBe(true);
      expect(range.to.daySame(new TuiDay(2026, 9, 31))).toBe(true);
    });

    it('suggests today when the last period ended yesterday', () => {
      const range = suggestNextPeriodRange([period(1, '2026-10-16', '2026-11-15')], today);
      expect(range.from.daySame(today)).toBe(true);
    });

    it('does not depend on the order of periods in the list', () => {
      const range = suggestNextPeriodRange(
        [
          period(1, '2026-10-13', '2026-11-14'),
          period(3, '2027-01-01', '2027-01-31'),
          period(2, '2026-11-15', '2026-12-14'),
        ],
        today,
      );
      expect(range.from.daySame(new TuiDay(2027, 1, 1))).toBe(true);
      expect(range.to.daySame(new TuiDay(2027, 1, 28))).toBe(true);
    });

    it('crosses the end of the year', () => {
      const range = suggestNextPeriodRange([period(1, '2026-12-01', '2026-12-31')], today);
      expect(range.from.daySame(new TuiDay(2027, 0, 1))).toBe(true);
      expect(range.to.daySame(new TuiDay(2027, 0, 31))).toBe(true);
    });
  });
});
