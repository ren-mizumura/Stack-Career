# `client/src/lib/` のファイル責務

このフォルダは、画面描画（React JSX）を含まない純粋な計算ロジックやブラウザAPIラッパーを置きます。

## `matcher.ts`

### このファイルは何をするのか
ユーザーの選択スキルをもとに、均等配点方式で職業マッチ度（`0`〜`100%`）・企業タイプ別基準達成率・スキルギャップ（`achieved` / `level_up` / `missing`）・判定ラベルを計算します。

### どこまでが責務なのか
- `calculateSkillScore` による個別スコア計算と `calculateMatchRate` による平均算出
- 職業一覧のソート（マッチ度降順 → 到達済み数降順 → ID昇順）
- 企業タイプ比較用のギャップ分類（計算関数の共通化）

### どこから先は別のファイルなのか
- 技術・職業・企業タイプの**元データ** → `client/src/data/`
- 計算結果をどう画面に表示するか → `client/src/components/JobCard.tsx`・`JobDetailModal.tsx`・`CompanyGapSection.tsx`
- 選択内容の一時保存・復元 → `client/src/lib/storage.ts`

---

## `storage.ts`

### このファイルは何をするのか
ブラウザの `sessionStorage` を使って、選択中の技術スタックを一時的に保存・読み込み・削除します。

### どこまでが責務なのか
- 保存キー名（`stack_career_selections_v1`）の一元管理
- 読み込み時のデータ型検証（破損データや不正値によるクラッシュ防止）
- `sessionStorage` が使えない環境での安全なフォールバック

### どこから先は別のファイルなのか
- ログインユーザー向けのデータベース永続保存 → Phase 5 のバックエンド API（`server/src/routes/histories.ts`）
- 画面上でいつ保存・復元するかの制御 → `client/src/pages/HomePage.tsx`・`ResultPage.tsx`

---

## `api.ts`

### このファイルは何をするのか
バックエンドの Express API（`/api/*`）に対して、Cookie 付き（`credentials: 'include'`）の JSON 通信を行う共通関数と、認証 API 用の呼び出し関数を提供します。

### どこまでが責務なのか
- `fetch` オプション（ヘッダー・Cookie 送信設定）の統一
- 非 2xx 応答やネットワークエラーを `ApiError`（`status`, `code`, `message`）へ変換すること
- `registerUser`・`loginUser`・`logoutUser`・`fetchCurrentUser` の呼び出し定義
- `fetchHistories`・`fetchHistoryById`・`createHistory`・`deleteHistory` の呼び出し定義
- `fetchAiUsage`・`requestAiAdvice` の呼び出し定義

### どこから先は別のファイルなのか
- 取得したユーザー情報のアプリ全体共有 → `client/src/contexts/AuthContext.tsx`
- フォームの入力チェックやエラー表示の見た目 → `client/src/pages/AuthPage.tsx`・`client/src/pages/MyPage.tsx`・`client/src/components/AiAdvicePanel.tsx`
- API サーバー側の本体処理 → `server/src/routes/auth.ts`・`server/src/routes/histories.ts`・`server/src/routes/ai.ts`

