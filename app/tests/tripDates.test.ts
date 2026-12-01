import { describe, expect, it } from 'vitest';
import { tripCountdown } from '../src/lib/tripDates';

const meta = { startDate: '2026-12-10', endDate: '2026-12-14' };

describe('tripCountdown', () => {
  it('出發前顯示剩幾天', () => {
    expect(tripCountdown(meta, '2026-09-12')).toMatchObject({ kind: 'before', days: 89, text: '還有 89 天出發' });
    expect(tripCountdown(meta, '2026-12-09').text).toBe('明天出發');
  });

  it('旅程中顯示 Day N，第一天是 Day 1、最後一天也算在內', () => {
    expect(tripCountdown(meta, '2026-12-10').text).toBe('旅程進行中 · Day 1');
    expect(tripCountdown(meta, '2026-12-14').text).toBe('旅程進行中 · Day 5');
  });

  it('結束後', () => {
    expect(tripCountdown(meta, '2026-12-15').kind).toBe('after');
  });
});
