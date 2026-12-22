# `server/src/middleware/` のファイル責務

このフォルダは、各 API ルートハンドラの実行前に差し込む共通処理（Express ミドルウェア）を置きます。

## `requireAuth.ts`

### このファイルは何をするのか
認証用 Cookie の名前定義・Cookie オプション生成・JWT の署名と検証・保護 API 用のログインチェックミドルウェア（`requireAuth`）を提供します。

### どこまでが責務なのか
- `HttpOnly` / `SameSite=Lax` / 本番時 `Secure` の安全な Cookie オプションの統一管理
- JWT トークンの発行（`signAuthToken`）と署名検証（`verifyAuthToken`）
- 未認証・期限切れリクエストを `401 Unauthorized` で遮断すること

### どこから先は別のファイルなのか
- ユーザーの新規登録・パスワード照合・ログイン・ログアウト窓口 → `server/src/routes/auth.ts`
- `JWT_SECRET` 自体の読み込み → `server/src/env.ts`
- 診断履歴や AI アドバイスの固有アクセス制御（`WHERE user_id = $2` 等） → Phase 5・6 の各ルート
