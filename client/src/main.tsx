import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import './index.css';
import App from './App';

// HTML 内の #root 要素を取得し、React アプリを描画する
const rootElement = document.getElementById('root');
if (!rootElement) {
  throw new Error('#root 要素が見つかりません');
}

// StrictMode は開発中に潜在的なバグや非推奨の書き方を見つけてくれる安全装置
createRoot(rootElement).render(
  <StrictMode>
    <App />
  </StrictMode>
);
