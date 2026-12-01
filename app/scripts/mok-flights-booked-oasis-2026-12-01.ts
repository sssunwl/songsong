// 2026-12-01：Mok 曼谷
// 1) 機票已訂：TG601 12/10、TG606 12/14 改成已訂（班次時間沿用原本）。
// 2) 12/13 下午 Oasis Spa Sukhumvit 31，取代原本「按摩／Spa 或回酒店午睡」。晚餐訂位不動。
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
await readFile(join(config, 'backup-2026-12-01-14-53/firestore.json'));
initializeApp({ credential: cert(JSON.parse(await readFile(join(config, 'service-account.json'), 'utf8'))) });
const db = getFirestore();
const tripRef = db.doc('families/mok/trips/bangkok2026');
const maps = (q: string) => ({ name: q, mapUrl: `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(q)}` });

const booked = (b: Block, desc: string): Block => {
  const next = { ...b, title: b.title.replace('（未訂）', '（已訂）'), desc } as Record<string, unknown>;
  delete next.warn;
  return next as unknown as Block;
};

await db.runTransaction(async (tx) => {
  const t = await tx.get(tripRef); assert(t.exists);
  const trip = t.data() as TripDocument;
  const d13 = trip.days.find((d) => d.date === '2026-12-13'); assert(d13);
  const b = (id: string, time: string, type: Block['type'], title: string, desc: string, extra: Partial<Block> = {}): Block =>
    ({ id: `mok-plan-${id}`, type, dayId: d13.id, order: 0, time, durationMin: 0, title, desc, ...extra });

  let blocks = trip.blocks.filter((x) => x.id !== 'mok-plan-spa13').map((x) => {
    if (x.id === 'mok-plan-tg601') return booked(x, '泰國國際航空 TG601，HKG 客運大樓 1 → BKK 素萬那普，飛約 3 小時。已訂。\n建議 10:55 前到香港機場 check-in。落機後跟「Train to City」搭機場快線去酒店。');
    if (x.id === 'mok-plan-tg606') return booked(x, '泰國國際航空 TG606，BKK → HKG 客運大樓 1，約 2 小時 55 分鐘。已訂。\n13:00 前到素萬那普機場泰航櫃位 check-in。');
    return x;
  });
  const add: Block[] = [
    b('oasis-go', '13:45', 'transport', 'BTS 去 Phrom Phong，Oasis 免費接送',
      '由 Central Park 行去 BTS Sala Daeng → Siam 轉素坤逸線 → Phrom Phong，約 25 分鐘。Oasis 有免費接送：訂位時講好喺 BTS Phrom Phong 1 號出口或 EmQuartier 等，8 個人要佢派兩架車。', { mode: '地鐵' }),
    b('oasis', '14:30', 'rest', 'Oasis Spa Sukhumvit 31（要預約）',
      'Sukhumvit 31 巷入面嘅獨立泰式大屋，花園環境，係 Oasis 喺曼谷嘅旗艦店。營業 10:00 起（收舖時間各網站寫 22:00 至 24:00 唔等，以預約時確認為準）。\n\n建議揀 2–2.5 小時套餐（泰式按摩／精油按摩＋磨砂之類），17:00 前做完，返酒店換衫再去 iODE 都夠鐘。\n\n⚠️ 8 個人同一時段要提早預約：官網、電話 +66 2 262 2122，或者 Klook／KKday 買套票（通常平過門市）。預約時順便確認接送。\n小費：每位技師 100 泰銖左右。',
      { place: maps('Oasis Spa Bangkok Sukhumvit 31'), needBooking: true, warn: '要預約 8 人同一時段；確認接送地點', openHours: '10:00 起（收舖時間以預約時確認為準）', address: '64 Sukhumvit 31 Yaek 4, Khlong Tan Nuea, Watthana' }),
    b('oasis-back', '17:15', 'transport', 'Oasis 送返 BTS → 回酒店換衫',
      'Oasis 車送返 Phrom Phong 站，BTS 直返 Phaya Thai 約 15 分鐘。18:30 由酒店叫兩架 Grab 去 iODE（Soi Si Bamphen，約 25 分鐘）。', { mode: '地鐵' }),
  ];
  blocks = [...blocks.filter((x) => !add.some((a) => a.id === x.id)), ...add];
  const sorted = trip.days.flatMap((d) => blocks.filter((x) => x.dayId === d.id)
    .sort((a, c) => (a.time || '99:99').localeCompare(c.time || '99:99')).map((x, i) => ({ ...x, order: i })));
  assert.equal(sorted.length, blocks.length);

  const flights = (trip.meta.flights ?? []).map((f) => ({
    ...f, status: '已訂', note: '泰國國際航空，全團同一班。時間均為各機場當地時間。',
  }));
  assert.equal(flights.length, 1);
  const days = trip.days.map((d) => d.date === '2026-12-13'
    ? { ...d, theme: '新曼谷：天台公園＋Oasis Spa＋法式海鮮', highlights: '早上 2025 年新開嘅天台公園，下午 Oasis Spa 嘆 2 個半鐘，夜晚 iODE 私人包廂。' }
    : d);
  const guide = (trip.guide ?? []).map((g) => g.id === 'mok-guide-massage'
    ? { ...g, note: '12/13 下午已排 Oasis Spa Sukhumvit 31（要預約）。其他日子想再按，可以揀連鎖店（例如 Health Land、Let\'s Relax），環境乾淨、價錢清楚。' }
    : g);
  tx.update(tripRef, { 'meta.flights': flights, blocks: sorted, days, guide, version: trip.version + 1, updatedAt: Date.now(), updatedBy: 'claude-admin-mok-booked-oasis-2026-12-01' });
});

const trip = (await tripRef.get()).data() as TripDocument;
assert.equal(trip.meta.flights?.[0].status, '已訂');
assert(!trip.blocks.some((x) => x.title.includes('未訂')));
for (const id of ['mok-laylao-20261210', 'mok-seabangkok-20261212', 'mok-iode-20261213']) assert(trip.blocks.some((x) => x.id === id));
const d = trip.days.find((x) => x.date === '2026-12-13')!;
console.log(`✓ version ${trip.version}，機票已訂\n12/13:\n` + trip.blocks.filter((x) => x.dayId === d.id).sort((a, c) => a.order - c.order).map((x) => `  ${x.time} ${x.title}`).join('\n'));
process.exit(0);
