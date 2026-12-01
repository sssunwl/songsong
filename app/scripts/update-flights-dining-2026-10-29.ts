// Additive itinerary update. Booking references are read only from private local input.
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { homedir } from 'node:os';
import { join } from 'node:path';
import { cert, initializeApp } from 'firebase-admin/app';
import { getFirestore } from 'firebase-admin/firestore';
import type { TripDocument } from '../src/types/legacy';
import type { Block, Family } from '../src/types/trip';
if(process.env.SONGSONG_CONFIRM_WRITE !== '1' || process.env.FIRESTORE_EMULATOR_HOST) throw new Error('Production confirmation required');
const config=join(homedir(),'.config/songsong');
await readFile(join(config,'backup-2026-10-29-11-33/firestore.json'));
const privateInput=JSON.parse(await readFile(join(config,'daegu2027-private-bookings.json'),'utf8'));
initializeApp({credential:cert(JSON.parse(await readFile(join(config,'service-account.json'),'utf8')))});
const db=getFirestore();
const familyRef=db.doc('families/sunlau'), daeguRef=familyRef.collection('trips').doc('daegu2027'),taipeiRef=familyRef.collection('trips').doc('taipei2026');
const map=(name:string)=>({name,mapUrl:`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(name)}`});
const block=(id:string,type:Block['type'],dayId:string,order:number,time:string,title:string,desc:string,extra:Partial<Block>={}):Block=>({id,type,dayId,order,time,durationMin:0,title,desc,...extra});
function mergeBlocks(current:Block[], incoming:Block[]) { const replacements=new Map(incoming.map(b=>[b.id,b]));return [...current.map(b=>replacements.get(b.id)??b),...incoming.filter(b=>!current.some(c=>c.id===b.id))]; }
const actor='codex-admin-flights-dining-2026-10-29';
await db.runTransaction(async tx=>{
 const [f,d,t]=await Promise.all([tx.get(familyRef),tx.get(daeguRef),tx.get(taipeiRef)]);
 assert(f.exists&&d.exists&&t.exists);
 const family=f.data() as Family,daegu=d.data() as TripDocument,taipei=t.data() as TripDocument;
 const leaders=[...new Set(family.leaders)];assert(leaders.length>0,'No existing leaders for private booking storage');
 const members=family.members.filter(m=>['jolin','han','robin','justin','pat','yi','lam'].includes(m.id));assert.equal(members.length,7);
 const first=daegu.days.find(day=>day.date==='2027-02-03');assert(first);
 const last=daegu.days.find(day=>day.date==='2027-02-08')??{id:'2027-02-08',date:'2027-02-08',weekday:'一',theme:'大邱返香港'};
 const newDaeguBlocks=[
 block('confirmed-u0656-20270203','transport',first.id,0,'02:25','UO656 香港 → 大邱｜06:35 抵達','芳、慳、德、彥、容：2/3 香港時間 02:25 由 HKG 客運大樓 2 出發；韓國時間 06:35 抵達 TAE。各機場時間按當地顯示。',{from:'香港 HKG T2',to:'大邱 TAE',mode:'航班',assignees:['jolin','han','robin','justin','pat']}),
 block('confirmed-ze988-20270203','transport',first.id,1,'03:00','怡・ZE988 桃園 → 釜山｜06:15 抵達','怡：2/3 台北時間 03:00 由 TPE 第一航廈出發；韓國時間 06:15 抵達 PUS 金海國際機場國際線航廈。到釜山與琳會合。',{from:'台北桃園 TPE T1',to:'釜山 PUS 國際線',mode:'航班',assignees:['yi']}),
 block('lam-okinawa-busan-20270203','transport',first.id,2,'','琳・沖繩 → 釜山會合怡（航班待定）','琳由沖繩出發到釜山，與怡會合；確實出發日期、航班與時間待確認。之後前往大邱與大隊會合的交通安排待確認。',{from:'沖繩',to:'釜山 PUS',mode:'航班',assignees:['lam']}),
 block('confirmed-u0657-20270208','transport',last.id,0,'07:30','UO657 大邱 → 香港｜10:30 抵達','芳、慳、德、彥、容、怡、琳一同回程：2/8 韓國時間 07:30 由 TAE 出發；香港時間 10:30 抵達 HKG 客運大樓 1。各機場時間按當地顯示。',{from:'大邱 TAE',to:'香港 HKG T1',mode:'航班',assignees:members.map(m=>m.id)}),
 ];
 const days=[...daegu.days.filter(day=>day.date!=='2027-02-08').map(day=>day.date==='2027-02-03'?{...day,theme:day.theme==='Day 1'?'分組抵達韓國':day.theme}:day),last].sort((a,b)=>a.date.localeCompare(b.date));
 const flights=[
 {group:'芳、慳',from:'香港出發',flightOut:'UO656',timeOut:'2027/2/3 02:25 HKG T2 → 06:35 TAE',flightBack:'UO657',timeBack:'2027/2/8 07:30 TAE → 10:30 HKG T1',note:'截圖機票；時間均為各機場當地時間。訂位代號只在領隊私人訂單顯示。'},
 {group:'德、彥、容',from:'香港出發',flightOut:'UO656',timeOut:'2027/2/3 02:25 HKG T2 → 06:35 TAE',flightBack:'UO657',timeBack:'2027/2/8 07:30 TAE → 10:30 HKG T1',note:'使用者確認與芳、慳相同去回程時間。'},
 {group:'怡',from:'台北出發・釜山與琳會合',flightOut:'ZE988',timeOut:'2027/2/3 03:00 TPE T1 → 06:15 PUS 國際線',flightBack:'UO657',timeBack:'2027/2/8 07:30 TAE → 10:30 HKG T1',note:'去程易斯達航空；回程跟大隊。釜山到大邱的交通待確認。'},
 {group:'琳',from:'沖繩出發・釜山與怡會合',flightOut:'待確認',timeOut:'出發日期、航班與時間待確認',flightBack:'UO657',timeBack:'2027/2/8 07:30 TAE → 10:30 HKG T1',note:'到釜山與怡會合；回程跟大隊。'},
 ];
 tx.update(daeguRef,{'meta.endDate':'2027-02-08','meta.subtitle':'2/3–2/8 新年旅行 · 芳、慳、德、彥、容、怡、琳','meta.flights':flights,members,days,blocks:mergeBlocks(daegu.blocks,newDaeguBlocks),version:daegu.version+1,updatedAt:Date.now(),updatedBy:actor});
 const dayId=(date:string)=>{const day=taipei.days.find(x=>x.date===date);assert(day,`Missing ${date}`);return day.id;};
 const incoming=[
 block('taipei-20261016-lunch','food',dayId('2026-10-16'),40,'','午餐・西門町掃街','午餐掃街，時間配合各組抵達及交通調整；大隊原航班 14:25 抵達桃園。',{mealType:'午',place:map('台北 西門町')}),
 block('taipei-20261016-dinner','food',dayId('2026-10-16'),50,'22:30','晚餐・西門町詹記','使用者提供晚餐時間 22:30。',{mealType:'晚',place:map('西門町 詹記')}),
 block('taipei-20261017-lunch','food',dayId('2026-10-17'),10,'12:00','午餐・驥園｜10 位','12:00，10 位；分店／地址未提供，以訂位資料為準。',{mealType:'午',place:map('台北 驥園')}),
 block('taipei-20261017-dinner','food',dayId('2026-10-17'),20,'17:00','晚餐・牛肆溫體牛','下午 5:00；分店／地址未提供，以訂位資料為準。',{mealType:'晚',place:map('台北 牛肆溫體牛')}),
 block('taipei-20261018-lunch','food',dayId('2026-10-18'),20,'','午餐・大稻埕永樂市場','午餐，確實時間未提供。',{mealType:'午',place:map('台北 大稻埕 永樂市場')}),
 block('taipei-20261018-dinner','food',dayId('2026-10-18'),40,'18:00','晚餐・圍爐｜10 位','18:00，10 位；分店／地址未提供，以訂位資料為準。',{mealType:'晚',place:map('台北 圍爐')}),
 block('taipei-20261019-airport','transport',dayId('2026-10-19'),10,'11:00','出發前往桃園機場','11:00 出發；請於出發前完成退房及整理行李。原有回程 UO111 13:40 桃園起飛保留。交通方式及車程待確認。',{to:'桃園國際機場',place:map('桃園國際機場 T1')}),
 ];
 let blocks=mergeBlocks(taipei.blocks,incoming).map(b=>b.id==='e10'?{...b,time:'',durationMin:0,title:'北投晶泉丰旅退房（11:00 出發前）',desc:'10/19 退房；11:00 出發前先完成退房及整理行李。'}:b);
 const priority:Record<string,number>={e2:0,e20:10,e21:11,e22:12,e4:30,e6:10,e8:30,e10:0,e12:20};
 for(const day of taipei.days){const sorted=blocks.filter(b=>b.dayId===day.id).sort((a,b)=>(priority[a.id]??a.order)-(priority[b.id]??b.order));sorted.forEach((b,i)=>b.order=i);}
 tx.update(taipeiRef,{'meta.subtitle':'四天三夜 · 2026/10/16–19 · 家人同行、餐飲訂位已補充',blocks,version:taipei.version+1,updatedAt:Date.now(),updatedBy:actor});
 for(const uid of leaders) tx.set(db.doc(`users/${uid}/tripBookings/sunlau--daegu2027`),{familyId:'sunlau',tripId:'daegu2027',bookings:privateInput.bookings,updatedAt:Date.now()},{merge:true});
});
const [d,t]=await Promise.all([daeguRef.get(),taipeiRef.get()]);
const daegu=d.data() as TripDocument,taipei=t.data() as TripDocument;
assert.equal(daegu.meta.endDate,'2027-02-08');assert.equal(daegu.days.length,6);assert.equal(daegu.members.length,7);assert.equal(daegu.meta.flights?.length,4);
assert.equal(taipei.blocks.filter(b=>b.id.startsWith('taipei-202610')).length,7);
assert.equal(taipei.blocks.find(b=>b.id==='taipei-20261017-dinner')?.time,'17:00');
assert.equal(taipei.meta.photosUrl,'https://photos.app.goo.gl/nmf9VTWYDYd8Gax28');
for(const b of privateInput.bookings)assert(!JSON.stringify(daegu).includes(b.reference),'Private reference leaked into public trip');
console.log('Verified: Daegu Feb 3-8, 6 days, 7 members, 4 flight groups; Taipei 7 additions; booking references excluded from public trip.');
process.exit(0);
