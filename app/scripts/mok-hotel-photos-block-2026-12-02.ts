// 2026-12-02：12/10 check-in 積木加酒店官網相片（積木會成排顯示，指南卡只顯示第一張）。
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { homedir } from 'node:os';
import { join } from 'node:path';
import { cert, initializeApp } from 'firebase-admin/app';
import { getFirestore } from 'firebase-admin/firestore';
import type { TripDocument } from '../src/types/legacy';

if (process.env.SONGSONG_CONFIRM_WRITE !== '1' || process.env.FIRESTORE_EMULATOR_HOST) throw new Error('Production confirmation required');
const config = join(homedir(), '.config/songsong');
await readFile(join(config, 'backup-2026-12-01-15-46/firestore.json'));
initializeApp({ credential: cert(JSON.parse(await readFile(join(config, 'service-account.json'), 'utf8'))) });
const db = getFirestore();
const tripRef = db.doc('families/mok/trips/bangkok2026');
await db.runTransaction(async (tx) => {
  const t = await tx.get(tripRef); assert(t.exists);
  const trip = t.data() as TripDocument;
  const images = trip.guide.find((g) => g.id === 'mok-guide-hotel')!.images;
  assert.equal(images.length, 4);
  const blocks = trip.blocks.map((b) => b.id !== 'mok-plan-arrive' ? b : {
    ...b, images,
    desc: b.desc!.includes('早餐') ? b.desc : `${b.desc}\n\n含早餐：The Market@5，06:00–11:30。38 樓 Sky Lounge 17:00–20:00 Happy Hour 飲品半價。`,
  });
  tx.update(tripRef, { blocks, version: trip.version + 1, updatedAt: Date.now(), updatedBy: 'claude-admin-mok-hotel-photos-2026-12-02' });
});
const trip = (await tripRef.get()).data() as TripDocument;
console.log('✓ version', trip.version, trip.blocks.find((b) => b.id === 'mok-plan-arrive')!.images?.length);
process.exit(0);
