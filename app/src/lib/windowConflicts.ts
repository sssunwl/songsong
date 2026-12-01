// 請假攻略窗口 × 家人檔期／個人行程的交叉比對（SPEC §7.8、附錄 E）
//
// 「日子好但人不齊」是這個功能存在的理由：算得出港台都放假的窗口只是入場券，
// 領隊真正要知道的是那段時間誰不在。

import { overlaps } from './holidays';
import { PERSONAL_EVENT_BLOCKING, type AvailabilityEntry, type PersonalEvent, type TripMember } from '../types/trip';
import type { LeaveWindow } from './holidays';

export interface WindowConflict {
  memberId: string;
  memberName: string;
  label: string;
  kind: AvailabilityEntry['kind'];
}

export interface AnnotatedWindow extends LeaveWindow {
  conflicts: WindowConflict[];
  /** 個人行程擋住的天數（work / block 才算） */
  selfBlockedDays: number;
}

/** kind 為 free 的檔期不算衝突，那是「特別得閒」的反向標記 */
const BLOCKING_KINDS: AvailabilityEntry['kind'][] = ['trip', 'busy'];

export function annotateWindows(
  windows: LeaveWindow[],
  availability: AvailabilityEntry[],
  members: TripMember[],
  personalEvents: PersonalEvent[] = [],
): AnnotatedWindow[] {
  const nameOf = new Map(members.map((m) => [m.id, m.name]));

  const annotated = windows.map<AnnotatedWindow>((window) => {
    const seen = new Set<string>();
    const conflicts: WindowConflict[] = [];

    for (const entry of availability) {
      if (!BLOCKING_KINDS.includes(entry.kind)) continue;
      if (!overlaps(window.from, window.to, entry.from, entry.to)) continue;
      for (const memberId of entry.memberIds) {
        if (seen.has(memberId)) continue;
        seen.add(memberId);
        conflicts.push({
          memberId,
          memberName: nameOf.get(memberId) ?? memberId,
          label: entry.label,
          kind: entry.kind,
        });
      }
    }

    const selfBlockedDays = personalEvents
      .filter((event) => PERSONAL_EVENT_BLOCKING.includes(event.kind))
      .filter((event) => overlaps(window.from, window.to, event.from, event.to))
      .length;

    return { ...window, conflicts, selfBlockedDays };
  });

  // 人不齊的窗口往後排。日子再好、人不齊就沒用。
  // 同樣人數時依日期先後：calendar.html 原版 renderWins 最後就是按 from 排列，
  // score 只負責「挑哪些窗口」，不負責排列。P4 移植時誤改成按 score 排，
  // 小日曆一排排往下看時日期會跳來跳去（2026-09-12 修正）。
  return annotated.sort((a, b) => {
    const aBlocked = a.conflicts.length + a.selfBlockedDays;
    const bBlocked = b.conflicts.length + b.selfBlockedDays;
    if (aBlocked !== bBlocked) return aBlocked - bBlocked;
    return a.from.localeCompare(b.from) || a.len - b.len;
  });
}

export function conflictSummary(window: AnnotatedWindow) {
  if (!window.conflicts.length && !window.selfBlockedDays) return '';
  const parts: string[] = [];
  if (window.conflicts.length) {
    parts.push(`這段有 ${window.conflicts.length} 人不在（${window.conflicts.map((c) => c.memberName).join('、')}）`);
  }
  if (window.selfBlockedDays) parts.push(`你自己有 ${window.selfBlockedDays} 筆行程卡住`);
  return parts.join('，');
}
