# `server/src/services/` のファイル責務

このフォルダは、外部 API 連携など HTTP ルーティングから独立したサービス処理を置きます。

## `gemini.ts`

### このファイルは何をするのか
Google Gemini API（`@google/genai`）を使って、技術スタック情報から初学者向けの学習アドバイス文章を生成します。

### どこまでが責務なのか
- 個人情報を含まないプロンプトの組み立て（`buildCareerAdvicePrompt`）
- `GEMINI_API_KEY`・`GEMINI_MODEL` を使った SDK 呼び出し
- 15秒タイムアウト制御と空レスポンス検知

### どこから先は別のファイルなのか
- ログイン確認・1日3回レート制限・DB への利用ログ記録 → `server/src/routes/ai.ts`
- 環境変数の取得・検証 → `server/src/env.ts`
- アドバイス実行ボタンや結果表示の UI → `client/src/components/AiAdvicePanel.tsx`
