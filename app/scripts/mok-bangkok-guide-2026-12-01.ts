// 2026-12-01：Mok 曼谷「指南＆必買」寫入攻略（交通／住宿／景點／食／實用）。
// 只取代 id 以 mok-guide- 開頭嘅項目，其他人手加嘅保留。
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { homedir } from 'node:os';
import { join } from 'node:path';
import { cert, initializeApp } from 'firebase-admin/app';
import { getFirestore } from 'firebase-admin/firestore';
import type { TripDocument } from '../src/types/legacy';
import type { GuideItem } from '../src/types/trip';

if (process.env.SONGSONG_CONFIRM_WRITE !== '1' || process.env.FIRESTORE_EMULATOR_HOST) throw new Error('Production confirmation required');
const config = join(homedir(), '.config/songsong');
await readFile(join(config, 'backup-2026-12-01-14-47/firestore.json'));
initializeApp({ credential: cert(JSON.parse(await readFile(join(config, 'service-account.json'), 'utf8'))) });
const db = getFirestore();
const tripRef = db.doc('families/mok/trips/bangkok2026');

type Item = Omit<GuideItem, 'id' | 'images' | 'buyable' | 'source' | 'order'> & { key: string; images?: string[] };
const ITEMS: Item[] = [
  // ── 交通 ──
  { key: 'arl', category: '交通', emoji: '🚄', name: '機場快線 Airport Rail Link', localName: 'แอร์พอร์ต เรล ลิงก์', tag: '12/10、12/14',
    note: '素萬那普機場 ⇄ Phaya Thai（酒店樓下），約 26 分鐘，每人約 45 泰銖。',
    desc: `【去程 12/10】入境後跟住「Train to City」指示落 B 層，買 City Line 單程票（售票機或櫃位），坐到尾站 Phaya Thai。1 號出口天橋直通酒店 2 樓。
【回程 12/14】由酒店天橋入 Phaya Thai 站，坐到尾站 Suvarnabhumi，上一層就係離境大堂。
大約 10–15 分鐘一班。8 個人行李多、唔想上落樓梯，可以改叫兩架 GrabCar XL（約 45–60 分鐘，視乎塞車）。` },
  { key: 'bts', category: '交通', emoji: '🚝', name: 'BTS 素坤逸線：酒店樓下一條線玩晒', localName: 'รถไฟฟ้าบีทีเอส สายสุขุมวิท', tag: '主力交通',
    note: '酒店喺 Phaya Thai 站，今次大部分地方都喺同一條線，唔使轉車。',
    desc: `由 Phaya Thai 出發大約時間：
• Ari（12/10 晚餐）：3 個站，約 6 分鐘
• Ratchayothin（Green Vintage）：約 15 分鐘
• Asok（Benjakitti 公園）：約 12 分鐘
• Phrom Phong（EmQuartier 午餐）：約 15 分鐘
• Thong Lo（SEA 晚餐）：約 18 分鐘
• Punnawithi（ONE PIECE 展）：約 35 分鐘
• 12/13 去 Dusit Central Park：去 Siam 轉 Silom 線到 Sala Daeng
車票：月台入口售票機買單程票，或者買張 Rabbit 卡增值用。平日 7–9 點、17–19 點好逼，8 個人分兩卡車廂上。` },
  { key: 'grab', category: '交通', emoji: '🚕', name: 'Grab 叫車', tag: 'Thonburi、晚餐用',
    note: '8 個人叫兩架：GrabCar 坐 4 人，GrabCar XL 坐 6 人。',
    desc: `出發前喺香港下載好 Grab、綁定信用卡，到時唔使講價。上車前對清楚車牌。
用得着嘅日子：12/11 去 Thonburi Market Place（約 40–50 分鐘）、由 Pinklao 去河邊、各晚食完返酒店。
司機睇唔明英文地址，可以俾佢睇下面嘅泰文。`,
    showText: 'โรงแรมอีสติน แกรนด์ พญาไท ถนนพญาไท ใกล้ BTS พญาไท' },

  // ── 住宿 ──
  { key: 'hotel', category: '住宿', emoji: '🏨', name: 'Eastin Grand Hotel Phayathai', localName: 'โรงแรมอีสติน แกรนด์ พญาไท', tag: '12/10–14 四晚',
    note: '18 Phaya Thai Road, Ratchathewi（The Unicorn Building）。入住 14:00 起，退房 12:00 前。',
    desc: `BTS／機場快線 Phaya Thai 站 1 號出口有天橋直通酒店 2 樓，落雨都唔使濕。
入住要出示護照同信用卡（按金）。
12/14 退房後想出去食 brunch，可以先喺前台寄存行李。`,
    showText: 'โรงแรมอีสติน แกรนด์ พญาไท ถนนพญาไท' },

  // ── 景點 ──
  { key: 'onepiece', category: '景點', emoji: '🏴‍☠️', name: 'ONE PIECE EMOTION 展覽', localName: 'นิทรรศการ ONE PIECE EMOTION', tag: '12/12・B & Sun',
    note: 'Cloud 11 三樓 ACG Hub（Sukhumvit 101，BTS Punnawithi）。10:00–21:00，最後入場 20:00。',
    desc: `【買飛】Ticketmelon 網上買。Early Bird 每人 409 泰銖，賣到 12/11 晚；之後正價 490。所有飛都唔使揀日子，展期內（12/12 至 2027/3/14）任何一日入一次。B、Sun 兩張 Early Bird 共 818 泰銖，12/11 前買。
【限定版】Limited Figure Pass（Early Bird 1,290，正價 1,490）送 Gear 5 路飛 figure，全球限 5,000 套。
【展區】25 週年回顧大道、和之國（山治 vs 奎因、索隆 vs 傑克）、蛋頭島（1:1 未來路飛、維加龐克博士）、新四皇。
【規則】唔分場次、唔可以再入場。可以影相（個別區除外），唔准錄播放中嘅影片、唔准自拍棍、閃光燈同腳架。大過 A3 嘅袋要寄存。贈品喺場內憑 QR code 領取。
開幕日兼星期六，建議 09:45 到門口。` },
  { key: 'greenvintage', category: '景點', emoji: '🍺', name: 'Green Vintage 夜市 × Craft Klang Krung 2', localName: 'ตลาดกรีนวินเทจ รัชโยธิน', tag: '12/12 傍晚',
    note: 'BTS Ratchayothin 站 2 號出口。16:00 開到半夜。',
    desc: `平時係復古夜市；12/11 起有第二屆「คราฟต์กลางกรุง」精釀市集：泰國本地精釀啤酒、手作工藝、衫褲飾物、藝術品、小食同現場音樂。上屆（2026 年 5 月）70 幾個啤酒品牌、免費入場。
建議 16:00 天未黑去，18:15 坐 BTS 直落 Thong Lo 食晚飯（同一條線，約 35 分鐘）。
⚠️ 12/13 有冇開、每日時間未確認，去之前睇 Facebook「คราฟต์กลางกรุง」。`,
    showText: 'ตลาดกรีนวินเทจ รัชโยธิน' },
  { key: 'thonburi', category: '景點', emoji: '🦐', name: 'Thonburi Market Place 海鮮市場', localName: 'ตลาดธนบุรี (สนามหลวง 2)', tag: '12/11 午餐',
    note: '湄南河西岸 Borommaratchachonnani 路，食物市場約 07:00–20:00。由酒店 Grab 約 40–50 分鐘。',
    desc: `【點玩】喺海鮮檔揀游水蝦、蟹、魷魚，秤重俾錢 → 好多檔免費幫你燒、蒸、炒（有啲收少少加工費）→ 拎號碼牌等 15–20 分鐘，熱門檔可以等成個鐘 → 去熟食區（有吊燈大食堂同大風扇）坐低食。
【一定要問】價錢係「每公斤」定「每隻」；燒／蒸係咪免費；沾醬可能好少要另外買。
【旅客回報價錢】游水大頭蝦約 550 泰銖／公斤、魷魚約 380／公斤、螺半公斤 300、生蠔 6 隻 500（未必最新）。有人話鹽燒魚唔夠新鮮、生蠔一般，燒蝦燒魷魚最穩陣。
【其他好食】粉絲蝦煲、蟹肉炒飯、炸油條配豆漿、魚蛋粿條湯、芒果糯米飯、鮮榨果汁。
【其他區】花卉植物、寵物、平價衫、古董佛牌；Classic House 復古商場（約 240 間舖，10:00–20:00）。
【貼士】8 個人分兩三檔買；帶夠現金零錢（附近有 ATM）；11:00 前到最舒服；隔籬 Sanam Luang 2 公園有乾淨廁所。當晚同後日都係海鮮大餐，午餐唔使叫太多。`,
    showText: 'กิโลละเท่าไหร่ / ย่างให้ด้วย ฟรีไหม (每公斤幾錢？可唔可以幫我燒，免唔免費？)' },
  { key: 'benjakitti', category: '景點', emoji: '🌳', name: 'Benjakitti 森林公園天空步道', localName: 'สวนป่าเบญจกิติ', tag: '12/12・公園組',
    note: 'MRT 詩麗吉國家會議中心站出口就到；BTS Asok 行過去約 10 分鐘。免費。',
    desc: `舊煙草廠改建嘅市中心濕地森林公園，架空嘅天空步道（Skywalk）喺樹頂繞一圈，背景係 Asok 一帶高樓，好好影相。
早上未太熱最好，行一個鐘左右。著好行嘅鞋、帶水同帽。行完坐 BTS Asok → Phrom Phong（1 個站）去 EmQuartier 等海賊王組。` },
  { key: 'dusitarun', category: '景點', emoji: '🌿', name: 'Suan Dusit Arun 天台公園（Dusit Central Park）', localName: 'ดุสิต เซ็นทรัล พาร์ค', tag: '12/13 上午',
    note: '2025 年 9 月開，泰國最大天台公園。06:00–22:00，免費。BTS Sala Daeng／MRT Si Lom。',
    desc: `喺 Silom 同 Rama IV 交界新商場 Central Park 頂樓，對正 Lumphini 公園同成個 CBD 天際線。商場未開門都有專用升降機上去。
落嚟商場午餐，下晝按摩，夜晚 iODE 喺 Soi Si Bamphen，唔使走遠。` },
  { key: 'riverside', category: '景點', emoji: '🌅', name: '河邊日落 × 拉瑪八世大橋瀑布煙火', localName: 'สวนสันติชัยปราการ / สะพานพระราม 8', tag: '12/11 傍晚',
    note: 'Santichaiprakarn 公園（白色 Phra Sumen 古堡旁），正對拉瑪八世大橋。',
    desc: `17:30 去公園睇日落，Phra Athit 路一帶有酒吧 café 可以坐。19:45 晚餐餐廳 กินลมชมสะพาน 已訂望煙火嘅枱，20:45 煙火由橋身垂落好似瀑布，配聲光秀。
餐廳最多等 10 分鐘，唔好遲。` },

  // ── 食 ──
  { key: 'dinners', category: '食', emoji: '🍽️', name: '四晚已訂晚餐一覽', tag: '已訂',
    note: '全部 8 人，訂位資料同必點喺每日行程入面。',
    desc: `• 12/10（四）19:30 Lay Lao Ari 店：寮國／依善菜，米芝蓮必比登，炸魷魚同炸五花腩必點
• 12/11（五）19:45 กินลมชมสะพาน 大橋河畔餐廳：燒河蝦、睇煙火
• 12/12（六）19:00 SEA Bangkok（Sukhumvit 55）：招牌 SEA 醬炒蟹，只收現金或 QR
• 12/13（日）19:00 iODE 法式海鮮（Soi Si Bamphen）：私人包廂，生蠔拼盤`,
    images: ['/assets/dining/laylao.jpg'] },
  { key: 'spicy', category: '食', emoji: '🌶️', name: '落單講辣度', tag: '實用泰文',
    note: '泰菜「小辣」對香港人嚟講已經好辣，唔食得辣就講唔要辣。',
    desc: '指住下面句子俾店員睇：唔要辣（ไม่เผ็ด）、少少辣（เผ็ดนิดหน่อย）、唔要芫荽（ไม่ใส่ผักชี）、唔要冰（ไม่ใส่น้ำแข็ง）、埋單（เช็คบิล）。',
    showText: 'ไม่เผ็ด (唔要辣) / เผ็ดนิดหน่อย (少少辣) / ไม่ใส่ผักชี (唔要芫荽)' },

  // ── 實用 ──
  { key: 'weather', category: '實用', emoji: '☀️', name: '12 月天氣同著衫', tag: '乾季',
    note: '曼谷 12 月係乾季，大約 22–32°C，少雨但中午好曬。',
    desc: `著薄身透氣衫、帶帽、太陽眼鏡、SPF50 防曬（2 小時補一次）。
商場、BTS 同餐廳冷氣好勁，帶件薄外套。
行程工具箱有「天氣防曬」：睇即時溫度、紫外線同飲水記錄。` },
  { key: 'money', category: '實用', emoji: '💵', name: '錢、付款同小費', tag: '帶現金',
    note: '市場、小店、SEA Bangkok 都要現金；商場同大餐廳可以碌卡。',
    desc: `• 出發前喺香港換定部分泰銖，夠頭兩日用；細銀紙（20、50、100）好有用
• 泰國嘅 QR 付款多數要泰國銀行戶口，遊客唔好靠佢
• 小費：按摩每人 50–100 泰銖；餐廳單上已有 service charge 就唔使再俾
• 8 個人夾數用工具箱「夾數」：入總數、揀人數同小費，即刻計到每人幾錢同港幣` },
  { key: 'massage', category: '實用', emoji: '💆', name: '按摩攻略', tag: '12/11、12/13 下午',
    note: '連鎖店（例如 Health Land、Let\'s Relax）環境乾淨、價錢清楚，8 個人最好預早一日訂位。',
    desc: `泰式按摩會拉筋、力度大，做之前講清楚力度。精油按摩較溫和。
做完記得俾小費（每人 50–100 泰銖）。食飽之後隔一個鐘先做。`,
    showText: 'เบาหน่อย (輕力啲) / แรงอีกหน่อย (大力啲) / เจ็บ (痛)' },
];

await db.runTransaction(async (tx) => {
  const t = await tx.get(tripRef); assert(t.exists);
  const trip = t.data() as TripDocument;
  const keep = (trip.guide ?? []).filter((g) => !g.id.startsWith('mok-guide-'));
  const items: GuideItem[] = ITEMS.map(({ key, images, ...rest }, i) => ({
    ...rest, id: `mok-guide-${key}`, images: images ?? [], buyable: false, source: 'manual', order: i,
  }));
  tx.update(tripRef, { guide: [...items, ...keep.map((g, i) => ({ ...g, order: items.length + i }))], version: trip.version + 1, updatedAt: Date.now(), updatedBy: 'claude-admin-mok-guide-2026-12-01' });
});

const trip = (await tripRef.get()).data() as TripDocument;
assert.equal(trip.guide.filter((g) => g.id.startsWith('mok-guide-')).length, ITEMS.length);
console.log(`✓ version ${trip.version}，指南 ${trip.guide.length} 項：\n` + trip.guide.map((g) => `  [${g.category}] ${g.emoji ?? ''} ${g.name}`).join('\n'));
process.exit(0);
