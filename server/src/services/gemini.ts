import { GoogleGenAI } from '@google/genai';
import { getGeminiConfig } from '../env.js';

/** タイムアウトまでの待機時間（15秒） */
const GEMINI_TIMEOUT_MS = 15_000;

/**
 * Gemini API へ渡す入力データの型。
 * 個人情報保護のため、メールアドレスやユーザーIDは型レベルで含めない。
 */
export interface CareerAdvicePromptInput {
  /** ユーザーが選択した技術名と習熟度の一覧 */
  selectedSkills: Array<{ name: string; level: 1 | 2 | 3 }>;
  /** 目標とする職業名 */
  targetJobTitle: string;
  /** 目標職業に対する不足スキル説明一覧 */
  missingSkills: string[];
  /** 比較対象の企業タイプ名（未指定なら null） */
  targetCompanyTypeName: string | null;
}

/**
 * 技術スタック情報のみを使って、初学者向けキャリアメンター用プロンプトを組み立てる。
 *
 * @param {CareerAdvicePromptInput} input - 選択スキル・目標職業・不足スキル・任意企業タイプ
 * @returns {string} Gemini API に送信するプロンプト文字列
 * @throws {never} 例外は送出しない
 */
export function buildCareerAdvicePrompt(input: CareerAdvicePromptInput): string {
  const skillsText = input.selectedSkills
    .map((skill) => `- ${skill.name}（Lv.${skill.level}）`)
    .join('\n');

  const missingText =
    input.missingSkills.length > 0
      ? input.missingSkills.map((item) => `- ${item}`).join('\n')
      : '- 主要な必要スキルは目標レベルに到達済み';

  const companyLine = input.targetCompanyTypeName
    ? `気になる企業タイプ：${input.targetCompanyTypeName}`
    : '気になる企業タイプ：未指定（一般的なWeb・IT新卒市場を想定）';

  return [
    'あなたはプログラミングを学ぶ学生・初学者に寄り添う、親しみやすいITキャリアメンターです。',
    '以下のスキル状況（個人情報なし）をもとに、前向きで具体的な学習アドバイスを日本語で作成してください。',
    '',
    `目標の職業：${input.targetJobTitle}`,
    companyLine,
    '',
    '【現在の技術スタック（Lv.1=基礎 / Lv.2=制作 / Lv.3=得意）】',
    skillsText,
    '',
    '【不足・伸ばしたいスキル】',
    missingText,
    '',
    '【出力ルール】',
    '- 全体で400〜700文字程度に簡潔にまとめること',
    '- 以下の見出し構成で箇条書きを使い読みやすくすること',
    '  1. 今のあなたの強み',
    '  2. 次に学ぶべき3ステップ',
    '  3. おすすめのポートフォリオ・制作物アイデア1つ',
    '  4. 目標企業タイプ／新卒就活で意識したいポイント',
    '- 企業の最新採用条件を断定せず、一般的な傾向に基づく参考アドバイスとして記述すること',
  ].join('\n');
}

/**
 * 指定ミリ秒後にタイムアウト例外を発生させる Promise を返す。
 *
 * @param {number} timeoutMs - タイムアウト時間（ミリ秒）
 * @returns {{ promise: Promise<never>; timer: NodeJS.Timeout }} タイムアウト Promise と解除用タイマーID
 * @throws {never} この関数自体は例外を送出しない（返された promise が reject する）
 */
function createTimeout(timeoutMs: number): {
  promise: Promise<never>;
  timer: NodeJS.Timeout;
} {
  let timer!: NodeJS.Timeout;
  const promise = new Promise<never>((_resolve, reject) => {
    timer = setTimeout(() => {
      reject(new Error('Gemini API の応答がタイムアウトしました（15秒）。'));
    }, timeoutMs);
  });
  return { promise, timer };
}

/**
 * `@google/genai` SDK を呼び出して個別学習アドバイス文章を生成する。
 *
 * @param {CareerAdvicePromptInput} input - 個人情報を含まないスキル・目標データ
 * @returns {Promise<string>} 生成されたアドバイス本文（前後空白トリム済み）
 * @throws {Error} 環境変数未設定、API 通信エラー、タイムアウト、または応答テキストが空の場合に送出する
 */
export async function generateCareerAdvice(
  input: CareerAdvicePromptInput
): Promise<string> {
  const { apiKey, model } = getGeminiConfig();
  const ai = new GoogleGenAI({ apiKey });
  const prompt = buildCareerAdvicePrompt(input);

  const timeout = createTimeout(GEMINI_TIMEOUT_MS);
  try {
    const response = await Promise.race([
      ai.models.generateContent({
        model,
        contents: prompt,
      }),
      timeout.promise,
    ]);

    const adviceText = response.text?.trim() ?? '';
    if (!adviceText) {
      throw new Error('Gemini API から空のレスポンスが返りました。');
    }
    return adviceText;
  } finally {
    // 先に成功・失敗した場合でもタイマーが裏に残り続けないよう必ず解除する
    clearTimeout(timeout.timer);
  }
}
