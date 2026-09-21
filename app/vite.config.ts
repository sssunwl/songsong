import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

export default defineConfig({
  plugins: [react()],
  build: {
    // Vite 產物放 /build/，跟舊產品圖的 /assets/ 完全分開。
    // 兩者的快取策略不同（一個 immutable、一個一天），路徑不重疊才不會
    // 依賴 _headers 的覆蓋順序——那個順序不同平台行為不一樣，不值得賭。
    assetsDir: 'build',
    rollupOptions: {
      output: {
        // 家人多數在手機上、旅途中用行動數據開，主 chunk 越小越好。
        // Firebase SDK 佔了大部分體積，而且改版頻率遠低於我們自己的程式，
        // 拆出去可以長期吃瀏覽器快取。
        // 只把「每頁都要、又幾乎不會改」的兩包拆出去。其餘交給 Rollup 自己
        // 依 import 圖分配——像 dnd-kit 只有編輯器用得到，硬塞進共用 vendor
        // 反而會讓每個家人都下載到它。
        manualChunks(id) {
          if (!id.includes('node_modules')) return undefined;
          if (id.includes('@firebase') || id.includes('/firebase/')) return 'firebase';
          if (id.includes('react-dom') || id.includes('/react/') || id.includes('react-router')) return 'react';
          return undefined;
        },
      },
    },
  },
});
