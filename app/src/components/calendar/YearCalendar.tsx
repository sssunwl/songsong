import { useMemo } from 'react';
import { WD, iso, isHol, mkd, wdIdx, type HolidayIndex } from '../../lib/holidays';

export interface YearCalendarProps {
  year: number;
  codes: string[];
  index: HolidayIndex;
  /** 要高亮的區間（滑過請假攻略時同步高亮） */
  highlight?: { from: string; to: string } | null;
  /** 有個人行程的日期 → 標題，只在站長登入後才傳進來 */
  personalByDate?: Map<string, string[]>;
  onSelectDay?: (date: string) => void;
}

const MONTH_NAMES = ['一月', '二月', '三月', '四月', '五月', '六月', '七月', '八月', '九月', '十月', '十一月', '十二月'];

export function YearCalendar({ year, codes, index, highlight, personalByDate, onSelectDay }: YearCalendarProps) {
  const months = useMemo(() => Array.from({ length: 12 }, (_, m) => {
    const first = new Date(Date.UTC(year, m, 1));
    const last = new Date(Date.UTC(year, m + 1, 0));
    const lead = wdIdx(first);
    const cells: ({ date: string; day: number } | null)[] = Array.from({ length: lead }, () => null);
    for (let d = 1; d <= last.getUTCDate(); d++) {
      cells.push({ date: iso(new Date(Date.UTC(year, m, d))), day: d });
    }
    return { month: m, cells };
  }), [year]);

  return (
    <div className="year-grid">
      {months.map(({ month, cells }) => (
        <section className="year-month" key={month} aria-label={`${year} 年 ${month + 1} 月`}>
          <h3>{String(month + 1).padStart(2, '0')} {MONTH_NAMES[month]}</h3>
          <div className="year-weekdays" aria-hidden>
            {WD.map((w) => <span key={w}>{w}</span>)}
          </div>
          <div className="year-cells">
            {cells.map((cell, i) => {
              if (!cell) return <span className="year-cell year-cell-empty" key={`e${i}`} />;
              const holidayNames = codes
                .filter((code) => isHol(index, code, cell.date))
                .map((code) => `${code} ${index.byCountry[code][cell.date][1]}`);
              const personal = personalByDate?.get(cell.date) ?? [];
              const inHighlight = !!highlight && cell.date >= highlight.from && cell.date <= highlight.to;
              const weekend = wdIdx(mkd(cell.date)) >= 5;
              const classes = ['year-cell'];
              if (weekend) classes.push('is-weekend');
              if (holidayNames.length) classes.push('is-holiday');
              if (personal.length) classes.push('has-personal');
              if (inHighlight) classes.push('is-highlight');
              const title = [...holidayNames, ...personal].join(' · ');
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
                </button>
              );
            })}
          </div>
        </section>
      ))}
    </div>
  );
}
