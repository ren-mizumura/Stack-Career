# `client/src/pages/` のファイル責務

このフォルダは、URL の1画面に対応するページ単位のコンポーネントをまとめます。

## `HomePage.tsx`

### このファイルは何をするのか
トップ画面兼スキル入力ページ（`/`）です。選択中の技術スタック状態を持ち、入力検証・`sessionStorage` への一時保存・`/result` への遷移を制御します。

### どこまでが責務なのか
- 導入ガイドと習熟度目安の表示
- `SkillSelector` から受け取った選択状態の保持・一括リセット・未選択バリデーション
- 画面下部サマリーバーと「診断する」実行時の画面遷移

### どこから先は別のファイルなのか
- カテゴリタブや技術カードの細かな表示・クリック処理 → `client/src/components/SkillSelector.tsx`
- `sessionStorage` 読み書きの具体実装 → `client/src/lib/storage.ts`
- 技術候補の元データ → `client/src/data/skills.ts`

---

## `ResultPage.tsx`

### このファイルは何をするのか
診断結果ページ（`/result`）です。選択された技術からマッチ度・企業タイプ比較を計算し、タブ切替と職業詳細モーダルの開閉を制御します。

### どこまでが責務なのか
- `location.state` または `sessionStorage` からの選択データ復元と未選択時の誘導表示
- マイページから渡された保存済み履歴（`history`）と保存済み AI アドバイスの再閲覧表示
- `calculateJobMatches` / `calculateCompanyGaps` の呼び出し（`useMemo` で最適化）
- 新規結果の DB 保存ボタン（AI アドバイス同梱対応・二重保存防止・ゲスト時の `/auth` 誘導）
- `AiAdvicePanel` から受け取った生成済みアドバイス状態の保持
- 「おすすめ職業一覧」「企業タイプ別・新卒基準」タブおよび `JobDetailModal` の表示状態管理

### どこから先は別のファイルなのか
- マッチ度・ギャップ計算のアルゴリズム → `client/src/lib/matcher.ts`
- 職業カード・詳細モーダル・企業比較エリア・AIパネルの描画 → `client/src/components/JobCard.tsx`・`JobDetailModal.tsx`・`CompanyGapSection.tsx`・`AiAdvicePanel.tsx`
- 履歴・AI の API 通信 → `client/src/lib/api.ts`・`server/src/routes/histories.ts`・`server/src/routes/ai.ts`

---

## `MyPage.tsx`

### このファイルは何をするのか
ログイン済みユーザー自身の保存済み診断履歴を新しい順で一覧表示し、再閲覧遷移と確認ダイアログ付き削除を行うページ（`/mypage`）です。

### どこまでが責務なのか
- `AuthContext.isLoading` 完了後の未ログインリダイレクト制御
- 履歴一覧取得中のローディング・0件時の空状態 UI・エラー時の再読み込みボタン
- `window.confirm` を経た削除実行と連打防止

### どこから先は別のファイルなのか
- 履歴 API との通信処理 → `client/src/lib/api.ts`
- 認可制御（`WHERE id = $1 AND user_id = $2`） → `server/src/routes/histories.ts`
- 再閲覧時の詳細画面表示 → `client/src/pages/ResultPage.tsx`

---

## `AuthPage.tsx`

### このファイルは何をするのか
メールアドレス＋パスワードでのログイン・新規登録フォームを提供するページ（`/auth`）です。

### どこまでが責務なのか
- ログイン／新規登録タブの切り替えとフォーム入力状態管理
- クライアント側の基本バリデーション（メール形式・8文字以上・確認パスワード一致）
- 送信中ロック・エラー表示・認証成功後の遷移制御

### どこから先は別のファイルなのか
- 認証状態の保持と API 呼び出し連携 → `client/src/contexts/AuthContext.tsx`・`client/src/lib/api.ts`
- パスワードのハッシュ化・JWT 発行・DB 保存 → `server/src/routes/auth.ts`

