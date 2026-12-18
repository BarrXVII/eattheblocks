import { addDays, diffDays, type ISODate } from './dates';
import type { DayLog, Settings } from './types';

export type Phase = 'menstrual' | 'follicular' | 'ovulatory' | 'luteal';

/** Giorni senza flusso dopo cui un nuovo flusso conta come nuovo ciclo. */
const GAP_FOR_NEW_PERIOD = 2;

/** Ricava le date di inizio dei cicli dai giorni con flusso (lo spotting non conta). */
export function periodStarts(logs: DayLog[], seed?: ISODate): ISODate[] {
  const flowDays = logs
    .filter((l) => l.flow && l.flow !== 'spotting')
    .map((l) => l.date)
    .sort();
  const starts: ISODate[] = [];
  let prev: ISODate | null = null;
  for (const d of flowDays) {
    if (!prev || diffDays(prev, d) > GAP_FOR_NEW_PERIOD + 1) starts.push(d);
    prev = d;
  }
  if (seed && !starts.some((s) => Math.abs(diffDays(seed, s)) < 10)) {
    starts.push(seed);
    starts.sort();
  }
  return starts;
}

export interface CycleStats {
  starts: ISODate[];
  /** Lunghezze dei cicli completati, dal più vecchio al più recente. */
  lengths: number[];
  avgLength: number;
  /** Variabilità (± giorni) della previsione. */
  spread: number;
  periodLength: number;
}

export function cycleStats(logs: DayLog[], s: Settings): CycleStats {
  const starts = periodStarts(logs, s.seedPeriodStart);
  const lengths: number[] = [];
  for (let i = 1; i < starts.length; i++) {
    const len = diffDays(starts[i - 1], starts[i]);
    if (len >= 15 && len <= 90) lengths.push(len);
  }
  const recent = lengths.slice(-6);
  let avgLength = s.cycleLength;
  let spread = 2;
  if (recent.length > 0) {
    // Media pesata: i cicli recenti contano di più. Il valore dell'onboarding fa da "prior".
    let wSum = 1;
    let sum = s.cycleLength;
    recent.forEach((len, i) => {
      const w = i + 2;
      wSum += w;
      sum += len * w;
    });
    avgLength = Math.round(sum / wSum);
    if (recent.length >= 2) {
      const mean = recent.reduce((a, b) => a + b, 0) / recent.length;
      const sd = Math.sqrt(recent.reduce((a, b) => a + (b - mean) ** 2, 0) / recent.length);
      spread = Math.max(1, Math.round(sd));
    }
  }
  return { starts, lengths, avgLength, spread, periodLength: s.periodLength };
}

export interface CycleDayInfo {
  cycleStart: ISODate;
  day: number;
  phase: Phase;
  fertile: boolean;
  ovulationDay: number;
  /** Giorni all'inizio previsto del prossimo ciclo (negativo = in ritardo). */
  daysToNext: number;
  nextStart: ISODate;
  late: boolean;
}

export function ovulationDayFor(cycleLength: number, periodLength: number) {
  return Math.max(periodLength + 2, cycleLength - 14);
}

export function phaseForDay(day: number, cycleLength: number, periodLength: number): Phase {
  const ov = ovulationDayFor(cycleLength, periodLength);
  if (day <= periodLength) return 'menstrual';
  if (day < ov - 1) return 'follicular';
  if (day <= ov + 1) return 'ovulatory';
  return 'luteal';
}

export function isFertileDay(day: number, cycleLength: number, periodLength: number) {
  const ov = ovulationDayFor(cycleLength, periodLength);
  return day >= ov - 5 && day <= ov + 1;
}

export function infoForDate(date: ISODate, st: CycleStats): CycleDayInfo | null {
  const start = [...st.starts].reverse().find((s) => s <= date);
  if (!start) return null;
  const day = diffDays(start, date) + 1;
  const nextStart = addDays(start, st.avgLength);
  const daysToNext = diffDays(date, nextStart);
  return {
    cycleStart: start,
    day,
    phase: phaseForDay(day, st.avgLength, st.periodLength),
    fertile: isFertileDay(day, st.avgLength, st.periodLength),
    ovulationDay: ovulationDayFor(st.avgLength, st.periodLength),
    daysToNext,
    nextStart,
    late: daysToNext < 0,
  };
}
