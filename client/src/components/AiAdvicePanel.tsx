import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertCircle,
  Loader2,
  LogIn,
  Sparkles,
  Wand2,
} from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { ApiError, fetchAiUsage, requestAiAdvice } from '../lib/api';
import { DisclaimerBanner } from './DisclaimerBanner';
import type {
  AiUsageStatus,
  CompanyType,
  GeneratedAiAdvice,
  JobMatchResult,
  Skill,
  UserSkillSelection,
} from '../types';

/** AiAdvicePanel の Props 型 */
interface AiAdvicePanelProps {
  /** ユーザーが選択した技術スタック一覧 */
  selections: UserSkillSelection[];
  /** skillId から技術名へ変換するための参照 Map */
  skillMap: Map<string, Skill>;
  /** 計算済みの職業マッチ結果一覧（初期値は先頭＝1位職業） */
  jobResults: JobMatchResult[];
  /** 比較対象として選べる企業タイプ一覧 */
  companyTypes: CompanyType[];
  /** すでに生成済みの AI アドバイス（未生成時は null） */
  generatedAdvice: GeneratedAiAdvice | null;
  /** アドバイス生成成功時に親（ResultPage）へ渡すコールバック */
  onAdviceGenerated: (advice: GeneratedAiAdvice) => void;
}

/**
 * ハイブリッド生成 AI 学習アドバイスを実行・表示するパネルコンポーネント。
 * 無料枠保護のため自動実行せず、ユーザーがボタンを押したときのみ API を呼び出す。
 *
 * @param {AiAdvicePanelProps} props - 選択スキル・職業結果・企業タイプ・生成通知コールバック
 * @returns {JSX.Element} AI アドバイスパネルの JSX 要素
 * @throws {never} 例外は内部で捕捉し、パネル内エラー枠でフォールバック表示する
 */
export function AiAdvicePanel({
  selections,
  skillMap,
  jobResults,
  companyTypes,
  generatedAdvice,
  onAdviceGenerated,
}: AiAdvicePanelProps) {
  const { user } = useAuth();

  const [targetJobId, setTargetJobId] = useState<string>(
    jobResults[0]?.job.id ?? ''
  );
  const [targetCompanyTypeId, setTargetCompanyTypeId] = useState<string>('');
  const [usage, setUsage] = useState<AiUsageStatus | null>(null);
  const [isLoadingUsage, setIsLoadingUsage] = useState(false);
  const [isGenerating, setIsGenerating] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  // ログイン済みユーザーのみ、本日の残り利用回数だけを取得する（AI生成自体は呼ばない）
  useEffect(() => {
    if (!user) {
      setUsage(null);
      return;
    }

    let cancelled = false;
    setIsLoadingUsage(true);
    fetchAiUsage()
      .then((status) => {
        if (!cancelled) {
          setUsage(status);
        }
      })
      .catch((err) => {
        console.warn('AI利用回数の取得に失敗しました:', err);
      })
      .finally(() => {
        if (!cancelled) {
          setIsLoadingUsage(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [user]);

  /**
   * 選択された目標職業・企業タイプをもとに AI アドバイス生成 API を実行する。
   * 個人情報（メール・ユーザーID等）は一切送信しない。
   *
   * @returns {Promise<void>} 生成処理完了を示す Promise
   * @throws {never} 例外は内部で捕捉し、errorMessage に日本語メッセージを設定する
   */
  const handleGenerate = async (): Promise<void> => {
    const selectedJobResult =
      jobResults.find((item) => item.job.id === targetJobId) ?? jobResults[0];
    if (!selectedJobResult || isGenerating) {
      return;
    }

    const selectedCompanyType =
      companyTypes.find((item) => item.id === targetCompanyTypeId) ?? null;

    const missingSkills = selectedJobResult.gaps
      .filter((gap) => gap.status !== 'achieved')
      .slice(0, 8)
      .map((gap) =>
        gap.status === 'level_up'
          ? `${gap.skillName} (Lv.${gap.userLevel}→Lv.${gap.targetLevel})`
          : `${gap.skillName} (未習得・目標Lv.${gap.targetLevel})`
      );

    setErrorMessage(null);
    setIsGenerating(true);
    try {
      const response = await requestAiAdvice({
        selectedSkills: selections.map((item) => ({
          name: skillMap.get(item.skillId)?.name ?? item.skillId,
          level: item.level,
        })),
        targetJobTitle: selectedJobResult.job.title,
        missingSkills,
        targetCompanyTypeName: selectedCompanyType?.name ?? null,
      });

      setUsage(response.usage);
      onAdviceGenerated({
        advice: response.advice,
        targetJobTitle: selectedJobResult.job.title,
        targetCompanyTypeName: selectedCompanyType?.name ?? null,
      });
    } catch (err) {
      if (err instanceof ApiError) {
        setErrorMessage(err.message);
        if (err.status === 429) {
          setUsage((prev) =>
            prev
              ? { ...prev, usedToday: prev.limit, remaining: 0 }
              : { usedToday: 3, limit: 3, remaining: 0 }
          );
        }
      } else {
        setErrorMessage(
          'AI アドバイスの生成中にエラーが発生しました。時間をおいてもう一度お試しください。'
        );
      }
    } finally {
      setIsGenerating(false);
    }
  };

  // 未ログイン（ゲスト）時の案内カード
  if (!user) {
    return (
      <section
        className="rounded-3xl bg-gradient-to-br from-amber-50 via-white to-sky-50 border border-amber-200 p-6 sm:p-7 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
        aria-label="AI 学習アドバイス"
      >
        <div className="space-y-1.5">
          <div className="inline-flex items-center gap-2 text-base font-bold text-slate-900">
            <Sparkles className="w-5 h-5 text-amber-500" />
            <span>AI 学習アドバイス（ログインユーザー限定・1日3回まで）</span>
          </div>
          <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
            ログインすると、あなたのスキル・目標職業・気になる企業タイプに合わせて、次に学ぶべき3ステップやポートフォリオ案を Gemini AI が提案します。
          </p>
        </div>
        <Link
          to="/auth"
          state={{ from: '/result' }}
          className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-amber-500 hover:bg-amber-600 text-white text-sm font-bold px-5 py-2.5 transition shrink-0"
        >
          <LogIn className="w-4 h-4" />
          <span>ログインして使う</span>
        </Link>
      </section>
    );
  }

  const isLimitReached = usage !== null && usage.remaining <= 0;

  return (
    <section
      className="rounded-3xl bg-gradient-to-br from-amber-50/90 via-white to-sky-50/70 border border-amber-200 p-6 sm:p-7 space-y-5 shadow-xs"
      aria-label="AI 学習アドバイス"
    >
      <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
        <div>
          <div className="inline-flex items-center gap-2 text-lg font-bold text-slate-900">
            <Sparkles className="w-5 h-5 text-amber-500" />
            <span>AI 学習アドバイス（Gemini 連携）</span>
          </div>
          <p className="text-xs sm:text-sm text-slate-600 mt-1">
            目標の職業と気になる企業タイプを選ぶと、あなた専用の学習ステップと制作物案を生成します。
          </p>
        </div>

        <span className="inline-flex items-center rounded-full bg-white border border-amber-300 px-3.5 py-1 text-xs font-bold text-amber-800 shrink-0">
          {isLoadingUsage
            ? '残り回数を確認中...'
            : usage
              ? `本日の残り：${usage.remaining} / ${usage.limit} 回`
              : '1日3回まで利用可能'}
        </span>
      </div>

      {/* 対象選択フォーム */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
        <div>
          <label
            htmlFor="ai-target-job"
            className="block text-xs font-bold text-slate-700 mb-1"
          >
            目指したい職業
          </label>
          <select
            id="ai-target-job"
            value={targetJobId}
            onChange={(event) => setTargetJobId(event.target.value)}
            className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-amber-300 focus:border-amber-500"
          >
            {jobResults.map((item) => (
              <option key={item.job.id} value={item.job.id}>
                {item.job.title}（マッチ度 {item.matchRate}%）
              </option>
            ))}
          </select>
        </div>

        <div>
          <label
            htmlFor="ai-target-company"
            className="block text-xs font-bold text-slate-700 mb-1"
          >
            気になる企業タイプ（任意）
          </label>
          <select
            id="ai-target-company"
            value={targetCompanyTypeId}
            onChange={(event) => setTargetCompanyTypeId(event.target.value)}
            className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-amber-300 focus:border-amber-500"
          >
            <option value="">指定なし（一般的なIT新卒目安）</option>
            {companyTypes.map((company) => (
              <option key={company.id} value={company.id}>
                {company.name}
              </option>
            ))}
          </select>
        </div>
      </div>

      <button
        type="button"
        onClick={() => void handleGenerate()}
        disabled={isGenerating || isLimitReached}
        className="w-full sm:w-auto inline-flex items-center justify-center gap-2 rounded-xl bg-amber-500 hover:bg-amber-600 disabled:opacity-50 disabled:cursor-not-allowed text-white text-sm font-bold px-6 py-3 shadow-xs transition cursor-pointer"
      >
        {isGenerating ? (
          <>
            <Loader2 className="w-4 h-4 animate-spin" />
            <span>AI がアドバイスを作成中...</span>
          </>
        ) : isLimitReached ? (
          <span>本日の利用上限（3回）に達しました</span>
        ) : (
          <>
            <Wand2 className="w-4 h-4" />
            <span>AI 学習アドバイスを生成する</span>
          </>
        )}
      </button>

      {/* エラー表示（ルールベース結果は継続利用可能） */}
      {errorMessage && (
        <div
          className="flex items-start gap-2 rounded-2xl bg-rose-50 border border-rose-200 px-4 py-3 text-xs sm:text-sm text-rose-700"
          role="alert"
        >
          <AlertCircle className="w-4 h-4 mt-0.5 shrink-0" />
          <span>{errorMessage}</span>
        </div>
      )}

      {/* 生成済みアドバイス表示 */}
      {generatedAdvice && (
        <div className="space-y-3 pt-1">
          <div className="rounded-2xl bg-white border border-amber-200 p-5 shadow-xs space-y-2">
            <p className="text-xs font-semibold text-amber-800">
              対象：{generatedAdvice.targetJobTitle}
              {generatedAdvice.targetCompanyTypeName
                ? ` ／ ${generatedAdvice.targetCompanyTypeName}`
                : ''}
            </p>
            <div className="text-sm text-slate-800 whitespace-pre-wrap leading-relaxed">
              {generatedAdvice.advice}
            </div>
            <p className="text-xs text-emerald-700 font-medium pt-2 border-t border-slate-100">
              💡 画面上部の「診断結果を保存する」を押すと、この AI アドバイスも履歴に一緒に保存されます。
            </p>
          </div>
          <DisclaimerBanner message="AI が生成したアドバイスは一般的な傾向に基づく参考情報です（誤情報が含まれる場合もあります）。最新の公式採用条件は各企業の採用ページでご確認ください。なお、メールアドレス等の個人情報は AI へ送信していません。" />
        </div>
      )}
    </section>
  );
}
