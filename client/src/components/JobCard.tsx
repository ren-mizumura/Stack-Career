import { ArrowRight, CheckCircle2, TrendingUp } from 'lucide-react';
import type { JobMatchResult, SkillGapItem } from '../types';
import { getMatchRankMeta } from '../lib/matcher';

/** JobCard の Props 型 */
interface JobCardProps {
  /** 1始まりのランキング順位 */
  rank: number;
  /** 判定済みの職業マッチ結果 */
  result: JobMatchResult;
  /** 「詳しく見る」ボタン押下時に親へ対象結果を通知するコールバック */
  onSelectDetail: (result: JobMatchResult) => void;
}

/**
 * 順位バッジの見た目（1〜3位を強調）を返す。
 *
 * @param {number} rank - 1始まりの順位
 * @returns {string} Tailwind CSS のクラス文字列
 * @throws {never} 例外は送出しない
 */
function getRankBadgeClass(rank: number): string {
  if (rank === 1) return 'bg-amber-400 text-amber-950';
  if (rank === 2) return 'bg-slate-300 text-slate-900';
  if (rank === 3) return 'bg-orange-200 text-orange-950';
  return 'bg-slate-100 text-slate-600';
}

/**
 * 職業カード上に表示する不足スキルタグ（最大4件）のラベルを生成する。
 *
 * @param {SkillGapItem} gap - スキルギャップ1件分
 * @returns {string} 例: `React (Lv.1→2)` または `TypeScript (目標Lv.2)`
 * @throws {never} 例外は送出しない
 */
function formatMissingSkillTag(gap: SkillGapItem): string {
  if (gap.status === 'level_up') {
    return `${gap.skillName} (Lv.${gap.userLevel}→${gap.targetLevel})`;
  }
  return `${gap.skillName} (目標Lv.${gap.targetLevel})`;
}

/**
 * 診断結果一覧で1職種分のマッチ度・不足スキルサマリーを表示するカードコンポーネント。
 *
 * @param {JobCardProps} props - 順位・判定結果・詳細表示コールバック
 * @returns {JSX.Element} 職業カードの JSX 要素
 * @throws {never} 例外は送出しない
 */
export function JobCard({ rank, result, onSelectDetail }: JobCardProps) {
  const { job, matchRate, achievedCount, gaps } = result;
  const rankMeta = getMatchRankMeta(matchRate);
  const missingGaps = gaps.filter((gap) => gap.status !== 'achieved');
  const previewMissing = missingGaps.slice(0, 4);

  return (
    <article className="rounded-2xl bg-white border border-slate-200 p-5 shadow-sm hover:shadow-md hover:border-sky-300 transition flex flex-col gap-4">
      {/* 上段：順位・職業名・マッチ度パーセント */}
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-start gap-3">
          <span
            className={`inline-flex items-center justify-center w-9 h-9 rounded-xl text-sm font-extrabold shrink-0 ${getRankBadgeClass(
              rank
            )}`}
            aria-label={`${rank}位`}
          >
            {rank}
          </span>
          <div>
            <h3 className="text-lg font-bold text-slate-900 leading-snug">{job.title}</h3>
            <p className="text-xs sm:text-sm text-slate-600 mt-0.5">{job.summary}</p>
          </div>
        </div>
        <div className="text-right shrink-0">
          <span className="text-2xl sm:text-3xl font-extrabold text-slate-900">
            {matchRate}
          </span>
          <span className="text-sm font-bold text-slate-500 ml-0.5">%</span>
        </div>
      </div>

      {/* マッチ度バーと判定ラベル */}
      <div>
        <div
          className="w-full h-2.5 rounded-full bg-slate-100 overflow-hidden mb-2"
          role="progressbar"
          aria-valuenow={matchRate}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-label={`${job.title} のマッチ度 ${matchRate}%`}
        >
          <div
            className={`h-full rounded-full transition-all duration-300 ${rankMeta.barClass}`}
            style={{ width: `${matchRate}%` }}
          />
        </div>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span
            className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold ${rankMeta.badgeClass}`}
          >
            {rankMeta.label}
          </span>
          <span className="inline-flex items-center gap-1 text-xs text-slate-500">
            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500" />
            <span>
              達成済み {achievedCount} / {gaps.length} スキル
            </span>
          </span>
        </div>
      </div>

      {/* 不足スキルサマリー */}
      <div className="rounded-xl bg-slate-50 p-3 border border-slate-100">
        <p className="inline-flex items-center gap-1 text-xs font-semibold text-slate-700 mb-2">
          <TrendingUp className="w-3.5 h-3.5 text-amber-500" />
          <span>次に学ぶと近づけるスキル</span>
        </p>
        {missingGaps.length === 0 ? (
          <p className="text-xs text-emerald-700 font-medium">
            すべての必要スキルが目標レベルに到達しています！
          </p>
        ) : (
          <div className="flex flex-wrap gap-1.5">
            {previewMissing.map((gap) => (
              <span
                key={gap.skillId}
                className={`px-2 py-0.5 rounded-lg text-[11px] font-medium border ${
                  gap.status === 'level_up'
                    ? 'bg-sky-50 text-sky-800 border-sky-200'
                    : 'bg-white text-slate-700 border-slate-200'
                }`}
              >
                {formatMissingSkillTag(gap)}
              </span>
            ))}
            {missingGaps.length > previewMissing.length && (
              <span className="px-2 py-0.5 rounded-lg text-[11px] text-slate-500">
                ほか {missingGaps.length - previewMissing.length} 件
              </span>
            )}
          </div>
        )}
      </div>

      {/* 詳細ボタン */}
      <button
        type="button"
        onClick={() => onSelectDetail(result)}
        className="w-full inline-flex items-center justify-center gap-1.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-sm font-semibold py-2.5 transition cursor-pointer"
      >
        <span>仕事内容と不足スキルを詳しく見る</span>
        <ArrowRight className="w-4 h-4" />
      </button>
    </article>
  );
}
