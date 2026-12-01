// 2026-12-02：12/14 brunch 改酒店早餐，之後 Siam 買手信再退房。
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { homedir } from 'node:os';
import { join } from 'node:path';
import { cert, initializeApp } from 'firebase-admin/app';
import { getFirestore } from 'firebase-admin/firestore';
import type { TripDocument } from '../src/types/legacy';
import type { Block } from '../src/types/trip';

if (process.env.SONGSONG_CONFIRM_WRITE !== '1' || process.env.FIRESTORE_EMULATOR_HOST) throw new Error('Production confirmation required');
const config = join(homedir(), '.config/songsong');
await readFile(join(config, 'backup-2026-12-01-16-12/firestore.json'));
initializeApp({ credential: cert(JSON.parse(await readFile(join(config, 'service-account.json'), 'utf8'))) });
const db = getFirestore();
const tripRef = db.doc('families/mok/trips/bangkok2026');
const maps = (q: string) => ({ name: q, mapUrl: `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(q)}` });

await db.runTransaction(async (tx) => {
  const t = await tx.get(tripRef); assert(t.exists);
  const trip = t.data() as TripDocument;
  const old = trip.blocks.find((b) => b.id === 'mok-plan-brunch14'); assert(old);
  const breakfast: Block = {
    ...old, time: '08:30', title: '酒店早餐・The Market@5',
    desc: '最後一朝喺酒店慢慢食。自助餐 06:00–11:30（食物 11:00 收），泰式、日式、西式都有。食完執好行李先，退房前仲有時間出去行一轉。',
    place: maps('Eastin Grand Hotel Phayathai'), mealType: '早',
    images: ['https://image-tc.galaxy.tf/wijpeg-9r3lzufwlft5g28p70lc1lu67/the-market_standard.jpg'],
  };
  const shop: Block = {
    id: 'mok-plan-shop14', type: 'shopping', dayId: old.dayId, order: 0, time: '09:45', durationMin: 0,
    title: 'Siam 最後買手信',
    desc: 'BTS Phaya Thai → Siam 只係 2 個站（約 5 分鐘）。Siam Paragon 地庫 Gourmet Market 零食、乾果、香料、泰式醬料一站買齊，10:00 開門。\n11:15 坐 BTS 返酒店，12:00 前退房。',
    place: maps('Gourmet Market Siam Paragon'), mode: undefined,
  };
  const clean = (b: Block) => { const n = { ...b } as Record<string, unknown>; for (const k of Object.keys(n)) if (n[k] === undefined) delete n[k]; return n as unknown as Block; };
  const all = [...trip.blocks.filter((b) => b.id !== old.id && b.id !== shop.id), breakfast, clean(shop)];
  const blocks = trip.days.flatMap((d) => all.filter((x) => x.dayId === d.id)
    .sort((a, c) => (a.time || '99:99').localeCompare(c.time || '99:99')).map((x, i) => ({ ...x, order: i })));
  assert.equal(blocks.length, all.length);
  tx.update(tripRef, { blocks, version: trip.version + 1, updatedAt: Date.now(), updatedBy: 'claude-admin-mok-breakfast14-2026-12-02' });
});
const trip = (await tripRef.get()).data() as TripDocument;
const d = trip.days.find((x) => x.date === '2026-12-14')!;
console.log(trip.blocks.filter((x) => x.dayId === d.id).sort((a, c) => a.order - c.order).map((x) => `  ${x.time} ${x.title}`).join('\n'), '\n✓ version', trip.version);
process.exit(0);
