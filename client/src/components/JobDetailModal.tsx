import { useEffect, type ReactElement } from 'react';
import {
  Briefcase,
  CheckCircle2,
  CircleDashed,
  Lightbulb,
  TrendingUp,
  X,
} from 'lucide-react';
import type { JobMatchResult, SkillGapItem } from '../types';
import { getMatchRankMeta } from '../lib/matcher';

/** JobDetailModal の Props 型 */
interface JobDetailModalProps {
  /** 表示対象の職業マッチ結果（null のときはモーダルを非表示） */
  result: JobMatchResult | null;
  /** モーダルを閉じるときに呼ばれるコールバック */
  onClose: () => void;
}

/**
 * スキルギャップ状態に応じたアイコンと表示情報を返す。
 *
 * @param {SkillGapItem} gap - スキルギャップ1件分
 * @returns {{ label: string; className: string; icon: ReactElement }} バッジ情報
 * @throws {never} 例外は送出しない
 */
function getGapBadge(gap: SkillGapItem): {
  label: string;
  className: string;
  icon: ReactElement;
} {
  if (gap.status === 'achieved') {
    return {
      label: `習得済み（Lv.${gap.userLevel} / 目標Lv.${gap.targetLevel}）`,
      className: 'bg-emerald-50 text-emerald-700 border-emerald-200',
      icon: <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />,
    };
  }
  if (gap.status === 'level_up') {
    return {
      label: `レベルアップ推奨（Lv.${gap.userLevel} → Lv.${gap.targetLevel}）`,
      className: 'bg-sky-50 text-sky-700 border-sky-200',
      icon: <TrendingUp className="w-4 h-4 text-sky-600 shrink-0" />,
    };
  }
  return {
    label: `未習得（目標Lv.${gap.targetLevel}）`,
    className: 'bg-slate-50 text-slate-600 border-slate-200',
    icon: <CircleDashed className="w-4 h-4 text-slate-400 shrink-0" />,
  };
}

/**
 * 職業の仕事内容・主な業務・学習ポイント・スキル達成状況を重ねて表示するモーダル。
 * Esc キーまたは背景クリックで閉じることができる。
 *
 * @param {JobDetailModalProps} props - 表示対象データと閉じるハンドラ
 * @returns {JSX.Element | null} モーダル要素（result が null なら何も描画しない）
 * @throws {never} 例外は送出しない
 */
export function JobDetailModal({ result, onClose }: JobDetailModalProps) {
  // Esc キーでモーダルを閉じられるようキーボード監視を登録する
  useEffect(() => {
    if (!result) {
      return;
    }

    /**
     * Esc キー押下時にモーダルを閉じるイベントハンドラ。
     *
     * @param {KeyboardEvent} event - キーボードイベント
     * @returns {void} 戻り値なし
     * @throws {never} 例外は送出しない
     */
    const handleKeyDown = (event: KeyboardEvent): void => {
      if (event.key === 'Escape') {
        onClose();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [result, onClose]);

  if (!result) {
    return null;
  }

  const { job, matchRate, gaps } = result;
  const rankMeta = getMatchRankMeta(matchRate);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="job-modal-title"
      onClick={onClose}
    >
      {/* カード内部のクリックで閉じないよう stopPropagation する */}
      <div
        className="w-full max-w-2xl max-h-[88vh] overflow-y-auto rounded-3xl bg-white shadow-xl border border-slate-200 p-6 sm:p-8"
        onClick={(event) => event.stopPropagation()}
      >
        {/* ヘッダー */}
        <div className="flex items-start justify-between gap-4 mb-5">
          <div>
            <span
              className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold mb-2 ${rankMeta.badgeClass}`}
            >
              マッチ度 {matchRate}% — {rankMeta.label}
            </span>
            <h2 id="job-modal-title" className="text-2xl font-bold text-slate-900">
              {job.title}
            </h2>
            <p className="text-sm text-slate-500 mt-1">{job.summary}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="詳細を閉じる"
            className="p-2 rounded-xl text-slate-500 hover:bg-slate-100 hover:text-slate-900 transition cursor-pointer shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* 仕事内容 */}
        <section className="mb-6">
          <h3 className="text-sm font-bold text-slate-900 mb-2">仕事内容</h3>
          <p className="text-sm text-slate-700 leading-relaxed">{job.description}</p>
        </section>

        {/* 主な業務 */}
        <section className="mb-6">
          <h3 className="inline-flex items-center gap-1.5 text-sm font-bold text-slate-900 mb-2">
            <Briefcase className="w-4 h-4 text-sky-600" />
            <span>主な業務</span>
          </h3>
          <ul className="space-y-1.5 text-sm text-slate-700 list-disc pl-5">
            {job.mainTasks.map((task) => (
              <li key={task}>{task}</li>
            ))}
          </ul>
        </section>

        {/* 必要スキルの達成状況 */}
        <section className="mb-6">
          <h3 className="text-sm font-bold text-slate-900 mb-2">
            必要スキルの達成状況（均等配点で計算）
          </h3>
          <div className="space-y-2">
            {gaps.map((gap) => {
              const badge = getGapBadge(gap);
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
                      {gap.priority === 'core' ? '重要' : '歓迎'}
                    </span>
                  </div>
                  <span
                    className={`inline-flex items-center rounded-lg border px-2.5 py-1 text-xs font-medium ${badge.className}`}
                  >
                    {badge.label}
                  </span>
                </div>
              );
            })}
          </div>
        </section>

        {/* 初学者の学習ポイント */}
        <section className="rounded-2xl bg-amber-50 border border-amber-200 p-4 mb-6">
          <h3 className="inline-flex items-center gap-1.5 text-sm font-bold text-amber-900 mb-2">
            <Lightbulb className="w-4 h-4 text-amber-600" />
            <span>初学者が目指す際の学習ポイント</span>
          </h3>
          <ul className="space-y-1.5 text-sm text-amber-900 list-disc pl-5">
            {job.learningTips.map((tip) => (
              <li key={tip}>{tip}</li>
            ))}
          </ul>
        </section>

        <button
          type="button"
          onClick={onClose}
          className="w-full rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 text-sm font-semibold py-2.5 transition cursor-pointer"
        >
          閉じる
        </button>
      </div>
    </div>
  );
}
