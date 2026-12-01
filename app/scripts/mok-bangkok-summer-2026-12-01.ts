// 2026-12-01：Mok 家曼谷 12/10–14 排行程＋換「夏日汽水」主題。
// 只新增／取代 mok-plan-* 與回程航班積木；四餐已訂晚餐原樣保留。寫之前必須已有當日備份。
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
await readFile(join(config, 'backup-2026-12-01-13-39/firestore.json'));
initializeApp({ credential: cert(JSON.parse(await readFile(join(config, 'service-account.json'), 'utf8'))) });
const db = getFirestore();
const familyRef = db.doc('families/mok'), tripRef = familyRef.collection('trips').doc('bangkok2026');
const theme = { preset: 'summer', accent: '#F2603F', accent2: '#14B4C2' };
const maps = (q: string) => ({ name: q, mapUrl: `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(q)}` });
const actor = 'claude-admin-mok-summer-2026-12-01';

const DAY_THEMES: Record<string, { theme: string; highlights: string }> = {
  '2026-12-10': { theme: '落地即開餐', highlights: '下午到埗，放低行李去 Ari 行吓，夜晚食 Lay Lao。' },
  '2026-12-11': { theme: '湄南河舊城日', highlights: '老街、按摩、河邊日落，夜晚望住拉瑪八世大橋睇瀑布煙火。' },
  '2026-12-12': { theme: 'BTS 一條線：海賊王＋精釀市集', highlights: '早上 ONE PIECE EMOTION 開幕日，傍晚 Green Vintage 精釀市集，夜晚通羅海鮮。全日坐同一條 BTS 線。' },
  '2026-12-13': { theme: '新曼谷：天台公園＋法式海鮮', highlights: '2025 年新開嘅天台公園，下午按摩，夜晚 iODE 私人包廂。' },
  '2026-12-14': { theme: '慢慢返屋企', highlights: '食個 brunch、退房，下午泰航返香港。' },
};

await db.runTransaction(async (tx) => {
  const [f, t] = await Promise.all([tx.get(familyRef), tx.get(tripRef)]);
  assert(f.exists && t.exists);
  const trip = t.data() as TripDocument;
  const dayId = (date: string) => { const d = trip.days.find((x) => x.date === date); assert(d, date); return d.id; };
  const b = (id: string, date: string, time: string, type: Block['type'], title: string, desc: string, extra: Partial<Block> = {}): Block =>
    ({ id: `mok-plan-${id}`, type, dayId: dayId(date), order: 0, time, durationMin: 0, title, desc, ...extra });

  const plan: Block[] = [
    b('tg601', '2026-12-10', '12:55', 'transport', 'TG601 香港 → 曼谷｜14:55 抵達（未訂）',
      '泰國國際航空 TG601，HKG 客運大樓 1 → BKK 素萬那普，飛約 3 小時。\n⚠️ 機票未訂：截圖係 11/26 出發嗰班（6 人均價 HKD 2,125 含稅），12/10 嘅時間同價錢要重新查。',
      { mode: '航班', from: '香港 HKG T1', to: '曼谷 BKK', warn: '機票未訂，12/10 班次時間待確認' }),
    b('arrive', '2026-12-10', '15:45', 'transport', '入境 → 酒店 check-in',
      '8 個人 + 行李，叫兩架 Grab（GrabCar XL 可坐 6 人）。下午入市區約 45–60 分鐘。酒店未填，訂咗記得補。', { mode: '的士' }),
    b('ari', '2026-12-10', '17:30', 'free', 'Ari 散步・咖啡',
      'Ari 係曼谷本地人嘅文青社區（BTS Ari 站），巷仔入面好多 café 同小店，行吓等食飯，唔使趕。', { place: maps('Ari Soi 1 Bangkok') }),

    b('talatnoi', '2026-12-11', '10:30', 'sight', 'Talat Noi 老街＋Song Wat 路',
      '唐人街旁邊嘅河邊老區：百年中式老屋、壁畫、舊汽車零件舖改成嘅 café。比耀華力路靜好多，去過曼谷幾次都未必行過。MRT 華藍蓬站行過去。',
      { place: maps('Talat Noi Bangkok') }),
    b('lunch11', '2026-12-11', '12:30', 'food', '午餐・Song Wat 一帶隨意食', '老街附近好多潮州粥、粿條、甜品舖，行到邊食到邊。', { mealType: '午' }),
    b('massage11', '2026-12-11', '14:30', 'rest', '回酒店休息／泰式按摩 2 小時', '下晝最熱嗰陣唔好喺街。'),
    b('sunset11', '2026-12-11', '17:30', 'sight', 'Santichaiprakarn 公園睇日落',
      '河邊白色古堡（Phra Sumen 堡）旁邊嘅小公園，正正望住拉瑪八世大橋，日落好靚；之後行去晚餐餐廳好近。Phra Athit 路一帶都有酒吧可以坐。',
      { place: maps('Santichaiprakarn Park Bangkok') }),

    b('onepiece', '2026-12-12', '10:00', 'sight', 'ONE PIECE EMOTION 展覽（開幕日）',
      'ACG Hub，Cloud 11 三樓（Sukhumvit Soi 101，BTS Punnawithi 站）。10:00–21:00，唔分場次，最後入場 20:00，唔使揀日子。\n\n買飛：Ticketmelon。Early Bird 賣到 12/11 晚，409 泰銖（正價 490），之後任何一日都入得，所以 12/11 前買 Early Bird 最抵。正價飛 12/12 先開賣，所以而家網頁顯示 Coming Soon。\n\n開幕日兼星期六可能多人，09:45 到門口排。展覽 4 個區：25 週年回顧、和之國、蛋頭島（1:1 未來路飛）、新四皇。可以影相，唔准錄影片段同用自拍棍。',
      { place: maps('Cloud 11 Sukhumvit 101 Bangkok'), needBooking: true, warn: 'Early Bird 12/11 晚截止，每人 409 泰銖', ticketPrice: '409–490 THB／人', openHours: '10:00–21:00（最後入場 20:00）' }),
    b('lunch12', '2026-12-12', '12:30', 'food', '午餐・Cloud 11／True Digital Park', '兩個商場就喺隔籬，食完返酒店沖涼休息。', { mealType: '午' }),
    b('rest12', '2026-12-12', '14:00', 'rest', '回酒店沖涼休息', ''),
    b('greenvintage', '2026-12-12', '16:00', 'sight', 'Green Vintage 夜市・Craft Klang Krung 2 精釀市集',
      'Green Vintage Ratchayothin（BTS Ratchayothin 站 2 號出口）。12/11 起有第二屆 Craft Klang Krung：泰國本地精釀啤酒、手作市集、現場音樂；上屆（5 月）入場免費，16:00 開到半夜。\n\n點解揀星期六：12/10、11、13 晚都已經訂咗晚餐，12/12 傍晚最得閒；而且由 One Piece（Punnawithi）、Green Vintage（Ratchayothin）到晚餐（Thong Lo）全部喺同一條 BTS 素坤逸線，唔使轉車。\n⚠️ 12/13 有冇開、每日時間，臨去前睇 Facebook「คราฟต์กลางกรุง」確認。',
      { place: maps('Green Vintage Ratchayothin'), warn: '活動日期以主辦 Facebook 為準' }),
    b('bts12', '2026-12-12', '18:15', 'transport', 'BTS Ratchayothin → Thong Lo', '同一條素坤逸線，大約 35 分鐘。出 Thong Lo 站再 Grab 入 Sukhumvit 55 巷。', { mode: '地鐵' }),

    b('dusitarun', '2026-12-13', '10:30', 'sight', 'Suan Dusit Arun 天台公園（Dusit Central Park）',
      '2025 年 9 月新開，泰國最大嘅天台公園，喺 Silom／Rama IV 交界商場頂樓，望住對面 Lumphini 公園同成個 CBD。06:00–22:00 免費入場。之前嚟過曼谷都未見過。BTS Sala Daeng／MRT Si Lom 站。',
      { place: maps('Dusit Central Park Bangkok') }),
    b('lunch13', '2026-12-13', '12:30', 'food', '午餐・Central Park 商場', '商場新開，美食廣場同餐廳都多。', { mealType: '午' }),
    b('spa13', '2026-12-13', '14:30', 'rest', '按摩／Spa 或回酒店午睡', '晚餐喺 Soi Si Bamphen，離 Silom 唔遠，唔使走太遠。'),

    b('brunch14', '2026-12-14', '10:00', 'food', 'Brunch・酒店附近', '最後一餐慢慢食，買埋手信。', { mealType: '早' }),
    b('checkout14', '2026-12-14', '12:00', 'hotel', '退房', '行李執好先落 lobby。'),
    b('toairport14', '2026-12-14', '12:30', 'transport', 'Grab 去素萬那普機場', '星期一中午入機場預 45–60 分鐘；國際線提早 2 小時到。', { mode: '的士' }),
    b('tg606', '2026-12-14', '15:35', 'transport', 'TG606 曼谷 → 香港｜19:30 抵達（未訂）',
      '泰國國際航空 TG606，BKK → HKG 客運大樓 1，約 2 小時 55 分鐘。\n⚠️ 機票未訂：截圖係 12/1 嗰班，12/14 嘅時間同價錢要重新查。',
      { mode: '航班', from: '曼谷 BKK', to: '香港 HKG T1', warn: '機票未訂，12/14 班次時間待確認' }),
  ];

  // 舊嘅「下午回程航班（時間待補）」由 TG606 取代
  const keep = trip.blocks.filter((x) => !x.id.startsWith('mok-plan-') && x.id !== 'mok-flight-20261214');
  const all = [...keep, ...plan];
  // 每日按時間重排 order（冇時間嘅排最後）
  const blocks = trip.days.flatMap((day) => all.filter((x) => x.dayId === day.id)
    .sort((a, c) => (a.time || '99:99').localeCompare(c.time || '99:99'))
    .map((x, i) => ({ ...x, order: i })));
  assert.equal(blocks.length, all.length);
  const days = trip.days.map((d) => ({ ...d, ...(DAY_THEMES[d.date] ?? {}) }));
  const flights = [{
    group: `全團 ${trip.members.length} 人`, from: '香港出發',
    flightOut: 'TG601', timeOut: '2026/12/10 12:55 HKG T1 → 14:55 BKK',
    flightBack: 'TG606', timeBack: '2026/12/14 15:35 BKK → 19:30 HKG T1',
    status: '未訂・待確認',
    note: '泰國國際航空。時間參考截圖（11/26 去、12/1 回），12/10、12/14 班次與價錢要重新查。',
  }];

  tx.update(familyRef, { theme: { ...f.data()!.theme, ...theme, bg: '#FFF7EA' }, updatedAt: Date.now() });
  tx.update(tripRef, {
    'meta.theme': theme, 'meta.flights': flights, 'meta.subtitle': '2026/12/10 – 12/14 · 8 大人 · 夏日汽水團',
    days, blocks, version: trip.version + 1, updatedAt: Date.now(), updatedBy: actor,
  });
});

const trip = (await tripRef.get()).data() as TripDocument;
const family = (await familyRef.get()).data()!;
assert.equal(family.theme.preset, 'summer');
assert.equal(trip.meta.theme?.preset, 'summer');
for (const id of ['mok-laylao-20261210', 'mok-seabangkok-20261212', 'mok-iode-20261213']) assert(trip.blocks.some((x) => x.id === id), id);
assert(trip.blocks.some((x) => x.title.includes('กินลมชมสะพาน')));
assert(!trip.blocks.some((x) => x.id === 'mok-flight-20261214'));
assert.equal(trip.blocks.filter((x) => x.id.startsWith('mok-plan-')).length, 19);
console.log(`✓ Mok 曼谷：夏日主題、航班、${trip.blocks.length} 個積木（4 餐已訂晚餐保留），version ${trip.version}`);
process.exit(0);
