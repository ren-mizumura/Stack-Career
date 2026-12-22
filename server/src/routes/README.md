# `server/src/routes/` のファイル責務

このフォルダは、REST API のエンドポイント（URL ごとの処理）を機能単位に分けて管理します。

## `auth.ts`

### このファイルは何をするのか
ユーザー認証に関する4つのAPI（`POST /api/auth/register`・`POST /api/auth/login`・`POST /api/auth/logout`・`GET /api/auth/me`）を実装します。

### どこまでが責務なのか
- メールアドレス・パスワードの入力バリデーション
- `bcryptjs` によるパスワードハッシュ化および照合
- `users` テーブルへの安全なパラメータ化クエリ（`$1`, `$2`）
- 共通エラー形式 `{ error: { code, message } }` でのレスポンス返却

### どこから先は別のファイルなのか
- JWT の署名・検証と Cookie オプション定義 → `server/src/middleware/requireAuth.ts`
- ルーターを Express アプリ本体へ登録すること → `server/src/app.ts`
- 画面側のフォーム入力とログイン状態管理 → `client/src/pages/AuthPage.tsx`・`client/src/contexts/AuthContext.tsx`

---

## `histories.ts`

### このファイルは何をするのか
ログイン済みユーザー自身の診断履歴を管理する4つのAPI（`GET /api/histories`・`POST /api/histories`・`GET /api/histories/:id`・`DELETE /api/histories/:id`）を実装します。

### どこまでが責務なのか
- `requireAuth` によるログイン必須チェック
- UUID 形式チェック・`selectedSkills` / `topJobs` / 任意 AI 項目の厳密バリデーション
- `WHERE id = $1 AND user_id = $2` による認可制御（IDOR 防止）
- DB スネークケース行から API キャメルケース JSON への変換

### どこから先は別のファイルなのか
- JWT 検証ロジック → `server/src/middleware/requireAuth.ts`
- テーブル定義 → `sql/schema.sql`
- 画面上での保存ボタンや履歴一覧 UI → `client/src/pages/ResultPage.tsx`・`client/src/pages/MyPage.tsx`

---

## `ai.ts`

### このファイルは何をするのか
ログインユーザー向けの生成 AI アドバイス API（`GET /api/ai/usage`・`POST /api/ai/advice`）を提供します。

### どこまでが責務なのか
- `requireAuth` によるログイン必須制御
- 日本時間（`Asia/Tokyo`）基準での1日3回レート制限チェック（超過時 `429`）
- 入力配列長・文字数のバリデーション
- AI 生成成功時のみ `ai_usage_logs` へ記録し、失敗時は `503` フォールバック応答を返すこと

### どこから先は別のファイルなのか
- `@google/genai` SDK の呼び出しとプロンプト作成 → `server/src/services/gemini.ts`
- アドバイス生成ボタン・残り回数表示 UI → `client/src/components/AiAdvicePanel.tsx`


