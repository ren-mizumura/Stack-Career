import { useCallback, useEffect, useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import {
  AlertCircle,
  ArrowRight,
  CalendarClock,
  History,
  Loader2,
  RefreshCw,
  Sparkles,
  Trash2,
} from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { ApiError, deleteHistory, fetchHistories } from '../lib/api';
import type { DiagnosisHistory } from '../types';

/**
 * ISO 形式の日時文字列を日本時間の読みやすい形式へ整形する。
 *
 * @param {string} isoString - ISO 8601 形式の日時文字列
 * @returns {string} 例: `2026/12/22 14:05`
 * @throws {never} 例外は送出しない（不正日付時は元文字列を返す）
 */
function formatDateTime(isoString: string): string {
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) {
    return isoString;
  }
  return new Intl.DateTimeFormat('ja-JP', {
    timeZone: 'Asia/Tokyo',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
  }).format(date);
}

/**
 * マイページ（URL: `/mypage`）。
 * ログインユーザー自身の診断履歴を新しい順で一覧表示し、再閲覧と確認ダイアログ付き削除を行う。
 *
 * @returns {JSX.Element} マイページ画面の JSX 要素
 * @throws {never} 例外は送出しない（API エラーは画面内に日本語で表示する）
 */
export function MyPage() {
  const navigate = useNavigate();
  const { user, isLoading: isAuthLoading } = useAuth();

  const [histories, setHistories] = useState<DiagnosisHistory[]>([]);
  const [isFetching, setIsFetching] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  /**
   * バックエンドから診断履歴一覧を取得して state を更新する。
   *
   * @returns {Promise<void>} 取得完了を示す Promise
   * @throws {never} 例外は内部で捕捉し、errorMessage へ変換する
   */
  const loadHistories = useCallback(async (): Promise<void> => {
    setErrorMessage(null);
    setIsFetching(true);
    try {
      const items = await fetchHistories();
      setHistories(items);
    } catch (err) {
      setErrorMessage(
        err instanceof ApiError
          ? err.message
          : '診断履歴の読み込みに失敗しました。'
      );
    } finally {
      setIsFetching(false);
    }
  }, []);

  // 認証確認完了後、ログイン済みの場合だけ履歴を取得する
  useEffect(() => {
    if (!isAuthLoading && user) {
      void loadHistories();
    }
  }, [isAuthLoading, user, loadHistories]);

  /**
   * 指定された履歴を `/result` 画面で再閲覧する。
   *
   * @param {DiagnosisHistory} history - 再閲覧する診断履歴オブジェクト
   * @returns {void} 戻り値なし
   * @throws {never} 例外は送出しない
   */
  const handleViewHistory = (history: DiagnosisHistory): void => {
    navigate('/result', {
      state: { selections: history.selectedSkills, history },
    });
  };

  /**
   * 確認ダイアログで許可された場合のみ診断履歴を削除する。
   *
   * @param {DiagnosisHistory} history - 削除対象の診断履歴オブジェクト
   * @returns {Promise<void>} 削除処理完了を示す Promise
   * @throws {never} 例外は内部で捕捉し、errorMessage へ変換する
   */
  const handleDeleteHistory = async (
    history: DiagnosisHistory
  ): Promise<void> => {
    const confirmed = window.confirm(
      `${formatDateTime(history.createdAt)} の診断履歴を削除しますか？\nこの操作は取り消せません。`
    );
    if (!confirmed || deletingId) {
      return;
    }

    setErrorMessage(null);
    setDeletingId(history.id);
    try {
      await deleteHistory(history.id);
      setHistories((prev) => prev.filter((item) => item.id !== history.id));
    } catch (err) {
      setErrorMessage(
        err instanceof ApiError
          ? err.message
          : '診断履歴の削除に失敗しました。もう一度お試しください。'
      );
    } finally {
      setDeletingId(null);
    }
  };

  // 認証状態の初期確認が終わる前にリダイレクトするとログイン済みでも弾かれるため待機する
  if (isAuthLoading) {
    return (
      <main className="max-w-4xl mx-auto px-4 sm:px-6 py-20 text-center text-slate-600">
        <Loader2 className="w-6 h-6 animate-spin mx-auto text-sky-500 mb-2" />
        <p className="text-sm">ログイン状態を確認しています...</p>
      </main>
    );
  }

  // 未ログインならログイン画面へ誘導する
  if (!user) {
    return <Navigate to="/auth" replace state={{ from: '/mypage' }} />;
  }

  return (
    <main className="max-w-4xl mx-auto px-4 sm:px-6 py-8 space-y-6">
      {/* ヘッダーセクション */}
      <section className="rounded-3xl bg-white border border-slate-200 p-6 sm:p-7 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-sky-700 bg-sky-50 border border-sky-200 rounded-full px-3 py-1 mb-2">
            <History className="w-3.5 h-3.5" />
            <span>マイページ</span>
          </div>
          <h1 className="text-2xl font-extrabold text-slate-900">保存した診断履歴</h1>
          <p className="text-xs sm:text-sm text-slate-500 mt-1 break-all">
            ログイン中：{user.email}
          </p>
        </div>

        <Link
          to="/"
          className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-amber-500 hover:bg-amber-600 text-white text-sm font-bold px-5 py-2.5 transition shrink-0"
        >
          <span>新しく診断する</span>
          <ArrowRight className="w-4 h-4" />
        </Link>
      </section>

      {/* エラー表示 */}
      {errorMessage && (
        <div
          className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-2xl bg-rose-50 border border-rose-200 px-4 py-3 text-sm text-rose-700"
          role="alert"
        >
          <span className="inline-flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{errorMessage}</span>
          </span>
          <button
            type="button"
            onClick={() => void loadHistories()}
            className="inline-flex items-center gap-1 text-xs font-bold text-rose-800 hover:underline shrink-0 cursor-pointer"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            <span>再読み込み</span>
          </button>
        </div>
      )}

      {/* 読み込み中 */}
      {isFetching ? (
        <div className="rounded-3xl bg-white border border-slate-200 p-12 text-center text-slate-500">
          <Loader2 className="w-6 h-6 animate-spin mx-auto text-sky-500 mb-2" />
          <p className="text-sm">診断履歴を読み込んでいます...</p>
        </div>
      ) : histories.length === 0 ? (
        /* 0件時の空状態UI */
        <div className="rounded-3xl bg-white border border-dashed border-slate-300 p-10 text-center space-y-3">
          <p className="text-base font-bold text-slate-800">
            まだ保存された診断履歴がありません
          </p>
          <p className="text-sm text-slate-500">
            スキルを選んで診断し、「診断結果を保存する」を押すとここに追加されます。
          </p>
          <Link
            to="/"
            className="inline-flex items-center gap-1.5 rounded-xl bg-sky-600 hover:bg-sky-700 text-white text-sm font-semibold px-5 py-2.5 transition mt-2"
          >
            <span>スキル入力画面へ</span>
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>
      ) : (
        /* 履歴カード一覧 */
        <div className="space-y-3.5">
          {histories.map((history) => {
            const topJob = history.topJobs[0];
            const isDeleting = deletingId === history.id;

            return (
              <article
                key={history.id}
                className="rounded-2xl bg-white border border-slate-200 p-5 shadow-xs hover:border-sky-300 transition flex flex-col sm:flex-row sm:items-center justify-between gap-4"
              >
                <div className="space-y-2">
                  <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
                    <span className="inline-flex items-center gap-1 font-medium text-slate-600">
                      <CalendarClock className="w-3.5 h-3.5 text-sky-500" />
                      <span>{formatDateTime(history.createdAt)}</span>
                    </span>
                    <span className="px-2 py-0.5 rounded-full bg-slate-100 text-slate-600 font-medium">
                      選択スキル {history.selectedSkills.length} 件
                    </span>
                    {history.aiAdvice && (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-amber-100 text-amber-800 font-semibold">
                        <Sparkles className="w-3 h-3" />
                        <span>AIアドバイスあり</span>
                      </span>
                    )}
                  </div>

                  {topJob ? (
                    <p className="text-base sm:text-lg font-bold text-slate-900">
                      1位：{topJob.title}
                      <span className="ml-2 text-sm font-extrabold text-sky-600">
                        {topJob.matchRate}%
                      </span>
                    </p>
                  ) : (
                    <p className="text-base font-bold text-slate-700">診断結果</p>
                  )}

                  {history.topJobs.length > 1 && (
                    <p className="text-xs text-slate-500">
                      ほか上位：
                      {history.topJobs
                        .slice(1)
                        .map((job) => `${job.title} (${job.matchRate}%)`)
                        .join(' ／ ')}
                    </p>
                  )}
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => handleViewHistory(history)}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs sm:text-sm font-semibold px-4 py-2.5 transition cursor-pointer"
                  >
                    <span>結果を見返す</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => void handleDeleteHistory(history)}
                    disabled={isDeleting}
                    aria-label={`${formatDateTime(history.createdAt)} の履歴を削除`}
                    className="inline-flex items-center gap-1 rounded-xl border border-rose-200 bg-rose-50 hover:bg-rose-100 disabled:opacity-50 text-rose-700 text-xs sm:text-sm font-semibold px-3 py-2.5 transition cursor-pointer"
                  >
                    {isDeleting ? (
                      <Loader2 className="w-4 h-4 animate-spin" />
                    ) : (
                      <Trash2 className="w-4 h-4" />
                    )}
                    <span className="hidden sm:inline">削除</span>
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </main>
  );
}
