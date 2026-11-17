import { TuiDay } from '@taiga-ui/cdk';
import { HomeBudgetPeriod } from '@api';
import {
  formatPeriodLabel,
  HOME_BUDGET_PERIOD_HEADING_ID,
  suggestNextPeriodRange,
  toIsoDate,
  toTuiDay,
} from './home-budget.models';

function period(id: number, startDate: string, endDate: string): HomeBudgetPeriod {
  return { id, startDate, endDate };
}

describe('home-budget.models', () => {
  it('toTuiDay i toIsoDate konwertują datę yyyy-MM-dd w obie strony', () => {
    const day = toTuiDay('2026-01-05');
    expect(day.year).toBe(2026);
    expect(day.month).toBe(0);
    expect(day.day).toBe(5);
    expect(toIsoDate(day)).toBe('2026-01-05');
    expect(toIsoDate(new TuiDay(2025, 11, 31))).toBe('2025-12-31');
  });

  it('formatPeriodLabel formatuje zakres jako dd.mm.yyyy – dd.mm.yyyy', () => {
    expect(formatPeriodLabel({ startDate: '2026-10-13', endDate: '2026-11-14' })).toBe(
      '13.10.2026 – 14.11.2026',
    );
  });

  it('HOME_BUDGET_PERIOD_HEADING_ID jest niepustym identyfikatorem bez spacji', () => {
    expect(HOME_BUDGET_PERIOD_HEADING_ID).toMatch(/^\S+$/);
  });

  describe('suggestNextPeriodRange', () => {
    const today = new TuiDay(2026, 10, 16);

    it('bez okresów proponuje miesiąc od dziś', () => {
      const range = suggestNextPeriodRange([], today);
      expect(range.from.daySame(today)).toBe(true);
      expect(range.to.daySame(new TuiDay(2026, 11, 15))).toBe(true);
    });

    it('proponuje start dzień po końcu najpóźniej kończącego się okresu', () => {
      const range = suggestNextPeriodRange(
        [period(2, '2026-11-15', '2026-12-14'), period(1, '2026-10-13', '2026-11-14')],
        today,
      );
      expect(range.from.daySame(new TuiDay(2026, 11, 15))).toBe(true);
      expect(range.to.daySame(new TuiDay(2027, 0, 14))).toBe(true);
    });

    it('proponuje dzień po końcu ostatniego okresu, nawet gdy skończył się dawno temu', () => {
      const range = suggestNextPeriodRange([period(1, '2026-09-01', '2026-09-30')], today);
      expect(range.from.daySame(new TuiDay(2026, 9, 1))).toBe(true);
      expect(range.to.daySame(new TuiDay(2026, 9, 31))).toBe(true);
    });

    it('proponuje dzisiejszy dzień, gdy ostatni okres skończył się wczoraj', () => {
      const range = suggestNextPeriodRange([period(1, '2026-10-16', '2026-11-15')], today);
      expect(range.from.daySame(today)).toBe(true);
    });

    it('nie zależy od kolejności okresów na liście', () => {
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

    it('przechodzi przez koniec roku', () => {
      const range = suggestNextPeriodRange([period(1, '2026-12-01', '2026-12-31')], today);
      expect(range.from.daySame(new TuiDay(2027, 0, 1))).toBe(true);
      expect(range.to.daySame(new TuiDay(2027, 0, 31))).toBe(true);
    });
  });
});
