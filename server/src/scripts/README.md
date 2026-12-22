# `server/src/scripts/` のファイル責務

このフォルダは、開発時や環境構築時に手動で実行する管理用スクリプトを置きます。

## `initDb.ts`

### このファイルは何をするのか
`sql/schema.sql` を読み込み、Neon データベースへ実行してテーブル作成と結果一覧の表示を行います（`npm --prefix server run db:init`）。

### どこまでが責務なのか
- `sql/schema.sql` ファイルの読み込みと `pool.query` による一括実行
- `information_schema.tables` を使った作成済みテーブル一覧の確認出力
- 処理終了後の `pool.end()` による接続クローズ

### どこから先は別のファイルなのか
- テーブル構造そのものの定義 → `sql/schema.sql`
- Web サーバー起動中の DB アクセス処理 → `server/src/routes/`
