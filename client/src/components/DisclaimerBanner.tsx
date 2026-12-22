import { Info } from 'lucide-react';

/** DisclaimerBanner の Props 型 */
interface DisclaimerBannerProps {
  /** 表示する免責・注記メッセージ（省略時は標準メッセージを表示） */
  message?: string;
}

/**
 * 企業名・新卒基準データやAIアドバイスが「参考目安」であることを伝える注記バナー。
 *
 * @param {DisclaimerBannerProps} props - 表示メッセージを含む Props
 * @returns {JSX.Element} 免責注記バナーの JSX 要素
 * @throws {never} 例外は送出しない
 */
export function DisclaimerBanner({
  message = '掲載している企業タイプ別の新卒基準・企業例は、公開採用情報や一般的な傾向をもとにした参考目安です。最新の公式採用条件は各企業の採用ページでご確認ください。',
}: DisclaimerBannerProps) {
  return (
    <div
      className="flex items-start gap-2.5 rounded-2xl bg-sky-50 border border-sky-200 px-4 py-3 text-xs sm:text-sm text-sky-900 leading-relaxed"
      role="note"
    >
      <Info className="w-4 h-4 mt-0.5 shrink-0 text-sky-600" />
      <p>{message}</p>
    </div>
  );
}
