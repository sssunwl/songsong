// 2026-11-30：B・Sun 12 月行程補齊（台北晚餐/活動、曼谷 Maneku＋各晚餐、HX682 預計 1/3），Mok 曼谷團補大橋河畔＋訂位資料。
// 同 id 的積木會被覆寫（可重跑）。Run backup:production first.
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { homedir } from 'node:os';
import { join } from 'node:path';
import { cert, initializeApp } from 'firebase-admin/app';
import { getFirestore } from 'firebase-admin/firestore';
import type { Block, Trip } from '../src/types/trip';
if(process.env.SONGSONG_CONFIRM_WRITE!=='1'||process.env.FIRESTORE_EMULATOR_HOST)throw new Error('Production confirmation required');
initializeApp({credential:cert(JSON.parse(await readFile(join(homedir(),'.config/songsong/service-account.json'),'utf8')))});
const db=getFirestore();const actor='claude-admin-bbpig-2026-11-30';
const map=(q:string)=>`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(q)}`;
const both=['b','sun'];

const manekuMenu=[
 ['Marijuana Drink','大麻特飲'],
 ['Hemp Sesame Salad','火麻芝麻沙律'],
 ['Marijuana Sashimi Smoke','大麻煙燻刺身'],
 ['Kinmedai ThaiHerbs','金目鯛・泰式香草'],
 ['Shima Aji SaikewHerbs','縞鰺（池魚）・泰式香草'],
 ['Kuruma Marijuana','車海老・大麻'],
 ['Akami Fresh Cannabis','赤身吞拿魚・新鮮大麻葉'],
 ['Hotate Marijuana Yaki','帆立貝・大麻燒'],
 ['Chutoro Caviar Hemp','中拖羅・魚子醬・火麻'],
 ['Ankimo Marijuana Bubble','鮟鱇魚肝・大麻泡沫'],
 ['Otoro Truffles Smoke Herbs','大拖羅・松露・煙燻香草'],
 ['Uni ThaiTem','海膽・泰式風味'],
 ['Kagoshima Maneku','鹿兒島（和牛）・Maneku 招牌'],
 ['Clam Soup Herbs','蜆湯・香草'],
 ['Marijuana Date','大麻棗'],
 ['Melon Herbs','蜜瓜・香草'],
 ['Marijuana Ice Cream','大麻雪糕'],
 ['Yuzu Hut Water','柚子熱飲'],
].map(([en,zh],i)=>`${i+1}. ${zh}｜${en}`).join('\n');

const fireworks='拉瑪八世大橋瀑布煙火 20:45：煙火從橋身垂落像瀑布，配聲光秀。';
const khinLom=(dayId:string,assignees:string[]):Block=>({id:'khinlom-20261211',type:'food',dayId,order:0,time:'19:45',durationMin:0,mealType:'晚',title:'晚餐・กินลมชมสะพาน 大橋河畔餐廳（已訂・睇煙火）',desc:`12/11（五）19:45 已訂，8 人，訂位名 Michael Hui；要求枱位、望到煙火。最多可遲到 10 分鐘。\n${fireworks}`,place:{name:'Khin Lom Chom Saphan',localName:'กินลมชมสะพาน',mapUrl:'https://maps.app.goo.gl/f1ZKfwX5fhPhHHC16'},assignees});
const laylaoDesc='12/10（四）19:30 已訂，8 人。訂位編號 260900，訂位名 Sun Sun。地址：65 Phahon Yothin 7, Phaya Thai（Ari）。';
const laylaoPlace={name:'Lay Lao Ari',mapUrl:map('Lay Lao Ari 65 Phahon Yothin 7 Bangkok')};
const seaDesc='12/12（六）19:00 已訂，8 人。訂位編號 121269，訂位名 K.Michael Hui。逢星期日休息。';
const iodeDesc='12/13（日）19:00 已訂，private room 私人包廂，8 人，訂位名 Michael Hui。有問題餐廳會 LINE 聯絡。';

// ---------- 爆爆豬B dec2026 ----------
const bbRef=db.doc('families/bbpig/trips/dec2026');
const tpe=(id:string,dayId:string,time:string,type:Block['type'],title:string,desc:string,q?:string,extra:Partial<Block>={}):Block=>({id,type,dayId,order:1,time,durationMin:0,title,desc,...(q?{place:{name:q,mapUrl:map(q+' 台北')}}:{}),assignees:both,...extra});
const bbNew:Block[]=[
 tpe('tpe-weilu-20261202','2026-12-02','19:10','food','晚餐・圍爐','12/2（三）19:10。','圍爐',{mealType:'晚'}),
 tpe('tpe-zhanji-20261203','2026-12-03','18:00','food','晚餐・詹記（大世界）','12/3（四）18:00。','詹記 大世界',{mealType:'晚'}),
 tpe('tpe-paigu-20261204','2026-12-04','18:30','rest','呀偉啪骨（王智偉諮詢中心）','12/4（五）18:30。','王智偉諮詢中心'),
 {...tpe('tpe-zhengtianxia-20261204','2026-12-04','20:00','food','晚餐・蒸天下','12/4（五）20:00，啪骨之後。','蒸天下',{mealType:'晚'}),order:2},
 tpe('tpe-baofuji-20261205','2026-12-05','11:30','meetup','鮑福記・玩 board game','12/5（六）11:30。','鮑福記'),
 {...tpe('tpe-youyou-20261205','2026-12-05','20:30','food','有有','12/5（六）20:30。','有有',{mealType:'晚'}),order:2},
 tpe('tpe-eatogether-20261206','2026-12-06','14:30','food','旭集 信義店','12/6（日）14:30。','旭集 和食集錦 信義店'),
 tpe('tpe-jianglaodie-20261207','2026-12-07','18:00','food','晚餐・蔣老爹','12/7（一）18:00。台北最後一晚，翌日 15:15 飛曼谷。','蔣老爹',{mealType:'晚'}),
 {id:'maneku-20261209',type:'food',dayId:'2026-12-09',order:0,time:'18:00',durationMin:0,mealType:'晚',title:'晚餐・Maneku Omakase（已付一半訂金）',
  desc:`12/9（三）18:00，Pattanakarn 20 分店。已付一半訂金，餘額現場付。\nMarijuana Course 大麻套餐 18 道，THB 5,555++／位（另加服務費及稅）。\n\n菜單 Menu（中｜英）：\n${manekuMenu}`,
  place:{name:'Maneku Omakase Pattanakarn 20',mapUrl:map('Maneku Omakase Pattanakarn 20 Bangkok')},budget:'THB 5,555++／位',assignees:both,
  warn:'大麻相關食品只可喺泰國現場食，任何剩餘或產品都唔好帶去香港／日本（兩地都違法）。'},
 {id:'laylao-20261210',type:'food',dayId:'2026-12-10',order:1,time:'19:30',durationMin:0,mealType:'晚',title:'晚餐・Lay Lao 泰國東北菜（已訂・同 Mok 家 8 人）',desc:laylaoDesc,place:laylaoPlace,assignees:both},
 khinLom('2026-12-11',both),
 {id:'seabangkok-20261212',type:'food',dayId:'2026-12-12',order:0,time:'19:00',durationMin:0,mealType:'晚',title:'晚餐・Seabangkok 泰國海鮮（已訂・同 Mok 家 8 人）',desc:seaDesc,place:{name:'Seabangkok',mapUrl:map('Seabangkok')},assignees:both},
 {id:'iode-20261213',type:'food',dayId:'2026-12-13',order:0,time:'19:00',durationMin:0,mealType:'晚',title:'晚餐・iODE 法餐・私人包廂（已訂・同 Mok 家 8 人）',desc:iodeDesc,place:{name:'iODE Bangkok',mapUrl:map('iODE Bangkok')},assignees:both},
];
await db.runTransaction(async tx=>{
 const s=await tx.get(bbRef);assert(s.exists);const trip=s.data() as Trip;
 const ids=new Set(bbNew.map(b=>b.id));
 let blocks=trip.blocks.filter(b=>!ids.has(b.id)).concat(bbNew);
 // HX682 改為預計 2027-01-03
 const hx=blocks.findIndex(b=>b.id==='hx682-plan-202612');assert(hx>=0);
 blocks[hx]={...blocks[hx],dayId:'2027-01-03',title:'HX682 香港 → 沖繩（預計 1/3，未訂）',desc:'預計 2027-01-03 坐香港航空 HX682 返沖繩；每人含 20kg 寄艙行李，約 HK$1,012／位，兩人約 HK$2,024。時間待訂票後補。',warn:'未訂票。'};
 for(const b of blocks)assert(trip.days.some(d=>d.id===b.dayId),b.id);
 const days=trip.days.map(d=>d.date>='2026-12-29'&&d.date<'2027-01-03'?{...d,theme:'香港'}:d.date==='2027-01-03'?{...d,theme:'香港 → 沖繩'}:d);
 tx.update(bbRef,{blocks,days,version:trip.version+1,updatedAt:Date.now(),updatedBy:actor});
});

// ---------- Mok bangkok2026 ----------
const mokRef=db.doc('families/mok/trips/bangkok2026');
await db.runTransaction(async tx=>{
 const s=await tx.get(mokRef);assert(s.exists);const trip=s.data() as Trip;
 const day11=trip.days.find(d=>d.date==='2026-12-11');assert(day11);
 const all=trip.members.map(m=>m.id);
 let blocks=trip.blocks.filter(b=>b.id!=='khinlom-20261211').concat(khinLom(day11.id,all));
 blocks=blocks.map(b=>b.id==='mok-laylao-20261210'?{...b,desc:laylaoDesc,place:{...b.place,...laylaoPlace}}
  :b.id==='mok-seabangkok-20261212'?{...b,desc:seaDesc}
  :b.id==='mok-iode-20261213'?{...b,desc:iodeDesc}:b);
 tx.update(mokRef,{blocks,version:trip.version+1,updatedAt:Date.now(),updatedBy:actor});
});

const bb=(await bbRef.get()).data() as Trip,mok=(await mokRef.get()).data() as Trip;
for(const b of [...bb.blocks].sort((a,c)=>a.dayId.localeCompare(c.dayId)||a.order-c.order))console.log(b.dayId,b.time||'--:--',b.title);
console.log(`✓ bbpig v${bb.version} ${bb.blocks.length} 積木；mok v${mok.version} ${mok.blocks.length} 積木`);
process.exit(0);
