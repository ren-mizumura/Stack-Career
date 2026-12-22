# `api/` のファイル責務

このフォルダは、Vercel 本番環境で `/api/*` を処理する Serverless Function の入口を置きます。

## `index.ts`

### このファイルは何をするのか
`server/src/app.ts` で構築された Express アプリ本体（`app`）をそのまま `export default` し、Vercel のサーバーレス関数として公開します。

### どこまでが責務なのか
- `env.ts` の事前読み込みと、Vercel が認識する `export default app` の公開のみ

### どこから先は別のファイルなのか
- ミドルウェア登録や `/api/*` のルーティング本体 → `server/src/app.ts`・`server/src/routes/`
- ローカル開発での `app.listen(3001)` 起動 → `server/src/index.ts`
- `/api/(.*)` をここへ振り分ける設定 → `vercel.json`
