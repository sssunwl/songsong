import { useMemo } from 'react';
import { WD, iso, isHol, mkd, wdIdx, type HolidayCountry, type HolidayIndex } from '../../lib/holidays';

const MONTH_NAMES = ['一月', '二月', '三月', '四月', '五月', '六月', '七月', '八月', '九月', '十月', '十一月', '十二月'];

export interface MonthsStripProps {
  /** 視窗起點（YYYY-MM），往後顯示 count 個月 */
  startYear: number;
  startMonth: number;
  count: number;
  codes: string[];
  countries: HolidayCountry[];
  index: HolidayIndex;
  /** 高亮的攻略區間 */
  highlight?: { from: string; to: string } | null;
  /** 該區間內要請假的日子 → 哪幾個國家要請 */
  leaveDates?: Map<string, string[]>;
  /** 行程區間（過去的旅行也要看得到） */
  tripRanges?: { from: string; to: string; title: string }[];
  personalByDate?: Map<string, string[]>;
  /** 學校放假的日子 → 說明（lib/schools.ts buildSchoolLayer） */
  schoolByDate?: Map<string, string[]>;
  onSelectDay?: (date: string) => void;
}

export function MonthsStrip({
  startYear, startMonth, count, codes, countries, index,
  highlight, leaveDates, tripRanges, personalByDate, schoolByDate, onSelectDay,
}: MonthsStripProps) {
  const months = useMemo(() => Array.from({ length: count }, (_, offset) => {
    const base = new Date(Date.UTC(startYear, startMonth + offset, 1));
    const year = base.getUTCFullYear();
    const month = base.getUTCMonth();
    const last = new Date(Date.UTC(year, month + 1, 0));
    const lead = wdIdx(base);
    const cells: ({ date: string; day: number } | null)[] = Array.from({ length: lead }, () => null);
    for (let d = 1; d <= last.getUTCDate(); d++) cells.push({ date: iso(new Date(Date.UTC(year, month, d))), day: d });
    return { year, month, cells };
  }), [startYear, startMonth, count]);

  return (
    <div className="months-strip" style={{ '--month-count': count } as React.CSSProperties}>
      {months.map(({ year, month, cells }) => (
        <section className="strip-month" key={`${year}-${month}`} aria-label={`${year} 年 ${month + 1} 月`}>
          <h3>
            <span className="strip-month-num">{String(month + 1).padStart(2, '0')}</span>
            {MONTH_NAMES[month]}
            <span className="strip-month-year">{year}</span>
          </h3>
          <div className="strip-weekdays" aria-hidden>{WD.map((w) => <span key={w}>{w}</span>)}</div>
          <div className="strip-cells">
            {cells.map((cell, i) => {
              if (!cell) return <span className="strip-cell is-empty" key={`e${i}`} />;
              const holidayOf = codes.filter((code) => isHol(index, code, cell.date));
              const leaveFor = leaveDates?.get(cell.date) ?? [];
              const personal = personalByDate?.get(cell.date) ?? [];
              const school = schoolByDate?.get(cell.date) ?? [];
              const trip = tripRanges?.find((r) => cell.date >= r.from && cell.date <= r.to);
              const inHighlight = !!highlight && cell.date >= highlight.from && cell.date <= highlight.to;

              const classes = ['strip-cell'];
              if (wdIdx(mkd(cell.date)) >= 5) classes.push('is-weekend');
              if (holidayOf.length) classes.push('is-holiday');
              if (leaveFor.length) classes.push('is-leave');
              if (inHighlight) classes.push('is-highlight');
              if (trip) classes.push('is-trip');
              if (personal.length) classes.push('has-personal');
              if (school.length) classes.push('is-school');

              const title = [
                ...holidayOf.map((c) => {
                  const country = countries.find((x) => x.code === c);
                  return `${country?.flag ?? ''}${country?.name ?? c} ${index.byCountry[c][cell.date][1]}`;
                }),
                ...(leaveFor.length ? [`要請假：${leaveFor.join('、')}`] : []),
                ...school,
                ...(trip ? [`行程：${trip.title}`] : []),
                ...personal,
              ].join(' · ');

              return (
                <button
                  type="button"
                  className={classes.join(' ')}
                  key={cell.date}
                  title={title || undefined}
                  onClick={onSelectDay ? () => onSelectDay(cell.date) : undefined}
                  disabled={!onSelectDay}
                >
                  {cell.day}
                  {holidayOf.length > 0 && (
                    <span className="strip-dots" aria-hidden>
                      {holidayOf.slice(0, 3).map((c) => (
                        <i key={c} style={{ background: `var(--hol-${c.toLowerCase()}, var(--accent))` }} />
                      ))}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </section>
      ))}
    </div>
  );
}
