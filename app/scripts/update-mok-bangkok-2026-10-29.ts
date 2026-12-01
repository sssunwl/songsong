import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { homedir } from 'node:os';
import { join } from 'node:path';
import { cert, initializeApp } from 'firebase-admin/app';
import { getFirestore } from 'firebase-admin/firestore';
import type { TripDocument } from '../src/types/legacy';
import type { Block } from '../src/types/trip';
if(process.env.SONGSONG_CONFIRM_WRITE!=='1'||process.env.FIRESTORE_EMULATOR_HOST)throw new Error('Production confirmation required');
const config=join(homedir(),'.config/songsong');
await readFile(join(config,'backup-2026-10-29-11-51/firestore.json'));
initializeApp({credential:cert(JSON.parse(await readFile(join(config,'service-account.json'),'utf8')))});
const db=getFirestore();const familyRef=db.doc('families/mok'),tripRef=familyRef.collection('trips').doc('bangkok2026');
const theme={preset:'mango',accent:'#A65331',accent2:'#E6B77D'};
await db.runTransaction(async tx=>{
 const [f,t]=await Promise.all([tx.get(familyRef),tx.get(tripRef)]);assert(f.exists&&t.exists);
 const trip=t.data() as TripDocument;
 const dayId=(date:string)=>{const d=trip.days.find(x=>x.date===date);assert(d);return d.id;};
 const restaurant=(id:string,date:string,time:string,title:string,desc:string,name:string,extra:Partial<Block>={}):Block=>({id,type:'food',dayId:dayId(date),order:0,time,durationMin:0,title,desc,mealType:'晚',place:{name,mapUrl:`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(name+' Bangkok')}`},...extra});
 const additions:Block[]=[
 restaurant('mok-laylao-20261210','2026-12-10','19:30','晚餐・Laylao 泰菜（待訂）','12/10 19:30 計劃用餐；11 月才開放訂位，目前未訂。分店及地址待確認。','Laylao',{needReserve:true,warn:'11 月才開放訂位，目前尚未訂。'}),
 restaurant('mok-seabangkok-20261212','2026-12-12','19:00','晚餐・Seabangkok 泰國海鮮（已訂）','12/12 19:00 已訂。','Seabangkok'),
 restaurant('mok-iode-20261213','2026-12-13','19:00','晚餐・iODE 法餐・私人包廂（已訂）','12/13 19:00 已訂，private room 私人包廂。','iODE'),
 {id:'mok-flight-20261214',type:'transport',dayId:dayId('2026-12-14'),order:0,time:'',durationMin:0,title:'下午回程航班（時間待補）',desc:'12/14 下午飛；航空公司、航班編號、機場及確實起降時間待補。',mode:'航班'},
 ];
 const ids=new Set(additions.map(b=>b.id));const blocks=trip.blocks.filter(b=>!ids.has(b.id));
 for(const b of additions)blocks.push({...b,order:Math.max(-1,...blocks.filter(x=>x.dayId===b.dayId).map(x=>x.order))+1});
 tx.update(familyRef,{theme:{...f.data()!.theme,...theme,bg:'#FBF1E5'},updatedAt:Date.now()});
 tx.update(tripRef,{'meta.theme':theme,blocks,version:trip.version+1,updatedAt:Date.now(),updatedBy:'codex-admin-mok-2026-10-29'});
});
const family=(await familyRef.get()).data()!,trip=(await tripRef.get()).data() as TripDocument;
assert.equal(family.theme.accent,theme.accent);assert.equal(trip.meta.theme?.accent,theme.accent);
assert.equal(trip.blocks.filter(b=>b.id.startsWith('mok-')).length,4);
assert(trip.blocks.some(b=>b.id==='mok-laylao-20261210'&&b.warn&&b.time==='19:30'));
assert(!trip.blocks.some(b=>b.dayId===trip.days.find(d=>d.date==='2026-12-11')!.id));
console.log('Verified Mok terracotta/cream theme and 4 Bangkok additions; Dec11 unchanged, Laylao pending, two dinners booked.');
process.exit(0);
