import { readFile } from 'node:fs/promises';
import { describe, expect, it } from 'vitest';
import { buildIndex, findWindows, type HolidayDb } from '../src/lib/holidays';
import { festivalLabel, leaveBadge, leaveTiles, monthLabel } from '../src/lib/leaveTiles';

const db = JSON.parse(await readFile(new URL('../../holidays.json', import.meta.url), 'utf8')) as HolidayDb;
const index = buildIndex(db);
const windows = findWindows(index, ['HK', 'TW'], '2027-01-01', '2027-12-31');

describe('leaveTiles', () => {
  // holidays.test.ts 的標準答案：2027-02-04 → 02-14，11 天，港請 5、台請 2
  const lny = windows.find((w) => w.from === '2027-02-04')!;
  const tiles = leaveTiles(index, lny, ['HK', 'TW']);

  it('一天一格，請假格數與窗口的「請 N 天」一致', () => {
    expect(tiles).toHaveLength(11);
    expect(tiles.filter((t) => t.leaveCodes.includes('HK'))).toHaveLength(5);
    expect(tiles.filter((t) => t.leaveCodes.includes('TW'))).toHaveLength(2);
    expect(tiles.filter((t) => t.state === 'off').every((t) => t.leaveCodes.length === 0)).toBe(true);
  });

  it('標籤', () => {
    expect(leaveBadge(lny)).toBe('請5放11');
    expect(festivalLabel(tiles)).toContain('農曆新年');
    expect(monthLabel(lny)).toBe('2月');
  });

  it('完全不用請假的窗口', () => {
    const newYear = windows.find((w) => w.from === '2027-01-01')!;
    expect(leaveBadge(newYear)).toBe('免請假 放3');
    expect(leaveTiles(index, newYear, ['HK', 'TW']).every((t) => t.state === 'off')).toBe(true);
  });

  it('跨月標兩個月份', () => {
    expect(monthLabel({ from: '2027-03-26', to: '2027-04-05' })).toBe('3月/4月');
  });
});
