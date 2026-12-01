// 2026-12-02：Eastin Grand Phayathai 酒店特色＋官網相片（相片連官網原圖，唔落 repo）、早餐時間。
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
const IMG = 'https://image-tc.galaxy.tf/';
const images = [
  'wijpeg-3olw4cd6u3d3ajads6p9vie94/swimming-pool_standard.jpg',
  'wijpeg-4210df61uymv9vfa799x1t0eh/sky-lounge-21_standard.jpg',
  'wijpeg-9r3lzufwlft5g28p70lc1lu67/the-market_standard.jpg',
  'wijpeg-eab3twmzrnxnrewg82us4w7a2/lobby-26_standard.jpg',
].map((p) => IMG + p);

const desc = `BTS／機場快線 Phaya Thai 站 1 號出口有天橋直通酒店 2 樓，落雨都唔使濕。
入住要出示護照同信用卡（按金）。

【早餐】The Market@5 自助餐，06:00–11:30（食物 11:00 收）。泰式、日式、西式都有，Booking.com 早餐評分 9.6。

【酒店特色】（資料來自酒店官網）
• 兩個泳池：22 樓主泳池、37 樓第二個泳池，06:00–22:00
• Sky Lounge at 38：38 樓天台酒吧，16:00–23:30；Happy Hour 17:00–20:00 飲品半價（葡萄酒、香檳、烈酒除外）——日落大約 17:50，可以上去睇
• Trattoria@22：22 樓泳池旁地中海餐廳，12:00–23:30
• 22 樓 24 小時健身室，望住市景
• Bhu Mhai Spa
• Lobby Lounge：大堂麵包同飲品

12/14 退房後想出去行，可以先喺前台寄存行李。
相片：酒店官網。`;

await db.runTransaction(async (tx) => {
  const t = await tx.get(tripRef); assert(t.exists);
  const trip = t.data() as TripDocument;
  assert(trip.guide.some((g) => g.id === 'mok-guide-hotel'));
  const guide = trip.guide.map((g) => g.id !== 'mok-guide-hotel' ? g : { ...g, desc, images });
  const acc = trip.meta.accommodation as Record<string, unknown>;
  tx.update(tripRef, {
    guide,
    'meta.accommodation': { ...acc, notes: '四晚，含早餐（The Market@5，06:00–11:30）。入住要出示護照同信用卡。' },
    version: trip.version + 1, updatedAt: Date.now(), updatedBy: 'claude-admin-mok-hotel-features-2026-12-02',
  });
});
const trip = (await tripRef.get()).data() as TripDocument;
const h = trip.guide.find((g) => g.id === 'mok-guide-hotel')!;
assert.equal(h.images.length, 4);
console.log('✓ version', trip.version, (trip.meta.accommodation as { notes?: string }).notes);
process.exit(0);
