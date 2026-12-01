// 2026-12-01：Mok 曼谷 12/11 白天改去 Thonburi Market Place（取代 Talat Noi），晚餐不動。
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
await readFile(join(config, 'backup-2026-12-01-13-55/firestore.json'));
initializeApp({ credential: cert(JSON.parse(await readFile(join(config, 'service-account.json'), 'utf8'))) });
const db = getFirestore();
const tripRef = db.doc('families/mok/trips/bangkok2026');
const maps = (q: string) => ({ name: q, mapUrl: `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(q)}` });
const DATE = '2026-12-11';
const REMOVE = ['mok-plan-talatnoi', 'mok-plan-lunch11', 'mok-plan-massage11'];

await db.runTransaction(async (tx) => {
  const t = await tx.get(tripRef); assert(t.exists);
  const trip = t.data() as TripDocument;
  const day = trip.days.find((d) => d.date === DATE); assert(day);
  const b = (id: string, time: string, type: Block['type'], title: string, desc: string, extra: Partial<Block> = {}): Block =>
    ({ id: `mok-plan-${id}`, type, dayId: day.id, order: 0, time, durationMin: 0, title, desc, ...extra });
  const add: Block[] = [
    b('thonburi-go', '10:00', 'transport', 'Grab 去 Thonburi Market Place',
      '市場喺湄南河西岸嘅 Thawi Watthana，冇 BTS 直達，8 個人叫兩架 Grab 最方便（由市中心約 40–60 分鐘，視乎酒店位置）。', { mode: '的士' }),
    b('thonburi', '11:00', 'food', 'Thonburi Market Place・海鮮市場買即煮（午餐）',
      '曼谷最大嘅露天市場之一，佔地 4.8 萬平方米。玩法：喺海鮮檔揀生猛海鮮，再拎去旁邊熟食檔代煮（收加工費），坐低即食；仲有生果、泰式甜品同乾貨。食物市場大約 07:00–20:00，早啲去海鮮最多款。\n\n今晚同後日晚都係海鮮大餐，午餐可以揀蝦蟹以外嘅、或者叫少啲。只收現金為主，帶定零錢。',
      { mealType: '午', place: maps('Thonburi Market Place Bangkok'), openHours: '食物市場約 07:00–20:00', warn: '營業時間以現場為準；多數檔口只收現金' }),
    b('pinklao', '14:00', 'rest', 'Central Pinklao 嘆冷氣／按摩',
      '由市場去 Pinklao 約 20 分鐘，順路去晚餐方向。2024 年翻新過，可以飲嘢、按摩、避開最熱嘅下午，唔使走返酒店。', { place: maps('Central Pinklao') }),
  ];
  const all = [...trip.blocks.filter((x) => !REMOVE.includes(x.id) && !add.some((a) => a.id === x.id)), ...add];
  const blocks = trip.days.flatMap((d) => all.filter((x) => x.dayId === d.id)
    .sort((a, c) => (a.time || '99:99').localeCompare(c.time || '99:99')).map((x, i) => ({ ...x, order: i })));
  const days = trip.days.map((d) => d.date === DATE
    ? { ...d, theme: '湄南河西岸日', highlights: '白天 Thonburi Market Place 買海鮮即煮，下午 Pinklao 嘆冷氣，傍晚河邊日落，夜晚望住拉瑪八世大橋睇瀑布煙火。' }
    : d);
  tx.update(tripRef, { blocks, days, version: trip.version + 1, updatedAt: Date.now(), updatedBy: 'claude-admin-mok-thonburi-2026-12-01' });
});

const trip = (await tripRef.get()).data() as TripDocument;
const day = trip.days.find((d) => d.date === DATE)!;
const list = trip.blocks.filter((x) => x.dayId === day.id).sort((a, c) => a.order - c.order);
assert(!list.some((x) => REMOVE.includes(x.id)));
assert(list.some((x) => x.title.includes('กินลมชมสะพาน')));
console.log(`✓ 12/11 已更新（version ${trip.version}）：\n` + list.map((x) => `  ${x.time} ${x.title}`).join('\n'));
process.exit(0);
