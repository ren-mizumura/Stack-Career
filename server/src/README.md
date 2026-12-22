# `server/src/` のファイル責務

このフォルダは、Express バックエンドの本体・起動入口・環境変数管理・データベース接続を置きます。各サブフォルダの責務は、それぞれの `README.md`（`types/`・`middleware/`・`routes/`・`services/`・`scripts/`）を参照してください。

## `index.ts`

### このファイルは何をするのか
ローカル開発では Express サーバーの待ち受け起動を行い、Vercel 本番（`framework: "express"`）では `export default app` として Express アプリを公開する入口ファイルです。

### どこまでが責務なのか
- `env.ts` を最初に読み込んで `.env` を反映すること
- `process.env.VERCEL` が未設定のときのみ `PORT`（既定値 `3001`）で `app.listen` を呼び出すこと
- Vercel 本番用に `export default app` を公開すること

### どこから先は別のファイルなのか
- ミドルウェア登録や `/api/*` ルート構成 → `server/src/app.ts`
- サービス登録や `/api/(.*)` の振り分け → ルート `vercel.json`

---

## `app.ts`

### このファイルは何をするのか
ローカル開発と Vercel 本番の両方で共用する Express アプリ本体（`app`）を構築・公開します。

### どこまでが責務なのか
- `trust proxy`（Vercel HTTPS プロキシ対応）の設定
- `express.json()`・`cookieParser()` など全体ミドルウェアの登録順序管理
- `/api/health` の実装と、各ルート（`/api/auth`・`/api/histories`・`/api/ai`）のマウント

### どこから先は別のファイルなのか
- `app.listen` の実行 → `server/src/index.ts`
- 認証・履歴・AI API の具体的な処理 → `server/src/routes/auth.ts`・`histories.ts`・`ai.ts`
- DB 接続確認の SQL 実行 → `server/src/db.ts`

---

## `env.ts`

### このファイルは何をするのか
プロジェクト直下の `.env` ファイルを確実に読み込み、各機能が必要なタイミングで環境変数を安全に検証・取得するヘルパー群を提供します。

### どこまでが責務なのか
- ESM 環境での相対パス解決による `.env` 読み込み
- `DATABASE_URL`・`JWT_SECRET`・`GEMINI_API_KEY`・`NODE_ENV` の取得と未設定時エラー送出

### どこから先は別のファイルなのか
- 実際の環境変数値の保管 → `.env`（ローカル）または Vercel 環境変数（本番）
- 取得した接続文字列や秘密鍵を使う業務処理 → `db.ts`・`requireAuth.ts`・将来の `gemini.ts`

---

## `db.ts`

### このファイルは何をするのか
Neon（PostgreSQL）への接続プール（`pg.Pool`）を生成し、DB 接続確認用関数 `checkDbConnection` を提供します。

### どこまでが責務なのか
- サーバーレス向け接続数制限（`max: 2`）と SSL 設定を適用した `pool` の一元管理
- `SELECT NOW()` による疎通確認

### どこから先は別のファイルなのか
- テーブル定義の SQL → `sql/schema.sql`
- ユーザー情報や診断履歴を読み書きする個別クエリ → `server/src/routes/`
