import type { SkillLevel, UserSkillSelection } from '../types';

/** sessionStorage に保存する際のキー名 */
const SELECTIONS_STORAGE_KEY = 'stack_career_selections_v1';

/**
 * 読み込んだ値が正しい UserSkillSelection 型かどうかを検証する型ガード関数。
 *
 * @param {unknown} value - JSON.parse 直後の未検証の値
 * @returns {boolean} 有効な UserSkillSelection であれば true
 * @throws {never} 例外は送出しない
 */
function isValidSelection(value: unknown): value is UserSkillSelection {
  if (typeof value !== 'object' || value === null) {
    return false;
  }
  const candidate = value as Record<string, unknown>;
  const validLevel: SkillLevel[] = [1, 2, 3];
  return (
    typeof candidate.skillId === 'string' &&
    candidate.skillId.length > 0 &&
    typeof candidate.level === 'number' &&
    validLevel.includes(candidate.level as SkillLevel)
  );
}

/**
 * 選択中の技術スタック一覧をブラウザの sessionStorage に一時保存する。
 * ページ再読み込み（F5）時に診断結果が消えるのを防ぐために使う。
 *
 * @param {UserSkillSelection[]} selections - 保存する技術スタック選択一覧
 * @returns {void} 戻り値なし
 * @throws {never} 例外は送出しない（プライベートブラウジング等の書込失敗時は警告ログのみ）
 */
export function saveSelectionsToSession(selections: UserSkillSelection[]): void {
  try {
    sessionStorage.setItem(SELECTIONS_STORAGE_KEY, JSON.stringify(selections));
  } catch (err) {
    console.warn('sessionStorage への保存に失敗しました:', err);
  }
}

/**
 * sessionStorage から前回の技術スタック選択一覧を読み込む。
 * 保存データが存在しない・破損している場合は安全に空配列を返す。
 *
 * @returns {UserSkillSelection[]} 検証済みの技術スタック選択一覧（失敗時は空配列）
 * @throws {never} 例外は送出しない（JSON破損・アクセス拒否時は空配列へフォールバック）
 */
export function loadSelectionsFromSession(): UserSkillSelection[] {
  try {
    const raw = sessionStorage.getItem(SELECTIONS_STORAGE_KEY);
    if (!raw) {
      return [];
    }
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) {
      return [];
    }
    return parsed.filter(isValidSelection);
  } catch (err) {
    console.warn('sessionStorage からの読み込みに失敗しました:', err);
    return [];
  }
}

/**
 * sessionStorage に保存されている技術スタック選択一覧を削除する。
 *
 * @returns {void} 戻り値なし
 * @throws {never} 例外は送出しない（削除失敗時は警告ログのみ）
 */
export function clearSelectionsFromSession(): void {
  try {
    sessionStorage.removeItem(SELECTIONS_STORAGE_KEY);
  } catch (err) {
    console.warn('sessionStorage の削除に失敗しました:', err);
  }
}
