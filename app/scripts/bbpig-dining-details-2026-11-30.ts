// 2026-11-30 第二輪：餐廳全名、特色、必點菜（中＋當地語言）、配圖；Maneku 改明兩人。
// 只改指定 id 積木的 title/desc/place/images/budget，可重跑。Run backup:production first.
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { homedir } from 'node:os';
import { join } from 'node:path';
import { cert, initializeApp } from 'firebase-admin/app';
import { getFirestore } from 'firebase-admin/firestore';
import type { Block, Trip } from '../src/types/trip';
if(process.env.SONGSONG_CONFIRM_WRITE!=='1'||process.env.FIRESTORE_EMULATOR_HOST)throw new Error('Production confirmation required');
initializeApp({credential:cert(JSON.parse(await readFile(join(homedir(),'.config/songsong/service-account.json'),'utf8')))});
const db=getFirestore();const actor='claude-admin-bbpig-2026-11-30b';
const map=(q:string)=>`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(q)}`;
const img=(f:string)=>[`/assets/dining/${f}.jpg`];
const must=(items:string[])=>`\n\n必點：\n${items.map(s=>`• ${s}`).join('\n')}`;

type Patch=Partial<Block>;
const P:Record<string,Patch>={
 'tpe-weilu-20261202':{title:'晚餐・圍爐酸菜白肉火鍋',
  desc:'12/2（三）19:10。台北 30 年老字號東北酸菜白肉鍋，大安區仁愛路巷內老宅，炭火銅鍋上桌。湯底用豬骨加螃蟹、鮮蚵提鮮，沾醬（芝麻醬、腐乳、韭菜花）自家調。'+must(['酸菜白肉鍋（中鍋約 4–6 人份，內有酸菜、白肉、凍豆腐、螃蟹）','酸菜燒餅','自調沾醬：芝麻醬＋腐乳＋韭菜花'])+'\n\n價錢係舊食記數字，以現場為準。',
  place:{name:'圍爐酸菜白肉火鍋',mapUrl:map('圍爐酸菜白肉火鍋 台北')},images:img('weilu')},
 'tpe-zhanji-20261203':{title:'晚餐・詹記麻辣火鍋 西門大世界店',
  desc:'12/3（四）18:00。台北難訂麻辣鍋名店，西門町大世界商業大樓 B1（捷運西門站 1 號出口步行約 5 分鐘），新莊總店、敦南店之後的第三間。'+must(['鴨血（招牌，滑嫩如果凍）','豆腐（入味）','老油條（煮麻辣湯最好味）','大腸頭','茼蒿／大陸妹（季節限定）']),
  place:{name:'詹記麻辣火鍋 西門大世界店',mapUrl:map('詹記麻辣火鍋 西門大世界店')},images:img('zhanji')},
 'tpe-zhengtianxia-20261204':{title:'晚餐・蒸天下海鮮蒸氣火鍋',
  desc:'12/4（五）20:00，啪骨之後。海鮮蒸氣鍋：活海鮮分層清蒸，滴落的湯汁變火鍋湯底，最後煮粥收尾。'+must(['海鮮塔（雙人套餐，六層，有專人控時間）','黃金海鮮粥（壓軸，用海鮮湯底熬）','螃蟹（要預訂）'])+'\n\n⚠️ 我只搵到板橋店（新北市板橋區漢生東路 193 巷 9 號，板新站），晚市網上寫到 20:30 或 22:00，20:00 入座要先打電話確認：02-8951-9538。',
  place:{name:'蒸天下海鮮蒸氣火鍋 板橋',mapUrl:map('蒸天下海鮮蒸氣火鍋 板橋 漢生東路193巷9號')},images:img('zhengtianxia')},
 'tpe-baofuji-20261205':{title:'鮑福記 鮑魚雞湯火鍋・玩 board game',
  desc:'12/5（六）11:30。全台第一間粵式鮑魚雞湯火鍋（2026-07 開幕），中正區金山南路一段 8 號，近華山／忠孝新生站，營業到凌晨 1:30。一鍋四階段：鮑魚玉米雞湯 → 涮手工料同和牛 → 加薄荷葉 → 拉麵收尾。'+must(['鮑魚玉米雞鍋（約 NT$1,680 起／鍋，活鮑現撈）','上湯花膠','和牛、手工涮料','自助小菜：涼拌魚皮、醃蘿蔔、毛豆（任取）']),
  place:{name:'鮑福記 鮑魚雞湯火鍋',mapUrl:map('鮑福記 鮑魚雞湯火鍋 金山南路一段8號')},images:img('baofuji')},
 'tpe-eatogether-20261206':{title:'旭集 和食集錦 信義店（下午餐）',
  desc:'12/6（日）14:30。台北最難訂的和食自助餐，下午餐時段 14:30–16:30；信義 A13 遠東百貨 9 樓（松仁路 58 號）。訂位每位要預付 NT$500 訂金。'+must(['現切刺身','龍蝦腳味噌湯','師傅現場料理（壽司、炸物、燒物）','甜點新品：日本妹尾徹 × 北海道十勝四葉乳業'])+'\n\n假日下午餐舊價約 NT$1,390＋10%，以現場為準。',
  place:{name:'旭集 和食集錦 信義店',mapUrl:map('旭集 和食集錦 信義店')},images:img('eatogether')},
 'tpe-jianglaodie-20261207':{title:'晚餐・蔣老爹（待確認哪一間）',
  desc:'12/7（一）18:00。「蔣老爹」有幾個品牌：蔣老爹愛吃鍋（麻辣鍋，中山北路二段 32-1 號，捷運中山站 4 號出口，17:00–01:00）、蔣老爹涮涮鍋（市民大道，八種湯底）、蔣老爹水餃麵食館。\n\n愛吃鍋必點：\n• 炸魚皮（配麻辣鍋）\n• 鐵觀音（解辣）\n\n涮涮鍋必點：\n• 台灣松阪豬\n• 台灣月見溫體牛',
  place:{name:'蔣老爹愛吃鍋 中山旗艦店',mapUrl:map('蔣老爹愛吃鍋 中山旗艦店')}},
 'tpe-youyou-20261205':{desc:'12/5（六）20:30。⚠️ 網上搵唔到叫「有有」嘅店，請補全名或地址。',place:{name:'有有',mapUrl:map('有有 台北')}},
 'maneku-20261209':{title:'晚餐・Maneku Omakase（B・Sun 兩人，已付一半訂金）',budget:'THB 5,555++／位，兩人約 THB 11,110++',images:img('maneku')},
 'laylao-20261210':{title:'晚餐・Lay Lao 泰國東北菜 Ari 店（已訂・同 Mok 家 8 人）',images:img('laylao')},
 'khinlom-20261211':{images:img('khinlom')},
 'seabangkok-20261212':{title:'晚餐・SEA Bangkok 泰式海鮮（已訂・同 Mok 家 8 人）',images:img('seabangkok')},
 'iode-20261213':{title:'晚餐・iODE 法式海鮮小館・私人包廂（已訂・同 Mok 家 8 人）',images:img('iode')},
};
// 曼谷各店的說明（兩個家庭共用）
const laylaoMust=must(['炸魷魚淋 Lay Lao 醬｜ปลาหมึกทอดซอสเลลาว','炸五花腩淋招牌醬｜หมูสามชั้นทอดซอสเลลาว','琅勃拉邦青木瓜沙律｜ตำหลวงพระบาง','柚子沙律｜ยำส้มโอ','炸蝦餅｜ทอดมันกุ้ง','芋頭雪糕（配粟米、花生）｜ไอศกรีมเผือก']);
const laylaoDesc=`12/10（四）19:30 已訂，8 人。訂位編號 260900，訂位名 Sun Sun。米芝蓮必比登推介嘅寮國／依善菜，招牌係海鮮同炸物。地址：65 Phahon Yothin 7, Phaya Thai（Ari）。${laylaoMust}\n\n食評話普通青木瓜沙律偏淡，炸物同海鮮最穩陣。`;
const khinMust=must(['燒河蝦（招牌第一名，每日直送）｜กุ้งแม่น้ำเผา','青檸蒸魷魚｜หมึกนึ่งมะนาว','椒鹽炒軟殼蟹｜ปูนิ่มคั่วพริกเกลือ','椰青焗烏打｜ห่อหมกในลูกมะพร้าว','炸蝦餅｜ทอดมันกุ้ง','柚子沙律｜ยำส้มโอ','魚露炸盲鰽｜ปลากะพงทอดน้ำปลา']);
const khinDesc=`12/11（五）19:45 已訂，8 人，訂位名 Michael Hui；要求枱位、望到煙火。最多可遲到 10 分鐘。\n湄南河邊、望住拉瑪八世大橋，有現場音樂。拉瑪八世大橋瀑布煙火 20:45：煙火從橋身垂落像瀑布，配聲光秀。${khinMust}\n\n熱門菜可能早賣完，早啲落單。`;
const seaMust=must(['招牌 SEA 醬（新加坡辣椒蟹醬＋泰式）配蟹｜ปูซอสซี','蟹肉炒飯｜ข้าวผัดปู','炭燒河蝦配海鮮醬｜กุ้งแม่น้ำเผา','冬蔭功｜ต้มยำกุ้ง','蟹汁蘸麵包（食評最愛）']);
const seaDesc=`12/12（六）19:00 已訂，8 人。訂位編號 121269，訂位名 K.Michael Hui。逢星期日休息。\nSukhumvit 55（Thong Lo）住宅巷內嘅家庭式海鮮店，招牌係自家 SEA 醬。只收現金或 QR 付款，記得帶現金。${seaMust}`;
const iodeMust=must(['生蠔拼盤配三款醬（Combo iODE）｜Huîtres Fine de Claire','iODE 海鮮意粉（蝦、海膽、鳥蛤）｜Pâtes iODE aux fruits de mer','熟成鯛魚刺身｜Daurade maturée en crudo','八爪魚｜Poulpe','Brillat-Savarin 芝士焦香芝士蛋糕｜Cheesecake brûlé au Brillat-Savarin']);
const iodeDesc=`12/13（日）19:00 已訂，private room 私人包廂，8 人，訂位名 Michael Hui。有問題餐廳會 LINE 聯絡。\n法式海鮮 neo-bistro，名字 iode 係法文「碘」（生蠔海水味）。主廚 Franck Le Bayon（前 Cocotte），Soi Si Bamphen。${iodeMust}`;
Object.assign(P['laylao-20261210'],{desc:laylaoDesc});
Object.assign(P['khinlom-20261211'],{desc:khinDesc});
Object.assign(P['seabangkok-20261212'],{desc:seaDesc});
Object.assign(P['iode-20261213'],{desc:iodeDesc});
const mokP:Record<string,Patch>={
 'mok-laylao-20261210':{title:'晚餐・Lay Lao 泰國東北菜 Ari 店（已訂）',desc:laylaoDesc,images:img('laylao')},
 'khinlom-20261211':{desc:khinDesc,images:img('khinlom')},
 'mok-seabangkok-20261212':{title:'晚餐・SEA Bangkok 泰式海鮮（已訂）',desc:seaDesc,images:img('seabangkok'),place:{name:'SEA Bangkok Sukhumvit 55',mapUrl:map('SEA Bangkok Sukhumvit 55')}},
 'mok-iode-20261213':{title:'晚餐・iODE 法式海鮮小館・私人包廂（已訂）',desc:iodeDesc,images:img('iode')},
};
P['seabangkok-20261212'].place={name:'SEA Bangkok Sukhumvit 55',mapUrl:map('SEA Bangkok Sukhumvit 55')};

// Maneku：只改開頭一行講明兩人，保留菜單
const apply=async(path:string,patches:Record<string,Patch>)=>{
 const ref=db.doc(path);
 await db.runTransaction(async tx=>{
  const s=await tx.get(ref);assert(s.exists);const trip=s.data() as Trip;
  const seen=new Set<string>();
  const blocks=trip.blocks.map(b=>{
   const p=patches[b.id];if(!p)return b;seen.add(b.id);
   const nb={...b,...p};
   if(b.id==='maneku-20261209')nb.desc=b.desc!.replace(/^12\/9（三）18:00，[^\n]*/,'12/9（三）18:00，B・Sun 兩人，Pattanakarn 20 分店。已付一半訂金，餘額現場付。');
   return nb;
  });
  for(const id of Object.keys(patches))assert(seen.has(id),`${path} 缺 ${id}`);
  tx.update(ref,{blocks,version:trip.version+1,updatedAt:Date.now(),updatedBy:actor});
 });
};
await apply('families/bbpig/trips/dec2026',P);
await apply('families/mok/trips/bangkok2026',mokP);
const bb=(await db.doc('families/bbpig/trips/dec2026').get()).data() as Trip;
const mk=bb.blocks.find(b=>b.id==='maneku-20261209')!;assert(mk.desc!.includes('兩人')&&mk.desc!.includes('Yuzu'));
for(const b of bb.blocks.filter(b=>b.type==='food'||b.type==='meetup'))console.log(b.dayId,b.title,'|',b.images?.[0]??'無圖');
console.log('✓ bbpig v'+bb.version);
process.exit(0);
