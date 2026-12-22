import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Compass, History, LogIn, LogOut, Sparkles, UserRound } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { ApiError } from '../lib/api';

/**
 * アプリ全体の共通ヘッダーコンポーネント。
 * ロゴ（トップ戻り）、主要ナビリンク、およびログイン状態に応じた認証導線を表示する。
 *
 * @returns {JSX.Element} ヘッダーの JSX 要素
 * @throws {never} 例外は送出しない（ログアウト失敗時は短いメッセージを表示して状態を保持する）
 */
export function Header() {
  const location = useLocation();
  const navigate = useNavigate();
  const { user, isLoading, logout } = useAuth();
  const [logoutError, setLogoutError] = useState<string | null>(null);
  const [isLoggingOut, setIsLoggingOut] = useState(false);

  /**
   * 現在のURLに応じてナビゲーションリンクのスタイルクラスを返す。
   *
   * @param {string} targetPath - 判定対象のルートパス（例: '/', '/result'）
   * @returns {string} Tailwind CSS のクラス文字列
   * @throws {never} 例外は送出しない
   */
  const getNavLinkClass = (targetPath: string): string => {
    const isActive = location.pathname === targetPath;
    if (isActive) {
      return 'bg-sky-50 text-sky-700 font-semibold border-sky-200';
    }
    return 'text-slate-600 hover:bg-slate-100 border-transparent';
  };

  /**
   * ログアウト API を呼び出し、成功後にトップ画面へ遷移する。
   * 失敗時はユーザー状態を消さず、画面上部に短いエラーを表示する。
   *
   * @returns {Promise<void>} 完了を示す Promise
   * @throws {never} 例外は内部で捕捉し、logoutError へ変換する
   */
  const handleLogout = async (): Promise<void> => {
    setLogoutError(null);
    setIsLoggingOut(true);
    try {
      await logout();
      navigate('/');
    } catch (err) {
      setLogoutError(
        err instanceof ApiError
          ? err.message
          : 'ログアウトに失敗しました。もう一度お試しください。'
      );
    } finally {
      setIsLoggingOut(false);
    }
  };

  return (
    <header className="sticky top-0 z-30 bg-white/90 backdrop-blur border-b border-slate-200">
      <div className="max-w-5xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-2 sm:gap-3">
        <Link
          to="/"
          className="flex items-center gap-2.5 text-slate-900 hover:opacity-85 transition shrink-0"
        >
          <span className="p-2 rounded-xl bg-gradient-to-br from-sky-500 to-teal-400 text-white shadow-sm">
            <Compass className="w-5 h-5" />
          </span>
          <span className="leading-tight">
            <span className="block text-base font-bold tracking-tight">StackCareer</span>
            <span className="hidden sm:block text-[11px] text-slate-500">
              技術スタックから目指せるIT職業診断
            </span>
          </span>
        </Link>

        <nav className="flex items-center gap-1.5 sm:gap-2" aria-label="メインナビゲーション">
          <Link
            to="/"
            className={`px-2.5 sm:px-3 py-1.5 rounded-xl text-xs sm:text-sm border transition ${getNavLinkClass('/')}`}
          >
            スキル入力
          </Link>
          <Link
            to="/result"
            className={`inline-flex items-center gap-1 px-2.5 sm:px-3 py-1.5 rounded-xl text-xs sm:text-sm border transition ${getNavLinkClass('/result')}`}
          >
            <Sparkles className="w-3.5 h-3.5" />
            <span>診断結果</span>
          </Link>

          {/* 認証確認中はボタンのチラつきを防ぐため控えめなプレースホルダを出す */}
          {isLoading ? (
            <span className="px-3 py-1.5 rounded-xl text-xs text-slate-400 bg-slate-100">
              確認中...
            </span>
          ) : user ? (
            <div className="flex items-center gap-1.5">
              <Link
                to="/mypage"
                className={`inline-flex items-center gap-1 px-2.5 sm:px-3 py-1.5 rounded-xl text-xs sm:text-sm border transition ${getNavLinkClass('/mypage')}`}
              >
                <History className="w-3.5 h-3.5" />
                <span>マイページ</span>
              </Link>
              <span
                className="hidden lg:inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl text-xs font-medium text-emerald-800 bg-emerald-50 border border-emerald-200 max-w-44 truncate"
                title={user.email}
              >
                <UserRound className="w-3.5 h-3.5 shrink-0" />
                <span className="truncate">{user.email}</span>
              </span>
              <button
                type="button"
                onClick={() => void handleLogout()}
                disabled={isLoggingOut}
                className="inline-flex items-center gap-1 px-2.5 sm:px-3 py-1.5 rounded-xl text-xs sm:text-sm font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 disabled:opacity-50 border border-slate-200 transition cursor-pointer"
              >
                <LogOut className="w-3.5 h-3.5" />
                <span>ログアウト</span>
              </button>
            </div>
          ) : (
            <Link
              to="/auth"
              className={`inline-flex items-center gap-1 px-2.5 sm:px-3 py-1.5 rounded-xl text-xs sm:text-sm font-semibold border transition ${
                location.pathname === '/auth'
                  ? 'bg-sky-600 text-white border-sky-600'
                  : 'bg-sky-50 text-sky-700 border-sky-200 hover:bg-sky-100'
              }`}
            >
              <LogIn className="w-3.5 h-3.5" />
              <span>ログイン</span>
            </Link>
          )}
        </nav>
      </div>

      {/* ログアウトAPI失敗時の控えめなエラー通知バー */}
      {logoutError && (
        <div
          className="bg-rose-50 border-t border-rose-200 px-4 py-1.5 text-center text-xs text-rose-700"
          role="alert"
        >
          {logoutError}
        </div>
      )}
    </header>
  );
}
