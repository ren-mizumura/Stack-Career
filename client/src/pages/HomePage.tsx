import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { AlertCircle, ArrowRight, RotateCcw, Sparkles } from 'lucide-react';
import { SKILL_CATEGORIES, SKILLS } from '../data/skills';
import { SkillSelector } from '../components/SkillSelector';
import {
  clearSelectionsFromSession,
  loadSelectionsFromSession,
  saveSelectionsToSession,
} from '../lib/storage';
import type { UserSkillSelection } from '../types';

/**
 * トップ画面兼スキル入力ページ（URL: `/`）。
 * アクセスしてすぐにカテゴリ別の技術スタックと習熟度を選び、診断を実行できる。
 *
 * @returns {JSX.Element} トップ／スキル入力画面の JSX 要素
 * @throws {never} 例外は送出しない
 */
export function HomePage() {
  const navigate = useNavigate();

  // 初回描画時に sessionStorage から前回の選択状態を復元する
  const [selections, setSelections] = useState<UserSkillSelection[]>(() =>
    loadSelectionsFromSession()
  );
  const [validationError, setValidationError] = useState<string | null>(null);

  /**
   * 技術選択状態が変更されたときに state と sessionStorage を同時更新する。
   * 1つ以上選択されたらバリデーションエラーを自動で消す。
   *
   * @param {UserSkillSelection[]} nextSelections - 更新後の選択スキル一覧
   * @returns {void} 戻り値なし
   * @throws {never} 例外は送出しない
   */
  const handleSelectionsChange = (nextSelections: UserSkillSelection[]): void => {
    setSelections(nextSelections);
    saveSelectionsToSession(nextSelections);
    if (nextSelections.length > 0 && validationError) {
      setValidationError(null);
    }
  };

  /**
   * 選択中の技術をすべて解除し、sessionStorage の一時保存もクリアする。
   *
   * @returns {void} 戻り値なし
   * @throws {never} 例外は送出しない
   */
  const handleReset = (): void => {
    setSelections([]);
    setValidationError(null);
    clearSelectionsFromSession();
  };

  /**
   * 入力バリデーションを行ったうえで診断結果画面（`/result`）へ遷移する。
   *
   * @returns {void} 戻り値なし
   * @throws {never} 例外は送出しない（未選択時は画面内にエラーメッセージを表示する）
   */
  const handleDiagnose = (): void => {
    if (selections.length === 0) {
      setValidationError('まずは使える技術を1つ以上選んでから「診断する」を押してください。');
      return;
    }
    saveSelectionsToSession(selections);
    navigate('/result', { state: { selections } });
  };

  return (
    <main className="max-w-5xl mx-auto px-4 sm:px-6 pt-8 pb-32">
      {/* 導入ヒーローセクション */}
      <section className="rounded-3xl bg-gradient-to-br from-sky-50 via-white to-teal-50 border border-sky-100 p-6 sm:p-8 mb-8 shadow-xs">
        <span className="inline-flex items-center gap-1.5 rounded-full bg-white border border-sky-200 px-3 py-1 text-xs font-semibold text-sky-700 mb-3">
          <Sparkles className="w-3.5 h-3.5 text-amber-500" />
          <span>ログイン不要ですぐに体験できます</span>
        </span>
        <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 leading-snug mb-2">
          あなたの技術スタックから、
          <br className="hidden sm:block" />
          目指せるIT職業と次の学習ステップを見つけよう
        </h1>
        <p className="text-sm sm:text-base text-slate-600 leading-relaxed max-w-2xl mb-5">
          今使える技術と習熟度を選ぶだけで、10職種とのマッチ度・不足スキル・有名企業タイプ別の新卒目安を一目で比較できます。
        </p>

        {/* 使い方の3ステップ案内 */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 text-xs sm:text-sm">
          <div className="flex items-center gap-2.5 rounded-2xl bg-white/90 border border-slate-200 px-3.5 py-2.5">
            <span className="w-6 h-6 rounded-full bg-sky-500 text-white text-xs font-bold flex items-center justify-center shrink-0">
              1
            </span>
            <span className="font-medium text-slate-700">カテゴリから技術を選ぶ</span>
          </div>
          <div className="flex items-center gap-2.5 rounded-2xl bg-white/90 border border-slate-200 px-3.5 py-2.5">
            <span className="w-6 h-6 rounded-full bg-emerald-500 text-white text-xs font-bold flex items-center justify-center shrink-0">
              2
            </span>
            <span className="font-medium text-slate-700">習熟度（Lv.1〜3）を設定</span>
          </div>
          <div className="flex items-center gap-2.5 rounded-2xl bg-white/90 border border-slate-200 px-3.5 py-2.5">
            <span className="w-6 h-6 rounded-full bg-amber-500 text-white text-xs font-bold flex items-center justify-center shrink-0">
              3
            </span>
            <span className="font-medium text-slate-700">職業＆新卒基準と比較！</span>
          </div>
        </div>
      </section>

      {/* 習熟度の目安ガイド */}
      <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs text-slate-600 mb-5 px-1">
        <span className="font-bold text-slate-700">習熟度の目安：</span>
        <span>
          <strong className="text-sky-600">Lv.1 基礎・入門</strong>（文法や基本操作を学んだ）
        </span>
        <span>
          <strong className="text-emerald-600">Lv.2 制作・実務</strong>（小さなアプリを作れる）
        </span>
        <span>
          <strong className="text-amber-600">Lv.3 得意・応用</strong>（設計や問題解決もできる）
        </span>
      </div>

      {/* 技術スタック選択UI */}
      <SkillSelector
        categories={SKILL_CATEGORIES}
        skills={SKILLS}
        selections={selections}
        onChange={handleSelectionsChange}
      />

      {/* 画面下部固定サマリーバー */}
      <div className="fixed bottom-0 inset-x-0 z-20 bg-white/95 backdrop-blur border-t border-slate-200 shadow-[0_-4px_20px_rgba(15,23,42,0.06)]">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <p className="text-sm font-semibold text-slate-800">
              選択中の技術：
              <span className="text-xl font-extrabold text-sky-600 mx-1">
                {selections.length}
              </span>
              件
            </p>
            {validationError && (
              <p
                className="inline-flex items-center gap-1 text-xs font-medium text-rose-600 mt-0.5"
                role="alert"
              >
                <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                <span>{validationError}</span>
              </p>
            )}
          </div>

          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={handleReset}
              disabled={selections.length === 0}
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl text-sm font-semibold border border-slate-300 text-slate-700 hover:bg-slate-100 disabled:opacity-40 disabled:cursor-not-allowed transition cursor-pointer"
            >
              <RotateCcw className="w-4 h-4" />
              <span>リセット</span>
            </button>
            <button
              type="button"
              onClick={handleDiagnose}
              className="flex-1 sm:flex-none inline-flex items-center justify-center gap-2 px-6 py-2.5 rounded-xl text-sm font-bold bg-amber-500 hover:bg-amber-600 text-white shadow-sm transition cursor-pointer"
            >
              <span>診断する</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>
    </main>
  );
}
