# `client/src/data/` のファイル責務

このフォルダは、判定ロジックから完全に分離した初期マスターデータを管理します。

## `skills.ts`

### このファイルは何をするのか
技術カテゴリ6種（`SKILL_CATEGORIES`）と、診断の選択肢となる技術スタック42種（`SKILLS`）の定数データを定義します。

### どこまでが責務なのか
- 技術ID・表示名・所属カテゴリ・初学者向け説明文を一覧データとして保持すること

### どこから先は別のファイルなのか
- データの型定義 → `client/src/types/index.ts`
- 各職業がどの技術を要求するかの対応関係 → `client/src/data/jobs.ts`
- 企業タイプ別の期待技術 → `client/src/data/companyTypes.ts`
- 選択 UI の描画 → `client/src/components/SkillSelector.tsx`

---

## `jobs.ts`

### このファイルは何をするのか
対象10職種（`JOBS`）の仕事内容・主な業務・学習ポイント・必要スキル条件の定数データを定義します。

### どこまでが責務なのか
- 職業ごとの解説テキストと `requiredSkills`（`skillId` / `targetLevel` / `priority`）を保持すること

### どこから先は別のファイルなのか
- `skillId` を使ったマッチ度計算・並べ替え → `client/src/lib/matcher.ts`
- 職業カードや詳細モーダルの表示 → `client/src/components/JobCard.tsx`・`JobDetailModal.tsx`

---

## `companyTypes.ts`

### このファイルは何をするのか
6つの企業タイプ（`COMPANY_TYPES`）の代表企業例・特徴・ポートフォリオ／制作物目安・インターン目安・新卒期待スキル条件を定義します。

### どこまでが責務なのか
- 一般的な採用傾向に基づく参考目安データを保持すること

### どこから先は別のファイルなのか
- ユーザー選択スキルとのギャップ計算・達成率算出 → `client/src/lib/matcher.ts`
- ギャップ比較エリア・免責注記の描画 → `client/src/components/CompanyGapSection.tsx`・`DisclaimerBanner.tsx`
