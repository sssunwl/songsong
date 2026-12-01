import { AlertTriangle, Check, GraduationCap } from 'lucide-react';
import { useState } from 'react';
import { crowdOf, fmtFull, fmtIn, type HolidayCountry, type HolidayIndex } from '../../lib/holidays';
import { festivalLabel, leaveBadge, leaveTiles, monthLabel } from '../../lib/leaveTiles';
import { ROLE_LABEL, schoolNeeds, type SchoolLayer } from '../../lib/schools';
import { conflictSummary, type AnnotatedWindow } from '../../lib/windowConflicts';

// 格子裡空間只夠一個字，標「哪一地要請假」用
const SHORT: Record<string, string> = {
  HK: '港', TW: '台', MO: '澳', CN: '陸', JP: '日', KR: '韓', TH: '泰', SG: '星', VN: '越',
};

/**
 * 一個窗口一排小日曆（SS 2026-09-12 指定參考 UGO 請假攻略圖）：放假紅、請假橘、
 * 右邊「請 X 放 Y」。小日曆下面保留原本 calendar.html 的資訊密度——
 * 完整日期、逐地請哪幾天、誰不在、學校、目的地人潮。只看格子還是得自己算，等於沒幫上忙。
 */
export function LeaveWindows({ windows, homeCodes, destCodes, index, countries, onHover, previewCount = 6, schoolLayer }: {
  windows: AnnotatedWindow[];
  homeCodes: string[];
  destCodes: string[];
  index: HolidayIndex;
  countries: HolidayCountry[];
  onHover?: (window: AnnotatedWindow | null) => void;
  previewCount?: number;
  /** 有傳才顯示學校那一行與格子上的學校線 */
  schoolLayer?: SchoolLayer | null;
}) {
  const [expanded, setExpanded] = useState(false);
  const nameOf = (code: string) => countries.find((c) => c.code === code);

  if (!windows.length) {
    return <p className="empty-row">這個範圍找不到共同窗口。試試拉長期間，或少勾一個家人所在地。</p>;
  }

  const shown = expanded ? windows : windows.slice(0, previewCount);
  const multi = homeCodes.length > 1;

  return (
    <>
      <ul className="leave-list">
        {shown.map((window) => {
          const conflict = conflictSummary(window);
          const free = window.worst === 0;
          const baseYear = Number(window.from.slice(0, 4));
          const crowd = crowdOf(index, window, destCodes);
          const tiles = leaveTiles(index, window, homeCodes);
          const festival = festivalLabel(tiles);
          const needs = schoolLayer ? schoolNeeds(schoolLayer, window.from, window.to).filter((n) => n.covered) : [];

          return (
            <li
              className={`leave-card${free ? ' is-free' : ''}${conflict ? ' has-conflict' : ''}`}
              key={`${window.from}-${window.to}`}
              onMouseEnter={() => onHover?.(window)}
              onMouseLeave={() => onHover?.(null)}
              onFocus={() => onHover?.(window)}
              onBlur={() => onHover?.(null)}
              tabIndex={0}
            >
              <div className="leave-label">
                <span className="leave-year trip-code">{baseYear}</span>
                <b>{monthLabel(window)}</b>
                {festival && <span className="leave-festival">{festival}</span>}
              </div>

              <div className="leave-main">
                <div className="leave-tiles" aria-label={`${fmtFull(window.from)} 到 ${fmtFull(window.to)}，${leaveBadge(window)}`}>
                  {tiles.map((tile) => {
                    const school = schoolLayer?.byDate.get(tile.date);
                    const partial = multi && tile.state === 'leave' && tile.leaveCodes.length < homeCodes.length;
                    const title = [
                      `${tile.date.slice(5).replace('-', '/')}（${tile.weekday}）`,
                      ...tile.holidayNames,
                      ...(tile.leaveCodes.length ? [`要請假：${tile.leaveCodes.map((c) => nameOf(c)?.name ?? c).join('、')}`] : []),
                      ...(school ?? []),
                    ].join(' · ');
                    return (
                      <span className={`leave-tile is-${tile.state}${school ? ' is-school' : ''}`} key={tile.date} title={title}>
                        <span className="leave-tile-wd">{tile.weekday}</span>
                        <span className="leave-tile-day">{tile.day}</span>
                        {partial && <span className="leave-tile-who">{tile.leaveCodes.map((c) => SHORT[c] ?? c).join('')}請</span>}
                      </span>
                    );
                  })}
                  <span className={`leave-badge${free ? ' is-free' : ''}`}>{leaveBadge(window)}</span>
                </div>

                <p className="leave-range trip-code">{fmtFull(window.from)} → {fmtFull(window.to)}</p>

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

                {needs.map((need) => (
                  <div className={`window-note ${need.schoolDays.length ? 'is-school' : 'is-ok'}`} key={`${need.person.familyId}-${need.person.memberId}`}>
                    <GraduationCap size={13} aria-hidden />
                    {need.schoolDays.length
                      ? <>{need.person.name}（{ROLE_LABEL[need.person.role]}）學校要上課 {need.schoolDays.length} 天（{need.schoolDays.map((d) => fmtIn(d, baseYear)).join('、')}）</>
                      : <>{need.person.name}（{ROLE_LABEL[need.person.role]}）整段學校放假</>}
                  </div>
                ))}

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
              </div>
            </li>
          );
        })}
      </ul>
      <p className="calendar-legend leave-legend">
        <span className="legend-swatch is-off" aria-hidden /> 放假
        <span className="legend-swatch is-need" aria-hidden /> 要請假
        {multi && <span className="legend-text">格子寫「台請」＝只有台灣那邊要請</span>}
        {schoolLayer && schoolLayer.schools.length > 0 && <><span className="legend-swatch is-school" aria-hidden /> 學校放假</>}
      </p>
      {windows.length > previewCount && (
        <button className="ghost-button window-more" type="button" onClick={() => setExpanded((v) => !v)}>
          {expanded ? `收合，只看前 ${previewCount} 個` : `展開全部 ${windows.length} 個窗口`}
        </button>
      )}
    </>
  );
}
