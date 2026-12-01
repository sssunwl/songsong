import { describe, expect, it } from 'vitest';
import { annotateWindows, conflictSummary } from '../src/lib/windowConflicts';
import type { LeaveWindow } from '../src/lib/holidays';
import type { AvailabilityEntry, PersonalEvent, TripMember } from '../src/types/trip';

const members: TripMember[] = [
  { id: 'lam', name: 'Lam', avatar: '🦁' },
  { id: 'yi', name: 'Yi', avatar: '🐼' },
];

const win = (from: string, to: string, score: number): LeaveWindow =>
  ({ from, to, len: 5, worst: 2, leave: {}, score });

const entry = (over: Partial<AvailabilityEntry>): AvailabilityEntry => ({
  id: 'a', memberIds: ['lam'], from: '2027-02-05', to: '2027-02-08',
  kind: 'trip', label: '沖繩', createdBy: 'x', createdAt: 0, ...over,
});

describe('annotateWindows', () => {
  it('重疊的 trip 檔期算成衝突，並帶出成員名字', () => {
    const [w] = annotateWindows([win('2027-02-04', '2027-02-14', 5)], [entry({})], members);
    expect(w.conflicts).toHaveLength(1);
    expect(w.conflicts[0].memberName).toBe('Lam');
  });

  it('沒重疊的檔期不算衝突', () => {
    const [w] = annotateWindows([win('2027-06-01', '2027-06-05', 3)], [entry({})], members);
    expect(w.conflicts).toHaveLength(0);
  });

  it('kind 為 free 不算衝突', () => {
    const [w] = annotateWindows([win('2027-02-04', '2027-02-14', 5)], [entry({ kind: 'free' })], members);
    expect(w.conflicts).toHaveLength(0);
  });

  it('同一人多筆重疊檔期只算一次', () => {
    const [w] = annotateWindows(
      [win('2027-02-04', '2027-02-14', 5)],
      [entry({ id: 'a' }), entry({ id: 'b', label: '另一筆' })],
      members,
    );
    expect(w.conflicts).toHaveLength(1);
  });

  it('人不齊的窗口排在後面，即使分數較高', () => {
    const sorted = annotateWindows(
      [win('2027-02-04', '2027-02-14', 9), win('2027-06-01', '2027-06-05', 3)],
      [entry({})],
      members,
    );
    expect(sorted[0].from).toBe('2027-06-01'); // 分數低但人齊
    expect(sorted[1].from).toBe('2027-02-04');
  });

  it('人數相同時依日期先後（calendar.html 原版的最終排列），不是依分數', () => {
    const sorted = annotateWindows([win('2027-09-01', '2027-09-05', 7), win('2027-06-01', '2027-06-05', 3)], [], members);
    expect(sorted.map((w) => w.from)).toEqual(['2027-06-01', '2027-09-01']);
  });

  it('個人行程的 work / block 會擋，personal / travel 不擋', () => {
    const ev = (kind: PersonalEvent['kind']): PersonalEvent => ({
      id: 'e', title: 't', from: '2027-02-06', to: '2027-02-06',
      allDay: true, kind, createdAt: 0, updatedAt: 0,
    });
    const blocked = annotateWindows([win('2027-02-04', '2027-02-14', 5)], [], members, [ev('work')]);
    expect(blocked[0].selfBlockedDays).toBe(1);
    const free = annotateWindows([win('2027-02-04', '2027-02-14', 5)], [], members, [ev('personal')]);
    expect(free[0].selfBlockedDays).toBe(0);
  });
});

describe('conflictSummary', () => {
  it('人齊時回空字串', () => {
    const [w] = annotateWindows([win('2027-06-01', '2027-06-05', 3)], [], members);
    expect(conflictSummary(w)).toBe('');
  });
  it('列出不在的人', () => {
    const [w] = annotateWindows([win('2027-02-04', '2027-02-14', 5)], [entry({})], members);
    expect(conflictSummary(w)).toContain('1 人不在（Lam）');
  });
});
