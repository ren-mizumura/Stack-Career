/**
 * StackCareer フロントエンド全体で共有する型定義と、習熟度ラベル用の最小ヘルパー
 */

/** 習熟度は 1（基礎・入門）〜 3（得意・応用）の3段階 */
export type SkillLevel = 1 | 2 | 3;

/** 技術スタックの分類カテゴリ（6種類） */
export type SkillCategory =
  | 'frontend'
  | 'backend'
  | 'database'
  | 'infra'
  | 'mobile'
  | 'tools';

/** カテゴリ表示用のメタ情報 */
export interface SkillCategoryMeta {
  /** カテゴリ識別子 */
  id: SkillCategory;
  /** 画面に表示する日本語ラベル */
  label: string;
  /** カテゴリの短い補足説明 */
  description: string;
}

/** 技術マスターデータ1件分の型 */
export interface Skill {
  /** 一意の識別子（例: 'react', 'typescript'） */
  id: string;
  /** 画面に表示する技術名 */
  name: string;
  /** 所属するカテゴリ */
  category: SkillCategory;
  /** 初学者向けの短い説明文 */
  description: string;
}

/** 職業や企業タイプが求める1スキル分の条件 */
export interface SkillRequirement {
  /** Skill.id を参照する識別子 */
  skillId: string;
  /** 目標となる習熟度レベル */
  targetLevel: SkillLevel;
  /** 表示上の優先度（core: まず習得したい重要スキル / plus: あると歓迎） */
  priority: 'core' | 'plus';
}

/** 職業マスターデータ1件分の型 */
export interface Job {
  /** 一意の識別子（例: 'frontend'） */
  id: string;
  /** 職業名 */
  title: string;
  /** 一覧カードに表示する一言キャッチコピー */
  summary: string;
  /** 仕事内容の詳しい解説 */
  description: string;
  /** 主な業務リスト */
  mainTasks: string[];
  /** 初学者が目指す際の学習ポイント */
  learningTips: string[];
  /** 均等配点で計算する対象スキル一覧 */
  requiredSkills: SkillRequirement[];
}

/** 企業タイプ別・新卒基準マスターデータ1件分の型 */
export interface CompanyType {
  /** 一意の識別子（例: 'mega-venture'） */
  id: string;
  /** 企業タイプ名 */
  name: string;
  /** 代表的な企業例（参考目安） */
  exampleCompanies: string[];
  /** 企業タイプの特徴説明 */
  summary: string;
  /** ポートフォリオ・制作物の目安 */
  portfolioTips: string[];
  /** インターン・開発経験の目安 */
  internshipTips: string[];
  /** 新卒時点で期待される技術と習熟度一覧 */
  expectedSkills: SkillRequirement[];
}

/** ユーザーが入力画面で選択したスキル1件分 */
export interface UserSkillSelection {
  /** Skill.id を参照する識別子 */
  skillId: string;
  /** 選択した習熟度 */
  level: SkillLevel;
}

/** スキルごとの達成状態（職業・企業比較で共通利用） */
export type SkillGapStatus = 'achieved' | 'level_up' | 'missing';

/** 判定結果における1スキル分の詳細比較データ */
export interface SkillGapItem {
  /** 技術ID */
  skillId: string;
  /** 表示用の技術名 */
  skillName: string;
  /** ユーザーの現在レベル（未選択は 0） */
  userLevel: SkillLevel | 0;
  /** 目標となるレベル */
  targetLevel: SkillLevel;
  /** 優先度（core / plus） */
  priority: 'core' | 'plus';
  /** 達成状態（achieved / level_up / missing） */
  status: SkillGapStatus;
}

/** マッチ度に応じた表示ラベルとスタイル情報の型 */
export interface MatchRankMeta {
  /** ユーザー向けの判定コメント */
  label: string;
  /** バッジ用の Tailwind クラス */
  badgeClass: string;
  /** プログレスバー用の Tailwind クラス */
  barClass: string;
}

/** 職業マッチングの判定結果1件分 */
export interface JobMatchResult {
  /** 対象の職業データ */
  job: Job;
  /** 均等配点で算出したマッチ度（0〜100） */
  matchRate: number;
  /** 目標習熟度に達したスキル数 */
  achievedCount: number;
  /** 必要スキルごとの達成・不足一覧 */
  gaps: SkillGapItem[];
}

/** 企業タイプ比較の判定結果1件分 */
export interface CompanyGapResult {
  /** 対象の企業タイプデータ */
  companyType: CompanyType;
  /** 均等配点で算出した基準達成率（0〜100） */
  matchRate: number;
  /** 目標習熟度に達したスキル数 */
  achievedCount: number;
  /** 期待スキルごとの達成・不足一覧 */
  gaps: SkillGapItem[];
}

/** API から返却される公開ユーザー情報（password_hash は含まない） */
export interface AuthUser {
  /** ユーザーの一意ID（UUID） */
  id: string;
  /** 正規化済みのメールアドレス */
  email: string;
}

/** 診断履歴に保存する上位職業のスナップショット */
export interface TopJobSnapshot {
  /** 職業ID */
  jobId: string;
  /** 保存当時の職業名 */
  title: string;
  /** 保存当時のマッチ度（0〜100 の整数） */
  matchRate: number;
}

/** バックエンドから取得する診断履歴レコード（キャメルケース） */
export interface DiagnosisHistory {
  /** 履歴ID（UUID） */
  id: string;
  /** 診断時に選択した技術と習熟度 */
  selectedSkills: UserSkillSelection[];
  /** 診断当時の上位職業スナップショット */
  topJobs: TopJobSnapshot[];
  /** 保存済み AI 学習アドバイス（未生成時は null） */
  aiAdvice: string | null;
  /** AI アドバイス生成時の目標職業名 */
  aiTargetJob: string | null;
  /** AI アドバイス生成時の目標企業タイプ名 */
  aiTargetCompanyType: string | null;
  /** 保存日時（ISO 8601 文字列） */
  createdAt: string;
}

/** 新規診断履歴保存 API に送信する入力データ */
export interface CreateHistoryInput {
  /** 選択した技術と習熟度一覧 */
  selectedSkills: UserSkillSelection[];
  /** 上位職業スナップショット（上位3件目安） */
  topJobs: TopJobSnapshot[];
  /** 生成済み AI アドバイス（任意） */
  aiAdvice?: string | null;
  /** AI 対象職業名（任意） */
  aiTargetJob?: string | null;
  /** AI 対象企業タイプ名（任意） */
  aiTargetCompanyType?: string | null;
}

/** AI アドバイスの本日利用状況 */
export interface AiUsageStatus {
  /** 本日（日本時間）の利用済み回数 */
  usedToday: number;
  /** 1日あたりの利用上限（3回） */
  limit: number;
  /** 本日の残り利用可能回数 */
  remaining: number;
}

/** AI 学習アドバイス生成 API へ送る入力データ（個人情報を含まない） */
export interface AiAdviceRequest {
  /** 選択された技術名と習熟度一覧 */
  selectedSkills: Array<{ name: string; level: SkillLevel }>;
  /** 目標とする職業名 */
  targetJobTitle: string;
  /** 不足スキルの説明一覧 */
  missingSkills: string[];
  /** 気になる企業タイプ名（任意） */
  targetCompanyTypeName: string | null;
}

/** AI 学習アドバイス生成 API の正常レスポンス */
export interface AiAdviceResponse {
  /** 生成されたアドバイス本文 */
  advice: string;
  /** 更新後の本日利用状況 */
  usage: AiUsageStatus;
}

/** 画面内で保持し、履歴保存へ引き渡す生成済みアドバイス */
export interface GeneratedAiAdvice {
  /** 生成されたアドバイス本文 */
  advice: string;
  /** 生成時に選択した目標職業名 */
  targetJobTitle: string;
  /** 生成時に選択した企業タイプ名 */
  targetCompanyTypeName: string | null;
}

/**
 * 習熟度レベル（1〜3）に対応する日本語ラベルを返す。
 *
 * @param {SkillLevel} level - 習熟度レベル（1: 基礎・入門 / 2: 制作・実務 / 3: 得意・応用）
 * @returns {string} 画面表示用の日本語ラベル
 * @throws {never} 例外は送出しない（SkillLevel 型で3値に限定されているため）
 */
export function getSkillLevelLabel(level: SkillLevel): string {
  switch (level) {
    case 1:
      return '基礎・入門';
    case 2:
      return '制作・実務';
    case 3:
      return '得意・応用';
  }
}

/**
 * 習熟度レベル（1〜3）に対応する短いバッジ表現を返す。
 *
 * @param {SkillLevel} level - 習熟度レベル（1〜3）
 * @returns {string} `Lv.1 基礎` のような短縮ラベル
 * @throws {never} 例外は送出しない（SkillLevel 型で3値に限定されているため）
 */
export function getSkillLevelShortLabel(level: SkillLevel): string {
  switch (level) {
    case 1:
      return 'Lv.1 基礎';
    case 2:
      return 'Lv.2 制作';
    case 3:
      return 'Lv.3 得意';
  }
}
