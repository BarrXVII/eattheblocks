import { describe, expect, it } from 'vitest';
import { cycleStats, infoForDate, periodStarts, phaseForDay } from './cycle';
import { addDays } from './dates';
import type { DayLog, Settings } from './types';
import { DEFAULT_SETTINGS } from './types';

const S: Settings = { ...DEFAULT_SETTINGS, onboarded: true, cycleLength: 28, periodLength: 5 };
const flow = (date: string, f: DayLog['flow'] = 'medium'): DayLog => ({ date, flow: f, symptoms: [], moods: [] });
const period = (start: string, days = 4) => Array.from({ length: days }, (_, i) => flow(addDays(start, i)));

describe('periodStarts', () => {
  it('groups consecutive flow days and ignores spotting', () => {
    const logs = [...period('2026-01-01'), flow('2026-01-20', 'spotting'), ...period('2026-01-30')];
    expect(periodStarts(logs)).toEqual(['2026-01-01', '2026-01-30']);
  });
  it('merges a 1–2 day gap into the same period', () => {
    expect(periodStarts([flow('2026-01-01'), flow('2026-01-03')])).toEqual(['2026-01-01']);
  });
  it('adds the onboarding seed unless it is near a logged start', () => {
    expect(periodStarts(period('2026-02-01'), '2026-01-03')).toEqual(['2026-01-03', '2026-02-01']);
    expect(periodStarts(period('2026-02-01'), '2026-02-03')).toEqual(['2026-02-01']);
  });
});

describe('cycleStats', () => {
  it('uses the onboarding length with no history', () => {
    expect(cycleStats([], S).avgLength).toBe(28);
  });
  it('learns from logged cycles, weighting recent ones', () => {
    const logs = [...period('2026-01-01'), ...period('2026-02-02'), ...period('2026-03-06'), ...period('2026-04-07')];
    const st = cycleStats(logs, S);
    expect(st.lengths).toEqual([32, 32, 32]);
    expect(st.avgLength).toBeGreaterThanOrEqual(31);
  });
});

describe('phases', () => {
  it('assigns phases across a 28-day cycle', () => {
    expect(phaseForDay(1, 28, 5)).toBe('menstrual');
    expect(phaseForDay(8, 28, 5)).toBe('follicular');
    expect(phaseForDay(14, 28, 5)).toBe('ovulatory');
    expect(phaseForDay(22, 28, 5)).toBe('luteal');
  });
  it('reports lateness', () => {
    const st = cycleStats([], { ...S, seedPeriodStart: '2026-01-01' });
    const info = infoForDate('2026-02-01', st)!;
    expect(info.day).toBe(32);
    expect(info.late).toBe(true);
    expect(info.daysToNext).toBe(-3);
  });
});
