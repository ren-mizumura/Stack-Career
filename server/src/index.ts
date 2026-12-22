// プロジェクト直下の .env を必ず最初に読み込む
import './env.js';
// TypeScript（module: "NodeNext" / ESM）では、相対 import にコンパイル後の拡張子 .js を付ける
import { app } from './app.js';

const port = Number(process.env.PORT) || 3001;

// ローカル開発用の待ち受けサーバーを起動する
app.listen(port, () => {
  console.log(`StackCareer API server listening on http://localhost:${port}`);
});
