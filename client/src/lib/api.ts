import type {
  AiAdviceRequest,
  AiAdviceResponse,
  AiUsageStatus,
  AuthUser,
  CreateHistoryInput,
  DiagnosisHistory,
} from '../types';

/** サーバー共通エラーレスポンスの想定構造 */
interface ErrorResponseBody {
  error?: {
    code?: string;
    message?: string;
  };
}

/**
 * バックエンド API から返されたエラーを表すカスタム例外クラス。
 * ステータスコードとエラーコードを呼び出し元で判別しやすくする。
 */
export class ApiError extends Error {
  /** HTTP ステータスコード（通信失敗時は 0） */
  public readonly status: number;
  /** API が返したエラー識別子（例: 'UNAUTHORIZED', 'EMAIL_ALREADY_EXISTS'） */
  public readonly code: string;

  /**
   * ApiError インスタンスを生成する。
   *
   * @param {number} status - HTTP ステータスコード（ネットワークエラー時は 0）
   * @param {string} code - エラー識別子
   * @param {string} message - ユーザーに表示可能な日本語エラーメッセージ
   * @returns {ApiError} 生成された ApiError インスタンス
   * @throws {never} 例外は送出しない
   */
  constructor(status: number, code: string, message: string) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.code = code;
  }
}

/**
 * `/api/*` へ Cookie 付き（credentials: 'include'）で JSON リクエストを送る共通関数。
 *
 * @template T - 正常応答 JSON の期待型
 * @param {string} path - API パス（例: '/api/auth/me'）
 * @param {RequestInit} [options={}] - fetch に渡す追加オプション（method, body など）
 * @returns {Promise<T>} パース済みの JSON レスポンス
 * @throws {ApiError} ネットワークエラー、または HTTP ステータスが 2xx 以外の場合に送出する
 */
export async function apiRequest<T>(
  path: string,
  options: RequestInit = {}
): Promise<T> {
  const headers = new Headers(options.headers);
  if (options.body && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }

  let response: Response;
  try {
    response = await fetch(path, {
      ...options,
      headers,
      // HttpOnly Cookie（認証用 JWT）を自動送受信するために必須
      credentials: 'include',
    });
  } catch {
    throw new ApiError(
      0,
      'NETWORK_ERROR',
      'サーバーに接続できませんでした。server 側が起動しているか確認してください。'
    );
  }

  let payload: unknown = null;
  const contentType = response.headers.get('content-type') ?? '';
  if (contentType.includes('application/json')) {
    try {
      payload = await response.json();
    } catch {
      payload = null;
    }
  }

  if (!response.ok) {
    const errorBody = (payload ?? {}) as ErrorResponseBody;
    const code = errorBody.error?.code ?? 'API_ERROR';
    const message =
      errorBody.error?.message ?? `通信エラーが発生しました（HTTP ${response.status}）。`;
    throw new ApiError(response.status, code, message);
  }

  return payload as T;
}

/**
 * 新規ユーザー登録 API（POST /api/auth/register）を呼び出す。
 *
 * @param {string} email - 登録するメールアドレス
 * @param {string} password - 8文字以上のパスワード
 * @returns {Promise<AuthUser>} 作成されたユーザー情報（id, email）
 * @throws {ApiError} 入力不正（400）、メール重複（409）、通信エラー時に送出する
 */
export async function registerUser(
  email: string,
  password: string
): Promise<AuthUser> {
  const data = await apiRequest<{ user: AuthUser }>('/api/auth/register', {
    method: 'POST',
    body: JSON.stringify({ email, password }),
  });
  return data.user;
}

/**
 * ログイン API（POST /api/auth/login）を呼び出す。
 *
 * @param {string} email - ログイン用メールアドレス
 * @param {string} password - パスワード
 * @returns {Promise<AuthUser>} 認証されたユーザー情報（id, email）
 * @throws {ApiError} 入力不正（400）、認証失敗（401）、通信エラー時に送出する
 */
export async function loginUser(
  email: string,
  password: string
): Promise<AuthUser> {
  const data = await apiRequest<{ user: AuthUser }>('/api/auth/login', {
    method: 'POST',
    body: JSON.stringify({ email, password }),
  });
  return data.user;
}

/**
 * ログアウト API（POST /api/auth/logout）を呼び出し、認証 Cookie を削除する。
 *
 * @returns {Promise<void>} 完了を示す Promise
 * @throws {ApiError} 通信エラーまたはサーバーエラー時に送出する
 */
export async function logoutUser(): Promise<void> {
  await apiRequest<{ message: string }>('/api/auth/logout', {
    method: 'POST',
  });
}

/**
 * 現在ログイン中のユーザー情報取得 API（GET /api/auth/me）を呼び出す。
 *
 * @returns {Promise<AuthUser>} ログイン中のユーザー情報（id, email）
 * @throws {ApiError} 未ログイン・期限切れ（401）または通信エラー時に送出する
 */
export async function fetchCurrentUser(): Promise<AuthUser> {
  const data = await apiRequest<{ user: AuthUser }>('/api/auth/me', {
    method: 'GET',
  });
  return data.user;
}

/**
 * ログインユーザーの診断履歴一覧取得 API（GET /api/histories）を呼び出す。
 *
 * @returns {Promise<DiagnosisHistory[]>} 新しい順に並んだ診断履歴一覧
 * @throws {ApiError} 未ログイン（401）、サーバーエラー（500）、通信失敗時に送出する
 */
export async function fetchHistories(): Promise<DiagnosisHistory[]> {
  const data = await apiRequest<{ histories: DiagnosisHistory[] }>('/api/histories', {
    method: 'GET',
  });
  return data.histories;
}

/**
 * 指定IDの診断履歴詳細取得 API（GET /api/histories/:id）を呼び出す。
 *
 * @param {string} id - 取得対象の履歴ID（UUID）
 * @returns {Promise<DiagnosisHistory>} 診断履歴詳細データ
 * @throws {ApiError} 不正ID（400）、未ログイン（401）、未存在／他人データ（404）時に送出する
 */
export async function fetchHistoryById(id: string): Promise<DiagnosisHistory> {
  const data = await apiRequest<{ history: DiagnosisHistory }>(
    `/api/histories/${encodeURIComponent(id)}`,
    { method: 'GET' }
  );
  return data.history;
}

/**
 * 診断履歴の新規保存 API（POST /api/histories）を呼び出す。
 *
 * @param {CreateHistoryInput} input - 保存する選択スキル・上位職業・任意のAIアドバイス
 * @returns {Promise<DiagnosisHistory>} DB に保存された診断履歴レコード
 * @throws {ApiError} 入力不正（400）、未ログイン（401）、通信失敗時に送出する
 */
export async function createHistory(
  input: CreateHistoryInput
): Promise<DiagnosisHistory> {
  const data = await apiRequest<{ history: DiagnosisHistory }>('/api/histories', {
    method: 'POST',
    body: JSON.stringify(input),
  });
  return data.history;
}

/**
 * 指定IDの診断履歴削除 API（DELETE /api/histories/:id）を呼び出す。
 *
 * @param {string} id - 削除対象の履歴ID（UUID）
 * @returns {Promise<string>} 削除された履歴ID
 * @throws {ApiError} 不正ID（400）、未ログイン（401）、未存在／他人データ（404）時に送出する
 */
export async function deleteHistory(id: string): Promise<string> {
  const data = await apiRequest<{ deletedId: string }>(
    `/api/histories/${encodeURIComponent(id)}`,
    { method: 'DELETE' }
  );
  return data.deletedId;
}

/**
 * 本日（日本時間）の AI アドバイス利用状況取得 API（GET /api/ai/usage）を呼び出す。
 *
 * @returns {Promise<AiUsageStatus>} 利用済み回数・上限・残り回数
 * @throws {ApiError} 未ログイン（401）、サーバーエラー（500）、通信失敗時に送出する
 */
export async function fetchAiUsage(): Promise<AiUsageStatus> {
  const data = await apiRequest<{ usage: AiUsageStatus }>('/api/ai/usage', {
    method: 'GET',
  });
  return data.usage;
}

/**
 * 生成 AI 学習アドバイス生成 API（POST /api/ai/advice）を呼び出す。
 *
 * @param {AiAdviceRequest} input - 個人情報を含まないスキル・目標職業・企業タイプデータ
 * @returns {Promise<AiAdviceResponse>} 生成されたアドバイス本文と更新後の利用状況
 * @throws {ApiError} 入力不正（400）、未ログイン（401）、上限超過（429）、AI利用不可（503）時に送出する
 */
export async function requestAiAdvice(
  input: AiAdviceRequest
): Promise<AiAdviceResponse> {
  return apiRequest<AiAdviceResponse>('/api/ai/advice', {
    method: 'POST',
    body: JSON.stringify(input),
  });
}
