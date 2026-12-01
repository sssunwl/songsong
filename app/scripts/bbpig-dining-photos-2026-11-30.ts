// 2026-11-30 第三輪：每間餐廳多張菜品相、有有1969、蔣老爹→蔣母鴨、詹記改西門大世界資料、香港 12/17 + 12/21 晚餐。
// Run backup:production first. 可重跑。
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { homedir } from 'node:os';
import { join } from 'node:path';
import { cert, initializeApp } from 'firebase-admin/app';
import { getFirestore } from 'firebase-admin/firestore';
import type { Block, Trip } from '../src/types/trip';
if(process.env.SONGSONG_CONFIRM_WRITE!=='1'||process.env.FIRESTORE_EMULATOR_HOST)throw new Error('Production confirmation required');
initializeApp({credential:cert(JSON.parse(await readFile(join(homedir(),'.config/songsong/service-account.json'),'utf8')))});
const db=getFirestore();const actor='claude-admin-bbpig-2026-11-30c';
const map=(q:string)=>`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(q)}`;
const imgs=(f:string,n:number)=>[`/assets/dining/${f}.jpg`,...Array.from({length:n-1},(_,i)=>`/assets/dining/${f}-${i+2}.jpg`)];
const must=(items:string[])=>`\n\n必點：\n${items.map(s=>`• ${s}`).join('\n')}`;
const both=['b','sun'];

const P:Record<string,Partial<Block>>={
 'tpe-weilu-20261202':{images:imgs('weilu',5)},
 'tpe-zhanji-20261203':{images:imgs('zhanji',5),
  desc:'12/3（四）18:00。台北難訂麻辣鍋名店，西門大世界店 2024-05 開幕，萬華區成都路 81 號 B1（原大世界戲院，捷運西門站 1 號出口步行約 5 分鐘），約 300 坪，霓虹招牌＋超現實火鍋古物裝置。新莊總店、敦南店之後第三間；只收網上訂位。'+must(['鴨血（招牌，滑嫩如果凍）','豆腐（入味）','老油條（煮麻辣湯最好味）','大腸頭','茼蒿／大陸妹（季節限定）','臺虎聯名草莓沙瓦（店舖限定）'])+'\n\n必點係詹記全品牌招牌，價錢以現場為準。'},
 'tpe-zhengtianxia-20261204':{images:imgs('zhengtianxia',5)},
 'tpe-baofuji-20261205':{images:imgs('baofuji',5),
  desc:'12/5（六）11:30。全台第一間粵式鮑魚雞湯火鍋（2026-07 開幕），中正區金山南路一段 8 號，近華山／忠孝新生站 5 號出口。湯底老母雞＋雞腳＋金華火腿吊 7 小時。一鍋四吃：先飲湯食鮑魚海鮮 → 涮肉或手工滑 → 加薄荷葉 → 手工拉麵收尾。'+must(['鮑魚玉米雞鍋（小鍋半隻雞 NT$1,680，2–3 人；大鍋一隻 NT$3,280，4–5 人）','活鮑魚加點（水族箱現撈，NT$99 起）','鍋內海鮮：白蝦、鳳螺（比蜆更鮮甜）','和牛／手工松露和牛滑','上湯花膠','燕窩金箔雪糕（甜品）','自助小菜：涼拌魚皮、醃蘿蔔、毛豆（任取）']),
  warn:'網上寫營業時間 17:30–01:30（最後點餐 00:00），11:30 可能未開門，請確認時間。'},
 'tpe-eatogether-20261206':{images:imgs('eatogether',5)},
 'tpe-youyou-20261205':{title:'晚餐・有有1969 一店（米芝蓮推介）',images:imgs('youyou',5),mealType:'晚',
  desc:'12/5（六）20:30。1969 年開業嘅台菜熱炒，2026-01 入選米芝蓮指南；第三代接手翻新，木座位＋軌道燈，細細間。中山區遼寧街 48 號（遼寧街夜市），電話 02-2776-0443。'+must(['百花油條（蝦漿＋墨魚漿釀油條，炸到金黃再炒糖醋醬）','滷肉飯（奶奶食譜、豬頸肉，2009 台北滷肉飯大賽冠軍）','惹娘燒蛋','炒青菜','清酒／啤酒任飲 NT$399（以現場為準）']),
  place:{name:'有有1969 - 一店',mapUrl:'https://maps.app.goo.gl/8yKSRNJgNXfWZjYs5',lat:25.0489746,lng:121.5420743}},
 'tpe-jianglaodie-20261207':{title:'晚餐・蔣母鴨（薑母鴨）',mealType:'晚',
  desc:'12/7（一）18:00。台北最後一晚，翌日 15:15 飛曼谷。\n冬天薑母鴨：紅面番鴨＋麻油＋老薑＋米酒炭火燉，沾豆腐乳醬。'+must(['薑母鴨（鴨肉、鴨腱）','米血、凍豆腐','高麗菜、茼蒿','豆腐乳辣醬（沾鴨肉）','麵線收尾'])+'\n\n⚠️ 網上搵唔到叫「蔣母鴨」嘅店，請補地址；必點係薑母鴨通用食法。',
  place:{name:'蔣母鴨',mapUrl:map('蔣母鴨 台北')}},
 'maneku-20261209':{images:imgs('maneku',6)},
 'laylao-20261210':{images:imgs('laylao',5)},
 'khinlom-20261211':{images:imgs('khinlom',4)},
 'iode-20261213':{images:imgs('iode',6)},
};
const mokP:Record<string,Partial<Block>>={
 'mok-laylao-20261210':{images:imgs('laylao',5)},
 'khinlom-20261211':{images:imgs('khinlom',4)},
 'mok-iode-20261213':{images:imgs('iode',6)},
};
const hk:Block[]=[
 {id:'hk-feizai-20261217',type:'food',dayId:'2026-12-17',order:0,time:'20:00',durationMin:0,mealType:'晚',title:'晚餐・肥仔（潛水朋友）',desc:'12/17（四）20:00，同肥仔一班潛水朋友食飯。地點未定。',assignees:both,warn:'地點未定。'},
 {id:'hk-feizai-hans-20261221',type:'food',dayId:'2026-12-21',order:0,time:'20:00',durationMin:0,mealType:'晚',title:'晚餐・肥仔＋Hans',desc:'12/21（一）20:00，同肥仔、Hans 食飯。地點未定。',assignees:both,warn:'地點未定。'},
];

const apply=async(path:string,patches:Record<string,Partial<Block>>,add:Block[]=[])=>{
 const ref=db.doc(path);
 await db.runTransaction(async tx=>{
  const s=await tx.get(ref);assert(s.exists);const trip=s.data() as Trip;
  const seen=new Set<string>();const addIds=new Set(add.map(b=>b.id));
  const blocks=trip.blocks.filter(b=>!addIds.has(b.id)).map(b=>{const p=patches[b.id];if(!p)return b;seen.add(b.id);
   const nb:any={...b,...p};
   if(b.id==='tpe-baofuji-20261205'||b.id==='tpe-jianglaodie-20261207'||b.id==='tpe-youyou-20261205'){if(!('warn' in p))delete nb.warn;}
   return nb as Block;}).concat(add);
  for(const id of Object.keys(patches))assert(seen.has(id),`${path} 缺 ${id}`);
  for(const b of blocks)assert(trip.days.some(d=>d.id===b.dayId),b.id);
  tx.update(ref,{blocks,version:trip.version+1,updatedAt:Date.now(),updatedBy:actor});
 });
};
await apply('families/bbpig/trips/dec2026',P,hk);
await apply('families/mok/trips/bangkok2026',mokP);
const bb=(await db.doc('families/bbpig/trips/dec2026').get()).data() as Trip;
for(const b of [...bb.blocks].filter(b=>b.type==='food'||b.type==='meetup').sort((a,c)=>a.dayId.localeCompare(c.dayId)))console.log(b.dayId,b.time,b.title,'| 相',b.images?.length??0,b.warn?'| ⚠️ '+b.warn:'');
console.log('✓ bbpig v'+bb.version);
process.exit(0);
