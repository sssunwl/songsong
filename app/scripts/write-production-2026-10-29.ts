// One-time, additive update requested 2026-10-29. Run backup:production first.
import { readFile } from 'node:fs/promises';
import { homedir } from 'node:os';
import { join } from 'node:path';
import { cert, initializeApp } from 'firebase-admin/app';
import { getAuth } from 'firebase-admin/auth';
import { FieldValue, getFirestore } from 'firebase-admin/firestore';
import type { Trip, TripMember } from '../src/types/trip';
if (process.env.SONGSONG_CONFIRM_WRITE !== '1' || process.env.FIRESTORE_EMULATOR_HOST) throw new Error('Production write confirmation required');
const backup = join(homedir(), '.config/songsong/backup-2026-10-29-09-34/firestore.json');
await readFile(backup); // Refuse to write without the completed backup.
initializeApp({ credential: cert(JSON.parse(await readFile(join(homedir(), '.config/songsong/service-account.json'), 'utf8'))) });
const db = getFirestore();
const auth = getAuth();
const actor = 'codex-admin-2026-10-29';
const names: Record<string, [string,string,string]> = {
 lam:['琳','Lam','🦁'], ricky:['合','Ricky','🐻'], robin:['德','Robin','🐯'], jolin:['芳','Jolin','🐰'], pat:['容','Pat','🦊'], yi:['怡','Yi','🐼'], justin:['彥','Justin','🐵'], han:['慳','Han','👶'], masa:['嘉','Masa','🐨'],
};
const rename = (m: TripMember): TripMember => names[m.id] ? { ...m, name: names[m.id][0], englishName: names[m.id][1], avatar: names[m.id][2] } : m;
const users = [];
for (const [email,displayName] of [['laungaeyin@hotmail.com','彥'],['ssssunyi@gmail.com','怡'],['sssunjp@gmail.com','琳']]) {
 let u;
 try { u = await auth.getUserByEmail(email); }
 catch (e) { if ((e as {code:string}).code === 'auth/insufficient-permission') { console.log('• 登入帳號管理權限不足，保留現有領隊；三位新領隊待取得 UID 後補入'); break; } if ((e as {code:string}).code !== 'auth/user-not-found') throw e; u = await auth.createUser({email,displayName}); }
 users.push(u);
 console.log(`✓ 領隊帳號已確認：${displayName}（${u.disabled ? '帳號停用，需處理' : '啟用'}）`);
 if (u.disabled) throw new Error('指定領隊帳號已停用，未自動解除');
}
const familyRef = db.doc('families/sunlau');
await db.runTransaction(async tx => {
 const s=await tx.get(familyRef); if (!s.exists) throw new Error('sunlau missing');
 const current=s.data()!;
 const members=(current.members as TripMember[]).map(rename);
 for (const [id,[name,englishName,avatar]] of Object.entries(names)) if (!members.some(m=>m.id===id)) members.push({id,name,englishName,avatar,...(id==='han'?{excludeFromSplit:true}:{})});
 tx.update(familyRef,{name:'99豬仔團',shortName:'99 PIGGIES',members,...(users.length ? {leaders:FieldValue.arrayUnion(...users.map(u=>u.uid))} : {}),theme:{...current.theme,preset:'mango',accent:'#B94E2D',accent2:'#F2C35E',bg:'#FBF4E8'},updatedAt:Date.now()});
});
const mokRef=db.doc('families/mok');
await db.runTransaction(async tx=>{const s=await tx.get(mokRef);if(!s.exists)throw new Error('mok missing');tx.update(mokRef,{theme:{...s.data()!.theme,preset:'lagoon',accent:'#16756D',accent2:'#9BCDB4',bg:'#EDF6F2'},updatedAt:Date.now()});});
const existing=await familyRef.collection('trips').get();
for(const d of existing.docs) await db.runTransaction(async tx=>{
 const s=await tx.get(d.ref); const data=s.data()!;const members=(data.members as TripMember[]).map(rename);
 if(JSON.stringify(members)===JSON.stringify(data.members))return;
 tx.update(d.ref,{members,version:(data.version??1)+1,updatedAt:Date.now(),updatedBy:actor});
});
const members=(await familyRef.get()).data()!.members as TripMember[];
const plan=[
 {id:'seoul2026',title:'首爾秋日小旅行',city:'首爾',country:'韓國',currency:'KRW',startDate:'2026-11-20',endDate:'2026-11-23',ids:['robin','pat','justin','jolin'],subtitle:'德・容・彥・芳，一齊去首爾'},
 {id:'osaka2026',title:'大阪聖誕前出走',city:'大阪',country:'日本',currency:'JPY',startDate:'2026-12-19',endDate:'2026-12-23',ids:['robin','pat','justin','jolin','ricky','han'],subtitle:'德・容・彥・芳・合・慳，大阪見'},
 {id:'daegu2027',title:'大邱過新年',city:'大邱',country:'韓國',currency:'KRW',startDate:'2027-02-03',endDate:'2027-02-07',ids:[],subtitle:'新年旅行 · 同行家人待確認'},
 {id:'spring2027',title:'春日旅行・土耳其待定',city:'土耳其（待定）',country:'',currency:'',startDate:'2027-03-25',endDate:'2027-04-03',ids:[],subtitle:'3月25日出發 · 4月2日或3日回程 · 目的地待定'},
 {id:'danang2027',title:'峴港跨年旅行',city:'峴港',country:'越南',currency:'VND',startDate:'2027-12-27',endDate:'2028-01-01',ids:[],subtitle:'2027 → 2028 · 一齊迎接新一年 · 同行家人待確認'},
];
for(const item of plan){
 const ref=familyRef.collection('trips').doc(item.id);
 if((await ref.get()).exists){console.log(`• ${item.id} 已存在，保留既有內容`);continue;}
 const {id,ids,...input}=item;
 const days:Trip['days']=[];
 for(let d=new Date(input.startDate+'T00:00:00Z');d<=new Date(input.endDate+'T00:00:00Z');d=new Date(+d+86400000)){
  const date=d.toISOString().slice(0,10);days.push({id:date,date,weekday:['日','一','二','三','四','五','六'][d.getUTCDay()],theme:item.id==='spring2027' && date==='2027-04-03'?'備選回程日（待確認）':`Day ${days.length+1}`});
 }
 const trip:Trip={meta:{...input,status:'upcoming',emergency:[]},members:members.filter(m=>ids.includes(m.id)),days,blocks:[],guide:[],version:1,updatedAt:Date.now(),updatedBy:actor};
 await ref.create(trip); console.log(`✓ 新增 ${item.title}：${input.startDate} → ${input.endDate}，${trip.members.length} 位已確認同行家人`);
}
const result=(await familyRef.get()).data()!;
if(result.name!=='99豬仔團'||!users.every(u=>result.leaders.includes(u.uid)))throw new Error('Verification failed');
console.log(`✓ 驗證完成：${result.name}，${result.members.length} 位家人，本次已確認領隊 ${users.length}/3 位；沒有寄出任何郵件`);
process.exit(0);
