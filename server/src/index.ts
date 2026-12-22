// プロジェクト直下の .env を必ず最初に読み込む
import './env.js';
// TypeScript（module: "NodeNext" / ESM）では、相対 import にコンパイル後の拡張子 .js を付ける
import { app } from './app.js';

const port = Number(process.env.PORT) || 3001;

// ローカル開発時のみポート待ち受けを開始する
// Vercel 本番（VERCEL 環境変数あり）ではサーバーレス関数として export default app が呼ばれるため listen しない
if (!process.env.VERCEL) {
  app.listen(port, () => {
    console.log(`StackCareer API server listening on http://localhost:${port}`);
  });
}

// Vercel の framework: "express" サービスが参照するデフォルトエクスポート
export default app;
