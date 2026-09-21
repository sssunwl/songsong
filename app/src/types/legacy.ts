import type { Trip } from './trip';

export type LegacyRecord = Record<string, unknown>;

export type TripDocument = Omit<Trip, 'meta'> & {
  meta: Trip['meta'] & {
    flights?: LegacyRecord[];
    accommodation?: LegacyRecord;
  };
};

export interface TripSummary {
  id: string;
  meta: TripDocument['meta'];
  /** 家庭頁的行程卡要顯示「誰去了」，所以摘要也帶成員 */
  members?: TripDocument['members'];
}
