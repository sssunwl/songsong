import { AlertTriangle } from 'lucide-react';
import { fmtDay } from '../../lib/holidays';
import { conflictSummary, type AnnotatedWindow } from '../../lib/windowConflicts';

export function LeaveWindows({ windows, codes, onHover, emptyHint }: {
  windows: AnnotatedWindow[];
  codes: string[];
  onHover?: (window: AnnotatedWindow | null) => void;
  emptyHint?: string;
}) {
  if (!windows.length) {
    return <p className="empty-row">{emptyHint ?? '這個範圍算不出合適的窗口。試試放寬年份或減少比對的地區。'}</p>;
  }
  return (
    <ul className="window-list">
      {windows.map((window) => {
        const summary = conflictSummary(window);
        return (
          <li
            className={`window-row${summary ? ' has-conflict' : ''}`}
            key={`${window.from}-${window.to}`}
            onMouseEnter={() => onHover?.(window)}
            onMouseLeave={() => onHover?.(null)}
            onFocus={() => onHover?.(window)}
            onBlur={() => onHover?.(null)}
            tabIndex={0}
          >
            <span className="window-range trip-code">{fmtDay(window.from)}–{fmtDay(window.to)}</span>
            <span className="window-main">
              <span className="window-len">{window.len} 天</span>
              {summary && (
                <span className="window-conflict">
                  <AlertTriangle size={13} aria-hidden /> {summary}
                </span>
              )}
            </span>
            <span className="window-cost trip-code">
              {codes.map((code) => (
                <span key={code}>{code} 請 <b>{window.leave[code]?.n ?? 0}</b></span>
              ))}
            </span>
          </li>
        );
      })}
    </ul>
  );
}
