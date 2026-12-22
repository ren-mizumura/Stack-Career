import { useState, type ReactElement } from 'react';
import {
  Building2,
  CheckCircle2,
  CircleDashed,
  FolderGit2,
  GraduationCap,
  TrendingUp,
} from 'lucide-react';
import type { CompanyGapResult, SkillGapItem } from '../types';
import { getMatchRankMeta } from '../lib/matcher';
import { DisclaimerBanner } from './DisclaimerBanner';

/** CompanyGapSection の Props 型 */
interface CompanyGapSectionProps {
  /** 全企業タイプ分のギャップ比較結果一覧 */
  results: CompanyGapResult[];
}

/**
 * 企業タイプ比較用のスキル状態バッジ設定を返す。
 *
 * @param {SkillGapItem} gap - 期待スキル1件分のギャップデータ
 * @returns {{ label: string; className: string; icon: ReactElement }} 表示用スタイル情報
 * @throws {never} 例外は送出しない
 */
function getCompanyGapBadge(gap: SkillGapItem): {
  label: string;
  className: string;
  icon: ReactElement;
} {
  if (gap.status === 'achieved') {
    return {
      label: `達成済み (Lv.${gap.userLevel}/${gap.targetLevel})`,
      className: 'bg-emerald-50 text-emerald-700 border-emerald-200',
      icon: <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />,
    };
  }
  if (gap.status === 'level_up') {
    return {
      label: `レベルアップ推奨 (Lv.${gap.userLevel}→${gap.targetLevel})`,
      className: 'bg-sky-50 text-sky-700 border-sky-200',
      icon: <TrendingUp className="w-4 h-4 text-sky-600 shrink-0" />,
    };
  }
  return {
    label: `未習得 (目安Lv.${gap.targetLevel})`,
    className: 'bg-slate-50 text-slate-600 border-slate-200',
    icon: <CircleDashed className="w-4 h-4 text-slate-400 shrink-0" />,
  };
}

/**
 * 企業タイプ別（代表企業例付き）の新卒期待技術と、
 * 自分のスキルとのギャップを比較表示するセクションコンポーネント。
 *
 * @param {CompanyGapSectionProps} props - 計算済みの企業タイプ比較結果一覧
 * @returns {JSX.Element} 企業タイプ比較エリアの JSX 要素
 * @throws {never} 例外は送出しない
 */
export function CompanyGapSection({ results }: CompanyGapSectionProps) {
  const [selectedId, setSelectedId] = useState<string>(
    results[0]?.companyType.id ?? ''
  );

  const activeResult =
    results.find((item) => item.companyType.id === selectedId) ?? results[0];

  if (!activeResult) {
    return null;
  }

  const { companyType, matchRate, achievedCount, gaps } = activeResult;
  const rankMeta = getMatchRankMeta(matchRate);

  return (
    <section className="space-y-5" aria-label="企業タイプ別・新卒基準比較">
      <DisclaimerBanner />

      {/* 6企業タイプの切替カード */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
        {results.map((item) => {
          const isSelected = item.companyType.id === activeResult.companyType.id;
          return (
            <button
              key={item.companyType.id}
              type="button"
              onClick={() => setSelectedId(item.companyType.id)}
              className={`text-left rounded-2xl p-4 border transition cursor-pointer ${
                isSelected
                  ? 'bg-sky-50 border-sky-400 ring-2 ring-sky-100 shadow-sm'
                  : 'bg-white border-slate-200 hover:border-sky-300'
              }`}
            >
              <div className="flex items-start justify-between gap-2 mb-1.5">
                <span className="font-bold text-sm text-slate-900 leading-snug">
                  {item.companyType.name}
                </span>
                <span className="text-sm font-extrabold text-sky-700 shrink-0">
                  {item.matchRate}%
                </span>
              </div>
              <p className="text-[11px] text-slate-500 line-clamp-1">
                例：{item.companyType.exampleCompanies.join(' / ')}
              </p>
            </button>
          );
        })}
      </div>

      {/* 選択中企業タイプの詳細ギャップ表示 */}
      <div className="rounded-3xl bg-white border border-slate-200 p-6 sm:p-8 shadow-sm space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
          <div className="space-y-2">
            <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-sky-700 bg-sky-50 border border-sky-200 rounded-full px-3 py-1">
              <Building2 className="w-3.5 h-3.5" />
              <span>企業タイプ別・新卒基準（参考）</span>
            </div>
            <h3 className="text-2xl font-bold text-slate-900">{companyType.name}</h3>
            <div className="flex flex-wrap gap-1.5">
              {companyType.exampleCompanies.map((company) => (
                <span
                  key={company}
                  className="px-2.5 py-0.5 rounded-lg bg-slate-100 text-slate-700 text-xs font-medium"
                >
                  {company}
                </span>
              ))}
            </div>
            <p className="text-sm text-slate-600 leading-relaxed max-w-2xl pt-1">
              {companyType.summary}
            </p>
          </div>

          <div className="sm:text-right shrink-0 rounded-2xl bg-slate-50 border border-slate-200 px-5 py-3">
            <p className="text-xs text-slate-500 font-medium">新卒目安との達成率</p>
            <p className="text-3xl font-extrabold text-slate-900 mt-0.5">
              {matchRate}
              <span className="text-base font-bold text-slate-500 ml-0.5">%</span>
            </p>
            <p className="text-[11px] text-slate-500">
              達成済み {achievedCount} / {gaps.length} スキル
            </p>
          </div>
        </div>

        {/* 達成率バー */}
        <div className="w-full h-3 rounded-full bg-slate-100 overflow-hidden">
          <div
            className={`h-full rounded-full transition-all duration-300 ${rankMeta.barClass}`}
            style={{ width: `${matchRate}%` }}
          />
        </div>

        {/* 期待技術ごとのギャップ一覧 */}
        <div>
          <h4 className="text-sm font-bold text-slate-900 mb-3">
            新卒時点で期待される技術とあなたのギャップ
          </h4>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
            {gaps.map((gap) => {
              const badge = getCompanyGapBadge(gap);
              return (
                <div
                  key={gap.skillId}
                  className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 rounded-xl border border-slate-200 px-3.5 py-2.5"
                >
                  <div className="flex items-center gap-2">
                    {badge.icon}
                    <span className="font-semibold text-sm text-slate-900">
                      {gap.skillName}
                    </span>
                    <span
                      className={`px-1.5 py-0.5 rounded text-[10px] font-bold ${
                        gap.priority === 'core'
                          ? 'bg-rose-50 text-rose-700 border border-rose-200'
                          : 'bg-slate-100 text-slate-600'
                      }`}
                    >
                      {gap.priority === 'core' ? '重視' : '歓迎'}
                    </span>
                  </div>
                  <span
                    className={`inline-flex items-center rounded-lg border px-2 py-0.5 text-xs font-medium ${badge.className}`}
                  >
                    {badge.label}
                  </span>
                </div>
              );
            })}
          </div>
        </div>

        {/* ポートフォリオ・インターン目安 */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2">
          <div className="rounded-2xl bg-teal-50/70 border border-teal-200 p-4">
            <h4 className="inline-flex items-center gap-1.5 text-sm font-bold text-teal-900 mb-2">
              <FolderGit2 className="w-4 h-4 text-teal-600" />
              <span>ポートフォリオ・制作物の目安</span>
            </h4>
            <ul className="space-y-1.5 text-xs sm:text-sm text-teal-950 list-disc pl-5 leading-relaxed">
              {companyType.portfolioTips.map((tip) => (
                <li key={tip}>{tip}</li>
              ))}
            </ul>
          </div>

          <div className="rounded-2xl bg-amber-50/80 border border-amber-200 p-4">
            <h4 className="inline-flex items-center gap-1.5 text-sm font-bold text-amber-900 mb-2">
              <GraduationCap className="w-4 h-4 text-amber-600" />
              <span>インターン・開発経験の目安</span>
            </h4>
            <ul className="space-y-1.5 text-xs sm:text-sm text-amber-950 list-disc pl-5 leading-relaxed">
              {companyType.internshipTips.map((tip) => (
                <li key={tip}>{tip}</li>
              ))}
            </ul>
          </div>
        </div>
      </div>
    </section>
  );
}
