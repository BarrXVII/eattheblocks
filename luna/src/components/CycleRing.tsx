import { isFertileDay, phaseForDay } from '../lib/cycle';
import { PHASES } from '../lib/phases';

const SIZE = 300;
const R = 120;
const STROKE = 22;

function polar(angleDeg: number, r = R) {
  const a = ((angleDeg - 90) * Math.PI) / 180;
  return { x: SIZE / 2 + r * Math.cos(a), y: SIZE / 2 + r * Math.sin(a) };
}

function center(angleDeg: number, r = R) {
  const { x, y } = polar(angleDeg, r);
  return { cx: x, cy: y };
}

function arc(start: number, end: number, r = R) {
  const s = polar(start, r);
  const e = polar(end, r);
  const large = end - start > 180 ? 1 : 0;
  return `M ${s.x} ${s.y} A ${r} ${r} 0 ${large} 1 ${e.x} ${e.y}`;
}

export default function CycleRing(props: {
  cycleLength: number;
  periodLength: number;
  /** Giorno da evidenziare (1-based), oppure null se non ci sono dati. */
  day: number | null;
  children?: React.ReactNode;
}) {
  const { cycleLength, periodLength, day } = props;
  const per = 360 / cycleLength;
  const gap = Math.min(1.2, per * 0.15);
  const markerDay = day ? Math.min(day, cycleLength) : null;

  return (
    <div className="ring-wrap">
      <svg viewBox={`0 0 ${SIZE} ${SIZE}`} className="ring" role="img" aria-label="Anello del ciclo">
        {Array.from({ length: cycleLength }, (_, i) => {
          const d = i + 1;
          const phase = phaseForDay(d, cycleLength, periodLength);
          const past = markerDay !== null && d <= markerDay;
          return (
            <path
              key={d}
              d={arc(i * per + gap / 2, (i + 1) * per - gap / 2)}
              stroke={PHASES[phase].color}
              strokeWidth={STROKE}
              fill="none"
              opacity={markerDay === null || past ? 1 : 0.45}
            />
          );
        })}
        {Array.from({ length: cycleLength }, (_, i) =>
          isFertileDay(i + 1, cycleLength, periodLength) ? (
            <circle key={`f${i}`} {...center((i + 0.5) * per, R + STROKE)} r={3} fill="var(--c-fertile)" />
          ) : null
        )}
        {markerDay !== null && (
          <circle
            {...center((markerDay - 0.5) * per)}
            r={STROKE / 2 + 5}
            fill="#fff"
            stroke="var(--ink)"
            strokeWidth={3}
          />
        )}
      </svg>
      <div className="ring-center">{props.children}</div>
    </div>
  );
}
