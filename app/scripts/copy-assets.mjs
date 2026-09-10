import { copyFile, cp, mkdir } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const appDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const source = path.resolve(appDir, '..', 'assets');
const destination = path.join(appDir, 'public', 'assets');

await mkdir(destination, { recursive: true });
await cp(source, destination, { recursive: true, force: true });
console.log(`已複製舊產品圖：${source} → ${destination}`);

// 假期資料：唯一來源是 SoSolsunday/docs/data/holidays.json，repo 根目錄那份是副本，
// 這裡再複製進 public 供前端 fetch。不要在 app/ 內改假期資料。
const holidaysSource = path.resolve(appDir, '..', 'holidays.json');
const holidaysDestination = path.join(appDir, 'public', 'holidays.json');
await copyFile(holidaysSource, holidaysDestination);
console.log(`已複製假期資料：${holidaysSource} → ${holidaysDestination}`);
