// 2026-12-01：Mok 曼谷
// 1) 12/12 早上分隊：One Piece 只有 B、Sun 去；其他 6 位去 Benjakitti 森林公園＋Phrom Phong，12:45 會合午餐。
// 2) 12/11 Thonburi Market Place 補攻略。晚餐訂位全部不動。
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
await readFile(join(config, 'backup-2026-12-01-14-36/firestore.json'));
initializeApp({ credential: cert(JSON.parse(await readFile(join(config, 'service-account.json'), 'utf8'))) });
const db = getFirestore();
const tripRef = db.doc('families/mok/trips/bangkok2026');
const maps = (q: string) => ({ name: q, mapUrl: `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(q)}` });
const OP = ['b', 'sun'];
const OTHERS = ['sau', 'ping', 'chat', 'ning', 'ting', 'tingjai'];

const THONBURI_DESC = `曼谷西岸大型露天市場（約 4.8 萬平方米），本地人去多過遊客。分幾區：海鮮＋生肉、蔬果花卉、熟食區（有吊燈大食堂同大風扇）、連鎖餐廳；旁邊仲有植物寵物、平價衫、古董佛牌攤，同一間有約 240 間舖嘅復古商場 Classic House（10:00–20:00）。

【海鮮點玩】
1. 喺海鮮檔揀游水蝦、蟹、魷魚、蠔，秤重先俾錢
2. 好多檔口幫你免費燒、蒸或者炒，有啲會收少少加工費——落單前一定問清楚「價錢係一斤／一公斤定一隻」同「燒係咪免費」
3. 拎號碼牌等 15–20 分鐘，熱門檔可以等成個鐘
4. 去熟食區搵位坐低食；沾醬可能好少或者要另外買

【旅客回報價錢】（未必最新，只作參考）
游水大頭蝦約 550 泰銖／公斤、魷魚約 380／公斤、螺半公斤 300、生蠔 6 隻 500。有人話鹽燒魚唔夠新鮮、生蠔一般——今晚同後日都係海鮮大餐，午餐可以揀燒蝦、燒魷魚就夠。

【其他值得食】粉絲蝦煲、蟹肉炒飯、炸油條配豆漿、魚蛋粿條湯、芒果糯米飯、鮮榨果汁、西瓜。

【小貼士】
• 8 個人分兩三檔買，排隊快啲
• 帶夠現金同零錢；附近有 ATM，少數檔口收卡
• 12 月白天都夠熱，11:00 前到最舒服；有旅客提醒唔好晏過 17:00 先去
• 隔籬 Sanam Luang 2 公園（05:00–20:00 免費）有乾淨廁所，食完可以行吓`;

await db.runTransaction(async (tx) => {
  const t = await tx.get(tripRef); assert(t.exists);
  const trip = t.data() as TripDocument;
  const dayId = (date: string) => { const d = trip.days.find((x) => x.date === date); assert(d, date); return d.id; };
  const d12 = dayId('2026-12-12');
  const ids = new Set(trip.members.map((m) => m.id));
  for (const id of [...OP, ...OTHERS]) assert(ids.has(id), `member ${id}`);

  const b = (id: string, time: string, type: Block['type'], title: string, desc: string, extra: Partial<Block> = {}): Block =>
    ({ id: `mok-plan-${id}`, type, dayId: d12, order: 0, time, durationMin: 0, title, desc, ...extra });

  let blocks = trip.blocks
    .filter((x) => x.id !== 'mok-plan-lunch12')
    .map((x) => {
      if (x.id === 'mok-plan-thonburi') return { ...x, desc: THONBURI_DESC };
      if (x.id === 'mok-plan-onepiece') return {
        ...x, title: 'B & Sun・ONE PIECE EMOTION 展覽（開幕日）', assignees: OP,
        desc: x.desc!.replace('8 人共省', '2 人共省').replace(/\n\n開幕日兼星期六/, '\n\n只有 B、Sun 去：Early Bird 2 張共 818 泰銖。開幕日兼星期六'),
      };
      return x;
    });

  const add: Block[] = [
    b('split12', '09:30', 'split', '早上分隊：海賊王組／公園＋商場組', '12:45 喺 Phrom Phong 會合食午餐。兩邊都喺 BTS 素坤逸線上，Punnawithi 去 Phrom Phong 約 15 分鐘，唔使轉車。', {
      groups: [
        { label: '海賊王組', desc: 'BTS 去 Punnawithi，Cloud 11 三樓睇 ONE PIECE EMOTION。', memberIds: OP },
        { label: '公園＋商場組', desc: '10:00 Benjakitti 森林公園行天空步道，11:30 去 Phrom Phong 行 EmQuartier／EmSphere。', memberIds: OTHERS },
      ],
    }),
    b('benjakitti', '10:00', 'sight', '公園組・Benjakitti 森林公園天空步道',
      '市中心一大片濕地森林公園，由舊煙草廠改建，有架空嘅天空步道（Skywalk）可以喺樹頂行一圈，望住 Asok 一帶高樓。免費入場，早上未太熱最好行。MRT 詩麗吉國家會議中心站（Queen Sirikit）出口就到；由 BTS Asok 行過去約 10 分鐘。行 1 小時左右，著好行嘅鞋。',
      { place: maps('Benjakitti Forest Park Bangkok'), assignees: OTHERS }),
    b('emquartier', '11:30', 'shopping', '公園組・EmQuartier／EmSphere 行街',
      'BTS Phrom Phong 站直通 EmQuartier、Emporium；EmSphere 喺對面（2023 年開，有好多本地品牌同 café）。冷氣足，等海賊王組嚟會合。',
      { place: maps('EmQuartier Bangkok'), assignees: OTHERS }),
    b('lunch12', '12:45', 'food', '全員會合・午餐 Phrom Phong',
      '海賊王組 BTS Punnawithi → Phrom Phong 約 15 分鐘。EmQuartier 同 EmSphere 都有好多餐廳，8 個人建議揀有大枱嘅泰菜館。食完 14:00 返酒店休息，16:00 再一齊去 Green Vintage。',
      { mealType: '午', place: maps('EmQuartier Bangkok') }),
  ];
  blocks = [...blocks.filter((x) => !add.some((a) => a.id === x.id)), ...add];
  const sorted = trip.days.flatMap((d) => blocks.filter((x) => x.dayId === d.id)
    .sort((a, c) => (a.time || '99:99').localeCompare(c.time || '99:99')).map((x, i) => ({ ...x, order: i })));
  assert.equal(sorted.length, blocks.length);
  const days = trip.days.map((d) => d.date === '2026-12-12'
    ? { ...d, highlights: '早上分隊：B、Sun 去 ONE PIECE 展覽；其他人去森林公園天空步道再行 Phrom Phong，12:45 會合午餐。傍晚一齊去 Green Vintage 精釀市集，夜晚通羅海鮮。' }
    : d);
  tx.update(tripRef, { blocks: sorted, days, version: trip.version + 1, updatedAt: Date.now(), updatedBy: 'claude-admin-mok-split-2026-12-01' });
});

const trip = (await tripRef.get()).data() as TripDocument;
const show = (date: string) => { const d = trip.days.find((x) => x.date === date)!; return trip.blocks.filter((x) => x.dayId === d.id).sort((a, c) => a.order - c.order).map((x) => `  ${x.time} ${x.title}`).join('\n'); };
assert(trip.blocks.find((x) => x.id === 'mok-plan-onepiece')?.assignees?.join() === 'b,sun');
assert(trip.blocks.find((x) => x.id === 'mok-plan-thonburi')?.desc?.includes('海鮮點玩'));
assert(trip.blocks.some((x) => x.id === 'mok-seabangkok-20261212'));
console.log(`✓ version ${trip.version}\n12/11:\n${show('2026-12-11')}\n12/12:\n${show('2026-12-12')}`);
process.exit(0);
