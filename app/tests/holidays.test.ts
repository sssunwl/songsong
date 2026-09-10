import { readFile } from 'node:fs/promises';
import { describe, expect, it } from 'vitest';
import { buildIndex, findWindows, isOff, mkd, type HolidayDb } from '../src/lib/holidays';

const db = JSON.parse(
  await readFile(new URL('../../holidays.json', import.meta.url), 'utf8'),
) as HolidayDb;
const index = buildIndex(db);

// 這份是「標準答案」：直接執行 repo 根目錄 calendar.html 裡的原版 findWindows
// 產生的輸出（2027、HK+TW、預設 budget 5 / topN 14）。
// 這個模組是那段程式的移植，行為必須逐筆一致。任何一筆對不上，
// 就代表移植改動了演算法——那是 bug，不是可接受的差異。
const EXPECTED = [
  {from: "2027-01-01", to: "2027-01-03", len: 3, hk: 0, tw: 0, score: 3},
  {from: "2027-02-04", to: "2027-02-14", len: 11, hk: 5, tw: 2, score: 5.4},
  {from: "2027-02-27", to: "2027-03-01", len: 3, hk: 1, tw: 0, score: 2.2},
  {from: "2027-03-26", to: "2027-03-29", len: 4, hk: 0, tw: 2, score: 2.4},
  {from: "2027-04-03", to: "2027-04-11", len: 9, hk: 4, tw: 3, score: 3.4},
  {from: "2027-04-30", to: "2027-05-02", len: 3, hk: 1, tw: 0, score: 2.2},
  {from: "2027-06-05", to: "2027-06-13", len: 9, hk: 4, tw: 4, score: 2.6},
  {from: "2027-09-11", to: "2027-09-19", len: 9, hk: 4, tw: 4, score: 2.6},
  {from: "2027-09-25", to: "2027-10-03", len: 9, hk: 4, tw: 4, score: 2.6},
  {from: "2027-10-08", to: "2027-10-11", len: 4, hk: 1, tw: 1, score: 2.4},
  {from: "2027-10-23", to: "2027-10-25", len: 3, hk: 1, tw: 0, score: 2.2},
  {from: "2027-12-24", to: "2027-12-27", len: 4, hk: 1, tw: 1, score: 2.4}
];

describe('findWindows 移植後與 calendar.html 原版逐筆一致', () => {
  const windows = findWindows(index, ['HK', 'TW'], '2027-01-01', '2027-12-31');

  it('窗口數量一致', () => {
    expect(windows.length).toBe(EXPECTED.length);
  });

  it('每個窗口的起訖、天數、港台請假天數與分數都一致', () => {
    windows.forEach((w, i) => {
      const e = EXPECTED[i];
      expect({
        from: w.from, to: w.to, len: w.len,
        hk: w.leave.HK.n, tw: w.leave.TW.n,
        score: Number(w.score.toFixed(6)),
      }).toEqual(e);
    });
  });

  it('請假日期確實都是該國不放假的日子', () => {
    for (const w of windows) {
      for (const code of ['HK', 'TW']) {
        expect(w.leave[code].dates.length).toBe(w.leave[code].n);
        for (const date of w.leave[code].dates) {
          expect(isOff(index, code, date, mkd(date))).toBe(false);
        }
      }
    }
  });
});

describe('isOff', () => {
  it('週末算放假', () => {
    expect(isOff(index, 'HK', '2027-01-02', mkd('2027-01-02'))).toBe(true);
  });
  it('公眾假期算放假', () => {
    expect(isOff(index, 'HK', '2027-01-01', mkd('2027-01-01'))).toBe(true);
  });
  it('平日不算放假', () => {
    expect(isOff(index, 'HK', '2027-01-04', mkd('2027-01-04'))).toBe(false);
  });
  it('補班日不算放假（workdays 覆蓋週末）', () => {
    const cn = Object.values(db.years).flatMap((y) => y.CN?.workdays ?? []);
    for (const day of cn.slice(0, 3)) {
      expect(isOff(index, 'CN', day, mkd(day))).toBe(false);
    }
  });
});
