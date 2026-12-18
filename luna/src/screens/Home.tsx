import { useState } from 'react';
import CycleRing from '../components/CycleRing';
import PhaseCard from '../components/PhaseCard';
import { infoForDate, isFertileDay, phaseForDay, type CycleStats } from '../lib/cycle';
import { addDays, diffDays, formatLong, formatShort, fromISO, today, weekdayLetter, type ISODate } from '../lib/dates';
import { PHASES, DISCLAIMER } from '../lib/phases';
import type { DayLog } from '../lib/types';
import { FLOWS, MOODS, SYMPTOM_GROUPS } from '../lib/options';

const ALL_SYMPTOMS = SYMPTOM_GROUPS.flatMap((g) => g.items);

export default function Home(props: {
  stats: CycleStats;
  logMap: Map<ISODate, DayLog>;
  onEdit: (d: ISODate) => void;
}) {
  const { stats, logMap, onEdit } = props;
  const t = today();
  const [selected, setSelected] = useState<ISODate>(t);
  const info = infoForDate(selected, stats);
  const todayInfo = infoForDate(t, stats);
  const log = logMap.get(selected);

  const week = Array.from({ length: 7 }, (_, i) => addDays(t, i - 3));

  /** Giorno del ciclo previsto (anche oltre il ciclo corrente) per colorare la settimana. */
  function predictedDay(d: ISODate) {
    const i = infoForDate(d, stats);
    if (!i) return null;
    if (d <= t || i.day <= stats.avgLength) return i.day;
    return ((i.day - 1) % stats.avgLength) + 1;
  }

  return (
    <div className="home">
      <header className="home-head">
        <h1>Luna</h1>
        <span className="muted">{formatLong(selected)}</span>
      </header>

      <div className="week">
        {week.map((d) => {
          const pd = predictedDay(d);
          const l = logMap.get(d);
          const phase = pd ? phaseForDay(pd, stats.avgLength, stats.periodLength) : null;
          const isPeriod = l?.flow && l.flow !== 'spotting';
          return (
            <button
              key={d}
              className={`week-day ${d === selected ? 'sel' : ''} ${d === t ? 'today' : ''}`}
              onClick={() => setSelected(d)}
            >
              <span className="wd">{weekdayLetter(d)}</span>
              <span
                className={`wn ${isPeriod ? 'period' : ''} ${d > t ? 'future' : ''}`}
                style={phase && !isPeriod ? { borderColor: PHASES[phase].color } : undefined}
              >
                {fromISO(d).getDate()}
              </span>
              <span className="wdot">
                {(l?.symptoms.length || l?.moods.length || l?.note) ? '•' : pd && isFertileDay(pd, stats.avgLength, stats.periodLength) ? '✿' : ''}
              </span>
            </button>
          );
        })}
      </div>

      <CycleRing
        cycleLength={stats.avgLength}
        periodLength={stats.periodLength}
        day={info ? predictedDay(selected) : null}
      >
        {!info ? (
          <>
            <span className="rc-small">Nessun ciclo registrato</span>
            <strong className="rc-mid">Segna il primo giorno di flusso</strong>
          </>
        ) : selected === t && todayInfo?.late ? (
          <>
            <span className="rc-small">Giorno {todayInfo.day}</span>
            <strong className="rc-big">{-todayInfo.daysToNext}</strong>
            <span className="rc-small">{-todayInfo.daysToNext === 1 ? 'giorno' : 'giorni'} di ritardo</span>
          </>
        ) : (
          <>
            <span className="rc-small">Giorno del ciclo</span>
            <strong className="rc-big">{predictedDay(selected)}</strong>
            <span className="rc-phase" style={{ background: PHASES[info.phase].color }}>
              {PHASES[info.phase].emoji} {PHASES[info.phase].name}
            </span>
            {info.fertile && <span className="rc-small fertile">✿ finestra fertile</span>}
          </>
        )}
      </CycleRing>

      {todayInfo && (
        <div className="next-card">
          {todayInfo.late ? (
            <span>Il ciclo era previsto il <strong>{formatShort(todayInfo.nextStart)}</strong>. Un ritardo di qualche giorno è comune: stress, viaggi e malattie possono spostarlo.</span>
          ) : (
            <span>
              Prossimo ciclo tra <strong>{todayInfo.daysToNext} {todayInfo.daysToNext === 1 ? 'giorno' : 'giorni'}</strong>
              {' · '}circa {formatShort(todayInfo.nextStart)}
              <span className="muted"> (±{stats.spread} gg)</span>
            </span>
          )}
        </div>
      )}

      <button className="btn primary wide" onClick={() => onEdit(selected)}>
        {log ? '✏️ Modifica' : '+ Annota'} {selected === t ? 'oggi' : formatShort(selected)}
      </button>

      {log && (
        <div className="log-summary card">
          {log.flow && (
            <span className="chip on">🩸 {FLOWS.find((f) => f.id === log.flow)?.label}</span>
          )}
          {log.symptoms.map((id) => {
            const s = ALL_SYMPTOMS.find((x) => x.id === id);
            return s ? <span key={id} className="chip on">{s.emoji} {s.label}</span> : null;
          })}
          {log.moods.map((id) => {
            const m = MOODS.find((x) => x.id === id);
            return m ? <span key={id} className="chip on">{m.emoji} {m.label}</span> : null;
          })}
          {log.note && <p className="note">“{log.note}”</p>}
        </div>
      )}

      {info && <PhaseCard phase={info.phase} />}

      {info && selected === t && diffDays(info.cycleStart, t) >= 0 && (
        <p className="muted small center">Ciclo iniziato il {formatShort(info.cycleStart)} · durata media {stats.avgLength} giorni</p>
      )}

      <p className="disclaimer">{DISCLAIMER}</p>
    </div>
  );
}
