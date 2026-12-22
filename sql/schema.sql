-- ============================================================
-- StackCareer データベース初期スキーマ定義（Neon / PostgreSQL）
-- ============================================================
-- すべて IF NOT EXISTS を付けているため、誤って再実行しても安全（べき等）です。

-- UUID（推測されにくい一意ID）を自動生成する関数 gen_random_uuid() を使うための拡張
CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- 1. ユーザー管理テーブル
CREATE TABLE IF NOT EXISTS users (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  email VARCHAR(255) UNIQUE NOT NULL,
  password_hash TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 2. 診断履歴テーブル（生成AIのアドバイスも一緒に保存して見返せる）
CREATE TABLE IF NOT EXISTS diagnosis_histories (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  selected_skills JSONB NOT NULL,
  top_jobs JSONB NOT NULL,
  ai_advice TEXT,
  ai_target_job VARCHAR(100),
  ai_target_company_type VARCHAR(100),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 特定ユーザーの診断履歴を「新しい順」に高速取得するためのインデックス
CREATE INDEX IF NOT EXISTS idx_histories_user_created
  ON diagnosis_histories(user_id, created_at DESC);

-- 3. AIアドバイスの1日あたり利用回数（レート制限）管理テーブル
CREATE TABLE IF NOT EXISTS ai_usage_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  used_date DATE NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 「特定ユーザーの特定日（日本時間）」の利用回数を高速集計するためのインデックス
CREATE INDEX IF NOT EXISTS idx_ai_usage_user_date
  ON ai_usage_logs(user_id, used_date);
