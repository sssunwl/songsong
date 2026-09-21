// 對正式 Firestore 做任何寫入前，先整份備份到 ~/.config/songsong/backup-<日期>-<時間>/。
// 唯讀操作，不會改動任何資料。金鑰在 ~/.config/songsong/service-account.json（不進 repo）。
//
//   npm run backup:production
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { cert, initializeApp } from 'firebase-admin/app';
import { getFirestore, type DocumentReference } from 'firebase-admin/firestore';

if (process.env.FIRESTORE_EMULATOR_HOST) {
  throw new Error('偵測到 FIRESTORE_EMULATOR_HOST——這支是備份正式資料庫用的，請在沒有模擬器環境變數的 shell 執行。');
}

const configDir = path.join(os.homedir(), '.config', 'songsong');
const sa = JSON.parse(await readFile(path.join(configDir, 'service-account.json'), 'utf8'));
initializeApp({ credential: cert(sa) });
const db = getFirestore();

const docs: { path: string; data: FirebaseFirestore.DocumentData }[] = [];
async function walk(ref: DocumentReference) {
  const snap = await ref.get();
  if (snap.exists) docs.push({ path: ref.path, data: snap.data() ?? {} });
  for (const col of await ref.listCollections()) {
    for (const child of await col.listDocuments()) await walk(child);
  }
}
for (const root of await db.listCollections()) {
  for (const d of await root.listDocuments()) await walk(d);
}

const stamp = new Date().toISOString().slice(0, 16).replace(/[:T]/g, '-');
const dir = path.join(configDir, `backup-${stamp}`);
await mkdir(dir, { recursive: true });
await writeFile(path.join(dir, 'firestore.json'), JSON.stringify(docs, null, 2), { mode: 0o600 });
console.log(`✓ 已備份 ${docs.length} 份文件 → ${dir}`);
for (const d of docs.filter((x) => x.path.split('/').length <= 4)) console.log('   ', d.path);
process.exit(0);
