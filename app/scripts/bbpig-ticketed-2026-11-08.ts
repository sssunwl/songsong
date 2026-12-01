// 2026-11-08：爆爆豬B 12 月三班機全部已出票，拿走「出票中」提醒。PNR／電子機票號碼不寫入（家庭頁免登入可讀）。
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { homedir } from 'node:os';
import { join } from 'node:path';
import { cert, initializeApp } from 'firebase-admin/app';
import { getFirestore } from 'firebase-admin/firestore';
import type { Block, Trip } from '../src/types/trip';
if(process.env.SONGSONG_CONFIRM_WRITE!=='1'||process.env.FIRESTORE_EMULATOR_HOST)throw new Error('Production confirmation required');
const config=join(homedir(),'.config/songsong');
await readFile(join(config,'backup-2026-11-07-16-12/firestore.json'));
initializeApp({credential:cert(JSON.parse(await readFile(join(config,'service-account.json'),'utf8')))});
const db=getFirestore();const tripRef=db.doc('families/bbpig/trips/dec2026');
const desc:Record<string,string>={
 'mm925-20261202':'樂桃航空，B・Sun 兩位，已出票。兩人 HK$1,862。時間按當地顯示（沖繩比台北快 1 小時）。',
 'vz567-20261208':'泰越捷航空，B・Sun 兩位，已出票。兩人 HK$2,400。',
 'tg638-20261214':'泰國國際航空，B・Sun 兩位，已出票。兩人 HK$2,240。',
};
await db.runTransaction(async tx=>{
 const t=await tx.get(tripRef);const trip=t.data() as Trip;
 const blocks=trip.blocks.map(b=>{if(!desc[b.id])return b;const {warn:_w,...rest}=b;return {...rest,desc:desc[b.id]} as Block;});
 tx.update(tripRef,{blocks,version:trip.version+1,updatedAt:Date.now(),updatedBy:'claude-admin-bbpig-2026-11-08'});
});
const trip=(await tripRef.get()).data() as Trip;
for(const id of Object.keys(desc)){const b=trip.blocks.find(x=>x.id===id)!;assert(!b.warn&&b.desc!.includes('已出票'));}
assert(trip.blocks.find(b=>b.id==='hx682-plan-202612')!.warn);
console.log(`✓ 三班機已改為已出票，HX682 仍標未訂；version ${trip.version}`);
process.exit(0);
