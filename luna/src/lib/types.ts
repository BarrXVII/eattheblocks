import type { ISODate } from './dates';

export type Flow = 'spotting' | 'light' | 'medium' | 'heavy';

export interface DayLog {
  date: ISODate;
  flow?: Flow;
  symptoms: string[];
  moods: string[];
  note?: string;
}

export interface Settings {
  onboarded: boolean;
  /** Durata media del ciclo indicata dall'utente (giorni). */
  cycleLength: number;
  /** Durata media delle mestruazioni (giorni). */
  periodLength: number;
  /** Inizio dell'ultimo ciclo indicato all'onboarding. */
  seedPeriodStart?: ISODate;
}

export const DEFAULT_SETTINGS: Settings = {
  onboarded: false,
  cycleLength: 28,
  periodLength: 5,
};
