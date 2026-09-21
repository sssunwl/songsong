import { useMemo } from 'react';
import { WD, iso, isHol, wdIdx, type HolidayIndex } from '../../lib/holidays';
import type { AvailabilityEntry, TripMember } from '../../types/trip';

const KIND_CLASS: Record<AvailabilityEntry['kind'], string> = {
  trip: 'bar-trip', busy: 'bar-busy', free: 'bar-free',
};

export function MonthCalendar({ year, month, codes, index, availability, members, tripRanges }: {
  year: number;
  month: number;
  codes: string[];
  index: HolidayIndex;
  availability: AvailabilityEntry[];
  members: TripMember[];
  tripRanges?: { from: string; to: string; title: string }[];
}) {
  const nameOf = useMemo(() => new Map(members.map((m) => [m.id, m.name])), [members]);

  const cells = useMemo(() => {
    const first = new Date(Date.UTC(year, month, 1));
    const last = new Date(Date.UTC(year, month + 1, 0));
    const lead = wdIdx(first);
    const out: ({ date: string; day: number } | null)[] = Array.from({ length: lead }, () => null);
    for (let d = 1; d <= last.getUTCDate(); d++) out.push({ date: iso(new Date(Date.UTC(year, month, d))), day: d });
    while (out.length % 7 !== 0) out.push(null);
    return out;
  }, [year, month]);

  return (
    <div className="month-calendar">
      <div className="month-weekdays" aria-hidden>{WD.map((w) => <span key={w}>{w}</span>)}</div>
      <div className="month-cells">
        {cells.map((cell, i) => {
          if (!cell) return <div className="month-cell month-cell-empty" key={`e${i}`} />;
          const holidays = codes
            .filter((code) => isHol(index, code, cell.date))
            .map((code) => `${code} ${index.byCountry[code][cell.date][1]}`);
          const bars = availability.filter((entry) => cell.date >= entry.from && cell.date <= entry.to);
          const trip = tripRanges?.find((range) => cell.date >= range.from && cell.date <= range.to);
          const classes = ['month-cell'];
          if (holidays.length) classes.push('is-holiday');
          if (trip) classes.push('is-trip');
          return (
            <div className={classes.join(' ')} key={cell.date} title={[...holidays, trip?.title].filter(Boolean).join(' · ') || undefined}>
              <span className="month-day">{cell.day}</span>
              {holidays.length > 0 && <span className="month-holiday">{index.byCountry[codes.find((c) => isHol(index, c, cell.date))!][cell.date][1]}</span>}
              <span className="month-bars">
                {bars.map((entry) => (
                  <span
                    className={`month-bar ${KIND_CLASS[entry.kind]}`}
                    key={entry.id}
                    title={`${entry.memberIds.map((id) => nameOf.get(id) ?? id).join('、')} · ${entry.label}`}
                  />
                ))}
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
}
