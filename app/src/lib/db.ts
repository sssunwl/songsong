import {
  collection,
  deleteDoc,
  deleteField,
  doc,
  getDoc,
  getDocs,
  onSnapshot,
  runTransaction,
  setDoc,
  updateDoc,
} from 'firebase/firestore';
import type { AvailabilityEntry, Block, Family, PersonalEvent, Trip, TripMember } from '../types/trip';
import type { TripDocument, TripSummary } from '../types/legacy';
import { db } from './firebase';

export type DataSource = 'firestore' | 'local';

export function currentTripMeta(meta: TripDocument['meta']): TripDocument['meta'] {
  if (meta.status === 'draft') return meta;
  const today = new Date().toLocaleDateString('en-CA', { timeZone: 'Asia/Hong_Kong' });
  return { ...meta, status: meta.endDate < today ? 'past' : meta.startDate <= today ? 'live' : 'upcoming' };
}


export interface Loaded<T> {
  data: T;
  source: DataSource;
}

export class VersionConflictError extends Error {
  constructor() {
    super('VERSION_CONFLICT');
    this.name = 'VersionConflictError';
  }
}

async function localData() {
  if (!import.meta.env.DEV) return null;
  const [{ default: busan }, { default: pattaya }] = await Promise.all([
    import('../../migration/out/busan2026.json'),
    import('../../migration/out/pattaya2026.json'),
  ]);
  const trips: Record<string, TripDocument> = {
    busan2026: busan as TripDocument,
    pattaya2026: pattaya as TripDocument,
  };
  const members = Array.from(
    new Map(
      Object.values(trips)
        .flatMap((trip) => trip.members)
        .map((member) => [member.id, member]),
    ).values(),
  ) as TripMember[];
  const families: Record<string, Family> = {
    sunlau: {
      id: 'sunlau', name: '99豬仔團', shortName: 'SLFT',
      theme: { accent: '#0B6E63', bg: '#E8ECEB' },
      leaders: [], members, holidayCountries: ['HK', 'TW'],
    },
    mok: {
      id: 'mok', name: 'Mok Family', shortName: 'MokFT',
      theme: { accent: '#4C6E9B', bg: '#E8ECEB' },
      leaders: [], members: [], holidayCountries: ['HK'],
    },
  };
  return { trips, families };
}

export function friendlyDataError(error: unknown) {
  const code = (error as { code?: string })?.code ?? '';
  if (code.includes('permission-denied')) return '沒有權限讀取資料，請重新登入。';
  if (code.includes('unavailable') || code.includes('network')) return '連不上資料庫，請檢查網路。';
  return '暫時無法載入資料，請稍後重試。';
}

export async function getFamily(familyId: string): Promise<Loaded<Family | null>> {
  try {
    const snapshot = await getDoc(doc(db, 'families', familyId));
    return {
      data: snapshot.exists() ? { id: snapshot.id, ...snapshot.data() } as Family : null,
      source: 'firestore',
    };
  } catch (error) {
    const local = await localData();
    if (!local) throw error;
    return { data: local.families[familyId] ?? null, source: 'local' };
  }
}

export async function getFamilyTrips(familyId: string): Promise<Loaded<TripSummary[]>> {
  try {
    const snapshot = await getDocs(collection(db, 'families', familyId, 'trips'));
    return {
      data: snapshot.docs.map((tripDoc) => ({
        id: tripDoc.id,
        meta: currentTripMeta((tripDoc.data() as TripDocument).meta),
        members: (tripDoc.data() as TripDocument).members,
      })),
      source: 'firestore',
    };
  } catch (error) {
    const local = await localData();
    if (!local) throw error;
    const trips = familyId === 'sunlau'
      ? Object.entries(local.trips).map(([id, trip]) => ({ id, meta: trip.meta, members: trip.members }))
      : [];
    return { data: trips, source: 'local' };
  }
}

export async function getTrip(
  familyId: string,
  tripId: string,
): Promise<Loaded<TripDocument | null>> {
  try {
    const snapshot = await getDoc(doc(db, 'families', familyId, 'trips', tripId));
    return { data: snapshot.exists() ? snapshot.data() as TripDocument : null, source: 'firestore' };
  } catch (error) {
    const local = await localData();
    if (!local) throw error;
    return {
      data: familyId === 'sunlau' ? local.trips[tripId] ?? null : null,
      source: 'local',
    };
  }
}

export async function saveTrip(
  familyId: string,
  tripId: string,
  trip: TripDocument,
  expectedVersion: number,
  uid: string,
) {
  const reference = doc(db, 'families', familyId, 'trips', tripId);
  const nextVersion = expectedVersion + 1;
  await runTransaction(db, async (transaction) => {
    const current = await transaction.get(reference);
    if (!current.exists() || current.data().version !== expectedVersion) {
      throw new VersionConflictError();
    }
    transaction.set(reference, {
      ...trip,
      version: nextVersion,
      updatedAt: Date.now(),
      updatedBy: uid,
    });
  });
  return nextVersion;
}

export async function saveFamilyPreset(
  familyId: string,
  block: Block,
  uid: string,
) {
  const presetId = crypto.randomUUID();
  await setDoc(doc(db, 'families', familyId, 'presets', presetId), {
    ...block,
    id: presetId,
    dayId: '',
    order: 0,
    createdAt: Date.now(),
    createdBy: uid,
  });
}

export type FamilyPreset = Block & { createdAt?: number; createdBy?: string };

export async function getFamilyPresets(familyId: string): Promise<FamilyPreset[]> {
  const snapshot = await getDocs(collection(db, 'families', familyId, 'presets'));
  return snapshot.docs.map((preset) => ({ ...preset.data(), id: preset.id }) as FamilyPreset)
    .sort((a, b) => (a.createdAt ?? 0) - (b.createdAt ?? 0));
}

export async function renameFamilyPreset(familyId: string, presetId: string, title: string) {
  await updateDoc(doc(db, 'families', familyId, 'presets', presetId), { title });
}

export async function deleteFamilyPreset(familyId: string, presetId: string) {
  await deleteDoc(doc(db, 'families', familyId, 'presets', presetId));
}

export function subscribeShopping(
  familyId: string,
  tripId: string,
  onValue: (checked: Record<string, unknown>) => void,
  onError?: (error: Error) => void,
) {
  return onSnapshot(
    doc(db, 'families', familyId, 'trips', tripId, 'tools', 'shopping'),
    (snapshot) => onValue((snapshot.data()?.checked ?? {}) as Record<string, unknown>),
    (error) => onError?.(error),
  );
}

export async function setShoppingChecked(familyId: string, tripId: string, itemId: string, checked: boolean) {
  await setDoc(
    doc(db, 'families', familyId, 'trips', tripId, 'tools', 'shopping'),
    { checked: { [itemId]: checked ? '✓' : deleteField() } },
    { merge: true },
  );
}

function tripSlug(value: string) {
  return value.normalize('NFKD').toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 36);
}

export async function createTrip(
  familyId: string,
  input: Pick<Trip['meta'], 'title' | 'city' | 'country' | 'currency' | 'startDate' | 'endDate'>,
  days: Trip['days'],
  members: TripMember[],
  uid: string,
) {
  const year = input.startDate.slice(0, 4);
  const base = `${tripSlug(input.city || input.title) || 'trip'}-${year}`;
  let tripId = base;
  let suffix = 1;
  while ((await getDoc(doc(db, 'families', familyId, 'trips', tripId))).exists()) {
    suffix += 1;
    tripId = `${base}-${suffix}`;
  }
  const now = Date.now();
  const today = new Date().toISOString().slice(0, 10);
  const status: Trip['meta']['status'] = input.endDate < today ? 'past' : input.startDate <= today ? 'live' : 'upcoming';
  const trip: TripDocument = {
    meta: { ...input, subtitle: '', emergency: [], status },
    members,
    days,
    blocks: [],
    guide: [],
    version: 1,
    updatedAt: now,
    updatedBy: uid,
  };
  await setDoc(doc(db, 'families', familyId, 'trips', tripId), trip);
  return { tripId, trip };
}

// ─────────────────────────────────────────────────────────────
// 家人檔期（SPEC §7.8）
// 家人免登入可新增／修改自己的檔期，沿用記帳與留言那層信任模型；
// 刪除限領隊，避免有人一鍵清空全家檔期。
// ─────────────────────────────────────────────────────────────

export function subscribeAvailability(
  familyId: string,
  onValue: (entries: AvailabilityEntry[]) => void,
  onError?: (error: Error) => void,
) {
  return onSnapshot(
    collection(db, 'families', familyId, 'availability'),
    (snapshot) => onValue(
      snapshot.docs
        .map((entry) => ({ ...entry.data(), id: entry.id }) as AvailabilityEntry)
        .sort((a, b) => a.from.localeCompare(b.from)),
    ),
    (error) => onError?.(error),
  );
}

export async function saveAvailability(
  familyId: string,
  entry: Omit<AvailabilityEntry, 'id' | 'createdAt'> & { id?: string },
) {
  const id = entry.id ?? crypto.randomUUID();
  const { id: _ignored, ...rest } = entry;
  await setDoc(doc(db, 'families', familyId, 'availability', id), {
    ...rest,
    createdAt: Date.now(),
  });
  return id;
}

export async function deleteAvailability(familyId: string, entryId: string) {
  await deleteDoc(doc(db, 'families', familyId, 'availability', entryId));
}

export async function setHolidayCountries(familyId: string, codes: string[]) {
  await updateDoc(doc(db, 'families', familyId), { holidayCountries: codes });
}

/** 家庭設定。Rules 只放行 name / shortName / theme / members / holidayCountries，
 *  leaders 不可從前端修改（避免有人把自己加成領隊）。 */
export async function saveFamilySettings(
  familyId: string,
  patch: Partial<Pick<Family, 'name' | 'shortName' | 'members' | 'holidayCountries' | 'theme'>>,
) {
  await updateDoc(doc(db, 'families', familyId), { ...patch, updatedAt: Date.now() });
}

// ─────────────────────────────────────────────────────────────
// 個人行程（SPEC §7.1、附錄 E）——只有本人讀得到，Rules 已限死 uid
// ─────────────────────────────────────────────────────────────

export function subscribePersonalEvents(
  uid: string,
  onValue: (events: PersonalEvent[]) => void,
  onError?: (error: Error) => void,
) {
  return onSnapshot(
    collection(db, 'users', uid, 'events'),
    (snapshot) => onValue(
      snapshot.docs
        .map((event) => ({ ...event.data(), id: event.id }) as PersonalEvent)
        .sort((a, b) => a.from.localeCompare(b.from)),
    ),
    (error) => onError?.(error),
  );
}

export async function savePersonalEvent(
  uid: string,
  event: Omit<PersonalEvent, 'id' | 'createdAt' | 'updatedAt'> & { id?: string },
) {
  const id = event.id ?? crypto.randomUUID();
  const { id: _ignored, ...rest } = event;
  const existing = event.id ? await getDoc(doc(db, 'users', uid, 'events', id)) : null;
  await setDoc(doc(db, 'users', uid, 'events', id), {
    ...rest,
    createdAt: existing?.data()?.createdAt ?? Date.now(),
    updatedAt: Date.now(),
  });
  return id;
}

export async function deletePersonalEvent(uid: string, eventId: string) {
  await deleteDoc(doc(db, 'users', uid, 'events', eventId));
}


export interface PrivateTripBooking { members: string; reference: string; note?: string }

export async function getPrivateTripBookings(uid: string, familyId: string, tripId: string): Promise<PrivateTripBooking[]> {
  const snapshot = await getDoc(doc(db, 'users', uid, 'tripBookings', `${familyId}--${tripId}`));
  return snapshot.exists() ? (snapshot.data().bookings ?? []) as PrivateTripBooking[] : [];
}
