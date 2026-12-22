import express, { type Request, type Response } from 'express';
import cookieParser from 'cookie-parser';
import { checkDbConnection } from './db.js';
import { authRouter } from './routes/auth.js';
import { historiesRouter } from './routes/histories.js';
import { aiRouter } from './routes/ai.js';

// Express アプリ本体を生成する
// ローカル（index.ts）と Vercel 本番（api/index.ts）で共用するため、ここでは listen しない
export const app = express();

// Vercel のリバースプロキシ経由で届く HTTPS 通信情報を Express が正しく認識するための設定
app.set('trust proxy', 1);

// リクエストの JSON ボディを自動で JavaScript オブジェクトに変換する
// （各ルート登録より前に置く必要がある）
app.use(express.json());

// リクエストに含まれる Cookie（認証用 JWT など）を読み取りやすくする
// （requireAuth や authRouter より前に置く必要がある）
app.use(cookieParser());

/**
 * Express の稼働状態と Neon DB への接続状態を同時に確認するヘルスチェックハンドラ。
 *
 * @param {Request} _req - Express リクエストオブジェクト（未使用）
 * @param {Response} res - 正常時は 200、DB 接続失敗時は 500 JSON を返すレスポンス
 * @returns {Promise<void>} レスポンス送信完了を示す Promise
 * @throws {never} 例外は内部で捕捉し、機密情報を含まない 500 レスポンスを返す
 */
async function handleHealthCheck(_req: Request, res: Response): Promise<void> {
  try {
    const serverTime = await checkDbConnection();
    res.json({
      status: 'ok',
      message: 'StackCareer API is running',
      db: 'connected',
      serverTime,
      timestamp: new Date().toISOString(),
    });
  } catch (err) {
    // 接続文字列などの機密情報がレスポンスに漏れないよう、詳細はサーバーログのみに出す
    console.error('Database health check failed:', err);
    res.status(500).json({
      status: 'error',
      message: 'Database connection failed',
      db: 'disconnected',
      timestamp: new Date().toISOString(),
    });
  }
}

app.get('/api/health', handleHealthCheck);

// 認証 API ルーター（express.json / cookieParser の後に必ず登録する）
app.use('/api/auth', authRouter);

// 診断履歴 API ルーター（全ルートで cookieParser と requireAuth を利用）
app.use('/api/histories', historiesRouter);

// 生成 AI アドバイス API ルーター（全ルートで認証必須・1日3回制限）
app.use('/api/ai', aiRouter);
