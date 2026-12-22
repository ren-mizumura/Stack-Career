import type {
  CompanyGapResult,
  CompanyType,
  Job,
  JobMatchResult,
  MatchRankMeta,
  Skill,
  SkillGapItem,
  SkillGapStatus,
  SkillLevel,
  SkillRequirement,
  UserSkillSelection,
} from '../types';

/**
 * 1スキル分の到達スコア（0.0〜1.0）を計算する。
 * 目標レベルを超えていても上限は 1.0 とする（均等配点方式）。
 *
 * @param {SkillLevel | 0} userLevel - ユーザーの選択習熟度（未選択は 0）
 * @param {SkillLevel} targetLevel - 職業または企業タイプが求める目標習熟度（1〜3）
 * @returns {number} 0.0 以上 1.0 以下の個別スコア
 * @throws {RangeError} targetLevel が 0 以下の場合に送出する（ゼロ除算防止）
 */
export function calculateSkillScore(
  userLevel: SkillLevel | 0,
  targetLevel: SkillLevel
): number {
  if (targetLevel <= 0) {
    throw new RangeError('targetLevel は 1 以上である必要があります');
  }
  if (userLevel <= 0) {
    return 0;
  }
  return Math.min(userLevel / targetLevel, 1.0);
}

/**
 * ユーザーの現在レベルと目標レベルを比較し、3状態のステータスを判定する。
 *
 * @param {SkillLevel | 0} userLevel - ユーザーの選択習熟度（未選択は 0）
 * @param {SkillLevel} targetLevel - 目標となる習熟度（1〜3）
 * @returns {SkillGapStatus} 'achieved'（達成済み）/ 'level_up'（レベルアップ推奨）/ 'missing'（未習得）
 * @throws {never} 例外は送出しない
 */
export function classifySkillGapStatus(
  userLevel: SkillLevel | 0,
  targetLevel: SkillLevel
): SkillGapStatus {
  if (userLevel >= targetLevel) {
    return 'achieved';
  }
  if (userLevel > 0) {
    return 'level_up';
  }
  return 'missing';
}

/**
 * 必要スキル一覧とユーザー選択スキルを突き合わせ、ギャップ一覧を作成する。
 * 表示しやすいよう priority: 'core' を先、'plus' を後に並べる。
 *
 * @param {UserSkillSelection[]} selections - ユーザーが選択した技術と習熟度一覧
 * @param {SkillRequirement[]} requirements - 職業または企業タイプが求める技術条件一覧
 * @param {Map<string, Skill>} skillMap - skillId から技術名などを高速に引くための Map
 * @returns {SkillGapItem[]} 優先度順に整列されたスキル比較結果一覧
 * @throws {never} 例外は送出しない（skillMap に未登録のIDがあればID文字列を表示名として代替する）
 */
export function evaluateSkillGaps(
  selections: UserSkillSelection[],
  requirements: SkillRequirement[],
  skillMap: Map<string, Skill>
): SkillGapItem[] {
  // ユーザー選択を Map に変換して O(1) で参照できるようにする
  const userLevelMap = new Map<string, SkillLevel>();
  for (const selection of selections) {
    userLevelMap.set(selection.skillId, selection.level);
  }

  const items: SkillGapItem[] = requirements.map((req) => {
    const userLevel: SkillLevel | 0 = userLevelMap.get(req.skillId) ?? 0;
    const skillName = skillMap.get(req.skillId)?.name ?? req.skillId;
    return {
      skillId: req.skillId,
      skillName,
      userLevel,
      targetLevel: req.targetLevel,
      priority: req.priority,
      status: classifySkillGapStatus(userLevel, req.targetLevel),
    };
  });

  // core（重要）を先、plus（歓迎）を後に並べる
  return items.sort((a, b) => {
    if (a.priority === b.priority) {
      return 0;
    }
    return a.priority === 'core' ? -1 : 1;
  });
}

/**
 * スキルギャップ一覧から、均等配点による総合マッチ度（0〜100%）を算出する。
 *
 * @param {SkillGapItem[]} gaps - evaluateSkillGaps が返した比較結果一覧
 * @returns {number} 四捨五入済みのマッチ度（0〜100 の整数）。gaps が空なら 0
 * @throws {RangeError} 内部の calculateSkillScore で targetLevel が 0 以下の場合に送出され得る
 */
export function calculateMatchRate(gaps: SkillGapItem[]): number {
  if (gaps.length === 0) {
    return 0;
  }
  const totalScore = gaps.reduce(
    (sum, gap) => sum + calculateSkillScore(gap.userLevel, gap.targetLevel),
    0
  );
  return Math.round((totalScore / gaps.length) * 100);
}

/**
 * マッチ度（0〜100%）に応じた判定ラベルと配色クラスを返す。
 *
 * @param {number} matchRate - 0〜100 のマッチ度（%）
 * @returns {MatchRankMeta} 判定ラベル・バッジ配色・プログレスバー配色
 * @throws {never} 例外は送出しない
 */
export function getMatchRankMeta(matchRate: number): MatchRankMeta {
  if (matchRate >= 80) {
    return {
      label: 'とても近い！積極的に目指せるレベル',
      badgeClass: 'bg-emerald-100 text-emerald-800 border-emerald-200',
      barClass: 'bg-emerald-500',
    };
  }
  if (matchRate >= 50) {
    return {
      label: 'いい感じ！あと少しで到達圏内',
      badgeClass: 'bg-sky-100 text-sky-800 border-sky-200',
      barClass: 'bg-sky-500',
    };
  }
  return {
    label: 'まずは基礎からステップアップ',
    badgeClass: 'bg-amber-100 text-amber-800 border-amber-200',
    barClass: 'bg-amber-500',
  };
}

/**
 * 全対象職業についてマッチ度と不足スキルを計算し、おすすめ順（降順）に並べて返す。
 *
 * @param {UserSkillSelection[]} selections - ユーザーが選択した技術と習熟度一覧
 * @param {Job[]} jobs - 職業マスターデータ一覧
 * @param {Skill[]} skills - 技術マスターデータ一覧
 * @returns {JobMatchResult[]} マッチ度降順 → 到達済み数降順 → ID昇順で並んだ判定結果
 * @throws {RangeError} 職業データの targetLevel が不正（0以下）な場合に送出され得る
 */
export function calculateJobMatches(
  selections: UserSkillSelection[],
  jobs: Job[],
  skills: Skill[]
): JobMatchResult[] {
  const skillMap = new Map<string, Skill>(skills.map((skill) => [skill.id, skill]));

  const results: JobMatchResult[] = jobs.map((job) => {
    const gaps = evaluateSkillGaps(selections, job.requiredSkills, skillMap);
    const matchRate = calculateMatchRate(gaps);
    const achievedCount = gaps.filter((gap) => gap.status === 'achieved').length;
    return { job, matchRate, achievedCount, gaps };
  });

  // 同率時は「到達済みスキル数が多い順」→「job.id の昇順」で安定した並びにする
  return results.sort((a, b) => {
    if (b.matchRate !== a.matchRate) {
      return b.matchRate - a.matchRate;
    }
    if (b.achievedCount !== a.achievedCount) {
      return b.achievedCount - a.achievedCount;
    }
    return a.job.id.localeCompare(b.job.id);
  });
}

/**
 * 全企業タイプの新卒期待スキルとユーザー選択を比較し、ギャップ結果を返す。
 * 職業マッチングと同じ計算関数を再利用することで基準のブレを防ぐ。
 *
 * @param {UserSkillSelection[]} selections - ユーザーが選択した技術と習熟度一覧
 * @param {CompanyType[]} companyTypes - 企業タイプマスターデータ一覧
 * @param {Skill[]} skills - 技術マスターデータ一覧
 * @returns {CompanyGapResult[]} マスターデータ順の各企業タイプ比較結果
 * @throws {RangeError} 企業タイプデータの targetLevel が不正（0以下）な場合に送出され得る
 */
export function calculateCompanyGaps(
  selections: UserSkillSelection[],
  companyTypes: CompanyType[],
  skills: Skill[]
): CompanyGapResult[] {
  const skillMap = new Map<string, Skill>(skills.map((skill) => [skill.id, skill]));

  return companyTypes.map((companyType) => {
    const gaps = evaluateSkillGaps(selections, companyType.expectedSkills, skillMap);
    const matchRate = calculateMatchRate(gaps);
    const achievedCount = gaps.filter((gap) => gap.status === 'achieved').length;
    return { companyType, matchRate, achievedCount, gaps };
  });
}
