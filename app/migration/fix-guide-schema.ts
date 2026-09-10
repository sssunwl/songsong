import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { applicationDefault, initializeApp } from 'firebase-admin/app';
import { getFirestore } from 'firebase-admin/firestore';
import { splitGuideEmoji } from '../src/lib/csv';
import type { GuideItem } from '../src/types/trip';
import type { TripDocument } from '../src/types/legacy';

if (process.env.SONGSONG_CONFIRM_GUIDE_FIX !== '1') {
  throw new Error('這個修正會改寫行程文件；確認目標後以 SONGSONG_CONFIRM_GUIDE_FIX=1 執行。');
}

const projectId = process.env.GCLOUD_PROJECT ?? 'sunfamily-trips';
const emulator = Boolean(process.env.FIRESTORE_EMULATOR_HOST);
initializeApp(emulator ? { projectId } : { credential: applicationDefault(), projectId });
const db = getFirestore();
const migrationDir = path.dirname(fileURLToPath(import.meta.url));
const tripIds = ['busan2026', 'pattaya2026'];
const updatedBy = process.env.SONGSONG_LEADER_UID ?? 'guide-schema-migration';

async function localGuide(tripId: string) {
  const content = await readFile(path.join(migrationDir, 'out', `${tripId}.json`), 'utf8');
  return (JSON.parse(content) as TripDocument).guide;
}

let changedItems = 0;
for (const tripId of tripIds) {
  const reference = db.collection('families').doc('sunlau').collection('trips').doc(tripId);
  const fallbackById = new Map((await localGuide(tripId)).map((item) => [item.id, item]));
  await db.runTransaction(async (transaction) => {
    const snapshot = await transaction.get(reference);
    if (!snapshot.exists) throw new Error(`${reference.path} 不存在`);
    const trip = snapshot.data() as TripDocument;
    const guide = trip.guide.map((item, order) => {
      const split = splitGuideEmoji(item.name);
      const emoji = item.emoji ?? split.emoji ?? fallbackById.get(item.id)?.emoji;
      const next: GuideItem = {
        ...item,
        name: split.name,
        order,
        ...(emoji ? { emoji } : {}),
      };
      if (JSON.stringify(next) !== JSON.stringify(item)) changedItems += 1;
      return next;
    });
    transaction.update(reference, {
      guide,
      version: trip.version + 1,
      updatedAt: Date.now(),
      updatedBy,
    });
  });
  console.log(`${tripId}: 已檢查 ${fallbackById.size} 筆指南`);
}

console.log(`GuideItem schema 修正完成：${changedItems} 筆有變更（目標：65 筆）。`);
