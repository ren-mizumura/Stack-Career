import { Router, type Response } from 'express';
import { pool } from '../db.js';
import { requireAuth } from '../middleware/requireAuth.js';
import type { AuthenticatedRequest } from '../types/auth.js';

/** UUID v4/汎用形式チェック用正規表現（PostgreSQL の型エラーによる 500 を防ぐ） */
const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** 保存するスキル選択1件分の型 */
interface SelectedSkillInput {
  skillId: string;
  level: 1 | 2 | 3;
}

/** 保存する上位職業スナップショット1件分の型 */
interface TopJobInput {
  jobId: string;
  title: string;
  matchRate: number;
}

/** DB（diagnosis_histories）から取得したスネークケースの行型 */
interface HistoryDbRow {
  id: string;
  selected_skills: SelectedSkillInput[];
  top_jobs: TopJobInput[];
  ai_advice: string | null;
  ai_target_job: string | null;
  ai_target_company_type: string | null;
  created_at: Date;
}

/** フロントエンドへ返すキャメルケースの診断履歴型 */
interface HistoryResponse {
  id: string;
  selectedSkills: SelectedSkillInput[];
  topJobs: TopJobInput[];
  aiAdvice: string | null;
  aiTargetJob: string | null;
  aiTargetCompanyType: string | null;
  createdAt: string;
}

/** 入力検証成功結果 */
interface HistoryValidationSuccess {
  ok: true;
  selectedSkills: SelectedSkillInput[];
  topJobs: TopJobInput[];
  aiAdvice: string | null;
  aiTargetJob: string | null;
  aiTargetCompanyType: string | null;
}

/** 入力検証失敗結果 */
interface HistoryValidationFailure {
  ok: false;
  message: string;
}

/**
 * 文字列が UUID 形式かどうかを判定する。
 *
 * @param {string} value - 検査対象のID文字列
 * @returns {boolean} 有効な UUID 形式なら true
 * @throws {never} 例外は送出しない
 */
function isValidUuid(value: string): boolean {
  return UUID_REGEX.test(value);
}

/**
 * PostgreSQL のスネークケース行を API 用のキャメルケースオブジェクトへ変換する。
 *
 * @param {HistoryDbRow} row - diagnosis_histories から取得した1行データ
 * @returns {HistoryResponse} フロントエンドへ返却する診断履歴オブジェクト
 * @throws {never} 例外は送出しない
 */
function mapHistoryRow(row: HistoryDbRow): HistoryResponse {
  return {
    id: row.id,
    selectedSkills: row.selected_skills,
    topJobs: row.top_jobs,
    aiAdvice: row.ai_advice,
    aiTargetJob: row.ai_target_job,
    aiTargetCompanyType: row.ai_target_company_type,
    createdAt: row.created_at.toISOString(),
  };
}

/**
 * selectedSkills 配列の各要素が正しい構造か検証する。
 *
 * @param {unknown} raw - リクエストボディの selectedSkills 値
 * @returns {SelectedSkillInput[] | null} 検証通過時は配列、不正時は null
 * @throws {never} 例外は送出しない
 */
function parseSelectedSkills(raw: unknown): SelectedSkillInput[] | null {
  if (!Array.isArray(raw) || raw.length === 0 || raw.length > 100) {
    return null;
  }

  const parsed: SelectedSkillInput[] = [];
  for (const item of raw) {
    if (typeof item !== 'object' || item === null) {
      return null;
    }
    const candidate = item as Record<string, unknown>;
    const skillId = candidate.skillId;
    const level = candidate.level;
    if (
      typeof skillId !== 'string' ||
      skillId.trim().length === 0 ||
      skillId.length > 64 ||
      (level !== 1 && level !== 2 && level !== 3)
    ) {
      return null;
    }
    parsed.push({ skillId: skillId.trim(), level });
  }
  return parsed;
}

/**
 * topJobs 配列の各要素が正しい構造か検証する。
 *
 * @param {unknown} raw - リクエストボディの topJobs 値
 * @returns {TopJobInput[] | null} 検証通過時は配列、不正時は null
 * @throws {never} 例外は送出しない
 */
function parseTopJobs(raw: unknown): TopJobInput[] | null {
  if (!Array.isArray(raw) || raw.length === 0 || raw.length > 10) {
    return null;
  }

  const parsed: TopJobInput[] = [];
  for (const item of raw) {
    if (typeof item !== 'object' || item === null) {
      return null;
    }
    const candidate = item as Record<string, unknown>;
    const jobId = candidate.jobId;
    const title = candidate.title;
    const matchRate = candidate.matchRate;
    if (
      typeof jobId !== 'string' ||
      jobId.trim().length === 0 ||
      jobId.length > 64 ||
      typeof title !== 'string' ||
      title.trim().length === 0 ||
      title.length > 100 ||
      typeof matchRate !== 'number' ||
      !Number.isInteger(matchRate) ||
      matchRate < 0 ||
      matchRate > 100
    ) {
      return null;
    }
    parsed.push({ jobId: jobId.trim(), title: title.trim(), matchRate });
  }
  return parsed;
}

/**
 * 任意文字列フィールドを長さ制限付きで検証する。
 *
 * @param {unknown} raw - 検証対象の値（undefined / null / string を許容）
 * @param {number} maxLength - 最大文字数
 * @returns {{ ok: true; value: string | null } | { ok: false }} 検証結果
 * @throws {never} 例外は送出しない
 */
function parseOptionalString(
  raw: unknown,
  maxLength: number
): { ok: true; value: string | null } | { ok: false } {
  if (raw === undefined || raw === null) {
    return { ok: true, value: null };
  }
  if (typeof raw !== 'string') {
    return { ok: false };
  }
  const trimmed = raw.trim();
  if (trimmed.length === 0) {
    return { ok: true, value: null };
  }
  if (trimmed.length > maxLength) {
    return { ok: false };
  }
  return { ok: true, value: trimmed };
}

/**
 * 診断履歴の新規保存リクエストボディを検証する。
 *
 * @param {unknown} body - Express の req.body
 * @returns {HistoryValidationSuccess | HistoryValidationFailure} 検証結果
 * @throws {never} 例外は送出しない
 */
function validateCreateHistoryInput(
  body: unknown
): HistoryValidationSuccess | HistoryValidationFailure {
  if (typeof body !== 'object' || body === null) {
    return { ok: false, message: 'リクエストデータが不正です。' };
  }
  const record = body as Record<string, unknown>;

  const selectedSkills = parseSelectedSkills(record.selectedSkills);
  if (!selectedSkills) {
    return {
      ok: false,
      message: '選択スキル（selectedSkills）は1件以上の正しい形式で指定してください。',
    };
  }

  const topJobs = parseTopJobs(record.topJobs);
  if (!topJobs) {
    return {
      ok: false,
      message: '上位職業データ（topJobs）の形式が正しくありません。',
    };
  }

  const aiAdvice = parseOptionalString(record.aiAdvice, 10000);
  if (!aiAdvice.ok) {
    return { ok: false, message: 'AIアドバイスの形式または長さが不正です。' };
  }

  const aiTargetJob = parseOptionalString(record.aiTargetJob, 100);
  if (!aiTargetJob.ok) {
    return { ok: false, message: 'AI対象職業名の形式または長さが不正です。' };
  }

  const aiTargetCompanyType = parseOptionalString(record.aiTargetCompanyType, 100);
  if (!aiTargetCompanyType.ok) {
    return { ok: false, message: 'AI対象企業タイプ名の形式または長さが不正です。' };
  }

  return {
    ok: true,
    selectedSkills,
    topJobs,
    aiAdvice: aiAdvice.value,
    aiTargetJob: aiTargetJob.value,
    aiTargetCompanyType: aiTargetCompanyType.value,
  };
}

/**
 * ログイン本人の診断履歴一覧を新しい順で返すハンドラ（GET /api/histories）。
 *
 * @param {AuthenticatedRequest} req - requireAuth 通過後のリクエスト
 * @param {Response} res - 200 { histories } または 500 エラーを返すレスポンス
 * @returns {Promise<void>} レスポンス送信完了を示す Promise
 * @throws {never} 例外は内部で捕捉し、共通エラー JSON で返却する
 */
async function handleListHistories(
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
    const result = await pool.query<HistoryDbRow>(
      `SELECT id, selected_skills, top_jobs, ai_advice, ai_target_job, ai_target_company_type, created_at
       FROM diagnosis_histories
       WHERE user_id = $1
       ORDER BY created_at DESC
       LIMIT 50`,
      [userId]
    );
    res.status(200).json({ histories: result.rows.map(mapHistoryRow) });
  } catch (error) {
    console.error('List histories error:', error);
    res.status(500).json({
      error: {
        code: 'INTERNAL_SERVER_ERROR',
        message: '診断履歴の取得中にエラーが発生しました。',
      },
    });
  }
}

/**
 * 新しい診断履歴を DB に保存するハンドラ（POST /api/histories）。
 *
 * @param {AuthenticatedRequest} req - 保存データを body に含むリクエスト
 * @param {Response} res - 201 { history } または 400 / 500 エラーを返すレスポンス
 * @returns {Promise<void>} レスポンス送信完了を示す Promise
 * @throws {never} 例外は内部で捕捉し、共通エラー JSON で返却する
 */
async function handleCreateHistory(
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

  const validation = validateCreateHistoryInput(req.body);
  if (!validation.ok) {
    res.status(400).json({
      error: { code: 'INVALID_INPUT', message: validation.message },
    });
    return;
  }

  try {
    // JSONB 列へ安全に書き込むため JSON.stringify した値をプレースホルダで渡す
    const result = await pool.query<HistoryDbRow>(
      `INSERT INTO diagnosis_histories
         (user_id, selected_skills, top_jobs, ai_advice, ai_target_job, ai_target_company_type)
       VALUES ($1, $2::jsonb, $3::jsonb, $4, $5, $6)
       RETURNING id, selected_skills, top_jobs, ai_advice, ai_target_job, ai_target_company_type, created_at`,
      [
        userId,
        JSON.stringify(validation.selectedSkills),
        JSON.stringify(validation.topJobs),
        validation.aiAdvice,
        validation.aiTargetJob,
        validation.aiTargetCompanyType,
      ]
    );
    res.status(201).json({ history: mapHistoryRow(result.rows[0]) });
  } catch (error) {
    console.error('Create history error:', error);
    res.status(500).json({
      error: {
        code: 'INTERNAL_SERVER_ERROR',
        message: '診断履歴の保存中にエラーが発生しました。',
      },
    });
  }
}

/**
 * 指定IDの診断履歴詳細を返すハンドラ（GET /api/histories/:id）。
 * IDOR 対策として必ず `WHERE id = $1 AND user_id = $2` で本人データのみに限定する。
 *
 * @param {AuthenticatedRequest} req - params.id を含むリクエスト
 * @param {Response} res - 200 { history } または 400 / 404 / 500 エラーを返すレスポンス
 * @returns {Promise<void>} レスポンス送信完了を示す Promise
 * @throws {never} 例外は内部で捕捉し、共通エラー JSON で返却する
 */
async function handleGetHistoryById(
  req: AuthenticatedRequest,
  res: Response
): Promise<void> {
  const userId = req.user?.id;
  const historyId = String(req.params.id ?? '');
  if (!userId) {
    res.status(401).json({
      error: { code: 'UNAUTHORIZED', message: 'ログインが必要です。' },
    });
    return;
  }
  if (!isValidUuid(historyId)) {
    res.status(400).json({
      error: { code: 'INVALID_HISTORY_ID', message: '履歴IDの形式が正しくありません。' },
    });
    return;
  }

  try {
    const result = await pool.query<HistoryDbRow>(
      `SELECT id, selected_skills, top_jobs, ai_advice, ai_target_job, ai_target_company_type, created_at
       FROM diagnosis_histories
       WHERE id = $1 AND user_id = $2`,
      [historyId, userId]
    );
    const row = result.rows[0];
    if (!row) {
      res.status(404).json({
        error: { code: 'HISTORY_NOT_FOUND', message: '指定された診断履歴が見つかりません。' },
      });
      return;
    }
    res.status(200).json({ history: mapHistoryRow(row) });
  } catch (error) {
    console.error('Get history detail error:', error);
    res.status(500).json({
      error: {
        code: 'INTERNAL_SERVER_ERROR',
        message: '診断履歴の取得中にエラーが発生しました。',
      },
    });
  }
}

/**
 * 指定IDの診断履歴を削除するハンドラ（DELETE /api/histories/:id）。
 * IDOR 対策として必ず `WHERE id = $1 AND user_id = $2` で本人データのみ削除できる。
 *
 * @param {AuthenticatedRequest} req - params.id を含むリクエスト
 * @param {Response} res - 200 { deletedId } または 400 / 404 / 500 エラーを返すレスポンス
 * @returns {Promise<void>} レスポンス送信完了を示す Promise
 * @throws {never} 例外は内部で捕捉し、共通エラー JSON で返却する
 */
async function handleDeleteHistory(
  req: AuthenticatedRequest,
  res: Response
): Promise<void> {
  const userId = req.user?.id;
  const historyId = String(req.params.id ?? '');
  if (!userId) {
    res.status(401).json({
      error: { code: 'UNAUTHORIZED', message: 'ログインが必要です。' },
    });
    return;
  }
  if (!isValidUuid(historyId)) {
    res.status(400).json({
      error: { code: 'INVALID_HISTORY_ID', message: '履歴IDの形式が正しくありません。' },
    });
    return;
  }

  try {
    const result = await pool.query<{ id: string }>(
      `DELETE FROM diagnosis_histories
       WHERE id = $1 AND user_id = $2
       RETURNING id`,
      [historyId, userId]
    );
    const deleted = result.rows[0];
    if (!deleted) {
      res.status(404).json({
        error: { code: 'HISTORY_NOT_FOUND', message: '指定された診断履歴が見つかりません。' },
      });
      return;
    }
    res.status(200).json({ deletedId: deleted.id });
  } catch (error) {
    console.error('Delete history error:', error);
    res.status(500).json({
      error: {
        code: 'INTERNAL_SERVER_ERROR',
        message: '診断履歴の削除中にエラーが発生しました。',
      },
    });
  }
}

/** `/api/histories/*` にマウントする診断履歴用 Express ルーター */
export const historiesRouter = Router();

// すべての履歴 API でログイン必須とする
historiesRouter.use(requireAuth);

historiesRouter.get('/', handleListHistories);
historiesRouter.post('/', handleCreateHistory);
historiesRouter.get('/:id', handleGetHistoryById);
historiesRouter.delete('/:id', handleDeleteHistory);
