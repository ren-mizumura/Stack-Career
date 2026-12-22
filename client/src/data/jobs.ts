import type { Job } from '../types';

/**
 * 初期マスターデータ：対象職業一覧（10職種）
 * requiredSkills の skillId はすべて skills.ts に存在する ID を参照する。
 */
export const JOBS: Job[] = [
  {
    id: 'frontend',
    title: 'フロントエンドエンジニア',
    summary: 'ユーザーが直接見て触るWeb画面と快適な操作体験をつくる仕事',
    description:
      'Webアプリやサービスの画面側（ブラウザ上で動く部分）を設計・実装する職種です。デザインを忠実に再現するだけでなく、スマホ対応や操作の分かりやすさ、表示速度の改善まで幅広く関わります。',
    mainTasks: [
      'デザインデータをもとにした画面・UIコンポーネントの実装',
      'バックエンドAPIと連携したデータ取得・状態管理',
      'レスポンシブ対応やアクセシビリティ・表示速度の改善',
    ],
    learningTips: [
      'まずは HTML / CSS / JavaScript で動きのある画面を作ってみよう',
      'React と TypeScript で自分のポートフォリオアプリを完成させると強い',
      'Git / GitHub で変更履歴を管理し、Vercel 等で公開まで体験しよう',
    ],
    requiredSkills: [
      { skillId: 'html', targetLevel: 2, priority: 'core' },
      { skillId: 'css', targetLevel: 2, priority: 'core' },
      { skillId: 'javascript', targetLevel: 2, priority: 'core' },
      { skillId: 'typescript', targetLevel: 2, priority: 'core' },
      { skillId: 'react', targetLevel: 2, priority: 'core' },
      { skillId: 'tailwindcss', targetLevel: 1, priority: 'plus' },
      { skillId: 'git', targetLevel: 1, priority: 'plus' },
    ],
  },
  {
    id: 'backend',
    title: 'バックエンドエンジニア',
    summary: 'データの保存・認証・APIなどサービスの「裏側と土台」をつくる仕事',
    description:
      'ログイン機能やデータ保存、外部サービスとの連携など、Webアプリを支えるサーバー側の仕組みを設計・開発する職種です。安全性（セキュリティ）や処理速度、データベース設計の力が重視されます。',
    mainTasks: [
      'REST API の設計・実装とエラーハンドリング',
      'データベース（テーブル・インデックス）の設計と最適化',
      '認証・認可やセキュリティ対策、自動テストの整備',
    ],
    learningTips: [
      '得意な言語を1つ決め（Node.js / Python / Java / Go など）、API を自作しよう',
      'SQL の基本操作（CRUD・JOIN）とパスワードハッシュ化の仕組みを押さえよう',
      'Postman や curl で自分のAPIをテストする習慣をつけると理解が深まる',
    ],
    requiredSkills: [
      { skillId: 'nodejs', targetLevel: 2, priority: 'core' },
      { skillId: 'express', targetLevel: 2, priority: 'core' },
      { skillId: 'sql', targetLevel: 2, priority: 'core' },
      { skillId: 'postgresql', targetLevel: 2, priority: 'core' },
      { skillId: 'git', targetLevel: 2, priority: 'core' },
      { skillId: 'docker', targetLevel: 1, priority: 'plus' },
      { skillId: 'linux', targetLevel: 1, priority: 'plus' },
    ],
  },
  {
    id: 'fullstack',
    title: 'フルスタックエンジニア',
    summary: '画面・サーバー・DB・公開まで1人で一気通貫してつくる仕事',
    description:
      'フロントエンドからバックエンド、データベース、クラウド公開まで幅広く担当できる職種です。スタートアップや個人開発、ハッカソンなどスピード感のある環境で特に重宝されます。',
    mainTasks: [
      '新機能の画面設計・API設計・DB設計の一貫した実装',
      'クラウドへのデプロイと運用トラブルの初期対応',
      '技術選定や開発効率化の仕組みづくり',
    ],
    learningTips: [
      'まずは「登録・ログイン・一覧・作成・削除」が揃うWebアプリを1本公開しよう',
      'フロントとバックを両方書くことで、データ全体の流れが立体的に見えるようになる',
      'TypeScript を軸にすると、画面側とサーバー側で知識を使い回せて効率的',
    ],
    requiredSkills: [
      { skillId: 'typescript', targetLevel: 2, priority: 'core' },
      { skillId: 'react', targetLevel: 2, priority: 'core' },
      { skillId: 'nodejs', targetLevel: 2, priority: 'core' },
      { skillId: 'sql', targetLevel: 2, priority: 'core' },
      { skillId: 'git', targetLevel: 2, priority: 'core' },
      { skillId: 'nextjs', targetLevel: 1, priority: 'plus' },
      { skillId: 'vercel', targetLevel: 1, priority: 'plus' },
      { skillId: 'docker', targetLevel: 1, priority: 'plus' },
    ],
  },
  {
    id: 'mobile',
    title: 'モバイルアプリエンジニア',
    summary: '毎日手のひらで使う iOS / Android アプリを開発する仕事',
    description:
      'スマートフォン向けのネイティブアプリやクロスプラットフォームアプリを開発する職種です。通知・カメラ・オフライン動作など、スマホならではの快適な体験づくりが魅力です。',
    mainTasks: [
      'iOS / Android 画面・アニメーション・操作フローの実装',
      'バックエンドAPI連携とローカルデータ保存',
      'ストア公開・クラッシュ監視・パフォーマンス改善',
    ],
    learningTips: [
      'まずは Flutter か React Native で両方動く簡単なアプリを作ってみよう',
      'iOS 専門なら Swift、Android 専門なら Kotlin を重点的に学ぼう',
      '画面遷移・状態管理・API通信の基本は Web 開発と共通する部分が多い',
    ],
    requiredSkills: [
      { skillId: 'flutter', targetLevel: 2, priority: 'core' },
      { skillId: 'swift', targetLevel: 1, priority: 'plus' },
      { skillId: 'kotlin', targetLevel: 1, priority: 'plus' },
      { skillId: 'react-native', targetLevel: 1, priority: 'plus' },
      { skillId: 'git', targetLevel: 2, priority: 'core' },
      { skillId: 'sqlite', targetLevel: 1, priority: 'plus' },
    ],
  },
  {
    id: 'infra',
    title: 'インフラ・クラウドエンジニア',
    summary: 'サービスが止まらず安全に動き続ける土台・自動化を支える仕事',
    description:
      'サーバー・ネットワーク・クラウド環境を設計・構築し、サービスの安定稼働と開発の自動化（CI/CD）を支える職種です。多くのユーザーを支えるやりがいがあります。',
    mainTasks: [
      'AWS / GCP 上でのサーバー・DB・ネットワーク構築',
      'Docker や Terraform を用いた環境構築のコード化・自動化',
      '監視・障害対応・セキュリティ設定・コスト最適化',
    ],
    learningTips: [
      'Linux の基本コマンド（ファイル操作・権限・プロセス確認）を触って慣れよう',
      '自分のWebアプリを Docker で動かし、GitHub Actions で自動チェックしよう',
      'クラウド資格（AWS Cloud Practitioner 等）で体系的に知識を固めるのもおすすめ',
    ],
    requiredSkills: [
      { skillId: 'linux', targetLevel: 2, priority: 'core' },
      { skillId: 'docker', targetLevel: 2, priority: 'core' },
      { skillId: 'aws', targetLevel: 2, priority: 'core' },
      { skillId: 'git', targetLevel: 2, priority: 'core' },
      { skillId: 'github-actions', targetLevel: 1, priority: 'plus' },
      { skillId: 'terraform', targetLevel: 1, priority: 'plus' },
    ],
  },
  {
    id: 'data',
    title: 'データエンジニア',
    summary: '大量のデータを集めて整え、分析やAI活用ができる基盤をつくる仕事',
    description:
      'サービスから生まれるログや顧客データを収集・加工・蓄積し、ビジネス判断や機械学習に使える状態へ整備する職種です。SQL と Python、クラウドの知識が活きます。',
    mainTasks: [
      'データ収集・変換パイプライン（ETL）の設計・運用',
      'データウェアハウスの構築とクエリ高速化',
      'データ品質の監視と分析チームへのデータ提供',
    ],
    learningTips: [
      'SQL の集計（GROUP BY・ウィンドウ関数など）を重点的に練習しよう',
      'Python で CSV / JSON データを整形・可視化するミニプロジェクトを作ろう',
      'クラウドのストレージやビッグデータサービスの仕組みを知っておくと差がつく',
    ],
    requiredSkills: [
      { skillId: 'python', targetLevel: 2, priority: 'core' },
      { skillId: 'sql', targetLevel: 3, priority: 'core' },
      { skillId: 'postgresql', targetLevel: 2, priority: 'core' },
      { skillId: 'gcp', targetLevel: 1, priority: 'plus' },
      { skillId: 'docker', targetLevel: 1, priority: 'plus' },
      { skillId: 'linux', targetLevel: 1, priority: 'plus' },
    ],
  },
  {
    id: 'ai-ml',
    title: 'AI・機械学習エンジニア',
    summary: '機械学習モデルや生成AIをサービスへ組み込み価値を生む仕事',
    description:
      'データからパターンを学ぶ予測モデルや、生成AI（LLM）を活用した機能を開発・運用する職種です。プログラミング力に加え、数学・統計の基礎や実験を回す力が求められます。',
    mainTasks: [
      'データの前処理・特徴量作成・機械学習モデルの学習と評価',
      'FastAPI 等を使った推論API・生成AI連携機能の実装',
      'モデルの精度改善・継続的なモニタリング',
    ],
    learningTips: [
      'Python とデータ分析系ライブラリ（pandas / scikit-learn 等）に慣れよう',
      'Kaggle の入門課題や、生成AI API を組み込んだミニアプリ制作が効果的',
      '線形代数・確率統計の基礎を少しずつ学ぶと論文や仕組みの理解が深まる',
    ],
    requiredSkills: [
      { skillId: 'python', targetLevel: 2, priority: 'core' },
      { skillId: 'ml-libs', targetLevel: 2, priority: 'core' },
      { skillId: 'sql', targetLevel: 2, priority: 'core' },
      { skillId: 'fastapi', targetLevel: 1, priority: 'plus' },
      { skillId: 'algorithms', targetLevel: 2, priority: 'core' },
      { skillId: 'docker', targetLevel: 1, priority: 'plus' },
    ],
  },
  {
    id: 'qa',
    title: 'QA・テストエンジニア',
    summary: '品質を守り、バグを未然に防ぐ「信頼の砦」となる仕事',
    description:
      'アプリが仕様どおり安全に動くかを検証し、自動テストの仕組みを作って開発チーム全体の品質とスピードを高める職種です。ユーザー目線で細部に気づく力が強みになります。',
    mainTasks: [
      'テスト計画・テストケースの設計と実行',
      'Playwright や Jest を用いた自動テストの実装・保守',
      'GitHub Actions と連携した継続的な品質チェック運用',
    ],
    learningTips: [
      '自分の制作物で「異常な入力を入れたらどうなるか」を洗い出してみよう',
      'Jest の単体テストや Playwright の画面自動テストを書いてみると即戦力になる',
      '開発の基本（HTML / JS / SQL / Git）を知っているQAエンジニアは非常に重宝される',
    ],
    requiredSkills: [
      { skillId: 'testing', targetLevel: 2, priority: 'core' },
      { skillId: 'javascript', targetLevel: 2, priority: 'core' },
      { skillId: 'git', targetLevel: 2, priority: 'core' },
      { skillId: 'github-actions', targetLevel: 1, priority: 'plus' },
      { skillId: 'sql', targetLevel: 1, priority: 'plus' },
      { skillId: 'html', targetLevel: 1, priority: 'plus' },
    ],
  },
  {
    id: 'ui-ux',
    title: 'UI/UXエンジニア',
    summary: 'デザインの美しさと使いやすさをコードで形にする橋渡しの仕事',
    description:
      'デザイナーとエンジニアの中間に立ち、使い心地の良い画面設計（UX）とデザインシステム・フロント実装（UI）の両方を担う職種です。見た目と操作感へのこだわりが活きます。',
    mainTasks: [
      'Figma を用いたプロトタイプ作成とユーザー体験の設計',
      '再利用しやすいデザインシステム・UIコンポーネントの実装',
      'アクセシビリティ改善やアニメーション表現のブラッシュアップ',
    ],
    learningTips: [
      'Figma でワイヤーフレームを作ってから自分で React 実装までつなげてみよう',
      '余白・文字サイズ・コントラストなど基本のデザイン原則を学ぼう',
      'Tailwind CSS や Storybook を使うと部品管理の理解が一段と深まる',
    ],
    requiredSkills: [
      { skillId: 'figma', targetLevel: 2, priority: 'core' },
      { skillId: 'html', targetLevel: 2, priority: 'core' },
      { skillId: 'css', targetLevel: 2, priority: 'core' },
      { skillId: 'react', targetLevel: 2, priority: 'core' },
      { skillId: 'tailwindcss', targetLevel: 2, priority: 'core' },
      { skillId: 'typescript', targetLevel: 1, priority: 'plus' },
    ],
  },
  {
    id: 'game',
    title: 'ゲーム開発エンジニア',
    summary: 'プログラムで世界観・動き・手触りをつくり出すクリエイティブな仕事',
    description:
      '家庭用ゲームやスマホゲーム、インディーゲームの仕組み（物理・描画・操作・AI・通信）を開発する職種です。アルゴリズムやパフォーマンスチューニングの力も磨かれます。',
    mainTasks: [
      'Unity や独自エンジンを用いたゲームロジック・UIの実装',
      '処理落ちを防ぐためのフレームレート・メモリ最適化',
      'デザイナー・プランナーと協働した演出・手触りの調整',
    ],
    learningTips: [
      'まずは Unity と C# で小さな2Dゲームを「遊べる形」まで完成させよう',
      '大手ゲーム会社を目指す場合は C++ とアルゴリズム・数学基礎も強化しよう',
      'ゲームジャムやポートフォリオ動画で「動く成果物」を見せると非常に効果的',
    ],
    requiredSkills: [
      { skillId: 'unity', targetLevel: 2, priority: 'core' },
      { skillId: 'cpp', targetLevel: 2, priority: 'core' },
      { skillId: 'algorithms', targetLevel: 2, priority: 'core' },
      { skillId: 'git', targetLevel: 1, priority: 'plus' },
    ],
  },
];
