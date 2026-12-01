export type BlockType =
  | 'transport' | 'food' | 'sight' | 'shopping' | 'hotel'
  | 'rest' | 'free' | 'meetup' | 'split' | 'todo' | 'note';

export interface Place {
  name: string;
  localName?: string;
  mapUrl?: string;
  lat?: number;
  lng?: number;
  placeId?: string;
}

export interface SplitGroup {
  label: string;
  desc: string;
  memberIds: string[];
}

export interface Block {
  id: string;
  type: BlockType;
  dayId: string;
  order: number;
  time: string;
  durationMin: number;
  title: string;
  desc?: string;
  place?: Place;
  assignees?: string[];
  warn?: string;
  images?: string[];
  groups?: SplitGroup[];
  affiliate?: { url: string; platform: string } | null;
  from?: string;
  to?: string;
  mode?: '步行' | '地鐵' | '的士' | '巴士' | '火車' | '航班' | '船';
  fare?: string;
  mealType?: '早' | '午' | '晚' | '宵夜' | '咖啡';
  budget?: string;
  needReserve?: boolean;
  ticketPrice?: string;
  needBooking?: boolean;
  openHours?: string;
  taxRefund?: boolean;
  checkIn?: string;
  checkOut?: string;
  address?: string;
  localAddress?: string;
  directions?: string;
  meetingPoint?: string;
  contact?: string;
  reminderDate?: string;
  responsibleMemberIds?: string[];
}

export interface Day {
  id: string;
  date: string;
  weekday: string;
  theme: string;
  highlights?: string;
}

export interface TripMember {
  id: string; name: string; avatar: string;
  englishName?: string;
  role?: string;
  defaultRole?: string;
  excludeFromSplit?: boolean;
}

export interface GuideItem {
  id: string;
  category: string;
  name: string;
  emoji?: string;
  order?: number;
  localName?: string;
  tag?: string;
  note?: string;
  desc?: string;
  images: string[];
  showText?: string;
  buyable: boolean;
  price?: { amount: number; currency: string } | null;
  affiliate?: { url: string; platform: string; disclosure: string } | null;
  source: 'manual' | 'csv' | 'guide' | 'legacy';
}

/**
 * 旅途常用語。舊站欄位叫 ko（只有韓文），這裡正規化成 local，
 * 泰文、日文行程才用得同一套結構。
 */
export interface Phrase {
  category: string;   // 基本／餐廳／購物／藥局／交通／緊急
  local: string;      // 當地語言原文，給店員看、給語音唸
  roman?: string;     // 拼音
  zh: string;         // 中文意思
}

export interface Trip {
  meta: {
    title: string; subtitle: string;
    city: string; country: string;
    coords?: { lat: number; lng: number };
    currency: string;
    startDate: string; endDate: string;
    heroImg?: string; photosUrl?: string;
    emergency: { label: string; phone: string }[];
    status: 'draft' | 'upcoming' | 'live' | 'past';
    phrases?: Phrase[];
    phraseLang?: string;   // 語音合成用，如 ko-KR / th-TH
    phraseLabel?: string;  // 顯示用，如「韓文」
    /** 行程主題色。沒設就依目的地自動配（lib/theme.ts，SPEC 附錄 F） */
    theme?: { preset?: string; accent: string; accent2: string };
  };
  members: TripMember[];
  days: Day[];
  blocks: Block[];
  guide: GuideItem[];
  version: number;
  updatedAt: number;
  updatedBy: string;
}

export interface AvailabilityEntry {
  id: string;
  memberIds: string[];
  from: string;
  to: string;
  kind: 'trip' | 'busy' | 'free';
  label: string;
  note?: string;
  createdBy: string;
  createdAt: number;
}

export interface PersonalEvent {
  id: string;
  title: string;                    // 必填，就叫 title
  from: string;                     // ISO 日期
  to: string;                       // ISO 日期；單日事件等於 from
  allDay: boolean;
  startTime?: string;               // "09:30"，allDay=false 時才看
  endTime?: string;
  kind: PersonalEventKind;
  note?: string;
  createdAt: number;
  updatedAt: number;
}

// block =「這段不要排旅行」。與 work 一樣，在請假攻略交叉比對時視為不可用。
export type PersonalEventKind = 'work' | 'personal' | 'travel' | 'block';
export const PERSONAL_EVENT_BLOCKING: PersonalEventKind[] = ['work', 'block'];

export interface Family {
  id: string; name: string; shortName: string;
  /** accent2 / preset 為 2026-09-12 新增；舊資料只有 accent + bg */
  theme: { accent: string; bg: string; accent2?: string; preset?: string };
  leaders: string[];
  members: TripMember[];
  holidayCountries: string[];
}
