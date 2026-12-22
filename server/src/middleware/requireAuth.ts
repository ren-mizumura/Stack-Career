import type { CookieOptions, NextFunction, Response } from 'express';
import jwt from 'jsonwebtoken';
import { getJwtSecret, isProduction } from '../env.js';
import type { AuthJwtPayload, AuthUser, AuthenticatedRequest } from '../types/auth.js';

/** 認証用 JWT を格納する Cookie 名 */
export const AUTH_COOKIE_NAME = 'stack_career_token';

/** トークン・Cookie の有効期間（7日間・ミリ秒） */
const TOKEN_MAX_AGE_MS = 7 * 24 * 60 * 60 * 1000;

/**
 * 認証用 HttpOnly Cookie を発行・削除する際の共通オプションを生成する。
 * ローカル開発（HTTP）で保存に失敗しないよう、secure は本番時のみ true にする。
 *
 * @returns {CookieOptions} Express の res.cookie / res.clearCookie に渡す設定オブジェクト
 * @throws {never} 例外は送出しない
 */
export function buildAuthCookieOptions(): CookieOptions {
  return {
    httpOnly: true,
    sameSite: 'lax',
    secure: isProduction(),
    maxAge: TOKEN_MAX_AGE_MS,
    path: '/',
  };
}

/**
 * 認証済みユーザー情報から署名付き JWT 文字列を生成する。
 *
 * @param {AuthUser} user - トークンへ埋め込む公開ユーザー情報（id, email）
 * @returns {string} 有効期限 7日間の JWT 文字列
 * @throws {Error} 環境変数 JWT_SECRET が未設定の場合に送出する
 */
export function signAuthToken(user: AuthUser): string {
  const payload: AuthJwtPayload = {
    sub: user.id,
    email: user.email,
  };
  return jwt.sign(payload, getJwtSecret(), { expiresIn: '7d' });
}

/**
 * JWT 文字列の署名と有効期限を検証し、安全な AuthUser オブジェクトへ復元する。
 *
 * @param {string} token - Cookie から取り出した JWT 文字列
 * @returns {AuthUser} 検証済みユーザーの id と email
 * @throws {Error} JWT_SECRET 未設定、署名改ざん、期限切れ、またはペイロード形式不正時に送出する
 */
export function verifyAuthToken(token: string): AuthUser {
  const decoded = jwt.verify(token, getJwtSecret());
  if (
    typeof decoded !== 'object' ||
    decoded === null ||
    typeof decoded.sub !== 'string' ||
    typeof decoded.email !== 'string'
  ) {
    throw new Error('JWT ペイロードの形式が不正です');
  }
  return {
    id: decoded.sub,
    email: decoded.email,
  };
}

/**
 * 保護された API エンドポイントの前段でログイン状態を確認する Express ミドルウェア。
 * 有効な JWT Cookie があれば `req.user` を設定して次処理へ進め、無ければ 401 を返す。
 *
 * @param {AuthenticatedRequest} req - Express リクエストオブジェクト
 * @param {Response} res - Express レスポンスオブジェクト
 * @param {NextFunction} next - 次の処理へ進めるコールバック関数
 * @returns {void} 戻り値なし（失敗時は 401 JSON レスポンスを送信して終了）
 * @throws {never} 例外は内部で捕捉し、401 または 500 レスポンスへ変換する
 */
export function requireAuth(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): void {
  const token: unknown = req.cookies?.[AUTH_COOKIE_NAME];
  if (typeof token !== 'string' || token.length === 0) {
    res.status(401).json({
      error: {
        code: 'UNAUTHORIZED',
        message: 'ログインが必要です。',
      },
    });
    return;
  }

  try {
    req.user = verifyAuthToken(token);
    next();
  } catch (err) {
    console.warn('JWT verification failed:', err instanceof Error ? err.message : err);
    res.status(401).json({
      error: {
        code: 'UNAUTHORIZED',
        message: 'ログインの有効期限が切れているか、認証情報が無効です。再度ログインしてください。',
      },
    });
  }
}
