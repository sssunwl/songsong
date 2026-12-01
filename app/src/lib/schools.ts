// 學校假期（SPEC 附錄 F）
//
// 家裡有老師、有學生，他們請不了假，只能在學校放假時出門。
// 公眾假期算不出這件事：聖誕新年、農曆新年、復活節、暑假這些「學校長假」
// 比公眾假期長得多，而且每間學校自己訂。
//
// 資料是 public/school-calendars.json，由校曆截圖人工轉錄。
// 只有校曆涵蓋的日子才下判斷；範圍外一律當「不知道」，不要猜。

import { addDays, eachDay, iso, mkd, wdIdx } from './holidays';
import type { TripMember } from '../types/trip';

export type SchoolClosureKind = 'break' | 'public' | 'school';
export type SchoolRole = 'teacher' | 'student';

export interface SchoolClosure {
  from: string;
  to: string;
  label: string;
  /** break = 學校長假；public = 公眾假期；school = 學校自訂（發展日、自決假期） */
  kind: SchoolClosureKind;
}

export interface SchoolYear {
  label: string;
  from: string;
  to: string;
  source: string;
  closures: SchoolClosure[];
  markers?: { date: string; label: string; for?: SchoolRole }[];
}

export interface School {
  id: string;
  name: string;
  shortName: string;
  region: string;
  years: SchoolYear[];
  /** familyId → 這間學校跟該家庭哪些成員有關 */
  links: Record<string, { memberId: string; role: SchoolRole }[]>;
}

export interface SchoolDb {
  _meta?: Record<string, unknown>;
  schools: School[];
}

export interface SchoolPerson {
  familyId: string;
  memberId: string;
  name: string;
  role: SchoolRole;
}

export interface SchoolLayer {
  schools: { school: School; people: SchoolPerson[] }[];
  /** 日期 → 當天學校放假的說明，給月曆 tooltip 用 */
  byDate: Map<string, string[]>;
}

export interface SchoolNeed {
  person: SchoolPerson;
  schoolShortName: string;
  /** 整段都在校曆涵蓋範圍內，才算得出要不要上課 */
  covered: boolean;
  /** 這段期間仍要上課的日子（covered=false 時為空） */
  schoolDays: string[];
}

export const ROLE_LABEL: Record<SchoolRole, string> = { teacher: '老師', student: '學生' };

let cached: Promise<SchoolDb> | null = null;

export function loadSchools(): Promise<SchoolDb> {
  if (!cached) {
    const request = fetch(`${import.meta.env.BASE_URL}school-calendars.json`).then((response) => {
      if (!response.ok) throw new Error(`學校假期資料載入失敗（${response.status}）`);
      return response.json() as Promise<SchoolDb>;
    });
    // 失敗時清掉快取，下次進頁面可以重試
    request.catch(() => { cached = null; });
    cached = request;
  }
  return cached;
}

/** 只留下跟這些家庭有關、而且找得到人的學校 */
export function buildSchoolLayer(db: SchoolDb, membersByFamily: Record<string, TripMember[]>): SchoolLayer {
  const schools: SchoolLayer['schools'] = [];
  const byDate = new Map<string, string[]>();

  for (const school of db.schools) {
    const people: SchoolPerson[] = [];
    for (const [familyId, members] of Object.entries(membersByFamily)) {
      for (const link of school.links[familyId] ?? []) {
        const member = members.find((m) => m.id === link.memberId);
        if (!member) continue;
        people.push({ familyId, memberId: member.id, name: member.name, role: link.role });
      }
    }
    if (!people.length) continue;
    schools.push({ school, people });

    const who = people.map((p) => `${p.name} ${ROLE_LABEL[p.role]}`).join('、');
    for (const year of school.years) {
      for (const closure of year.closures) {
        for (const date of eachDay(closure.from, closure.to)) {
          byDate.set(date, [...(byDate.get(date) ?? []), `🏫 ${school.shortName}・${closure.label}（${who}）`]);
        }
      }
    }
  }
  return { schools, byDate };
}

function yearOf(school: School, date: string) {
  return school.years.find((year) => date >= year.from && date <= year.to);
}

/**
 * 這天要不要上課。null = 校曆沒涵蓋，不知道。
 * 週六日一律當不用上課（香港學校五天制；校曆表也只替週日上灰底）。
 */
export function isSchoolDay(school: School, date: string): boolean | null {
  const year = yearOf(school, date);
  if (!year) return null;
  if (wdIdx(mkd(date)) >= 5) return false;
  return !year.closures.some((c) => date >= c.from && date <= c.to);
}

/** 一段期間裡，每位老師／學生還要上課幾天 */
export function schoolNeeds(layer: SchoolLayer, from: string, to: string): SchoolNeed[] {
  const out: SchoolNeed[] = [];
  for (const { school, people } of layer.schools) {
    let covered = true;
    const schoolDays: string[] = [];
    for (let d = mkd(from); d <= mkd(to); d = addDays(d, 1)) {
      const answer = isSchoolDay(school, iso(d));
      if (answer === null) { covered = false; break; }
      if (answer) schoolDays.push(iso(d));
    }
    for (const person of people) {
      out.push({ person, schoolShortName: school.shortName, covered, schoolDays: covered ? schoolDays : [] });
    }
  }
  return out;
}
