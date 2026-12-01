// 2026-09-12 的正式資料寫入（一次性）。
//   1. families/mok：補家庭成員 9 位（SS 提供：秀 燕 萍 七 寧 婷 婷仔 B Sun）
//   2. families/mok/trips/bangkok2026：補同行成員 8 位（燕這趟不去）
//
// 只在目前是空的時候寫。介面上已經有人加過成員，就停下來不覆寫——
// 那代表 SS 已經自己動手，資料以介面上的為準。
//
// 執行前必須先跑 npm run backup:production。
//   SONGSONG_CONFIRM_WRITE=1 npx tsx scripts/write-production-2026-09-12.ts
import { readFile } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { cert, initializeApp } from 'firebase-admin/app';
import { getFirestore } from 'firebase-admin/firestore';
import type { Family, Trip, TripMember } from '../src/types/trip';

if (process.env.FIRESTORE_EMULATOR_HOST) throw new Error('偵測到模擬器環境變數，這支只寫正式資料庫。');
if (process.env.SONGSONG_CONFIRM_WRITE !== '1') throw new Error('確認已備份後以 SONGSONG_CONFIRM_WRITE=1 執行。');

const sa = JSON.parse(await readFile(path.join(os.homedir(), '.config', 'songsong', 'service-account.json'), 'utf8'));
initializeApp({ credential: cert(sa) });
const db = getFirestore();
const ACTOR = 'claude-admin-2026-09-12';

// id 用粵拼，之後改名字不會影響已經寫進檔期、記帳的 memberId
const MOK_MEMBERS: TripMember[] = [
  { id: 'sau', name: '秀', avatar: '🦊' },
  { id: 'yin', name: '燕', avatar: '🐰' },
  { id: 'ping', name: '萍', avatar: '🐼' },
  { id: 'chat', name: '七', avatar: '🐯' },
  { id: 'ning', name: '寧', avatar: '🐨' },
  { id: 'ting', name: '婷', avatar: '🐻' },
  { id: 'tingjai', name: '婷仔', avatar: '🐸' },
  { id: 'b', name: 'B', avatar: '🐧' },
  { id: 'sun', name: 'Sun', avatar: '🦁' },
];
const BANGKOK_IDS = ['sau', 'ping', 'chat', 'ning', 'ting', 'tingjai', 'b', 'sun'];

await db.runTransaction(async (tx) => {
  const familyRef = db.doc('families/mok');
  const tripRef = db.doc('families/mok/trips/bangkok2026');
  const [familySnap, tripSnap] = await Promise.all([tx.get(familyRef), tx.get(tripRef)]);
  const family = familySnap.data() as Family | undefined;
  const trip = tripSnap.data() as Trip | undefined;
  if (!family) throw new Error('families/mok 不存在');
  if (!trip) throw new Error('bangkok2026 不存在');
  if (family.members?.length) throw new Error(`families/mok 已經有 ${family.members.length} 位成員，停下來不覆寫`);
  if (trip.members?.length) throw new Error(`bangkok2026 已經有 ${trip.members.length} 位成員，停下來不覆寫`);

  tx.update(familyRef, { members: MOK_MEMBERS, updatedAt: new Date() });

  // SPEC 附錄 C4：加入行程時把 defaultRole 複製成 role（目前都沒有角色）
  const tripMembers = MOK_MEMBERS.filter((m) => BANGKOK_IDS.includes(m.id))
    .map((m) => ({ ...m, ...(m.defaultRole ? { role: m.defaultRole } : {}) }));
  tx.update(tripRef, {
    members: tripMembers,
    version: (trip.version ?? 1) + 1,
    updatedAt: Date.now(),
    updatedBy: ACTOR,
  });
  console.log(`✓ families/mok 成員 ${MOK_MEMBERS.length} 位：${MOK_MEMBERS.map((m) => m.name).join(' ')}`);
  console.log(`✓ bangkok2026 同行 ${tripMembers.length} 位：${tripMembers.map((m) => m.name).join(' ')}，version ${trip.version} → ${(trip.version ?? 1) + 1}`);
});

process.exit(0);
