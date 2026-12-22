import { useMemo, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import {
  AlertCircle,
  ArrowLeft,
  Bookmark,
  BookmarkCheck,
  Briefcase,
  Building2,
  History,
  Loader2,
  LogIn,
  Sparkles,
} from 'lucide-react';
import { SKILLS } from '../data/skills';
import { JOBS } from '../data/jobs';
import { COMPANY_TYPES } from '../data/companyTypes';
import { calculateCompanyGaps, calculateJobMatches } from '../lib/matcher';
import { loadSelectionsFromSession } from '../lib/storage';
import { ApiError, createHistory } from '../lib/api';
import { useAuth } from '../contexts/AuthContext';
import { JobCard } from '../components/JobCard';
import { JobDetailModal } from '../components/JobDetailModal';
import { CompanyGapSection } from '../components/CompanyGapSection';
import { AiAdvicePanel } from '../components/AiAdvicePanel';
import type {
  DiagnosisHistory,
  GeneratedAiAdvice,
  JobMatchResult,
  TopJobSnapshot,
  UserSkillSelection,
} from '../types';

/** 結果画面のタブ種別 */
type ResultTab = 'jobs' | 'companies';

/** React Router の state で受け取るデータ形 */
interface ResultLocationState {
  /** 入力画面または履歴から渡された選択スキル一覧 */
  selections?: UserSkillSelection[];
  /** マイページから過去履歴を再閲覧するときに渡される履歴オブジェクト */
  history?: DiagnosisHistory;
}

/**
 * ISO 形式の日時文字列を日本時間の読みやすい形式へ整形する。
 *
 * @param {string} isoString - ISO 8601 形式の日時文字列
 * @returns {string} 例: `2026/12/22 14:05`
 * @throws {never} 例外は送出しない（不正日付時は元文字列を返す）
 */
function formatHistoryDate(isoString: string): string {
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
 * 診断結果ページ（URL: `/result`）。
 * 「おすすめ職業一覧（10職種）」と「企業タイプ別・新卒基準比較（6タイプ）」をタブで切り替え、
 * ログイン時は Neon DB への結果保存、マイページからの過去履歴再閲覧にも対応する。
 *
 * @returns {JSX.Element} 診断結果画面の JSX 要素
 * @throws {never} 例外は送出しない（保存エラー等は画面内メッセージで案内する）
 */
export function ResultPage() {
  const location = useLocation();
  const navigate = useNavigate();
  const { user } = useAuth();

  const [activeTab, setActiveTab] = useState<ResultTab>('jobs');
  const [selectedJobResult, setSelectedJobResult] =
    useState<JobMatchResult | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [savedHistoryId, setSavedHistoryId] = useState<string | null>(null);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [generatedAi, setGeneratedAi] = useState<GeneratedAiAdvice | null>(null);

  const locationState = location.state as ResultLocationState | null;
  const viewingHistory = locationState?.history ?? null;

  // 遷移時の state を優先し、F5 リロード時は sessionStorage から復元する
  const selections = useMemo<UserSkillSelection[]>(() => {
    if (viewingHistory && viewingHistory.selectedSkills.length > 0) {
      return viewingHistory.selectedSkills;
    }
    if (locationState?.selections && locationState.selections.length > 0) {
      return locationState.selections;
    }
    return loadSelectionsFromSession();
  }, [viewingHistory, locationState]);

  // skillId から表示名へ変換するための参照 Map
  const skillMap = useMemo(
    () => new Map(SKILLS.map((skill) => [skill.id, skill])),
    []
  );

  // 選択スキルが変わったときだけルールベース計算を実行する（1秒未満で完了）
  const jobResults = useMemo(
    () => calculateJobMatches(selections, JOBS, SKILLS),
    [selections]
  );

  const companyResults = useMemo(
    () => calculateCompanyGaps(selections, COMPANY_TYPES, SKILLS),
    [selections]
  );

  /**
   * 現在の診断結果（選択スキル＋上位3職種）を DB に保存する。
   * 未ログイン時は sessionStorage を保持したまま `/auth` へ誘導する。
   *
   * @returns {Promise<void>} 保存処理完了を示す Promise
   * @throws {never} 例外は内部で捕捉し、saveError へ変換する
   */
  const handleSaveHistory = async (): Promise<void> => {
    if (!user) {
      navigate('/auth', { state: { from: '/result' } });
      return;
    }
    if (isSaving || savedHistoryId) {
      return;
    }

    setSaveError(null);
    setIsSaving(true);
    try {
      const topJobs: TopJobSnapshot[] = jobResults.slice(0, 3).map((item) => ({
        jobId: item.job.id,
        title: item.job.title,
        matchRate: item.matchRate,
      }));
      const saved = await createHistory({
        selectedSkills: selections,
        topJobs,
        aiAdvice: generatedAi?.advice ?? null,
        aiTargetJob: generatedAi?.targetJobTitle ?? null,
        aiTargetCompanyType: generatedAi?.targetCompanyTypeName ?? null,
      });
      setSavedHistoryId(saved.id);
    } catch (err) {
      setSaveError(
        err instanceof ApiError
          ? err.message
          : '診断結果の保存に失敗しました。もう一度お試しください。'
      );
    } finally {
      setIsSaving(false);
    }
  };

  /**
   * AI アドバイスが新規生成されたときに state を更新し、
   * すでに保存済みだった場合でも「AIアドバイス付きで保存」し直せるよう解除する。
   *
   * @param {GeneratedAiAdvice} advice - AiAdvicePanel が生成したアドバイス情報
   * @returns {void} 戻り値なし
   * @throws {never} 例外は送出しない
   */
  const handleAdviceGenerated = (advice: GeneratedAiAdvice): void => {
    setGeneratedAi(advice);
    setSavedHistoryId(null);
    setSaveError(null);
  };

  // スキル未選択で直接 /result へアクセスされた場合の案内画面
  if (selections.length === 0) {
    return (
      <main className="max-w-3xl mx-auto px-4 sm:px-6 py-16">
        <div className="rounded-3xl bg-white border border-slate-200 p-8 text-center shadow-sm">
          <h1 className="text-xl sm:text-2xl font-bold text-slate-900 mb-2">
            まだ技術スタックが選択されていません
          </h1>
          <p className="text-sm text-slate-600 mb-6">
            トップ画面で使える技術と習熟度を1つ以上選んでから診断を実行してください。
          </p>
          <Link
            to="/"
            className="inline-flex items-center gap-2 rounded-xl bg-sky-600 hover:bg-sky-700 text-white text-sm font-semibold px-6 py-3 transition"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>スキル入力画面へ戻る</span>
          </Link>
        </div>
      </main>
    );
  }

  const topJob = jobResults[0];

  return (
    <main className="max-w-5xl mx-auto px-4 sm:px-6 py-8 space-y-6">
      {/* マイページから過去の履歴を再閲覧しているときの明示バナー */}
      {viewingHistory && (
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-2xl bg-indigo-50 border border-indigo-200 px-4 py-3 text-sm text-indigo-900">
          <div className="inline-flex items-center gap-2">
            <History className="w-4 h-4 text-indigo-600 shrink-0" />
            <span>
              保存済みの診断履歴（<strong>{formatHistoryDate(viewingHistory.createdAt)}</strong>）を閲覧中です。
            </span>
          </div>
          <Link
            to="/mypage"
            className="inline-flex items-center gap-1 text-xs font-bold text-indigo-700 hover:text-indigo-900 underline underline-offset-2 shrink-0"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>マイページへ戻る</span>
          </Link>
        </div>
      )}

      {/* 上部サマリーヘッダー */}
      <section className="rounded-3xl bg-gradient-to-br from-sky-600 to-teal-500 text-white p-6 sm:p-8 shadow-sm">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <p className="text-xs font-semibold text-sky-100 mb-1">
              ルールベース診断結果（均等配点）
            </p>
            <h1 className="text-2xl sm:text-3xl font-extrabold leading-snug">
              いま一番近いのは「{topJob?.job.title}」
            </h1>
            <p className="text-sm text-sky-50 mt-1">
              選択した {selections.length} 種類の技術をもとに、10職種・6企業タイプと比較しました。
            </p>
          </div>

          <div className="shrink-0 flex flex-col sm:items-end gap-2">
            <div className="rounded-2xl bg-white/15 backdrop-blur px-5 py-2.5 text-center sm:text-right">
              <p className="text-[11px] text-sky-100">1位マッチ度</p>
              <p className="text-3xl font-extrabold leading-none">
                {topJob?.matchRate ?? 0}
                <span className="text-base ml-0.5">%</span>
              </p>
            </div>
            <Link
              to="/"
              className="inline-flex items-center gap-1.5 rounded-xl bg-white text-sky-700 hover:bg-sky-50 text-xs font-bold px-4 py-2 transition"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>スキルを選び直す</span>
            </Link>
          </div>
        </div>

        {/* 選択した技術のバッジ一覧 */}
        <div className="flex flex-wrap gap-1.5 mt-5 pt-4 border-t border-white/20">
          {selections.map((item) => (
            <span
              key={item.skillId}
              className="px-2.5 py-1 rounded-full bg-white/15 text-xs font-medium"
            >
              {skillMap.get(item.skillId)?.name ?? item.skillId} · Lv.{item.level}
            </span>
          ))}
        </div>
      </section>

      {/* 保存済み AI アドバイスがある場合の表示（再閲覧時） */}
      {viewingHistory?.aiAdvice && (
        <section className="rounded-3xl bg-amber-50 border border-amber-200 p-6 space-y-2">
          <h2 className="inline-flex items-center gap-2 text-base font-bold text-amber-900">
            <Sparkles className="w-4 h-4 text-amber-600" />
            <span>保存済みの AI 学習アドバイス</span>
          </h2>
          {(viewingHistory.aiTargetJob || viewingHistory.aiTargetCompanyType) && (
            <p className="text-xs text-amber-800">
              対象：
              {viewingHistory.aiTargetJob ?? '未指定'}
              {viewingHistory.aiTargetCompanyType
                ? ` ／ ${viewingHistory.aiTargetCompanyType}`
                : ''}
            </p>
          )}
          <div className="rounded-2xl bg-white/90 border border-amber-200 p-4 text-sm text-slate-800 whitespace-pre-wrap leading-relaxed">
            {viewingHistory.aiAdvice}
          </div>
        </section>
      )}

      {/* 新規診断結果の保存アクションバー（過去履歴閲覧中は非表示） */}
      {!viewingHistory && (
        <section className="rounded-3xl bg-white border border-slate-200 p-5 sm:p-6 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="inline-flex items-center gap-2 text-sm font-bold text-slate-900">
              <Bookmark className="w-4 h-4 text-sky-600" />
              <span>この診断結果をマイページに保存する</span>
            </div>
            <p className="text-xs sm:text-sm text-slate-500">
              {user
                ? generatedAi
                  ? '選択スキル・上位3職種・生成済みの AI アドバイスをまとめて Neon データベースに保存できます。'
                  : '選択スキルと上位3職種のマッチ度を Neon データベースに保存し、あとから振り返れます。'
                : 'ログインすると診断履歴を保存して、成長の記録を見返すことができます。'}
            </p>
            {saveError && (
              <p
                className="inline-flex items-center gap-1 text-xs font-medium text-rose-600 pt-1"
                role="alert"
              >
                <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                <span>{saveError}</span>
              </p>
            )}
          </div>

          <div className="shrink-0">
            {savedHistoryId ? (
              <div className="flex flex-wrap items-center gap-2">
                <span className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-50 border border-emerald-200 px-4 py-2.5 text-sm font-semibold text-emerald-700">
                  <BookmarkCheck className="w-4 h-4" />
                  <span>保存しました</span>
                </span>
                <Link
                  to="/mypage"
                  className="inline-flex items-center gap-1.5 rounded-xl bg-slate-900 hover:bg-slate-800 px-4 py-2.5 text-sm font-semibold text-white transition"
                >
                  <History className="w-4 h-4" />
                  <span>履歴を見る</span>
                </Link>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => void handleSaveHistory()}
                disabled={isSaving}
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-sky-600 hover:bg-sky-700 disabled:opacity-60 disabled:cursor-not-allowed text-white text-sm font-bold px-5 py-2.5 transition cursor-pointer w-full sm:w-auto"
              >
                {isSaving ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>保存中...</span>
                  </>
                ) : user ? (
                  <>
                    <Bookmark className="w-4 h-4" />
                    <span>診断結果を保存する</span>
                  </>
                ) : (
                  <>
                    <LogIn className="w-4 h-4" />
                    <span>ログインして保存する</span>
                  </>
                )}
              </button>
            )}
          </div>
        </section>
      )}

      {/* タブ切替ボタン */}
      <div
        className="inline-flex p-1 rounded-2xl bg-slate-200/70 border border-slate-200 w-full sm:w-auto"
        role="tablist"
        aria-label="診断結果の表示切替"
      >
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'jobs'}
          onClick={() => setActiveTab('jobs')}
          className={`flex-1 sm:flex-none inline-flex items-center justify-center gap-1.5 px-5 py-2.5 rounded-xl text-sm font-bold transition cursor-pointer ${
            activeTab === 'jobs'
              ? 'bg-white text-slate-900 shadow-xs'
              : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          <Briefcase className="w-4 h-4 text-sky-600" />
          <span>おすすめ職業一覧（{jobResults.length}）</span>
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'companies'}
          onClick={() => setActiveTab('companies')}
          className={`flex-1 sm:flex-none inline-flex items-center justify-center gap-1.5 px-5 py-2.5 rounded-xl text-sm font-bold transition cursor-pointer ${
            activeTab === 'companies'
              ? 'bg-white text-slate-900 shadow-xs'
              : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          <Building2 className="w-4 h-4 text-teal-600" />
          <span>企業タイプ別・新卒基準（{companyResults.length}）</span>
        </button>
      </div>

      {/* タブ中身 */}
      {activeTab === 'jobs' ? (
        <section
          className="grid grid-cols-1 md:grid-cols-2 gap-4"
          aria-label="おすすめ職業ランキング"
        >
          {jobResults.map((result, index) => (
            <JobCard
              key={result.job.id}
              rank={index + 1}
              result={result}
              onSelectDetail={setSelectedJobResult}
            />
          ))}
        </section>
      ) : (
        <CompanyGapSection results={companyResults} />
      )}

      {/* ハイブリッド生成 AI 学習アドバイス（新規診断時のみ表示） */}
      {!viewingHistory && (
        <AiAdvicePanel
          selections={selections}
          skillMap={skillMap}
          jobResults={jobResults}
          companyTypes={COMPANY_TYPES}
          generatedAdvice={generatedAi}
          onAdviceGenerated={handleAdviceGenerated}
        />
      )}

      {/* 職業詳細モーダル */}
      <JobDetailModal
        result={selectedJobResult}
        onClose={() => setSelectedJobResult(null)}
      />
    </main>
  );
}
