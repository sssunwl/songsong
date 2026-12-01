// 2026-11-08：爆爆豬B 12 月航班寄艙行李：VZ567 每人 15kg，其餘每人 20kg。
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { homedir } from 'node:os';
import { join } from 'node:path';
import { cert, initializeApp } from 'firebase-admin/app';
import { getFirestore } from 'firebase-admin/firestore';
import type { Trip } from '../src/types/trip';
if(process.env.SONGSONG_CONFIRM_WRITE!=='1'||process.env.FIRESTORE_EMULATOR_HOST)throw new Error('Production confirmation required');
const config=join(homedir(),'.config/songsong');
await readFile('/Users/sws/.config/songsong/backup-2026-11-07-16-17/firestore.json');
initializeApp({credential:cert(JSON.parse(await readFile(join(config,'service-account.json'),'utf8')))});
const db=getFirestore();const tripRef=db.doc('families/bbpig/trips/dec2026');
const desc:Record<string,string>={
 'mm925-20261202':'樂桃航空，B・Sun 兩位，已出票。寄艙行李每人 20kg。兩人 HK$1,862。時間按當地顯示（沖繩比台北快 1 小時）。',
 'vz567-20261208':'泰越捷航空，B・Sun 兩位，已出票。寄艙行李每人 15kg（比其他航班少 5kg）。兩人 HK$2,400。',
 'tg638-20261214':'泰國國際航空，B・Sun 兩位，已出票。寄艙行李每人 20kg。兩人 HK$2,240。',
};
await db.runTransaction(async tx=>{
 const trip=(await tx.get(tripRef)).data() as Trip;
 const blocks=trip.blocks.map(b=>desc[b.id]?{...b,desc:desc[b.id]}:b);
 tx.update(tripRef,{blocks,version:trip.version+1,updatedAt:Date.now(),updatedBy:'claude-admin-bbpig-2026-11-08'});
});
const trip=(await tripRef.get()).data() as Trip;
assert(trip.blocks.find(b=>b.id==='vz567-20261208')!.desc!.includes('15kg'));
console.log('✓ 行李已更新，version '+trip.version);
process.exit(0);
