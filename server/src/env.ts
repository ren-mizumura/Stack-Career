import path from 'node:path';
import { fileURLToPath } from 'node:url';
import dotenv from 'dotenv';

// ESM では __dirname が使えないため、import.meta.url からこのファイルの場所を求める
const currentFilePath = fileURLToPath(import.meta.url);
const currentDir = path.dirname(currentFilePath);

// server/src/env.ts でも server/dist/env.js でも、2階層上がプロジェクトルートになる
const rootEnvPath = path.resolve(currentDir, '../../.env');

// ルート直下の .env を読み込み、見つからなければ現在の作業ディレクトリの .env も確認する
// （Vercel 本番では .env ファイルがなくても環境変数が自動で process.env に入る）
dotenv.config({ path: rootEnvPath });
dotenv.config();

/**
 * Neon PostgreSQL の接続文字列（DATABASE_URL）を取得する。
 *
 * @returns {string} 前後の空白を除いた接続文字列
 * @throws {Error} DATABASE_URL が未設定または空文字の場合に送出する
 */
export function getDatabaseUrl(): string {
  const value = process.env.DATABASE_URL?.trim();
  if (!value) {
    throw new Error(
      '環境変数 DATABASE_URL が設定されていません。プロジェクト直下の .env を確認してください。'
    );
  }
  return value;
}

/**
 * JWT 署名・検証用の秘密鍵（JWT_SECRET）を取得する。
 *
 * @returns {string} 前後の空白を除いた秘密鍵文字列
 * @throws {Error} JWT_SECRET が未設定または空文字の場合に送出する
 */
export function getJwtSecret(): string {
  const value = process.env.JWT_SECRET?.trim();
  if (!value) {
    throw new Error(
      '環境変数 JWT_SECRET が設定されていません。プロジェクト直下の .env を確認してください。'
    );
  }
  return value;
}

/**
 * Google Gemini API の呼び出し設定（APIキー・モデル名）を取得する（Phase 6 で使用）。
 *
 * @returns {{ apiKey: string; model: string }} APIキーと使用するモデル名（既定値: gemini-2.5-flash）
 * @throws {Error} GEMINI_API_KEY が未設定または空文字の場合に送出する
 */
export function getGeminiConfig(): { apiKey: string; model: string } {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) {
    throw new Error(
      '環境変数 GEMINI_API_KEY が設定されていません。プロジェクト直下の .env を確認してください。'
    );
  }
  const model = process.env.GEMINI_MODEL?.trim() || 'gemini-2.5-flash';
  return { apiKey, model };
}

/**
 * 現在の実行環境が本番環境（Vercel 等）かどうかを判定する。
 *
 * @returns {boolean} NODE_ENV が 'production' の場合は true
 * @throws {never} 例外は送出しない
 */
export function isProduction(): boolean {
  return process.env.NODE_ENV === 'production';
}
