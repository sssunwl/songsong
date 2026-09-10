import { initializeApp } from 'firebase/app';
import { connectAuthEmulator, getAuth } from 'firebase/auth';
import { connectFirestoreEmulator, getFirestore } from 'firebase/firestore';
import { connectStorageEmulator, getStorage, type FirebaseStorage } from 'firebase/storage';

const firebaseConfig = {
  apiKey: 'AIzaSyCw9DmSKAj3k_4Ha00RgO-kLk_Pn3WyUTA',
  authDomain: 'sunfamily-trips.firebaseapp.com',
  projectId: 'sunfamily-trips',
  storageBucket: 'sunfamily-trips.firebasestorage.app',
  messagingSenderId: '1049070188395',
  appId: '1:1049070188395:web:24a52a1479457b900d7e2e',
};

export const firebaseApp = initializeApp(firebaseConfig);
export const db = getFirestore(firebaseApp);
export const auth = getAuth(firebaseApp);
export const useEmulator = import.meta.env.DEV && import.meta.env.VITE_USE_FIREBASE_EMULATOR === 'true';

if (useEmulator) {
  connectFirestoreEmulator(db, '127.0.0.1', 8080);
  connectAuthEmulator(auth, 'http://127.0.0.1:9099', { disableWarnings: true });
}

// Storage 只有上傳指南圖片時才會用到，而且在部分環境下於模組載入時就呼叫
// getStorage() 會拋 "Service storage is not available"。改成第一次真的要用才初始化：
// 既避開那個錯，也讓沒有上傳圖片的頁面不用付 Storage SDK 的代價。
let storageInstance: FirebaseStorage | null = null;

export function getStorageLazy(): FirebaseStorage {
  if (!storageInstance) {
    storageInstance = getStorage(firebaseApp);
    if (useEmulator) connectStorageEmulator(storageInstance, '127.0.0.1', 9199);
  }
  return storageInstance;
}
