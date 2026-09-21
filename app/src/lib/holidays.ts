// 假期資料與請假攻略。
//
// findWindows / isOff / isHol / buildIndex 全部原樣搬自 repo 根目錄 calendar.html，
// 那段演算法已經驗過算得對（SPEC §7.1、HANDOFF-P4 §3 明令照搬不重寫）。
// 這裡只做三件事：從 IIFE 抽成模組、補上型別、把全域可變狀態改成傳參。
// **邏輯一行都沒有改。**

export interface HolidayCountry {
  code: string;
  name: string;
  flag: string;
  role?: string;
  workweek?: number;
}

export type HolidayEntry = [string, string, string?];

export interface HolidayYear {
  status?: string;
  holidays: HolidayEntry[];
  workdays?: string[];
  peaks?: { from: string; to: string; label: string }[];
}

export interface HolidayDb {
  _meta?: Record<string, unknown>;
  countries: HolidayCountry[];
  years: Record<string, Record<string, HolidayYear>>;
}

export interface HolidayIndex {
  byCountry: Record<string, Record<string, HolidayEntry>>;
  workdays: Record<string, Set<string>>;
}

export interface LeaveWindow {
  len: number;
  worst: number;
  from: string;
  to: string;
  leave: Record<string, { n: number; dates: string[] }>;
  score: number;
}

// ── 日期小工具（原樣搬過來，一律用 UTC 避免時區位移）──
export const iso = (d: Date) => d.toISOString().slice(0, 10);
export const mkd = (s: string) => {
  const [y, m, dd] = s.split('-').map(Number);
  return new Date(Date.UTC(y, m - 1, dd));
};
export const addDays = (d: Date, n: number) => new Date(d.getTime() + n * 86400000);
export const wdIdx = (d: Date) => (d.getUTCDay() + 6) % 7; // 0=Mon .. 6=Sun
export const WD = ['一', '二', '三', '四', '五', '六', '日'];

let cached: Promise<HolidayDb> | null = null;

export function loadHolidays(): Promise<HolidayDb> {
  if (!cached) {
    cached = fetch(`${import.meta.env.BASE_URL}holidays.json`).then((response) => {
      if (!response.ok) throw new Error(`假期資料載入失敗（${response.status}）`);
      return response.json() as Promise<HolidayDb>;
    });
  }
  return cached;
}

// ── 索引（跨年建一份，這樣年底跨年的窗口才算得出來）──
export function buildIndex(db: HolidayDb): HolidayIndex {
  const byCountry: HolidayIndex['byCountry'] = {};
  const workdays: HolidayIndex['workdays'] = {};
  for (const c of db.countries) {
    byCountry[c.code] = {};
    workdays[c.code] = new Set();
    for (const y of Object.keys(db.years)) {
      const v = db.years[y][c.code];
      if (!v) continue;
      for (const h of v.holidays) {
        if (h[2] === 'half') continue;
        byCountry[c.code][h[0]] = h;
      }
      (v.workdays || []).forEach((w) => workdays[c.code].add(w));
    }
  }
  return { byCountry, workdays };
}

export const isHol = (index: HolidayIndex, c: string, s: string) => !!index.byCountry[c]?.[s];

export function isOff(index: HolidayIndex, c: string, s: string, d: Date) {
  if (index.workdays[c]?.has(s)) return false;
  if (index.byCountry[c]?.[s]) return true;
  return wdIdx(d) >= 5;
}

// ── 最佳窗口搜尋（原樣） ──
export function findWindows(
  index: HolidayIndex,
  codes: string[],
  from: string,
  to: string,
  budget = 5,
  topN = 14,
): LeaveWindow[] {
  if (!codes.length) return [];
  const days: { d: Date; s: string }[] = [];
  for (let d = mkd(from); d <= mkd(to); d = addDays(d, 1)) days.push({ d, s: iso(d) });
  const off = days.map((x) => codes.map((c) => isOff(index, c, x.s, x.d)));
  const anyOff = off.map((r) => r.some(Boolean)); // 端點：至少一邊放假（另一邊請假來接）
  const anyHol = days.map((x) => codes.some((c) => isHol(index, c, x.s)));
  const out: LeaveWindow[] = [];
  for (let i = 0; i < days.length; i++) {
    if (!anyOff[i]) continue;
    let hol = false;
    for (let j = i; j < Math.min(i + 21, days.length); j++) {
      if (anyHol[j]) hol = true;
      if (!anyOff[j] || !hol) continue;
      const len = j - i + 1;
      if (len < 3) continue;
      const leave: LeaveWindow['leave'] = {};
      let worst = 0;
      let total = 0;
      codes.forEach((c, ci) => {
        let n = 0;
        const dates: string[] = [];
        for (let k = i; k <= j; k++) if (!off[k][ci]) { n++; dates.push(days[k].s); }
        leave[c] = { n, dates };
        worst = Math.max(worst, n);
        total += n;
      });
      if (worst > budget) continue;
      const score = len - 1.6 * (total / codes.length); // 用平均請假天數計分
      if (score < 2.2) continue; // 濾掉「純燒年假」型窗口
      out.push({ len, worst, from: days[i].s, to: days[j].s, leave, score });
    }
  }
  out.sort((a, b) => b.score - a.score || b.len - a.len);
  const kept: LeaveWindow[] = [];
  for (const w of out) {
    if (kept.some((k) => !(w.to < k.from || w.from > k.to))) continue;
    kept.push(w);
    if (kept.length >= topN) break;
  }
  kept.sort((a, b) => (a.from < b.from ? -1 : 1));
  return kept;
}

/** 原版 calendar.html 的完整日期格式：帶年份與星期 */
export const fmtFull = (s: string) => {
  const d = mkd(s);
  return `${d.getUTCFullYear()}/${d.getUTCMonth() + 1}/${d.getUTCDate()}（${WD[wdIdx(d)]}）`;
};

/** 請假日期列表用：同年省略年份，跨年才補上，避免整串太長（原版行為） */
export const fmtIn = (s: string, baseYear: number) => {
  const d = mkd(s);
  const head = d.getUTCFullYear() === baseYear ? '' : `${d.getUTCFullYear()}/`;
  return `${head}${d.getUTCMonth() + 1}/${d.getUTCDate()}（${WD[wdIdx(d)]}）`;
};

/** 目的地在這段期間也放假 = 當地人潮多。原樣搬自 calendar.html 的 crowdOf */
export function crowdOf(index: HolidayIndex, window: { from: string; to: string }, destinations: string[]) {
  const out: { code: string; days: number }[] = [];
  for (const code of destinations) {
    let n = 0;
    for (let d = mkd(window.from); d <= mkd(window.to); d = addDays(d, 1)) {
      if (isHol(index, code, iso(d))) n++;
    }
    if (n) out.push({ code, days: n });
  }
  return out.sort((a, b) => b.days - a.days);
}

/**
 * 三段式搜尋後合併：先找完全不用請假的，再找每人最多請 1 天的，
 * 最後才是願意請假拉長的。原版 calendar.html 的 renderWins 就是這樣做，
 * 因為「0 請假」的短窗口對多數人比「請 5 天的長窗口」更實用，
 * 單靠 score 排序會把它們埋掉。
 */
export function findWindowsTiered(index: HolidayIndex, codes: string[], from: string, to: string) {
  const zero = findWindows(index, codes, from, to, 0, 20);
  const cheap = findWindows(index, codes, from, to, 1, 20);
  const paid = findWindows(index, codes, from, to, 5, 14);
  const seen = new Set<string>();
  const merged: LeaveWindow[] = [];
  for (const w of [...zero, ...cheap, ...paid]) {
    const key = `${w.from}~${w.to}`;
    if (seen.has(key)) continue;
    seen.add(key);
    merged.push(w);
  }
  return merged;
}

export const fmtDay = (s: string) => {
  const d = mkd(s);
  return `${d.getUTCMonth() + 1}/${d.getUTCDate()}（${WD[wdIdx(d)]}）`;
};

export function eachDay(from: string, to: string) {
  const out: string[] = [];
  for (let d = mkd(from); d <= mkd(to); d = addDays(d, 1)) out.push(iso(d));
  return out;
}

export function overlaps(aFrom: string, aTo: string, bFrom: string, bTo: string) {
  return !(aTo < bFrom || aFrom > bTo);
}
