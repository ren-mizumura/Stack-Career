import { useMemo, useState } from 'react';
import { Check } from 'lucide-react';
import type {
  Skill,
  SkillCategory,
  SkillCategoryMeta,
  SkillLevel,
  UserSkillSelection,
} from '../types';
import { getSkillLevelShortLabel } from '../types';

/** SkillSelector の Props 型 */
interface SkillSelectorProps {
  /** 表示するカテゴリ定義一覧 */
  categories: SkillCategoryMeta[];
  /** 選択候補となる全技術マスター一覧 */
  skills: Skill[];
  /** 現在ユーザーが選択している技術と習熟度一覧 */
  selections: UserSkillSelection[];
  /** 技術の選択・解除・習熟度変更を親へ通知するコールバック */
  onChange: (nextSelections: UserSkillSelection[]) => void;
}

/** 選択可能な習熟度の定数配列 */
const SKILL_LEVELS: SkillLevel[] = [1, 2, 3];

/**
 * 習熟度レベルボタンの選択時・非選択時スタイルクラスを返す。
 *
 * @param {SkillLevel} level - 対象の習熟度レベル（1〜3）
 * @param {boolean} isActive - 現在選択されているレベルかどうか
 * @returns {string} Tailwind CSS のクラス文字列
 * @throws {never} 例外は送出しない
 */
function getLevelButtonClass(level: SkillLevel, isActive: boolean): string {
  if (!isActive) {
    return 'bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100';
  }
  switch (level) {
    case 1:
      return 'bg-sky-500 text-white border-sky-500 shadow-xs';
    case 2:
      return 'bg-emerald-500 text-white border-emerald-500 shadow-xs';
    case 3:
      return 'bg-amber-500 text-white border-amber-500 shadow-xs';
  }
}

/**
 * カテゴリ別タブと習熟度ボタンを備えた技術スタック選択コンポーネント。
 *
 * @param {SkillSelectorProps} props - カテゴリ・技術一覧・現在の選択・変更ハンドラ
 * @returns {JSX.Element} 技術選択 UI の JSX 要素
 * @throws {never} 例外は送出しない
 */
export function SkillSelector({
  categories,
  skills,
  selections,
  onChange,
}: SkillSelectorProps) {
  const [activeCategory, setActiveCategory] = useState<SkillCategory>(
    categories[0]?.id ?? 'frontend'
  );

  // skillId から現在の選択レベルを高速参照するための Map
  const selectedLevelMap = useMemo(() => {
    const map = new Map<string, SkillLevel>();
    for (const item of selections) {
      map.set(item.skillId, item.level);
    }
    return map;
  }, [selections]);

  // 表示中カテゴリに属する技術のみ抽出する
  const visibleSkills = useMemo(
    () => skills.filter((skill) => skill.category === activeCategory),
    [skills, activeCategory]
  );

  /**
   * 指定されたカテゴリ内で現在選択中の技術数を数える。
   *
   * @param {SkillCategory} categoryId - 集計対象のカテゴリID
   * @returns {number} 選択済みの技術件数
   * @throws {never} 例外は送出しない
   */
  const countSelectedInCategory = (categoryId: SkillCategory): number => {
    return skills.filter(
      (skill) => skill.category === categoryId && selectedLevelMap.has(skill.id)
    ).length;
  };

  /**
   * 技術カードのクリックで選択／解除を切り替える。
   * 新規選択時の初期レベルは 1（基礎・入門）とする。
   *
   * @param {string} skillId - 切り替え対象の技術ID
   * @returns {void} 戻り値なし
   * @throws {never} 例外は送出しない
   */
  const handleToggleSkill = (skillId: string): void => {
    if (selectedLevelMap.has(skillId)) {
      onChange(selections.filter((item) => item.skillId !== skillId));
    } else {
      onChange([...selections, { skillId, level: 1 }]);
    }
  };

  /**
   * 選択済み技術の習熟度レベルを更新する。
   * 親カードのクリック（解除処理）へ伝播しないよう stopPropagation を行う。
   *
   * @param {React.MouseEvent<HTMLButtonElement>} event - クリックイベント
   * @param {string} skillId - 更新対象の技術ID
   * @param {SkillLevel} level - 新しく設定する習熟度（1〜3）
   * @returns {void} 戻り値なし
   * @throws {never} 例外は送出しない
   */
  const handleSelectLevel = (
    event: React.MouseEvent<HTMLButtonElement>,
    skillId: string,
    level: SkillLevel
  ): void => {
    event.stopPropagation();
    const nextSelections = selections.map((item) =>
      item.skillId === skillId ? { ...item, level } : item
    );
    onChange(nextSelections);
  };

  const activeCategoryMeta = categories.find((cat) => cat.id === activeCategory);

  return (
    <section aria-label="技術スタック選択エリア">
      {/* カテゴリ切替タブ */}
      <div className="flex flex-wrap gap-2 mb-4" role="tablist" aria-label="技術カテゴリ">
        {categories.map((category) => {
          const isActive = category.id === activeCategory;
          const count = countSelectedInCategory(category.id);
          return (
            <button
              key={category.id}
              type="button"
              role="tab"
              aria-selected={isActive}
              onClick={() => setActiveCategory(category.id)}
              className={`inline-flex items-center gap-2 px-4 py-2 rounded-2xl text-sm font-medium border transition cursor-pointer ${
                isActive
                  ? 'bg-sky-600 text-white border-sky-600 shadow-sm'
                  : 'bg-white text-slate-700 border-slate-200 hover:border-sky-300 hover:bg-sky-50'
              }`}
            >
              <span>{category.label}</span>
              {count > 0 && (
                <span
                  className={`inline-flex items-center justify-center min-w-5 h-5 px-1.5 rounded-full text-xs font-bold ${
                    isActive
                      ? 'bg-white/25 text-white'
                      : 'bg-sky-100 text-sky-700'
                  }`}
                >
                  {count}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {/* アクティブカテゴリの短い説明 */}
      {activeCategoryMeta && (
        <p className="text-sm text-slate-600 mb-4">{activeCategoryMeta.description}</p>
      )}

      {/* 技術カード一覧（スマホ1列 / タブレット2列 / PC3列） */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
        {visibleSkills.map((skill) => {
          const currentLevel = selectedLevelMap.get(skill.id);
          const isSelected = currentLevel !== undefined;

          return (
            <div
              key={skill.id}
              role="button"
              tabIndex={0}
              aria-pressed={isSelected}
              onClick={() => handleToggleSkill(skill.id)}
              onKeyDown={(event) => {
                // キーボード（Enter / Space）でも選択切替できるようにする
                if (event.key === 'Enter' || event.key === ' ') {
                  event.preventDefault();
                  handleToggleSkill(skill.id);
                }
              }}
              className={`rounded-2xl p-4 border transition cursor-pointer flex flex-col justify-between gap-3 ${
                isSelected
                  ? 'bg-white border-sky-400 ring-2 ring-sky-100 shadow-sm'
                  : 'bg-white border-slate-200 hover:border-sky-300 hover:shadow-xs'
              }`}
            >
              <div>
                <div className="flex items-start justify-between gap-2 mb-1.5">
                  <h3 className="font-bold text-slate-900 text-base">{skill.name}</h3>
                  <span
                    className={`w-6 h-6 rounded-full flex items-center justify-center shrink-0 border transition ${
                      isSelected
                        ? 'bg-sky-500 border-sky-500 text-white'
                        : 'bg-slate-50 border-slate-300 text-transparent'
                    }`}
                    aria-hidden="true"
                  >
                    <Check className="w-3.5 h-3.5 stroke-[3]" />
                  </span>
                </div>
                <p className="text-xs text-slate-500 leading-relaxed">
                  {skill.description}
                </p>
              </div>

              {/* 選択済みのカードだけ習熟度切替ボタンを表示する */}
              {isSelected ? (
                <div className="pt-2 border-t border-slate-100">
                  <p className="text-[11px] font-medium text-slate-500 mb-1.5">
                    習熟度を選択：
                  </p>
                  <div className="grid grid-cols-3 gap-1.5">
                    {SKILL_LEVELS.map((level) => (
                      <button
                        key={level}
                        type="button"
                        onClick={(event) => handleSelectLevel(event, skill.id, level)}
                        className={`py-1.5 px-1 rounded-xl text-[11px] font-semibold border transition cursor-pointer ${getLevelButtonClass(
                          level,
                          currentLevel === level
                        )}`}
                      >
                        {getSkillLevelShortLabel(level)}
                      </button>
                    ))}
                  </div>
                </div>
              ) : (
                <p className="text-[11px] text-slate-400 pt-1">
                  クリックして選択・習熟度を設定
                </p>
              )}
            </div>
          );
        })}
      </div>
    </section>
  );
}
