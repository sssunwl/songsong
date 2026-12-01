import { readFile } from 'node:fs/promises';
import { describe, expect, it } from 'vitest';
import { buildIndex, eachDay, mkd, wdIdx, type HolidayDb } from '../src/lib/holidays';
import { buildSchoolLayer, isSchoolDay, schoolNeeds, type SchoolDb } from '../src/lib/schools';

const schoolDb = JSON.parse(
  await readFile(new URL('../public/school-calendars.json', import.meta.url), 'utf8'),
) as SchoolDb;
const holidayDb = JSON.parse(
  await readFile(new URL('../../holidays.json', import.meta.url), 'utf8'),
) as HolidayDb;
const index = buildIndex(holidayDb);

const school = schoolDb.schools.find((s) => s.id === 'hkrc-hospital-school')!;
const members = { sunlau: [{ id: 'justin', name: 'Justin', avatar: '🐵' }, { id: 'han', name: 'Han', avatar: '👶' }] };
const layer = buildSchoolLayer(schoolDb, members);

// 校曆是人工看截圖轉錄的，最容易出錯的是日期抄錯。
// 公眾假期有獨立的資料來源（holidays.json），拿來交叉核對。
describe('紅十字醫院學校 2026-27 校曆資料', () => {
  it('每段 from ≤ to，且都落在學年範圍內', () => {
    for (const year of school.years) {
      for (const c of year.closures) {
        expect(c.from <= c.to, `${c.label} ${c.from}~${c.to}`).toBe(true);
        expect(c.from >= year.from && c.to <= year.to, `${c.label} 超出學年`).toBe(true);
      }
    }
  });

  it('標成 public 的日子，香港那天真的是公眾假期', () => {
    for (const year of school.years) {
      for (const c of year.closures.filter((x) => x.kind === 'public')) {
        for (const date of eachDay(c.from, c.to)) {
          expect(index.byCountry.HK[date], `${date} ${c.label}`).toBeTruthy();
        }
      }
    }
  });

  it('學年內落在平日的香港公眾假期，校曆一定也是放假（防漏抄）', () => {
    const year = school.years[0];
    for (const date of eachDay(year.from, year.to)) {
      if (!index.byCountry.HK[date] || wdIdx(mkd(date)) >= 5) continue;
      expect(isSchoolDay(school, date), `${date} ${index.byCountry.HK[date][1]}`).toBe(false);
    }
  });
});

describe('schoolNeeds', () => {
  it('聖誕新年整段放假：Justin 不用上課', () => {
    const [need] = schoolNeeds(layer, '2026-12-19', '2027-01-03');
    expect(need.person.name).toBe('Justin');
    expect(need.covered).toBe(true);
    expect(need.schoolDays).toEqual([]);
  });

  it('學期中的窗口列出要上課的平日', () => {
    const [need] = schoolNeeds(layer, '2026-11-06', '2026-11-10');
    expect(need.schoolDays).toEqual(['2026-11-06', '2026-11-09', '2026-11-10']);
  });

  it('發展日當天學校放假', () => {
    expect(isSchoolDay(school, '2026-10-02')).toBe(false);
    expect(isSchoolDay(school, '2026-10-05')).toBe(true);
  });

  it('超出校曆範圍就當不知道，不下判斷', () => {
    const [need] = schoolNeeds(layer, '2027-08-28', '2027-09-03');
    expect(need.covered).toBe(false);
    expect(need.schoolDays).toEqual([]);
    expect(isSchoolDay(school, '2026-08-20')).toBeNull();
  });
});

describe('buildSchoolLayer', () => {
  it('家庭裡找不到對應成員的學校不顯示', () => {
    expect(buildSchoolLayer(schoolDb, { mok: [{ id: 'sun', name: 'Sun', avatar: '🦁' }] }).schools).toHaveLength(0);
  });

  it('月曆提示帶學校、假期名與人', () => {
    expect(layer.byDate.get('2027-02-10')?.[0]).toBe('🏫 紅十字醫院學校・農曆新年假期（Justin 老師）');
    expect(layer.byDate.has('2027-02-15')).toBe(false);
  });
});
