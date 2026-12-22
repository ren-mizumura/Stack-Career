import { Router, type Response } from 'express';
import { pool } from '../db.js';
import { requireAuth } from '../middleware/requireAuth.js';
import {
  generateCareerAdvice,
  type CareerAdvicePromptInput,
} from '../services/gemini.js';
import type { AuthenticatedRequest } from '../types/auth.js';

/** 1ユーザーあたりの AI アドバイス利用上限（1日・日本時間基準） */
const DAILY_AI_LIMIT = 3;

/** 入力検証成功時の型 */
interface AiValidationSuccess {
  ok: true;
  data: CareerAdvicePromptInput;
}

/** 入力検証失敗時の型 */
interface AiValidationFailure {
  ok: false;
  message: string;
}

/**
 * 利用回数と上限からフロントへ返す usage サマリーを組み立てる。
 *
 * @param {number} usedToday - 本日（日本時間）の利用済み回数
 * @returns {{ usedToday: number; limit: number; remaining: number }} 利用状況オブジェクト
 * @throws {never} 例外は送出しない
 */
function buildUsageSummary(usedToday: number): {
  usedToday: number;
  limit: number;
  remaining: number;
} {
  return {
    usedToday,
    limit: DAILY_AI_LIMIT,
    remaining: Math.max(0, DAILY_AI_LIMIT - usedToday),
  };
}

/**
 * 指定ユーザーの本日（日本時間 / Asia/Tokyo）の AI 利用回数を取得する。
 *
 * @param {string} userId - users.id（UUID）
 * @returns {Promise<number>} 本日の利用回数
 * @throws {Error} DB クエリ失敗時に pg から例外が送出される
 */
async function getTodayUsageCount(userId: string): Promise<number> {
  const result = await pool.query<{ used_count: number }>(
    `SELECT COUNT(*)::int AS used_count
     FROM ai_usage_logs
     WHERE user_id = $1
       AND used_date = (NOW() AT TIME ZONE 'Asia/Tokyo')::date`,
    [userId]
  );
  return result.rows[0]?.used_count ?? 0;
}

/**
 * AI 生成に成功したときだけ利用ログを 1 行記録する（日本時間日付で保存）。
 *
 * @param {string} userId - users.id（UUID）
 * @returns {Promise<void>} 挿入完了を示す Promise
 * @throws {Error} DB 挿入失敗時に pg から例外が送出される
 */
async function recordAiUsage(userId: string): Promise<void> {
  await pool.query(
    `INSERT INTO ai_usage_logs (user_id, used_date)
     VALUES ($1, (NOW() AT TIME ZONE 'Asia/Tokyo')::date)`,
    [userId]
  );
}

/**
 * `POST /api/ai/advice` のリクエストボディを検証し、安全な入力型へ変換する。
 *
 * @param {unknown} body - Express の req.body
 * @returns {AiValidationSuccess | AiValidationFailure} 検証結果
 * @throws {never} 例外は送出しない
 */
function validateAdviceInput(
  body: unknown
): AiValidationSuccess | AiValidationFailure {
  if (typeof body !== 'object' || body === null) {
    return { ok: false, message: 'リクエストデータが不正です。' };
  }
  const record = body as Record<string, unknown>;

  if (
    !Array.isArray(record.selectedSkills) ||
    record.selectedSkills.length === 0 ||
    record.selectedSkills.length > 60
  ) {
    return {
      ok: false,
      message: '選択スキルは1件以上・60件以内で指定してください。',
    };
  }

  const selectedSkills: Array<{ name: string; level: 1 | 2 | 3 }> = [];
  for (const item of record.selectedSkills) {
    if (typeof item !== 'object' || item === null) {
      return { ok: false, message: '選択スキルの形式が正しくありません。' };
    }
    const candidate = item as Record<string, unknown>;
    if (
      typeof candidate.name !== 'string' ||
      candidate.name.trim().length === 0 ||
      candidate.name.length > 60 ||
      (candidate.level !== 1 && candidate.level !== 2 && candidate.level !== 3)
    ) {
      return { ok: false, message: '選択スキルの名前またはレベルが不正です。' };
    }
    selectedSkills.push({ name: candidate.name.trim(), level: candidate.level });
  }

  if (
    typeof record.targetJobTitle !== 'string' ||
    record.targetJobTitle.trim().length === 0 ||
    record.targetJobTitle.length > 100
  ) {
    return { ok: false, message: '目標の職業名を正しく指定してください。' };
  }

  const rawMissing = record.missingSkills;
  if (!Array.isArray(rawMissing) || rawMissing.length > 30) {
    return { ok: false, message: '不足スキル一覧の形式が正しくありません。' };
  }
  const missingSkills: string[] = [];
  for (const item of rawMissing) {
    if (typeof item !== 'string' || item.length > 100) {
      return { ok: false, message: '不足スキル項目の形式が正しくありません。' };
    }
    const trimmed = item.trim();
    if (trimmed.length > 0) {
      missingSkills.push(trimmed);
    }
  }

  let targetCompanyTypeName: string | null = null;
  if (
    record.targetCompanyTypeName !== undefined &&
    record.targetCompanyTypeName !== null
  ) {
    if (
      typeof record.targetCompanyTypeName !== 'string' ||
      record.targetCompanyTypeName.length > 100
    ) {
      return { ok: false, message: '企業タイプ名の形式が正しくありません。' };
    }
    const trimmedCompany = record.targetCompanyTypeName.trim();
    targetCompanyTypeName = trimmedCompany.length > 0 ? trimmedCompany : null;
  }

  return {
    ok: true,
    data: {
      selectedSkills,
      targetJobTitle: record.targetJobTitle.trim(),
      missingSkills,
      targetCompanyTypeName,
    },
  };
}

/**
 * ログインユーザーの本日（JST）の AI 利用状況を取得するハンドラ（GET /api/ai/usage）。
 *
 * @param {AuthenticatedRequest} req - requireAuth 通過後のリクエスト
 * @param {Response} res - 200 { usage } または 500 エラーを返すレスポンス
 * @returns {Promise<void>} レスポンス送信完了を示す Promise
 * @throws {never} 例外は内部で捕捉し、共通エラー JSON で返却する
 */
async function handleGetUsage(
  req: AuthenticatedRequest,
  res: Response
): Promise<void> {
  const userId = req.user?.id;
  if (!userId) {
    res.status(401).json({
      error: { code: 'UNAUTHORIZED', message: 'ログインが必要です。' },
    });
    return;
  }

  try {
    const usedToday = await getTodayUsageCount(userId);
    res.status(200).json({ usage: buildUsageSummary(usedToday) });
  } catch (error) {
    console.error('Get AI usage error:', error);
    res.status(500).json({
      error: {
        code: 'INTERNAL_SERVER_ERROR',
        message: 'AI利用回数の確認中にエラーが発生しました。',
      },
    });
  }
}

/**
 * AI 学習アドバイスを生成して返すハンドラ（POST /api/ai/advice）。
 * 1日3回の上限チェックを行い、生成成功時のみ利用ログを記録する。
 *
 * @param {AuthenticatedRequest} req - スキル・目標情報を含むリクエスト
 * @param {Response} res - 200 { advice, usage } または 400 / 429 / 503 エラーを返すレスポンス
 * @returns {Promise<void>} レスポンス送信完了を示す Promise
 * @throws {never} 例外は内部で捕捉し、フォールバック用の日本語メッセージ JSON を返却する
 */
async function handleGenerateAdvice(
  req: AuthenticatedRequest,
  res: Response
): Promise<void> {
  const userId = req.user?.id;
  if (!userId) {
    res.status(401).json({
      error: { code: 'UNAUTHORIZED', message: 'ログインが必要です。' },
    });
    return;
  }

  const validation = validateAdviceInput(req.body);
  if (!validation.ok) {
    res.status(400).json({
      error: { code: 'INVALID_INPUT', message: validation.message },
    });
    return;
  }

  let usedToday: number;
  try {
    usedToday = await getTodayUsageCount(userId);
  } catch (dbErr) {
    console.error('Check AI usage error:', dbErr);
    res.status(500).json({
      error: {
        code: 'INTERNAL_SERVER_ERROR',
        message: '利用状況の確認に失敗しました。時間をおいて再試行してください。',
      },
    });
    return;
  }

  if (usedToday >= DAILY_AI_LIMIT) {
    res.status(429).json({
      error: {
        code: 'RATE_LIMIT_EXCEEDED',
        message: `本日のAIアドバイス利用上限（${DAILY_AI_LIMIT}回）に達しました。明日（日本時間0時以降）またお試しください。`,
      },
    });
    return;
  }

  try {
    const advice = await generateCareerAdvice(validation.data);
    // 生成に成功したときだけ回数を記録する（AI失敗時にユーザー回数を減らさないため）
    await recordAiUsage(userId);
    res.status(200).json({
      advice,
      usage: buildUsageSummary(usedToday + 1),
    });
  } catch (aiErr) {
    console.error(
      'Gemini advice generation failed:',
      aiErr instanceof Error ? aiErr.message : aiErr
    );
    res.status(503).json({
      error: {
        code: 'AI_SERVICE_UNAVAILABLE',
        message:
          '現在 AI アドバイスを生成できませんでした（回数は消費されていません）。職業マッチ結果と企業タイプ比較は引き続きご覧いただけます。時間をおいてもう一度お試しください。',
      },
    });
  }
}

/** `/api/ai/*` にマウントする生成 AI アドバイス用 Express ルーター */
export const aiRouter = Router();

// 無料枠保護のため全 AI エンドポイントでログイン必須とする
aiRouter.use(requireAuth);

aiRouter.get('/usage', handleGetUsage);
aiRouter.post('/advice', handleGenerateAdvice);
