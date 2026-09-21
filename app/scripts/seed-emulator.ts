// 把遷移輸出灌進 Firebase Emulator，並建立一個 uid 與正式領隊相同的測試帳號。
// 用途：本機驗收編輯／檔期／個人行程等需要登入與寫入的功能。
//
//   npm run seed:emulator
//
// 只對 Emulator 寫入（強制設定 EMULATOR_HOST），永遠碰不到正式專案。
import { readFile } from 'node:fs/promises';
import { initializeApp } from 'firebase-admin/app';
import { getAuth } from 'firebase-admin/auth';
import { getFirestore } from 'firebase-admin/firestore';

process.env.FIRESTORE_EMULATOR_HOST ??= '127.0.0.1:8080';
process.env.FIREBASE_AUTH_EMULATOR_HOST ??= '127.0.0.1:9099';
initializeApp({ projectId: 'sunfamily-trips' });

const UID = process.env.SONGSONG_LEADER_UID ?? 'iFT5Ppx7EPcJoSA13DUN2mWaIGu2';
const PASSWORD = 'emulator-only-test-pw';

await getAuth()
  .createUser({ uid: UID, email: 'sunlau@songsong.local', password: PASSWORD })
  .catch((error: { code?: string }) => {
    if (error.code !== 'auth/uid-already-exists') throw error;
  });

const db = getFirestore();
const read = async (name: string) =>
  JSON.parse(await readFile(new URL(`../migration/out/${name}.json`, import.meta.url), 'utf8'));

const busan = await read('busan2026');
const pattaya = await read('pattaya2026');

await db.doc('families/sunlau').set({
  name: 'Sun & Lau Family', shortName: 'SLFT',
  theme: { accent: '#0B6E63', bg: '#E8ECEB' },
  leaders: [UID], members: busan.members, holidayCountries: ['HK', 'TW'],
});
await db.doc('families/mok').set({
  name: 'Mok Family', shortName: 'MokFT',
  theme: { accent: '#8C5A3C', bg: '#EFEAE5' },
  leaders: [UID], members: [], holidayCountries: ['HK'],
});
await db.doc('families/sunlau/trips/busan2026').set(busan);
await db.doc('families/sunlau/trips/pattaya2026').set(pattaya);

// 檔期範例：真實情況——Lam 提早去沖繩、Yi 那週要上班
await db.doc('families/sunlau/availability/lam-okinawa').set({
  memberIds: ['lam'], from: '2027-02-04', to: '2027-02-09',
  kind: 'trip', label: '沖繩 · 自己先去', createdBy: 'seed', createdAt: Date.now(),
});
await db.doc('families/sunlau/availability/yi-work').set({
  memberIds: ['yi'], from: '2027-02-08', to: '2027-02-12',
  kind: 'busy', label: '公司結算週', createdBy: 'seed', createdAt: Date.now(),
});

// 個人行程範例
await db.doc(`users/${UID}/events/e1`).set({
  title: '客戶提案', from: '2027-04-05', to: '2027-04-07',
  allDay: true, kind: 'work', createdAt: Date.now(), updatedAt: Date.now(),
});

console.log(`✓ Emulator 已就緒`);
console.log(`  領隊 uid = ${UID}`);
console.log(`  登入用：家庭代號 sunlau ／ 密碼 ${PASSWORD}`);
console.log(`  檔期 2 筆、個人行程 1 筆`);
process.exit(0);
