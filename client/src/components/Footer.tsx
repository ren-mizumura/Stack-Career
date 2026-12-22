/**
 * アプリ全体の共通フッターコンポーネント。
 * アプリ名と「参考目安である旨」の短い案内を表示する。
 *
 * @returns {JSX.Element} フッターの JSX 要素
 * @throws {never} 例外は送出しない
 */
export function Footer() {
  return (
    <footer className="mt-16 border-t border-slate-200 bg-white">
      <div className="max-w-5xl mx-auto px-4 sm:px-6 py-6 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-slate-500">
        <p className="font-medium text-slate-600">
          StackCareer（仮称）— 学生・初学者のためのキャリア診断アプリ
        </p>
        <p>※ 掲載している職業条件・企業目安は一般的な傾向に基づく参考情報です</p>
      </div>
    </footer>
  );
}
