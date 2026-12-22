import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

export default defineConfig({
  // React の変換と Tailwind CSS v4 のコンパイルを有効にする
  plugins: [react(), tailwindcss()],
  server: {
    port: 5173,
    // 開発時に /api/* への通信を Express（3001番）へ自動転送するプロキシ設定
    // これにより本番 Vercel と同じ「同一URLの /api/*」で通信でき、CORS問題を避けられる
    proxy: {
      '/api': {
        target: 'http://localhost:3001',
        changeOrigin: true,
      },
    },
  },
});
