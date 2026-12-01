// 2026-12-02：One Bangkok 蔦屋書店已開（Koktail 2026/11/16 實地報導：11/14 開幕），更正 12/13 積木同指南。
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { homedir } from 'node:os';
import { join } from 'node:path';
import { cert, initializeApp } from 'firebase-admin/app';
import { getFirestore } from 'firebase-admin/firestore';
import type { TripDocument } from '../src/types/legacy';

if (process.env.SONGSONG_CONFIRM_WRITE !== '1' || process.env.FIRESTORE_EMULATOR_HOST) throw new Error('Production confirmation required');
const config = join(homedir(), '.config/songsong');
await readFile(join(config, 'backup-2026-12-01-15-16/firestore.json'));
initializeApp({ credential: cert(JSON.parse(await readFile(join(config, 'service-account.json'), 'utf8'))) });
const db = getFirestore();
const tripRef = db.doc('families/mok/trips/bangkok2026');
const TSUTAYA = '泰國第一間蔦屋書店（TSUTAYA BOOKSTORE）：2026/11/14 已開，喺 The Storeys 地下（G 層）、橫跨兩層，5 萬幾本泰英文書同雜誌，有童書區同 café（清邁 Wawee Coffee × Cocoa Dutch）';

await db.runTransaction(async (tx) => {
  const t = await tx.get(tripRef); assert(t.exists);
  const trip = t.data() as TripDocument;
  const blocks = trip.blocks.map((b) => b.id !== 'mok-plan-onebangkok' ? b : {
    ...b,
    desc: b.desc!
      .replace('• 泰國第一間蔦屋書店（Tsutaya，計劃 2026 年 10 月開）', `• ${TSUTAYA}`)
      .replace('\n⚠️ 新店開張日期係計劃，未必全部已開。', ''),
  });
  const guide = trip.guide.map((g) => g.id !== 'mok-guide-onebangkok' ? g : {
    ...g,
    desc: `2024 年 10 月開嘅超大型新區。三越 Depachika 日式食品館買手信；${TSUTAYA}；12 月有聖誕裝飾同活動。備選：對面 Lumpini 公園睇日落。`,
  });
  const ob = blocks.find((b) => b.id === 'mok-plan-onebangkok');
  assert(ob?.desc?.includes('11/14 已開') && !ob.desc.includes('計劃'));
  tx.update(tripRef, { blocks, guide, version: trip.version + 1, updatedAt: Date.now(), updatedBy: 'claude-admin-mok-tsutaya-2026-12-02' });
});
const trip = (await tripRef.get()).data() as TripDocument;
console.log('✓ version', trip.version, '\n', trip.blocks.find((b) => b.id === 'mok-plan-onebangkok')!.desc);
process.exit(0);
