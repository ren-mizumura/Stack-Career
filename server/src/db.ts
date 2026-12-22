import { Pool } from 'pg';
// 先に env.ts を読み込むことで、ルートの .env が確実に process.env に反映される
import { getDatabaseUrl } from './env.js';

// Neon（PostgreSQL）への接続プールを作成する
// 過去プロジェクト（my-express-site）と同じく、サーバーレス向けに最大接続数を 2 に抑える
export const pool = new Pool({
  connectionString: getDatabaseUrl(),
  max: 2,
  ssl: {
    // Neon などのクラウド環境で暗号化（SSL）接続を行うために必要
    rejectUnauthorized: false,
  },
});

/**
 * データベースに接続できるか確認し、DBサーバー側の現在時刻（ISO文字列）を返す。
 *
 * @returns {Promise<string>} PostgreSQL サーバーの現在時刻（ISO 8601 形式文字列）
 * @throws {Error} DB へのネットワーク接続失敗や認証エラー、クエリ失敗時に pg から例外が送出される
 */
export async function checkDbConnection(): Promise<string> {
  const result = await pool.query<{ server_time: Date }>(
    'SELECT NOW() AS server_time'
  );
  return result.rows[0].server_time.toISOString();
}
