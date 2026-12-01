// 2026-12-01：Mok 曼谷住宿 = Eastin Grand Hotel Phayathai（12/10–14 四晚）。
// 酒店直通 BTS／機場快線 Phaya Thai 站，所以抵達、回程、各日出發交通一併改寫。晚餐訂位不動。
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
await readFile(join(config, 'backup-2026-12-01-14-42/firestore.json'));
initializeApp({ credential: cert(JSON.parse(await readFile(join(config, 'service-account.json'), 'utf8'))) });
const db = getFirestore();
const tripRef = db.doc('families/mok/trips/bangkok2026');
const HOTEL = 'Eastin Grand Hotel Phayathai';
const hotelMap = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${HOTEL} Bangkok`)}`;

const accommodation = {
  name: `${HOTEL}（โรงแรมอีสติน แกรนด์ พญาไท）`,
  address: '18 Phaya Thai Road, Thung Phaya Thai, Ratchathewi, Bangkok 10400（The Unicorn Building）',
  directions: 'BTS／機場快線 Phaya Thai 站 1 號出口，天橋直通酒店 2 樓，唔使落街。',
  checkIn: '12/10（四）14:00 起',
  checkOut: '12/14（一）12:00 前',
  mapUrl: hotelMap,
  notes: '四晚。入住要出示護照同信用卡。',
};

// 按 id 改寫現有積木（只改列出嘅欄位）
const PATCH: Record<string, Partial<Block>> = {
  'mok-plan-arrive': {
    time: '15:45', type: 'hotel', title: '機場快線 → Phaya Thai，Eastin Grand check-in',
    desc: '入境後落 B 層搭機場快線（Airport Rail Link）City Line，坐到尾站 Phaya Thai，約 26 分鐘、每人約 45 泰銖。1 號出口天橋直通酒店 2 樓，行李都唔使拖落街。\n8 個人行李多、唔想轉的話，可以叫兩架 GrabCar XL，約 45–60 分鐘。\n酒店 14:00 起可以入住。',
    place: { name: HOTEL, mapUrl: hotelMap }, checkIn: '14:00 起', mode: undefined,
  },
  'mok-plan-ari': {
    desc: 'Ari 係曼谷本地人嘅文青社區。由酒店 BTS Phaya Thai 坐 3 個站去 Ari，約 6 分鐘。巷仔入面好多 café 同小店，行吓等食飯；Lay Lao 就喺 Ari，唔使再搭車。',
  },
  'mok-plan-thonburi-go': {
    desc: '市場喺湄南河西岸 Thawi Watthana，冇 BTS 直達。由酒店叫兩架 Grab（GrabCar XL 坐到 6 人），約 40–50 分鐘。',
  },
  'mok-plan-split12': {
    desc: '兩組都由酒店樓下 BTS Phaya Thai 出發，同一條素坤逸線唔使轉車：海賊王組坐去 Punnawithi（約 35 分鐘）；公園組坐去 Asok（約 12 分鐘）。12:45 喺 Phrom Phong 會合食午餐。',
  },
  'mok-plan-rest12': { desc: '由 Phrom Phong 坐 BTS 返 Phaya Thai 約 15 分鐘。' },
  'mok-plan-checkout14': {
    desc: 'Eastin Grand 12:00 前退房。行李執好先落 lobby；想早啲去機場可以寄存行李再出去食 brunch。',
    place: { name: HOTEL, mapUrl: hotelMap }, checkOut: '12:00 前',
  },
  'mok-plan-toairport14': {
    time: '12:30', title: '機場快線 Phaya Thai → 素萬那普機場',
    desc: '酒店天橋直入 Phaya Thai 站，機場快線 City Line 坐到尾站 Suvarnabhumi，約 26 分鐘、每人約 45 泰銖，唔怕塞車。13:00 前到機場，泰航櫃位 check-in。',
    mode: '火車',
  },
};

await db.runTransaction(async (tx) => {
  const t = await tx.get(tripRef); assert(t.exists);
  const trip = t.data() as TripDocument;
  for (const id of Object.keys(PATCH)) assert(trip.blocks.some((x) => x.id === id), `missing ${id}`);
  const patched = trip.blocks.map((x) => {
    const p = PATCH[x.id];
    if (!p) return x;
    const next = { ...x, ...p } as Record<string, unknown>;
    for (const k of Object.keys(next)) if (next[k] === undefined) delete next[k]; // Firestore 唔收 undefined
    return next as unknown as Block;
  });
  const blocks = trip.days.flatMap((d) => patched.filter((x) => x.dayId === d.id)
    .sort((a, c) => (a.time || '99:99').localeCompare(c.time || '99:99')).map((x, i) => ({ ...x, order: i })));
  assert.equal(blocks.length, patched.length);
  tx.update(tripRef, { 'meta.accommodation': accommodation, blocks, version: trip.version + 1, updatedAt: Date.now(), updatedBy: 'claude-admin-mok-hotel-2026-12-01' });
});

const trip = (await tripRef.get()).data() as TripDocument;
assert.equal((trip.meta.accommodation as { name?: string })?.name, accommodation.name);
for (const id of ['mok-laylao-20261210', 'mok-seabangkok-20261212', 'mok-iode-20261213']) assert(trip.blocks.some((x) => x.id === id));
const show = (date: string) => { const d = trip.days.find((x) => x.date === date)!; return trip.blocks.filter((x) => x.dayId === d.id).sort((a, c) => a.order - c.order).map((x) => `  ${x.time} ${x.title}`).join('\n'); };
console.log(`✓ version ${trip.version}，住宿已寫入\n12/10:\n${show('2026-12-10')}\n12/14:\n${show('2026-12-14')}`);
process.exit(0);
