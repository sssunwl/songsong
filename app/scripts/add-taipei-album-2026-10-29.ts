// Update only the album URL, preserving the itinerary; backup required first.
import { readFile } from 'node:fs/promises';
import { homedir } from 'node:os';
import { join } from 'node:path';
import { cert, initializeApp } from 'firebase-admin/app';
import { getFirestore } from 'firebase-admin/firestore';
if(process.env.SONGSONG_CONFIRM_WRITE !== '1') throw new Error('Write confirmation required');
await readFile(join(homedir(),'.config/songsong/backup-2026-10-29-10-08/firestore.json'));
initializeApp({credential:cert(JSON.parse(await readFile(join(homedir(),'.config/songsong/service-account.json'),'utf8')))});
const db=getFirestore();
const ref=db.doc('families/sunlau/trips/taipei2026');
const url='https://photos.app.goo.gl/nmf9VTWYDYd8Gax28';
await db.runTransaction(async tx=>{
 const s=await tx.get(ref);if(!s.exists)throw new Error('Taipei trip missing');
 const d=s.data()!;if(d.meta.photosUrl===url)return;
 tx.update(ref,{'meta.photosUrl':url,version:(d.version??1)+1,updatedAt:Date.now(),updatedBy:'codex-admin-2026-10-29-album'});
});
if((await ref.get()).data()!.meta.photosUrl!==url)throw new Error('Album verification failed');
console.log('✓ 台北秋涼行程相簿已更新並驗證；其餘行程內容保留。');
process.exit(0);
