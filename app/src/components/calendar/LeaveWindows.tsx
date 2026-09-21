import { AlertTriangle, Check } from 'lucide-react';
import { useState } from 'react';
import { crowdOf, fmtFull, fmtIn, type HolidayCountry, type HolidayIndex } from '../../lib/holidays';
import { conflictSummary, type AnnotatedWindow } from '../../lib/windowConflicts';

/**
 * 顯示方式沿用原本 calendar.html：完整日期帶年份與星期、逐國列出要請哪幾天、
 * 再加一行目的地人潮。只列「幾天／請幾天」的話，領隊還是得自己翻月曆算，
 * 等於沒幫上忙。
 */
export function LeaveWindows({ windows, homeCodes, destCodes, index, countries, onHover, previewCount = 6 }: {
  windows: AnnotatedWindow[];
  homeCodes: string[];
  destCodes: string[];
  index: HolidayIndex;
  countries: HolidayCountry[];
  onHover?: (window: AnnotatedWindow | null) => void;
  previewCount?: number;
}) {
  const [expanded, setExpanded] = useState(false);
  const nameOf = (code: string) => countries.find((c) => c.code === code);

  if (!windows.length) {
    return <p className="empty-row">這個範圍找不到共同窗口。試試拉長期間，或少勾一個家人所在地。</p>;
  }

  const shown = expanded ? windows : windows.slice(0, previewCount);

  return (
    <>
      <ul className="window-list">
        {shown.map((window) => {
          const conflict = conflictSummary(window);
          const free = window.worst === 0;
          const baseYear = Number(window.from.slice(0, 4));
          const crowd = crowdOf(index, window, destCodes);
          return (
            <li
              className={`window-card${free ? ' is-free' : ''}${conflict ? ' has-conflict' : ''}`}
              key={`${window.from}-${window.to}`}
              onMouseEnter={() => onHover?.(window)}
              onMouseLeave={() => onHover?.(null)}
              onFocus={() => onHover?.(window)}
              onBlur={() => onHover?.(null)}
              tabIndex={0}
            >
              <div className="window-top">
                <span className="window-range">{fmtFull(window.from)} → {fmtFull(window.to)}</span>
                <span className={`window-len${free ? ' is-free' : ''}`}>
                  {window.len} 天{free && ' · 0 請假'}
                </span>
              </div>

              <div className="window-leave">
                {homeCodes.map((code) => {
                  const leave = window.leave[code];
                  if (!leave) return null;
                  const country = nameOf(code);
                  return (
                    <span className="window-leave-item" key={code}>
                      <b>{country?.flag}{country?.name}</b> 請 {leave.n} 天
                      {leave.n > 0 && (
                        <span className="window-leave-dates">
                          （{leave.dates.map((d) => fmtIn(d, baseYear)).join('、')}）
                        </span>
                      )}
                    </span>
                  );
                })}
              </div>

              {conflict && (
                <div className="window-note is-warn">
                  <AlertTriangle size={13} aria-hidden /> {conflict}
                </div>
              )}

              {destCodes.length > 0 && (
                crowd.length ? (
                  <div className="window-note is-crowd">
                    <AlertTriangle size={13} aria-hidden />
                    期間放假的目的地：{crowd.map((c) => `${nameOf(c.code)?.flag}${nameOf(c.code)?.name} ${c.days} 天`).join('、')}
                  </div>
                ) : (
                  <div className="window-note is-ok">
                    <Check size={13} aria-hidden /> 勾選的目的地都沒有連假，人潮相對緩和
                  </div>
                )
              )}
            </li>
          );
        })}
      </ul>
      {windows.length > previewCount && (
        <button className="ghost-button window-more" type="button" onClick={() => setExpanded((v) => !v)}>
          {expanded ? `收合，只看前 ${previewCount} 個` : `展開全部 ${windows.length} 個窗口`}
        </button>
      )}
    </>
  );
}
