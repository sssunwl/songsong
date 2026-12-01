// 出發倒數 / 旅程進行中 Day N（SPEC §7.7；舊站 TripCountdown，改版時掉了）

/** 使用者所在地的今天，不是 UTC 的今天——香港早上八點前 UTC 還是昨天 */
export function localIsoDate(now = new Date()) {
  const local = new Date(now.getTime() - now.getTimezoneOffset() * 60_000);
  return local.toISOString().slice(0, 10);
}

export function daysBetween(from: string, to: string) {
  return Math.round((Date.parse(`${to}T00:00:00Z`) - Date.parse(`${from}T00:00:00Z`)) / 86_400_000);
}

export function tripCountdown(meta: { startDate: string; endDate: string }, today = localIsoDate()) {
  if (today < meta.startDate) {
    const days = daysBetween(today, meta.startDate);
    return { kind: 'before' as const, days, text: days === 1 ? '明天出發' : `還有 ${days} 天出發` };
  }
  if (today <= meta.endDate) {
    const day = daysBetween(meta.startDate, today) + 1;
    return { kind: 'during' as const, days: day, text: `旅程進行中 · Day ${day}` };
  }
  return { kind: 'after' as const, days: daysBetween(meta.endDate, today), text: '旅程圓滿結束' };
}
