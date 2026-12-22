# `client/src/contexts/` のファイル責務

このフォルダは、アプリ全体で共有する React Context（グローバル状態）を置きます。

## `AuthContext.tsx`

### このファイルは何をするのか
ログイン中ユーザー情報（`user`）・初期確認状態（`isLoading`）・認証操作（`login` / `register` / `logout` / `refreshUser`）をアプリ全体へ提供します。

### どこまでが責務なのか
- 起動時の `/api/auth/me` 確認と、未ログイン（`401`）を安全なゲスト状態（`null`）として扱うこと
- ログイン・登録・ログアウト成功時の `user` 状態同期

### どこから先は別のファイルなのか
- 実際の `fetch` 通信と Cookie 送信設定 → `client/src/lib/api.ts`
- ログインフォームのUIやバリデーション表示 → `client/src/pages/AuthPage.tsx`
- ヘッダー上のボタン表示切替 → `client/src/components/Header.tsx`
