# `server/src/types/` のファイル責務

このフォルダは、バックエンド（Express）側で共有する TypeScript 型定義を置きます。

## `auth.ts`

### このファイルは何をするのか
認証済みユーザー情報（`AuthUser`）・JWT ペイロード（`AuthJwtPayload`）・`req.user` 付きリクエスト型（`AuthenticatedRequest`）を定義します。

### どこまでが責務なのか
- `password_hash` を含まない安全なユーザー型の定義
- ミドルウェアとルート間で受け渡すリクエスト拡張型の定義

### どこから先は別のファイルなのか
- JWT の署名・検証ロジック → `server/src/middleware/requireAuth.ts`
- 新規登録・ログイン・ログアウトの HTTP 処理 → `server/src/routes/auth.ts`
- フロントエンド側の共通型 → `client/src/types/index.ts`
