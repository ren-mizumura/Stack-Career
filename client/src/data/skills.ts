import type { Skill, SkillCategoryMeta } from '../types';

/**
 * 技術スタックのカテゴリ定義（6カテゴリ）
 * 並び順がそのままスキル選択画面のタブ順になる。
 */
export const SKILL_CATEGORIES: SkillCategoryMeta[] = [
  {
    id: 'frontend',
    label: 'フロントエンド',
    description: 'ブラウザ上でユーザーが直接見て操作する画面側の技術',
  },
  {
    id: 'backend',
    label: 'バックエンド',
    description: 'サーバー側で処理やAPI・業務ロジックを担当する技術',
  },
  {
    id: 'database',
    label: 'データベース',
    description: 'データを整理して永続的に保存・検索する技術',
  },
  {
    id: 'infra',
    label: 'インフラ・クラウド',
    description: 'アプリを公開・運用・自動化するための基盤技術',
  },
  {
    id: 'mobile',
    label: 'モバイル',
    description: 'iOS / Android アプリを開発するための技術',
  },
  {
    id: 'tools',
    label: '開発ツール・その他',
    description: 'テスト・デザイン・ゲーム・データ/AI分野の関連技術',
  },
];

/**
 * 初期マスターデータ：技術スタック一覧（6カテゴリ・計42種類）
 * ロジックから完全に分離しているため、要素を追加するだけで診断候補を増やせる。
 */
export const SKILLS: Skill[] = [
  // --- フロントエンド（8種） ---
  {
    id: 'html',
    name: 'HTML',
    category: 'frontend',
    description: 'Webページの構造（見出し・本文・フォームなど）を作る言語',
  },
  {
    id: 'css',
    name: 'CSS',
    category: 'frontend',
    description: 'Webページの配色・余白・レイアウトを整えるスタイル言語',
  },
  {
    id: 'javascript',
    name: 'JavaScript',
    category: 'frontend',
    description: 'Webページに動きや対話的な処理を追加する言語',
  },
  {
    id: 'typescript',
    name: 'TypeScript',
    category: 'frontend',
    description: 'JavaScript に型を追加し、大規模開発でも安全に書ける言語',
  },
  {
    id: 'react',
    name: 'React',
    category: 'frontend',
    description: '部品（コンポーネント）単位で画面を作る定番ライブラリ',
  },
  {
    id: 'vuejs',
    name: 'Vue.js',
    category: 'frontend',
    description: '学習しやすく国内採用も多いフロントエンドフレームワーク',
  },
  {
    id: 'nextjs',
    name: 'Next.js',
    category: 'frontend',
    description: 'React を基盤にルーティングやサーバー処理も扱える枠組み',
  },
  {
    id: 'tailwindcss',
    name: 'Tailwind CSS',
    category: 'frontend',
    description: 'クラス名を組み合わせて素早くデザインできるCSSツール',
  },

  // --- バックエンド（10種） ---
  {
    id: 'nodejs',
    name: 'Node.js',
    category: 'backend',
    description: 'サーバー側で JavaScript / TypeScript を動かす実行環境',
  },
  {
    id: 'express',
    name: 'Express',
    category: 'backend',
    description: 'Node.js でシンプルに REST API を作れる軽量枠組み',
  },
  {
    id: 'python',
    name: 'Python',
    category: 'backend',
    description: 'Web開発からデータ分析・AIまで幅広く使われる人気言語',
  },
  {
    id: 'django',
    name: 'Django',
    category: 'backend',
    description: '認証や管理画面などが揃った Python の高機能枠組み',
  },
  {
    id: 'fastapi',
    name: 'FastAPI',
    category: 'backend',
    description: '高速で自動ドキュメント生成もできる Python のAPI枠組み',
  },
  {
    id: 'php',
    name: 'PHP',
    category: 'backend',
    description: 'WebサイトやCMS構築で長年広く使われている言語',
  },
  {
    id: 'laravel',
    name: 'Laravel',
    category: 'backend',
    description: '国内のWeb受託・自社開発で人気の PHP フレームワーク',
  },
  {
    id: 'ruby',
    name: 'Ruby / Rails',
    category: 'backend',
    description: 'スタートアップ等で素早くWebサービスを作る際によく使われる',
  },
  {
    id: 'java',
    name: 'Java',
    category: 'backend',
    description: '大規模業務システムや金融・SIer案件で定番の堅牢な言語',
  },
  {
    id: 'go',
    name: 'Go',
    category: 'backend',
    description: '高速処理とシンプルさが魅力でメガベンチャー採用が多い言語',
  },

  // --- データベース（6種） ---
  {
    id: 'sql',
    name: 'SQL基礎',
    category: 'database',
    description: 'テーブルの作成・検索・集計などDB操作の基本言語',
  },
  {
    id: 'mysql',
    name: 'MySQL',
    category: 'database',
    description: 'Webサービス開発で広く普及しているリレーショナルDB',
  },
  {
    id: 'postgresql',
    name: 'PostgreSQL',
    category: 'database',
    description: 'Neon等でも採用される高機能なリレーショナルDB',
  },
  {
    id: 'sqlite',
    name: 'SQLite',
    category: 'database',
    description: '軽量で学習・小規模アプリ・モバイルに便利なDB',
  },
  {
    id: 'mongodb',
    name: 'MongoDB',
    category: 'database',
    description: 'JSONに近い形で柔軟にデータを保存するNoSQLデータベース',
  },
  {
    id: 'redis',
    name: 'Redis',
    category: 'database',
    description: 'キャッシュや高速な一時データ保持に使われるインメモリDB',
  },

  // --- インフラ・クラウド（8種） ---
  {
    id: 'git',
    name: 'Git / GitHub',
    category: 'infra',
    description: 'コードの変更履歴管理やチーム開発に必須のツール',
  },
  {
    id: 'linux',
    name: 'Linux',
    category: 'infra',
    description: 'サーバー運用で基本となるOS・コマンド操作知識',
  },
  {
    id: 'docker',
    name: 'Docker',
    category: 'infra',
    description: '開発環境やアプリをコンテナ化してどこでも同じに動かす技術',
  },
  {
    id: 'github-actions',
    name: 'GitHub Actions',
    category: 'infra',
    description: 'テストやデプロイを自動化する CI/CD ツール',
  },
  {
    id: 'aws',
    name: 'AWS',
    category: 'infra',
    description: '国内シェアが非常に高い代表的なクラウドサービス',
  },
  {
    id: 'gcp',
    name: 'GCP',
    category: 'infra',
    description: 'データ分析やAI連携にも強い Google のクラウド基盤',
  },
  {
    id: 'vercel',
    name: 'Vercel',
    category: 'infra',
    description: 'フロントエンドやサーバーレスAPIを手軽に公開できる基盤',
  },
  {
    id: 'terraform',
    name: 'Terraform',
    category: 'infra',
    description: 'インフラ構成をコードで自動管理する IaC ツール',
  },

  // --- モバイル（4種） ---
  {
    id: 'swift',
    name: 'Swift',
    category: 'mobile',
    description: 'iPhone / iPad アプリを作るための Apple 公式言語',
  },
  {
    id: 'kotlin',
    name: 'Kotlin',
    category: 'mobile',
    description: 'Android アプリ開発で標準となっているモダンな言語',
  },
  {
    id: 'flutter',
    name: 'Flutter',
    category: 'mobile',
    description: '1つのコードで iOS / Android 両対応できる人気枠組み',
  },
  {
    id: 'react-native',
    name: 'React Native',
    category: 'mobile',
    description: 'React の知識でスマホアプリを開発できる枠組み',
  },

  // --- 開発ツール・その他（6種） ---
  {
    id: 'figma',
    name: 'Figma',
    category: 'tools',
    description: 'UIデザインや画面ワイヤーフレームを共同編集するツール',
  },
  {
    id: 'testing',
    name: 'Jest / Playwright',
    category: 'tools',
    description: '単体テストやブラウザ自動操作（E2E）テストのツール',
  },
  {
    id: 'algorithms',
    name: 'アルゴリズム / CS基礎',
    category: 'tools',
    description: 'データ構造・計算量・ネットワークなど情報科学の基礎力',
  },
  {
    id: 'ml-libs',
    name: '機械学習ライブラリ',
    category: 'tools',
    description: 'PyTorch / scikit-learn / pandas などデータ・AI用ツール',
  },
  {
    id: 'unity',
    name: 'Unity / C#',
    category: 'tools',
    description: '2D・3Dゲーム開発で広く採用されているゲームエンジンと言語',
  },
  {
    id: 'cpp',
    name: 'C++',
    category: 'tools',
    description: 'コンシューマーゲームや高速処理が求められる分野で定番の言語',
  },
];
