// 2026-12-02：Mok 曼谷 12/13 下午
// Oasis 改去 Urban Oasis Spa（Ekkamai 21，可用官網買一送一），做完唔返酒店：
// 主選 One Bangkok 新商場，備選 Lumpini 公園，之後直接去 iODE。晚餐訂位不動。
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { homedir } from 'node:os';
import { join } from 'node:path';
import { cert, initializeApp } from 'firebase-admin/app';
import { getFirestore } from 'firebase-admin/firestore';
import type { TripDocument } from '../src/types/legacy';
import type { Block, GuideItem } from '../src/types/trip';

if (process.env.SONGSONG_CONFIRM_WRITE !== '1' || process.env.FIRESTORE_EMULATOR_HOST) throw new Error('Production confirmation required');
const config = join(homedir(), '.config/songsong');
await readFile(join(config, 'backup-2026-12-01-15-05/firestore.json'));
initializeApp({ credential: cert(JSON.parse(await readFile(join(config, 'service-account.json'), 'utf8'))) });
const db = getFirestore();
const tripRef = db.doc('families/mok/trips/bangkok2026');
const maps = (q: string) => ({ name: q, mapUrl: `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(q)}` });
const REMOVE = ['mok-plan-oasis-go', 'mok-plan-oasis', 'mok-plan-oasis-back'];
const PROMO = 'https://oasisspa.net/en/promotion/buy1get1cnx/';

await db.runTransaction(async (tx) => {
  const t = await tx.get(tripRef); assert(t.exists);
  const trip = t.data() as TripDocument;
  const d13 = trip.days.find((d) => d.date === '2026-12-13'); assert(d13);
  const b = (id: string, time: string, type: Block['type'], title: string, desc: string, extra: Partial<Block> = {}): Block =>
    ({ id: `mok-plan-${id}`, type, dayId: d13.id, order: 0, time, durationMin: 0, title, desc, ...extra });

  const add: Block[] = [
    b('urban-go', '13:30', 'transport', 'BTS 去 Phrom Phong，Urban Oasis 免費接送',
      '由 Central Park 行去 BTS Sala Daeng → Siam 轉素坤逸線 → Phrom Phong，約 25 分鐘。\n接送點：BTS Phrom Phong 1 號出口、Dior 門口。預約時一定要講要接送、幾點、8 個人（要兩架車）。', { mode: '地鐵' }),
    b('urban-oasis', '14:15', 'rest', 'Urban Oasis Spa（買一送一，要網上預約）',
      `Oasis Spa 喺 Thong Lo／Ekkamai 嘅分店（59 Ekkamai 21），市區入面嘅花園泰式屋。

【用官網買一送一】${PROMO}
• 適用分店包括 Urban Oasis Spa，優惠到 2027/3/31
• 指定套餐：King／Queen of Oasis Signature Massage（2 小時）、Coconut Nourishing 或 Coco Mango Package（2.5 小時）
• 2 人一組、同一房同一時間做；8 個人 = 4 組，即係付 4 份錢
• 要喺官網或預約中心訂、網上付款，最少提早一日；唔可以同其他優惠一齊用
• 4 間雙人房同一時段未必有齊，越早訂越好

建議揀 2.5 小時套餐：14:15 開始，約 16:45 做完。
營業時間各網站寫法唔同（10:00 起，收舖 20:00／22:00／24:00 都有），以預約確認為準。
有淋浴可以沖身；唔想頭髮有油可以叫技師唔好按頭。小費每位技師約 100 泰銖。`,
      { place: maps('Urban Oasis Spa Ekkamai 21 Bangkok'), needBooking: true, warn: '網上預約付款、最少早一日；4 組雙人房同時段', address: '59 Ekkamai 21, Khlong Tan Nuea, Watthana', openHours: '10:00 起（收舖時間以預約確認為準）' }),
    b('to-onebangkok', '17:00', 'transport', 'Grab 去 One Bangkok',
      '由 Ekkamai 叫兩架 Grab 去 One Bangkok（Rama IV × Witthayu），星期日傍晚約 20–30 分鐘。或者叫 Oasis 送返 Phrom Phong，再 BTS 去 Asok 轉 MRT 去 Lumphini。', { mode: '的士' }),
    b('onebangkok', '17:30', 'shopping', 'One Bangkok 新商場（主選）',
      `2024 年 10 月開嘅超大型新區，MRT Lumphini 站行 1 分鐘。10:00–22:00。
• 三越 Depachika 日式食品館：日本零食、甜品、便當，買手信好地方
• 泰國第一間蔦屋書店（Tsutaya，計劃 2026 年 10 月開）
• 12 月有聖誕裝飾同活動（Onederous Christmas）
• Jim Thompson、Club 21 等品牌
18:45 由 One Bangkok 叫 Grab 去 iODE（Soi Si Bamphen），約 10 分鐘。
⚠️ 新店開張日期係計劃，未必全部已開。`,
      { place: maps('One Bangkok'), openHours: '10:00–22:00' }),
    b('lumpini-alt', '17:30', 'sight', '備選・Lumpini 公園黃昏散步',
      '唔想再行商場就去 Lumpini 公園：12 月大約 17:50 日落，湖邊望住 Silom 高樓亮燈，有人跑步、有大蜥蜴，係本地人最鍾意嘅時段。One Bangkok 就喺公園對面，兩個可以二揀一。食飯前由公園南面叫 Grab 去 iODE 約 10 分鐘。',
      { place: maps('Lumphini Park Bangkok') }),
  ];
  const all = [...trip.blocks.filter((x) => !REMOVE.includes(x.id) && !add.some((a) => a.id === x.id)), ...add];
  const blocks = trip.days.flatMap((d) => all.filter((x) => x.dayId === d.id)
    .sort((a, c) => (a.time || '99:99').localeCompare(c.time || '99:99')).map((x, i) => ({ ...x, order: i })));
  assert.equal(blocks.length, all.length);

  const days = trip.days.map((d) => d.date === '2026-12-13'
    ? { ...d, theme: '新曼谷：天台公園＋Urban Oasis＋法式海鮮', highlights: '早上天台公園，下午 Urban Oasis Spa（買一送一），傍晚 One Bangkok 新商場（或 Lumpini 公園），夜晚 iODE 私人包廂。全程唔使返酒店。' }
    : d);

  const oneBangkok: GuideItem = {
    id: 'mok-guide-onebangkok', category: '景點', emoji: '🏙️', name: 'One Bangkok 新商場', localName: 'วัน แบงค็อก', tag: '12/13 傍晚',
    note: 'MRT Lumphini 站旁，10:00–22:00。', images: [], buyable: false, source: 'manual', order: 0,
    desc: '2024 年 10 月開嘅超大型新區。三越 Depachika 日式食品館買手信；計劃 2026 年 10 月開泰國第一間蔦屋書店；12 月有聖誕裝飾同活動。新店開張日期係計劃，未必全部已開。備選：對面 Lumpini 公園睇日落。',
  };
  const guide = (trip.guide ?? []).filter((g) => g.id !== oneBangkok.id).map((g) => g.id === 'mok-guide-massage'
    ? { ...g, note: `12/13 下午已排 Urban Oasis Spa（Ekkamai 21），用官網買一送一：2 人同房同時間、指定 2–2.5 小時套餐、最少早一日網上預約。${PROMO}` }
    : g);
  const idx = guide.findIndex((g) => g.id === 'mok-guide-dusitarun');
  guide.splice(idx + 1, 0, oneBangkok);
  tx.update(tripRef, { blocks, days, guide: guide.map((g, i) => ({ ...g, order: i })), version: trip.version + 1, updatedAt: Date.now(), updatedBy: 'claude-admin-mok-urban-oasis-2026-12-02' });
});

const trip = (await tripRef.get()).data() as TripDocument;
assert(!trip.blocks.some((x) => REMOVE.includes(x.id)));
assert(trip.blocks.some((x) => x.id === 'mok-iode-20261213'));
const d = trip.days.find((x) => x.date === '2026-12-13')!;
console.log(`✓ version ${trip.version}\n12/13:\n` + trip.blocks.filter((x) => x.dayId === d.id).sort((a, c) => a.order - c.order).map((x) => `  ${x.time} ${x.title}`).join('\n'));
process.exit(0);
