import type { CompanyType } from '../types';

/**
 * 初期マスターデータ：企業タイプ別・新卒基準（6タイプ）
 * ※公開採用情報や一般的なエンジニア採用傾向をもとにした「参考目安」です。
 *   最新の公式採用条件は各企業の採用ページで確認してください。
 */
export const COMPANY_TYPES: CompanyType[] = [
  {
    id: 'mega-venture',
    name: 'Web系メガベンチャー',
    exampleCompanies: ['メルカリ', 'サイバーエージェント', 'LINEヤフー', 'DeNA'],
    summary:
      '自社で大規模なWebサービスやアプリを運営しており、技術力と「自分で課題を見つけて作り切る力」が高く評価される傾向があります。',
    portfolioTips: [
      'インターネットに公開済みで、設計意図や技術選定理由を語れるオリジナルWebアプリ',
      'GitHub の README に構成図・工夫点・改善ログが整理されていること',
      'テスト導入やパフォーマンス改善など「品質を意識した実装」があると高評価',
    ],
    internshipTips: [
      '1〜4週間程度の実践型（就業型）インターン参加経験があると大きな強み',
      'チーム開発・ハッカソンでの Pull Request やコードレビュー経験',
    ],
    expectedSkills: [
      { skillId: 'typescript', targetLevel: 2, priority: 'core' },
      { skillId: 'react', targetLevel: 2, priority: 'core' },
      { skillId: 'go', targetLevel: 1, priority: 'plus' },
      { skillId: 'sql', targetLevel: 2, priority: 'core' },
      { skillId: 'git', targetLevel: 2, priority: 'core' },
      { skillId: 'docker', targetLevel: 2, priority: 'core' },
      { skillId: 'algorithms', targetLevel: 2, priority: 'core' },
    ],
  },
  {
    id: 'sier',
    name: '大手SIer・ITコンサル系',
    exampleCompanies: ['NTTデータ', '野村総合研究所', '富士通', 'NEC'],
    summary:
      '金融・公共・社会インフラなどの大規模システムを上流工程（要件定義・設計）から担います。基礎学力・論理的思考・チーム協調性が重視される傾向です。',
    portfolioTips: [
      '要件定義書・設計書・ER図まで丁寧にドキュメント化した制作物',
      'Java や Python・SQL を使った堅実な業務系Webアプリ（CRUD＋認証）',
    ],
    internshipTips: [
      '複数人での課題解決型ワーク・プロジェクト体験（役割分担や進行管理）',
      '基本情報技術者・応用情報技術者など体系的な資格学習との相性も良い',
    ],
    expectedSkills: [
      { skillId: 'java', targetLevel: 2, priority: 'core' },
      { skillId: 'sql', targetLevel: 2, priority: 'core' },
      { skillId: 'linux', targetLevel: 1, priority: 'plus' },
      { skillId: 'git', targetLevel: 1, priority: 'core' },
      { skillId: 'aws', targetLevel: 1, priority: 'plus' },
      { skillId: 'algorithms', targetLevel: 1, priority: 'plus' },
    ],
  },
  {
    id: 'big-tech',
    name: '外資系メガテック',
    exampleCompanies: ['Google', 'Microsoft', 'Amazon'],
    summary:
      '特定フレームワークの経験以上に、アルゴリズム・データ構造・計算量などのコンピュータサイエンス（CS）基礎力と英語での技術読解力が重視される傾向があります。',
    portfolioTips: [
      '計算量やスケーラビリティを意識したツール・OSSコントリビューション・研究実装',
      'コードの可読性・テスト・設計トレードオフを英語/日本語で論理的に説明できること',
    ],
    internshipTips: [
      'コーディング面接対策（LeetCode 等）を継続的に進めていること',
      '国際的な開発コミュニティ活動や英語ドキュメントでの学習経験',
    ],
    expectedSkills: [
      { skillId: 'algorithms', targetLevel: 3, priority: 'core' },
      { skillId: 'python', targetLevel: 2, priority: 'core' },
      { skillId: 'cpp', targetLevel: 2, priority: 'plus' },
      { skillId: 'linux', targetLevel: 2, priority: 'core' },
      { skillId: 'git', targetLevel: 2, priority: 'core' },
      { skillId: 'testing', targetLevel: 2, priority: 'core' },
    ],
  },
  {
    id: 'game-major',
    name: '大手ゲーム開発企業',
    exampleCompanies: ['任天堂', 'カプコン', 'スクウェア・エニックス', 'バンダイナムコ'],
    summary:
      '高い技術力と「遊びの面白さ・手触り」へのこだわりが両立する分野です。C++ や Unity / C# に加え、数学・物理・描画の基礎が評価される傾向があります。',
    portfolioTips: [
      '実際に遊べるオリジナルゲーム作品＋見どころを1〜2分にまとめたプレイ動画',
      'メモリ管理・当たり判定・演出など「自分で工夫した技術ポイント」の解説',
    ],
    internshipTips: [
      'ゲームジャムやサークルでの複数人ゲーム制作（職種間の連携経験）',
      '専門学校・大学での3Dグラフィックスやシェーダー等の制作実績',
    ],
    expectedSkills: [
      { skillId: 'cpp', targetLevel: 2, priority: 'core' },
      { skillId: 'unity', targetLevel: 2, priority: 'core' },
      { skillId: 'algorithms', targetLevel: 2, priority: 'core' },
      { skillId: 'git', targetLevel: 2, priority: 'core' },
    ],
  },
  {
    id: 'major-enterprise',
    name: '大手事業会社・EC・プラットフォーム系',
    exampleCompanies: ['楽天グループ', 'リクルート', 'ソニーグループ'],
    summary:
      '巨大な顧客基盤と多様な事業を持ち、Web開発・クラウド・データ活用など幅広い職種が募集されます。技術力と事業インパクトへの関心が評価される傾向です。',
    portfolioTips: [
      '実際のユーザー課題を想定して設計・公開したWebサービス（UI＋API＋DB）',
      'データ分析や自動化など、業務・生活の効率化につながる取り組み',
    ],
    internshipTips: [
      '事業企画〜開発までを短期間で経験するハッカソン・実践インターン',
      '英語ドキュメント読解や多様なバックグラウンドのメンバーとの協働経験',
    ],
    expectedSkills: [
      { skillId: 'javascript', targetLevel: 2, priority: 'core' },
      { skillId: 'python', targetLevel: 2, priority: 'core' },
      { skillId: 'sql', targetLevel: 2, priority: 'core' },
      { skillId: 'aws', targetLevel: 1, priority: 'plus' },
      { skillId: 'git', targetLevel: 2, priority: 'core' },
      { skillId: 'algorithms', targetLevel: 2, priority: 'core' },
    ],
  },
  {
    id: 'saas-startup',
    name: '自社開発スタートアップ・SaaS企業',
    exampleCompanies: ['マネーフォワード', 'freee', 'SmartHR'],
    summary:
      'ユーザーに価値を届けるためのプロダクト開発力と、変化の速い環境で学び続ける自走力が重視されます。モダンなWeb技術とテスト文化への理解が強みになります。',
    portfolioTips: [
      '認証・DB・外部API連携を備えた実用的なWebアプリ（まさに今回の制作物のような構成）',
      '継続的な機能追加や改善ログが GitHub のコミット履歴に残っていること',
    ],
    internshipTips: [
      '長期インターンや学生アルバイトでの実務開発経験があると非常に有利',
      'Ruby on Rails / TypeScript / React / Go などモダンな技術コミュニティへの参加',
    ],
    expectedSkills: [
      { skillId: 'typescript', targetLevel: 2, priority: 'core' },
      { skillId: 'react', targetLevel: 2, priority: 'core' },
      { skillId: 'ruby', targetLevel: 1, priority: 'plus' },
      { skillId: 'sql', targetLevel: 2, priority: 'core' },
      { skillId: 'testing', targetLevel: 1, priority: 'plus' },
      { skillId: 'git', targetLevel: 2, priority: 'core' },
    ],
  },
];
