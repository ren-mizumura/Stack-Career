# `client/src/types/` のファイル責務

このフォルダは、フロントエンド全体で共有する TypeScript の型定義をまとめます。

## `index.ts`

### このファイルは何をするのか
技術スタック・職業・企業タイプ・ユーザー入力・判定結果・公開ユーザー情報（`AuthUser`）・診断履歴（`TopJobSnapshot` / `DiagnosisHistory` / `CreateHistoryInput`）・生成AIアドバイス（`AiUsageStatus` / `AiAdviceRequest` / `AiAdviceResponse` / `GeneratedAiAdvice`）に関するすべての共通データ型（`interface` / `type`）と、習熟度レベルを日本語ラベルへ変換する最小ヘルパー関数を定義します。

### どこまでが責務なのか
- アプリ全体で参照するデータ構造の「設計図（型）」を定義すること
- `SkillLevel`（`1 | 2 | 3`）を画面表示用の文言へ変換すること

### どこから先は別のファイルなのか
- 実際の技術一覧・職業一覧・企業タイプ一覧の**データ値** → `client/src/data/`（`skills.ts`, `jobs.ts`, `companyTypes.ts`）
- マッチ度計算やギャップ判定などの**ビジネスロジック** → `client/src/lib/matcher.ts`
- `sessionStorage` への保存・読込処理 → `client/src/lib/storage.ts`
- カードやモーダルなどの**画面描画** → `client/src/components/`・`client/src/pages/`
