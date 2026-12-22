import { Router, type Request, type Response } from 'express';
import bcrypt from 'bcryptjs';
import { pool } from '../db.js';
import {
  AUTH_COOKIE_NAME,
  buildAuthCookieOptions,
  requireAuth,
  signAuthToken,
} from '../middleware/requireAuth.js';
import type { AuthUser, AuthenticatedRequest } from '../types/auth.js';

/** パスワードハッシュ化の計算回数（ソルトラウンド） */
const BCRYPT_SALT_ROUNDS = 10;

/** 簡易的なメールアドレス形式チェック用正規表現 */
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/** バリデーション成功時の結果型 */
interface ValidationSuccess {
  ok: true;
  email: string;
  password: string;
}

/** バリデーション失敗時の結果型 */
interface ValidationFailure {
  ok: false;
  message: string;
}

/**
 * 認証 API で受け取ったメールアドレスとパスワードを検証・正規化する。
 *
 * @param {unknown} rawEmail - リクエストボディの email 値
 * @param {unknown} rawPassword - リクエストボディの password 値
 * @returns {ValidationSuccess | ValidationFailure} 検証成功時は小文字化済みメールとパスワード、失敗時は日本語エラーメッセージ
 * @throws {never} 例外は送出しない
 */
function validateAuthInput(
  rawEmail: unknown,
  rawPassword: unknown
): ValidationSuccess | ValidationFailure {
  if (typeof rawEmail !== 'string' || typeof rawPassword !== 'string') {
    return { ok: false, message: 'メールアドレスとパスワードを入力してください。' };
  }

  const email = rawEmail.trim().toLowerCase();
  if (!EMAIL_REGEX.test(email) || email.length > 255) {
    return { ok: false, message: '正しい形式のメールアドレスを入力してください。' };
  }

  if (rawPassword.length < 8) {
    return { ok: false, message: 'パスワードは8文字以上で入力してください。' };
  }
  if (rawPassword.length > 128) {
    return { ok: false, message: 'パスワードは128文字以内で入力してください。' };
  }

  return { ok: true, email, password: rawPassword };
}

/**
 * PostgreSQL の一意制約違反（重複メール / コード 23505）かどうかを判定する。
 *
 * @param {unknown} error - catch で受け取ったエラーオブジェクト
 * @returns {boolean} PostgreSQL エラーコードが '23505' であれば true
 * @throws {never} 例外は送出しない
 */
function isUniqueViolationError(error: unknown): boolean {
  if (typeof error !== 'object' || error === null) {
    return false;
  }
  return (error as { code?: unknown }).code === '23505';
}

/**
 * 新規ユーザー登録を行うハンドラ（POST /api/auth/register）。
 * パスワードを bcryptjs でハッシュ化して保存し、JWT Cookie を発行する。
 *
 * @param {Request} req - email / password を含むリクエスト
 * @param {Response} res - 201 { user } または 400 / 409 / 500 エラーを返すレスポンス
 * @returns {Promise<void>} レスポンス送信完了を示す Promise
 * @throws {never} 例外は内部で捕捉して共通エラー JSON で返却する
 */
async function handleRegister(req: Request, res: Response): Promise<void> {
  const validation = validateAuthInput(req.body?.email, req.body?.password);
  if (!validation.ok) {
    res.status(400).json({
      error: { code: 'INVALID_INPUT', message: validation.message },
    });
    return;
  }

  try {
    const passwordHash = await bcrypt.hash(validation.password, BCRYPT_SALT_ROUNDS);
    // SQL インジェクション防止のためプレースホルダ（$1, $2）を使用する
    const result = await pool.query<AuthUser>(
      `INSERT INTO users (email, password_hash)
       VALUES ($1, $2)
       RETURNING id, email`,
      [validation.email, passwordHash]
    );

    const user = result.rows[0];
    const token = signAuthToken(user);
    res.cookie(AUTH_COOKIE_NAME, token, buildAuthCookieOptions());
    res.status(201).json({ user });
  } catch (error) {
    if (isUniqueViolationError(error)) {
      res.status(409).json({
        error: {
          code: 'EMAIL_ALREADY_EXISTS',
          message: 'このメールアドレスはすでに登録されています。',
        },
      });
      return;
    }
    console.error('Register error:', error);
    res.status(500).json({
      error: {
        code: 'INTERNAL_SERVER_ERROR',
        message: 'アカウント登録中にエラーが発生しました。時間をおいて再試行してください。',
      },
    });
  }
}

/**
 * 既存ユーザーのログイン検証を行うハンドラ（POST /api/auth/login）。
 * 失敗時はメールとパスワードのどちらが誤りかを明かさない（ユーザー列挙対策）。
 *
 * @param {Request} req - email / password を含むリクエスト
 * @param {Response} res - 200 { user } または 400 / 401 / 500 エラーを返すレスポンス
 * @returns {Promise<void>} レスポンス送信完了を示す Promise
 * @throws {never} 例外は内部で捕捉して共通エラー JSON で返却する
 */
async function handleLogin(req: Request, res: Response): Promise<void> {
  const validation = validateAuthInput(req.body?.email, req.body?.password);
  if (!validation.ok) {
    res.status(400).json({
      error: { code: 'INVALID_INPUT', message: validation.message },
    });
    return;
  }

  try {
    const result = await pool.query<AuthUser & { password_hash: string }>(
      `SELECT id, email, password_hash
       FROM users
       WHERE email = $1`,
      [validation.email]
    );

    const row = result.rows[0];
    if (!row) {
      res.status(401).json({
        error: {
          code: 'INVALID_CREDENTIALS',
          message: 'メールアドレスまたはパスワードが正しくありません。',
        },
      });
      return;
    }

    const isPasswordMatch = await bcrypt.compare(
      validation.password,
      row.password_hash
    );
    if (!isPasswordMatch) {
      res.status(401).json({
        error: {
          code: 'INVALID_CREDENTIALS',
          message: 'メールアドレスまたはパスワードが正しくありません。',
        },
      });
      return;
    }

    // レスポンスに password_hash を絶対に含めないよう id と email だけ取り出す
    const user: AuthUser = { id: row.id, email: row.email };
    const token = signAuthToken(user);
    res.cookie(AUTH_COOKIE_NAME, token, buildAuthCookieOptions());
    res.status(200).json({ user });
  } catch (error) {
    console.error('Login error:', error);
    res.status(500).json({
      error: {
        code: 'INTERNAL_SERVER_ERROR',
        message: 'ログイン処理中にエラーが発生しました。時間をおいて再試行してください。',
      },
    });
  }
}

/**
 * ログアウトを行うハンドラ（POST /api/auth/logout）。
 * ブラウザに保存された認証用 JWT Cookie を削除する。
 *
 * @param {Request} _req - Express リクエストオブジェクト（未使用）
 * @param {Response} res - 200 { message } を返すレスポンス
 * @returns {void} 戻り値なし
 * @throws {never} 例外は送出しない
 */
function handleLogout(_req: Request, res: Response): void {
  const { maxAge: _maxAge, ...clearOptions } = buildAuthCookieOptions();
  res.clearCookie(AUTH_COOKIE_NAME, clearOptions);
  res.status(200).json({ message: 'ログアウトしました。' });
}

/**
 * 現在ログイン中のユーザー情報を返すハンドラ（GET /api/auth/me）。
 * 事前に requireAuth ミドルウェアを通過していることが前提。
 *
 * @param {AuthenticatedRequest} req - requireAuth が req.user を設定済みのリクエスト
 * @param {Response} res - 200 { user } を返すレスポンス
 * @returns {void} 戻り値なし
 * @throws {never} 例外は送出しない
 */
function handleGetMe(req: AuthenticatedRequest, res: Response): void {
  res.status(200).json({ user: req.user });
}

/** `/api/auth/*` にマウントする認証用 Express ルーター */
export const authRouter = Router();

authRouter.post('/register', handleRegister);
authRouter.post('/login', handleLogin);
authRouter.post('/logout', handleLogout);
authRouter.get('/me', requireAuth, handleGetMe);
