// 2026-12-02：加兩個備選積木（主行程不動）：12/10 Sky Lounge 日落、12/11 ICONSIAM 聖誕燈飾。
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
await readFile(join(config, 'backup-2026-12-01-15-58/firestore.json'));
initializeApp({ credential: cert(JSON.parse(await readFile(join(config, 'service-account.json'), 'utf8'))) });
const db = getFirestore();
const tripRef = db.doc('families/mok/trips/bangkok2026');
const maps = (q: string) => ({ name: q, mapUrl: `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(q)}` });

await db.runTransaction(async (tx) => {
  const t = await tx.get(tripRef); assert(t.exists);
  const trip = t.data() as TripDocument;
  const dayId = (date: string) => trip.days.find((d) => d.date === date)!.id;
  const add: Block[] = [
    {
      id: 'mok-plan-skylounge-alt', type: 'free', dayId: dayId('2026-12-10'), order: 0, time: '17:15', durationMin: 0,
      title: '備選・酒店 38 樓 Sky Lounge 日落',
      desc: `唔想出去行就留喺酒店：38 樓天台酒吧 Sky Lounge at 38，16:00–23:30。
Happy Hour 17:00–20:00 飲品半價（葡萄酒、香檳、烈酒除外）。12 月大約 17:50 日落，第一晚落機唔使再出門。
19:05 落樓坐 BTS Phaya Thai → Ari（3 個站，約 6 分鐘），19:30 到 Lay Lao。`,
      place: maps('Eastin Grand Hotel Phayathai Sky Lounge at 38'), openHours: '16:00–23:30',
      images: ['https://image-tc.galaxy.tf/wijpeg-4210df61uymv9vfa799x1t0eh/sky-lounge-21_standard.jpg'],
    },
    {
      id: 'mok-plan-iconsiam-alt', type: 'shopping', dayId: dayId('2026-12-11'), order: 0, time: '14:00', durationMin: 0,
      title: '備選・ICONSIAM 聖誕燈飾（取代 Pinklao＋日落）',
      desc: `由 Thonburi 市場叫 Grab 去 ICONSIAM 約 30 分鐘，同樣喺河西岸、有冷氣。
• ICONSIAM Bangkok Illumination 2026（11/1–12/25，免費）：河邊 G 層 River Park 同 2 樓 ICONSIAM Park，21 米高「The Blessing Tree」聖誕樹
• 燈光聲效秀 18:30、19:30、20:30（以現場公告為準）
• 室內水上市場 SookSiam、按摩、café，可以慢慢行

18:30 睇第一場燈光秀，18:45 叫兩架 Grab 去晚餐（約 8 公里，星期五晚預 40–50 分鐘）。怕塞車就 17:30 睇燈（燈已經著）提早走。
唔建議坐船去餐廳：要轉船、過咗河仲要再搭車，唔會快過直接 Grab。`,
      place: maps('ICONSIAM Bangkok'), openHours: '10:00–22:00',
    },
  ];
  const all = [...trip.blocks.filter((x) => !add.some((a) => a.id === x.id)), ...add];
  const blocks = trip.days.flatMap((d) => all.filter((x) => x.dayId === d.id)
    .sort((a, c) => (a.time || '99:99').localeCompare(c.time || '99:99')).map((x, i) => ({ ...x, order: i })));
  assert.equal(blocks.length, all.length);
  tx.update(tripRef, { blocks, version: trip.version + 1, updatedAt: Date.now(), updatedBy: 'claude-admin-mok-alts-2026-12-02' });
});
const trip = (await tripRef.get()).data() as TripDocument;
for (const date of ['2026-12-10', '2026-12-11']) {
  const d = trip.days.find((x) => x.date === date)!;
  console.log(date + '\n' + trip.blocks.filter((x) => x.dayId === d.id).sort((a, c) => a.order - c.order).map((x) => `  ${x.time} ${x.title}`).join('\n'));
}
console.log('✓ version', trip.version);
process.exit(0);
