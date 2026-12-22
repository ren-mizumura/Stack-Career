import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import {
  ApiError,
  fetchCurrentUser,
  loginUser,
  logoutUser,
  registerUser,
} from '../lib/api';
import type { AuthUser } from '../types';

/** AuthContext が子コンポーネントへ提供する値と操作関数 */
interface AuthContextValue {
  /** ログイン中のユーザー情報（未ログイン時は null） */
  user: AuthUser | null;
  /** アプリ起動直後のログイン状態確認中フラグ */
  isLoading: boolean;
  /** 新規登録してログイン状態を反映する関数 */
  register: (email: string, password: string) => Promise<AuthUser>;
  /** ログインしてログイン状態を反映する関数 */
  login: (email: string, password: string) => Promise<AuthUser>;
  /** ログアウトしてログイン状態を解除する関数 */
  logout: () => Promise<void>;
  /** サーバーから現在のユーザー情報を再取得する関数 */
  refreshUser: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

/** AuthProvider の Props 型 */
interface AuthProviderProps {
  /** Context を利用する配下コンポーネント */
  children: ReactNode;
}

/**
 * アプリ全体のログイン状態を管理・配布する Provider コンポーネント。
 * 起動時に `/api/auth/me` を確認し、401（未ログイン）時は安全にゲスト状態（null）にする。
 *
 * @param {AuthProviderProps} props - 子要素を含む Props
 * @returns {ReactNode} Context.Provider でラップされた要素
 * @throws {never} 例外は送出しない（初期確認失敗時は警告ログのみで user = null とする）
 */
export function AuthProvider({ children }: AuthProviderProps) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  /**
   * サーバー（/api/auth/me）から現在のログインユーザー情報を取得して state を更新する。
   * 401（未ログイン）は正常なゲスト状態として扱い、エラー画面にしない。
   *
   * @returns {Promise<void>} 状態更新完了を示す Promise
   * @throws {never} 例外は内部で捕捉し、ゲスト状態を壊さない
   */
  const refreshUser = useCallback(async (): Promise<void> => {
    try {
      const currentUser = await fetchCurrentUser();
      setUser(currentUser);
    } catch (err) {
      if (err instanceof ApiError && err.status === 401) {
        setUser(null);
      } else {
        console.warn('ログイン状態の確認に失敗しました:', err);
        setUser(null);
      }
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    void refreshUser();
  }, [refreshUser]);

  /**
   * 新規ユーザー登録を実行し、成功時に user 状態を更新する。
   *
   * @param {string} email - 登録メールアドレス
   * @param {string} password - 8文字以上のパスワード
   * @returns {Promise<AuthUser>} 登録されたユーザー情報
   * @throws {ApiError} バリデーション・重複・通信失敗時に api.ts から送出される
   */
  const register = useCallback(
    async (email: string, password: string): Promise<AuthUser> => {
      const createdUser = await registerUser(email, password);
      setUser(createdUser);
      return createdUser;
    },
    []
  );

  /**
   * ログインを実行し、成功時に user 状態を更新する。
   *
   * @param {string} email - ログインメールアドレス
   * @param {string} password - パスワード
   * @returns {Promise<AuthUser>} 認証されたユーザー情報
   * @throws {ApiError} 認証失敗・通信失敗時に api.ts から送出される
   */
  const login = useCallback(
    async (email: string, password: string): Promise<AuthUser> => {
      const authenticatedUser = await loginUser(email, password);
      setUser(authenticatedUser);
      return authenticatedUser;
    },
    []
  );

  /**
   * ログアウトを実行し、API 成功後にのみ user 状態を null へ戻す。
   * （Cookie 削除失敗時に画面だけログアウト済みになる不整合を防ぐため）
   *
   * @returns {Promise<void>} ログアウト完了を示す Promise
   * @throws {ApiError} 通信失敗・サーバーエラー時に送出する
   */
  const logout = useCallback(async (): Promise<void> => {
    await logoutUser();
    setUser(null);
  }, []);

  const value = useMemo<AuthContextValue>(
    () => ({ user, isLoading, register, login, logout, refreshUser }),
    [user, isLoading, register, login, logout, refreshUser]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

/**
 * AuthContext のログイン状態と操作関数を取得するカスタムフック。
 *
 * @returns {AuthContextValue} user・isLoading・login・register・logout・refreshUser
 * @throws {Error} AuthProvider の外側で呼び出された場合に送出する
 */
export function useAuth(): AuthContextValue {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth は AuthProvider の内側で使用してください');
  }
  return context;
}
