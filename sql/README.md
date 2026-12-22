# `sql/` のファイル責務

このフォルダは、Neon（PostgreSQL）のデータベース構造を定義する SQL ファイルを管理します。

## `schema.sql`

### このファイルは何をするのか
`users`・`diagnosis_histories`・`ai_usage_logs` の3テーブルと、検索を高速化する2つのインデックスを作成する SQL 定義書です。

### どこまでが責務なのか
- `IF NOT EXISTS` を使った安全（べき等）なテーブル・制約・インデックスの定義
- ユーザー削除時の関連データ連動削除（`ON DELETE CASCADE`）などのデータ整合性ルール

### どこから先は別のファイルなのか
- SQL ファイルを読み込んで Neon へ実行する処理 → `server/src/scripts/initDb.ts`
- アプリ実行時の DB 接続プール管理 → `server/src/db.ts`
- ユーザー登録・ログイン等の個別クエリ → `server/src/routes/`
