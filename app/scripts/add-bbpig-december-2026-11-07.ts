// 2026-11-07：新增家庭「爆爆豬B」（B + Sun）及 12 月行程。只新增，已存在就不覆寫。Run backup:production first.
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { homedir } from 'node:os';
import { join } from 'node:path';
import { cert, initializeApp } from 'firebase-admin/app';
import { FieldValue, getFirestore } from 'firebase-admin/firestore';
import type { Block, Trip, TripMember } from '../src/types/trip';
if(process.env.SONGSONG_CONFIRM_WRITE!=='1'||process.env.FIRESTORE_EMULATOR_HOST)throw new Error('Production confirmation required');
const config=join(homedir(),'.config/songsong');
await readFile(join(config,'backup-2026-11-07-10-53/firestore.json'));
initializeApp({credential:cert(JSON.parse(await readFile(join(config,'service-account.json'),'utf8')))});
const db=getFirestore();const actor='claude-admin-bbpig-2026-11-07';
const familyRef=db.doc('families/bbpig'),tripRef=familyRef.collection('trips').doc('dec2026');
const members:TripMember[]=[{id:'b',name:'B',avatar:'🐧'},{id:'sun',name:'Sun',avatar:'🦁'}];
const both=members.map(m=>m.id);
const theme={preset:'sakura',accent:'#C8506E',accent2:'#F29DB3'};

const startDate='2026-12-02',endDate='2027-01-03';
const dayTheme=(date:string)=>{
 if(date==='2026-12-02')return '沖繩 → 台北';
 if(date<'2026-12-08')return '台北';
 if(date==='2026-12-08')return '台北 → 曼谷';
 if(date<'2026-12-14')return '曼谷';
 if(date==='2026-12-14')return '曼谷 → 香港';
 if(date<'2026-12-29')return '香港';
 return '香港・回沖繩（日期待定）';
};
const days:Trip['days']=[];
for(let d=new Date(startDate+'T00:00:00Z');d<=new Date(endDate+'T00:00:00Z');d=new Date(+d+86400000)){
 const date=d.toISOString().slice(0,10);days.push({id:date,date,weekday:['日','一','二','三','四','五','六'][d.getUTCDay()],theme:dayTheme(date)});
}
const blocks:Block[]=[
 {id:'mm925-20261202',type:'transport',dayId:'2026-12-02',order:0,time:'13:35',durationMin:0,title:'MM925 沖繩 → 台北桃園｜14:20 抵達',desc:'樂桃航空，B・Sun 兩位同一張訂單（Trip.com 尾號 9402，已出票）。兩人 HK$1,862。時間按當地顯示（沖繩比台北快 1 小時）。',from:'沖繩 OKA',to:'台北桃園 TPE',mode:'航班',assignees:both},
 {id:'vz567-20261208',type:'transport',dayId:'2026-12-08',order:0,time:'15:15',durationMin:0,title:'VZ567 台北桃園 → 曼谷｜18:10 抵達',desc:'泰越捷航空，B・Sun 兩位（Trip.com 尾號 7114，2026-11-07 仍出票中）。兩人 HK$2,400。',from:'台北桃園 TPE',to:'曼谷 BKK',mode:'航班',assignees:both,warn:'11/7 仍出票中，記得確認已出票。'},
 {id:'gcp-lumphini-checkin-20261208',type:'hotel',dayId:'2026-12-08',order:1,time:'',durationMin:0,title:'入住 隆披尼格蘭德中心大酒店',desc:'12/8–12/10 兩晚。',place:{name:'Grande Centre Point Lumphini Bangkok',localName:'隆披尼格蘭德中心大酒店',mapUrl:`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent('Grande Centre Point Lumphini Bangkok')}`},checkIn:'2026-12-08',checkOut:'2026-12-10',assignees:both},
 {id:'gcp-lumphini-checkout-20261210',type:'hotel',dayId:'2026-12-10',order:0,time:'',durationMin:0,title:'隆披尼格蘭德中心大酒店 退房',desc:'12/10 退房。',place:{name:'Grande Centre Point Lumphini Bangkok',localName:'隆披尼格蘭德中心大酒店',mapUrl:`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent('Grande Centre Point Lumphini Bangkok')}`},checkOut:'2026-12-10',assignees:both},
 {id:'tg638-20261214',type:'transport',dayId:'2026-12-14',order:0,time:'14:00',durationMin:0,title:'TG638 曼谷 → 香港｜17:45 抵達',desc:'泰國國際航空，B・Sun 兩位（Trip.com 尾號 2410，2026-11-07 仍出票中）。兩人 HK$2,240。',from:'曼谷 BKK',to:'香港 HKG',mode:'航班',assignees:both,warn:'11/7 仍出票中，記得確認已出票。'},
 {id:'hx682-plan-202612',type:'transport',dayId:'2026-12-29',order:0,time:'',durationMin:0,title:'HX682 香港 → 沖繩（預計，未訂）',desc:'預計 12/29–1/3 之間坐香港航空 HX682 返沖繩；每人含 20kg 寄艙行李，約 HK$1,012／位，兩人約 HK$2,024。確實日期、時間待訂票後補。',from:'香港 HKG',to:'沖繩 OKA',mode:'航班',assignees:both,warn:'未訂票：日期 12/29–1/3 之間待定。'},
];

await db.runTransaction(async tx=>{
 const [f,t]=await Promise.all([tx.get(familyRef),tx.get(tripRef)]);
 if(!f.exists){
  const sunlau=await tx.get(db.doc('families/sunlau'));
  tx.create(familyRef,{name:'爆爆豬B',shortName:'BBPIG',leaders:sunlau.data()!.leaders,holidayCountries:['HK','TW'],members,theme:{...theme,bg:'#FBF0F2'},createdAt:FieldValue.serverTimestamp(),updatedAt:Date.now()});
 }else console.log('• families/bbpig 已存在，保留既有內容');
 if(t.exists){console.log('• dec2026 已存在，保留既有內容');return;}
 const trip:Trip={meta:{title:'12月 台北・曼谷・香港',subtitle:'B・Sun｜沖繩出發，台北 → 曼谷 → 香港，年尾返沖繩',city:'台北・曼谷・香港',country:'',currency:'',startDate,endDate,status:'upcoming',emergency:[],theme},members,days,blocks,guide:[],version:1,updatedAt:Date.now(),updatedBy:actor};
 tx.create(tripRef,trip);
});
const family=(await familyRef.get()).data()!,trip=(await tripRef.get()).data() as Trip;
assert.equal(family.name,'爆爆豬B');assert(family.leaders.length>0);
assert.equal(trip.days.length,33);assert.equal(trip.blocks.length,6);
for(const b of trip.blocks)assert(trip.days.some(d=>d.id===b.dayId));
console.log(`✓ 爆爆豬B：${family.members.length} 位、領隊 ${family.leaders.length} 位；${trip.meta.title} ${trip.meta.startDate} → ${trip.meta.endDate}，${trip.days.length} 天、${trip.blocks.length} 個積木`);
process.exit(0);
