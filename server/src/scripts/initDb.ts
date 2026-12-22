import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
// 先に env.ts を読み込んでから db.ts を使う
import '../env.js';
import { pool } from '../db.js';

const currentFilePath = fileURLToPath(import.meta.url);
const currentDir = path.dirname(currentFilePath);

// server/src/scripts/initDb.ts から見て3階層上がプロジェクトルート
const schemaPath = path.resolve(currentDir, '../../../sql/schema.sql');

/**
 * `sql/schema.sql` を読み込んで Neon データベースへ適用し、public スキーマのテーブル一覧を表示する。
 *
 * @returns {Promise<void>} 初期化・確認処理の完了を示す Promise
 * @throws {Error} SQL ファイル読込失敗、DB 接続失敗、または SQL 構文エラー時に送出される（呼び出し元で捕捉）
 */
async function main(): Promise<void> {
  console.log(`スキーマファイルを読み込みます: ${schemaPath}`);
  const sql = await fs.readFile(schemaPath, 'utf-8');

  // Neon に対して CREATE TABLE / CREATE INDEX を一括実行する
  await pool.query(sql);
  console.log('sql/schema.sql の実行が完了しました。');

  // public スキーマ内に存在するテーブル一覧を取得して確認する
  const result = await pool.query<{ table_name: string }>(
    `SELECT table_name
     FROM information_schema.tables
     WHERE table_schema = 'public'
     ORDER BY table_name`
  );

  console.log('確認できたテーブル一覧:');
  for (const row of result.rows) {
    console.log(`  - ${row.table_name}`);
  }
}

main()
  .catch((error) => {
    console.error('データベース初期化中にエラーが発生しました:', error);
    process.exitCode = 1;
  })
  .finally(async () => {
    // 接続を残したままだとプロセスが終了しないため、必ずプールを閉じる
    await pool.end();
  });
