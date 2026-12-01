// 2026-09-12：兩個家庭換成比較活潑的主題色（SS：「家庭版面可以活潑點」）。
//   sunlau → 湖水青（lagoon），mok → 葡萄紫（grape）
//
// 只在還沒有 accent2 時寫——有 accent2 代表已經在介面上的家庭設定選過色，以那個為準。
// 之後要換色直接在家庭設定裡選，不必再跑腳本。
//
// 執行前必須先跑 npm run backup:production。
//   SONGSONG_CONFIRM_WRITE=1 npx tsx scripts/write-production-2026-09-12-themes.ts
import { readFile } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { cert, initializeApp } from 'firebase-admin/app';
import { getFirestore } from 'firebase-admin/firestore';
import { THEME_PRESETS } from '../src/lib/theme';
import type { Family } from '../src/types/trip';

if (process.env.FIRESTORE_EMULATOR_HOST) throw new Error('偵測到模擬器環境變數，這支只寫正式資料庫。');
if (process.env.SONGSONG_CONFIRM_WRITE !== '1') throw new Error('確認已備份後以 SONGSONG_CONFIRM_WRITE=1 執行。');

const sa = JSON.parse(await readFile(path.join(os.homedir(), '.config', 'songsong', 'service-account.json'), 'utf8'));
initializeApp({ credential: cert(sa) });
const db = getFirestore();

const PLAN: Record<string, string> = { sunlau: 'lagoon', mok: 'grape' };

for (const [familyId, presetId] of Object.entries(PLAN)) {
  const preset = THEME_PRESETS.find((t) => t.preset === presetId)!;
  const ref = db.doc(`families/${familyId}`);
  await db.runTransaction(async (tx) => {
    const current = (await tx.get(ref)).data() as Family | undefined;
    if (!current) throw new Error(`${familyId} 不存在`);
    if (current.theme?.accent2) {
      console.log(`• ${familyId} 已經選過主題色（${current.theme.preset ?? current.theme.accent}），跳過`);
      return;
    }
    tx.update(ref, {
      theme: { ...current.theme, preset: preset.preset, accent: preset.accent, accent2: preset.accent2 },
      updatedAt: new Date(),
    });
    console.log(`✓ ${familyId} 主題色 → ${preset.name}（${preset.accent} / ${preset.accent2}），原本 ${current.theme?.accent}`);
  });
}

process.exit(0);
