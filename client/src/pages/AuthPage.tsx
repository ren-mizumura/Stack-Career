import { useState, type FormEvent } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import {
  AlertCircle,
  ArrowLeft,
  Loader2,
  LogIn,
  ShieldCheck,
  UserPlus,
} from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { ApiError } from '../lib/api';

/** 認証画面のモード切替型 */
type AuthMode = 'login' | 'register';

/** 遷移元パスを受け取る state 型 */
interface AuthLocationState {
  /** ログイン完了後に戻りたいパス（例: '/result'） */
  from?: string;
}

/** 簡易メールアドレス形式チェック */
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/**
 * 新規登録・ログインページ（URL: `/auth`）。
 * タブでモードを切り替え、メールアドレス＋パスワードで認証を行う。
 *
 * @returns {JSX.Element} 認証画面の JSX 要素
 * @throws {never} 例外は送出しない（通信・入力エラーは画面内に日本語で表示する）
 */
export function AuthPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const { user, login, register } = useAuth();

  const [mode, setMode] = useState<AuthMode>('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const locationState = location.state as AuthLocationState | null;
  const redirectPath = locationState?.from ?? '/';

  /**
   * ログイン／新規登録タブを切り替えて入力エラー表示をリセットする。
   *
   * @param {AuthMode} nextMode - 切替先のモード（'login' または 'register'）
   * @returns {void} 戻り値なし
   * @throws {never} 例外は送出しない
   */
  const handleSwitchMode = (nextMode: AuthMode): void => {
    setMode(nextMode);
    setErrorMessage(null);
    setConfirmPassword('');
  };

  /**
   * フォーム送信時のクライアント側検証を行い、認証 API を実行する。
   *
   * @param {FormEvent<HTMLFormElement>} event - フォーム送信イベント
   * @returns {Promise<void>} 処理完了を示す Promise
   * @throws {never} 例外は内部で捕捉し、画面内エラーメッセージへ変換する
   */
  const handleSubmit = async (
    event: FormEvent<HTMLFormElement>
  ): Promise<void> => {
    event.preventDefault();
    setErrorMessage(null);

    const normalizedEmail = email.trim().toLowerCase();
    if (!EMAIL_REGEX.test(normalizedEmail)) {
      setErrorMessage('正しい形式のメールアドレスを入力してください。');
      return;
    }
    if (password.length < 8) {
      setErrorMessage('パスワードは8文字以上で入力してください。');
      return;
    }
    if (mode === 'register' && password !== confirmPassword) {
      setErrorMessage('確認用パスワードが一致していません。');
      return;
    }

    setIsSubmitting(true);
    try {
      if (mode === 'login') {
        await login(normalizedEmail, password);
      } else {
        await register(normalizedEmail, password);
      }
      navigate(redirectPath, { replace: true });
    } catch (err) {
      if (err instanceof ApiError) {
        setErrorMessage(err.message);
      } else {
        setErrorMessage('認証処理中に予期しないエラーが発生しました。');
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  // すでにログイン済みの場合のシンプルな案内カード
  if (user) {
    return (
      <main className="max-w-md mx-auto px-4 sm:px-6 py-16">
        <div className="rounded-3xl bg-white border border-slate-200 p-8 text-center shadow-sm space-y-4">
          <div className="inline-flex p-3 rounded-2xl bg-emerald-50 text-emerald-600">
            <ShieldCheck className="w-7 h-7" />
          </div>
          <h1 className="text-xl font-bold text-slate-900">すでにログイン中です</h1>
          <p className="text-sm text-slate-600 break-all">{user.email}</p>
          <Link
            to="/"
            className="inline-flex items-center justify-center gap-1.5 w-full rounded-xl bg-sky-600 hover:bg-sky-700 text-white text-sm font-semibold py-2.5 transition"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>トップ画面へ戻る</span>
          </Link>
        </div>
      </main>
    );
  }

  return (
    <main className="max-w-md mx-auto px-4 sm:px-6 py-12">
      <div className="rounded-3xl bg-white border border-slate-200 p-6 sm:p-8 shadow-sm">
        <h1 className="text-2xl font-extrabold text-slate-900 text-center mb-1">
          {mode === 'login' ? 'おかえりなさい！' : 'アカウントを作成'}
        </h1>
        <p className="text-xs sm:text-sm text-slate-500 text-center mb-6">
          {mode === 'login'
            ? 'ログインすると履歴保存やAIアドバイスが使えるようになります（Phase 5〜6 で接続予定）。'
            : 'メールアドレスとパスワードだけで簡単に登録できます。'}
        </p>

        {/* タブ切替 */}
        <div className="grid grid-cols-2 p-1 rounded-2xl bg-slate-100 mb-6" role="tablist">
          <button
            type="button"
            role="tab"
            aria-selected={mode === 'login'}
            onClick={() => handleSwitchMode('login')}
            className={`inline-flex items-center justify-center gap-1.5 py-2 rounded-xl text-sm font-bold transition cursor-pointer ${
              mode === 'login'
                ? 'bg-white text-slate-900 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <LogIn className="w-4 h-4 text-sky-600" />
            <span>ログイン</span>
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={mode === 'register'}
            onClick={() => handleSwitchMode('register')}
            className={`inline-flex items-center justify-center gap-1.5 py-2 rounded-xl text-sm font-bold transition cursor-pointer ${
              mode === 'register'
                ? 'bg-white text-slate-900 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <UserPlus className="w-4 h-4 text-teal-600" />
            <span>新規登録</span>
          </button>
        </div>

        {/* 入力フォーム */}
        <form onSubmit={handleSubmit} className="space-y-4" noValidate>
          <div>
            <label
              htmlFor="auth-email"
              className="block text-sm font-semibold text-slate-700 mb-1"
            >
              メールアドレス
            </label>
            <input
              id="auth-email"
              type="email"
              autoComplete="email"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              placeholder="student@example.com"
              className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-sky-300 focus:border-sky-500"
              required
            />
          </div>

          <div>
            <label
              htmlFor="auth-password"
              className="block text-sm font-semibold text-slate-700 mb-1"
            >
              パスワード（8文字以上）
            </label>
            <input
              id="auth-password"
              type="password"
              autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              placeholder="8文字以上で入力"
              className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-sky-300 focus:border-sky-500"
              required
            />
          </div>

          {mode === 'register' && (
            <div>
              <label
                htmlFor="auth-confirm-password"
                className="block text-sm font-semibold text-slate-700 mb-1"
              >
                パスワード（確認用）
              </label>
              <input
                id="auth-confirm-password"
                type="password"
                autoComplete="new-password"
                value={confirmPassword}
                onChange={(event) => setConfirmPassword(event.target.value)}
                placeholder="同じパスワードを再入力"
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-sky-300 focus:border-sky-500"
                required
              />
            </div>
          )}

          {errorMessage && (
            <div
              className="flex items-start gap-2 rounded-xl bg-rose-50 border border-rose-200 px-3.5 py-2.5 text-xs sm:text-sm text-rose-700"
              role="alert"
            >
              <AlertCircle className="w-4 h-4 mt-0.5 shrink-0" />
              <span>{errorMessage}</span>
            </div>
          )}

          <button
            type="submit"
            disabled={isSubmitting}
            className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-sky-600 hover:bg-sky-700 disabled:opacity-60 disabled:cursor-not-allowed text-white text-sm font-bold py-3 transition cursor-pointer"
          >
            {isSubmitting ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>送信中...</span>
              </>
            ) : mode === 'login' ? (
              <>
                <LogIn className="w-4 h-4" />
                <span>ログインする</span>
              </>
            ) : (
              <>
                <UserPlus className="w-4 h-4" />
                <span>アカウントを作成する</span>
              </>
            )}
          </button>
        </form>

        <div className="mt-6 pt-4 border-t border-slate-100 text-center">
          <Link
            to="/"
            className="inline-flex items-center gap-1 text-xs font-medium text-slate-500 hover:text-slate-800 transition"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>ログインせずに診断を続ける</span>
          </Link>
        </div>
      </div>
    </main>
  );
}
