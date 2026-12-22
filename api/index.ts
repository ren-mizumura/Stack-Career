/**
 * Vercel Serverless Function のエントリーポイント。
 * ローカル開発用の `server/src/index.ts` と同じ Express アプリ本体（`app`）を公開することで、
 * 開発環境と本番環境で API ロジックを 100% 共通化する。
 */
// 最初に env.ts を読み込む（ローカル検証時にも .env が反映されるようにするため）
import '../server/src/env.js';
import { app } from '../server/src/app.js';

export default app;
