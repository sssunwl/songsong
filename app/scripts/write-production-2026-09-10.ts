// 2026-09-10 的兩筆正式資料寫入（一次性）。
//   1. families/mok/trips/bangkok2026：新建曼谷團（2026-12-10～12-14）
//   2. families/sunlau/trips/busan2026：只補 meta.phrases / phraseLang / phraseLabel
//
// 為什麼不重跑 migration:import：那支會用 set() 整份覆寫 families/sunlau
// （成員、假期國家、領隊）與釜山、芭堤雅，會吃掉之後在介面上做的修改。
//
// 執行前必須先跑 npm run backup:production。
//   SONGSONG_CONFIRM_WRITE=1 npx tsx scripts/write-production-2026-09-10.ts
import { randomUUID } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { cert, initializeApp } from 'firebase-admin/app';
import { getFirestore } from 'firebase-admin/firestore';
import type { Phrase, Trip } from '../src/types/trip';

if (process.env.FIRESTORE_EMULATOR_HOST) throw new Error('偵測到模擬器環境變數，這支只寫正式資料庫。');
if (process.env.SONGSONG_CONFIRM_WRITE !== '1') throw new Error('確認已備份後以 SONGSONG_CONFIRM_WRITE=1 執行。');

const sa = JSON.parse(await readFile(path.join(os.homedir(), '.config', 'songsong', 'service-account.json'), 'utf8'));
initializeApp({ credential: cert(sa) });
const db = getFirestore();
const ACTOR = 'claude-admin-2026-09-10';
const WD = ['日', '一', '二', '三', '四', '五', '六'];

// ── 1. 曼谷團 ────────────────────────────────────────────────
{
  const ref = db.doc('families/mok/trips/bangkok2026');
  if ((await ref.get()).exists) {
    console.log('• bangkok2026 已存在，跳過（不覆寫）');
  } else {
    const startDate = '2026-12-10';
    const endDate = '2026-12-14';
    const days: Trip['days'] = [];
    for (let d = new Date(`${startDate}T00:00:00Z`); d <= new Date(`${endDate}T00:00:00Z`); d = new Date(d.getTime() + 86400000)) {
      const date = d.toISOString().slice(0, 10);
      days.push({ id: randomUUID(), date, weekday: WD[d.getUTCDay()], theme: `Day ${days.length + 1}`, highlights: '' });
    }
    const trip: Trip = {
      meta: {
        title: '曼谷之旅',
        subtitle: '2026/12/10 – 12/14',
        city: '曼谷',
        country: '泰國',
        coords: { lat: 13.7563, lng: 100.5018 },
        currency: 'THB',
        startDate,
        endDate,
        emergency: [
          { label: '泰國旅遊警察', phone: '1155' },
          { label: '泰國緊急醫療/救護車', phone: '1669' },
          { label: '泰國警察', phone: '191' },
        ],
        status: 'upcoming',
        phraseLang: 'th-TH',
        phraseLabel: '泰文',
      },
      members: [],
      days,
      blocks: [],
      guide: [],
      version: 1,
      updatedAt: Date.now(),
      updatedBy: ACTOR,
    };
    await ref.create(trip);
    console.log(`✓ 已建立 families/mok/trips/bangkok2026：${days.length} 天（${days.map((d) => `${d.date.slice(5)}(${d.weekday})`).join(' ')}）`);
  }
}

// ── 2. 釜山常用語 ────────────────────────────────────────────
{
  const extracted = JSON.parse(await readFile(new URL('../migration/out/busan2026.json', import.meta.url), 'utf8'));
  const phrases: Phrase[] = extracted.meta.phrases ?? [];
  if (!phrases.length) throw new Error('migration/out/busan2026.json 沒有 meta.phrases，請先更新 extract.ts 並重跑 migration:extract。');

  const ref = db.doc('families/sunlau/trips/busan2026');
  await db.runTransaction(async (tx) => {
    const snap = await tx.get(ref);
    const current = snap.data() as Trip | undefined;
    if (!current) throw new Error('busan2026 不存在');
    if (JSON.stringify(current.meta.phrases ?? []) === JSON.stringify(phrases)) {
      console.log('• busan2026 常用語已是最新，跳過');
      return;
    }
    // 只動 meta 底下三個欄位；version 照樣 +1，讓開著的編輯器偵測到「有人剛改過」
    tx.update(ref, {
      'meta.phrases': phrases,
      'meta.phraseLang': extracted.meta.phraseLang ?? 'ko-KR',
      'meta.phraseLabel': extracted.meta.phraseLabel ?? '韓文',
      version: (current.version ?? 1) + 1,
      updatedAt: Date.now(),
      updatedBy: ACTOR,
    });
    console.log(`✓ 已補 busan2026 常用語 ${phrases.length} 句，version ${current.version} → ${(current.version ?? 1) + 1}`);
  });
}

process.exit(0);
