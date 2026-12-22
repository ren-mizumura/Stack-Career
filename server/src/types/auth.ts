import type { Request } from 'express';

/**
 * API レスポンスや req.user で安全に扱える公開用ユーザー情報（password_hash を含まない）
 */
export interface AuthUser {
  /** users.id（UUID） */
  id: string;
  /** 正規化済み（小文字）メールアドレス */
  email: string;
}

/**
 * JWT（ログイン証明トークン）のペイロード構造
 */
export interface AuthJwtPayload {
  /** トークン主体（ユーザーID / users.id） */
  sub: string;
  /** ユーザーのメールアドレス */
  email: string;
}

/**
 * requireAuth ミドルウェア通過後に `req.user` を参照できる拡張 Express Request 型
 */
export interface AuthenticatedRequest extends Request {
  /** 検証済みのログインユーザー情報 */
  user?: AuthUser;
}
