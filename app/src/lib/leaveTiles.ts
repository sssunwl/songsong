// 請假攻略的「小日曆」排法（2026-09-12 SS 指定參考 UGO「打工仔請假攻略」圖）：
// 一個窗口一排，每天一格小日曆，放假紅、請假橘，旁邊標「請 X 放 Y」。
//
// 顏色直接讀 findWindows 自己算出來的 leave[code].dates，
// 不另外重算 isOff —— 格子顏色跟「請 N 天」一定對得上。

import { WD, addDays, iso, mkd, wdIdx, type HolidayIndex, type LeaveWindow } from './holidays';

export interface LeaveTile {
  date: string;
  day: number;
  weekday: string;
  /** 所有家人都放假 = off；任一地要請假 = leave */
  state: 'off' | 'leave';
  /** 這天要請假的地區代碼 */
  leaveCodes: string[];
  holidayNames: string[];
}

export function leaveTiles(index: HolidayIndex, window: LeaveWindow, codes: string[]): LeaveTile[] {
  const tiles: LeaveTile[] = [];
  for (let d = mkd(window.from); d <= mkd(window.to); d = addDays(d, 1)) {
    const date = iso(d);
    const leaveCodes = codes.filter((code) => window.leave[code]?.dates.includes(date));
    const holidayNames = [...new Set(
      codes.map((code) => index.byCountry[code]?.[date]?.[1]).filter((name): name is string => Boolean(name)),
    )];
    tiles.push({
      date,
      day: d.getUTCDate(),
      weekday: WD[wdIdx(d)],
      state: leaveCodes.length ? 'leave' : 'off',
      leaveCodes,
      holidayNames,
    });
  }
  return tiles;
}

// 港台假期名稱五花八門（「農曆年初二」「春節」「復活節星期一翌日」），
// 窗口標籤只要讓人一眼認出是哪個連假。
const FESTIVALS: [RegExp, string][] = [
  [/農曆|春節|除夕|小年夜/, '農曆新年'],
  [/耶穌受難|復活節/, '復活節'],
  [/聖誕/, '聖誕'],
  [/元旦|開國紀念/, '元旦'],
  [/清明|兒童節|民族掃墓/, '清明'],
  [/端午/, '端午'],
  [/中秋/, '中秋'],
  [/重陽/, '重陽'],
  [/佛誕/, '佛誕'],
  [/勞動/, '勞動節'],
  [/國慶/, '國慶'],
  [/成立紀念/, '七一回歸'],
  [/和平紀念/, '二二八'],
];

/**
 * 取出現最多次的兩個連假名。只取前兩個先來的會變成「聖誕／行憲紀念日」，
 * 把港台都放的「元旦」擠掉；按出現次數排才會是「聖誕／元旦」。
 */
export function festivalLabel(tiles: LeaveTile[]) {
  const counts = new Map<string, number>();
  for (const tile of tiles) {
    for (const raw of tile.holidayNames) {
      const hit = FESTIVALS.find(([pattern]) => pattern.test(raw));
      const name = hit ? hit[1] : raw.replace(/翌日|補假|（.*?）|\(.*?\)/g, '');
      if (name) counts.set(name, (counts.get(name) ?? 0) + 1);
    }
  }
  // Map 保留插入順序，sort 是穩定排序：同次數時先出現的在前
  return [...counts].sort((a, b) => b[1] - a[1]).slice(0, 2).map(([name]) => name).join('／');
}

export function monthLabel(window: Pick<LeaveWindow, 'from' | 'to'>) {
  const from = mkd(window.from).getUTCMonth() + 1;
  const to = mkd(window.to).getUTCMonth() + 1;
  return from === to ? `${from}月` : `${from}月/${to}月`;
}

/** worst = 請假最多的那一地要請幾天；0 就是完全不用請 */
export function leaveBadge(window: Pick<LeaveWindow, 'worst' | 'len'>) {
  return window.worst === 0 ? `免請假 放${window.len}` : `請${window.worst}放${window.len}`;
}
