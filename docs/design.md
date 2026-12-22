# 設計書（StackCareer）

## 1. 文書情報・設計方針

| 項目 | 内容 |
| --- | --- |
| アプリ名（仮称） | `StackCareer`（後から変更可能） |
| バージョン | `1.0 (Draft)` |
| 作成日 | 2026-12-19 |
| 参照文書 | [requirements.md](file:///c:/Users/x42sl/Documents/ipro/ipro_後期自由制作/docs/requirements.md)（`v1.2`） |
| 対象フェーズ | 設計（次フェーズ：実装手順書 → 実装） |
| 参考環境 | 過去プロジェクト `my-express-site`（`Express + pg + @google/genai + Vercel + Neon`） |

### 1.1 基本設計方針
1. **使い慣れた基盤の最大活用**：過去プロジェクト（`my-express-site`）で運用実績のある `Express`・`TypeScript`・`pg`（`Pool` 接続）・`@google/genai`・`Neon`・`Vercel` の組み合わせをそのまま引き継ぎ、学習コストと環境トラブルを抑えます。
2. **分かりやすいフロントエンド構成**：`React`（`Vite`）＋ `Tailwind CSS` を用いて、トップページからすぐ技術スタックを選んで診断できるシンプルかつ親しみやすいカジュアルなUIを構築します。
3. **ロジックとデータの分離**：職業・技術・企業タイプ別の新卒基準データを独立したデータファイルにまとめ、コードの計算ロジックを変更せずにデータを増減できるようにします。
4. **安全性とコスト管理の徹底**：パスワードは `bcryptjs` でハッシュ化し、生成AIの API キーはサーバー側の環境変数のみに置きます。AIアドバイスにはログイン必須＆1日3回までの制限を設けます。

---

## 2. システムアーキテクチャ・技術スタック

### 2.1 全体構成図

```mermaid
flowchart LR
    User["ユーザー（PC・スマホのブラウザ）"]
    FE["React + Vite（静的フロントエンド）"]
    Proxy["Vercel ルーティング（/api/* を振分け）"]
    API["Express API（Serverless Function）"]
    DB["Neon PostgreSQL（pg Pool 接続）"]
    AI["Google Gemini API（@google/genai）"]

    User --> FE
    FE -->|"画面表示（静的ファイル）"| Proxy
    FE -->|"REST API 通信（Cookie付き）"| Proxy
    Proxy -->|"/api/*"| API
    API -->|"SQL クエリ（SSL接続）"| DB
    API -->|"AIアドバイス生成リクエスト"| AI
```

### 2.2 採用技術一覧

| 領域 | 採用技術・パッケージ | 主な役割・選定理由 |
| --- | --- | --- |
| フロントエンド | `React` ＋ `Vite` ＋ `TypeScript` | 高速な開発サーバーと **型安全**（データの種類ミスを実行前に防ぐ仕組み）を両立。 |
| スタイリング | `Tailwind CSS` ＋ `lucide-react` | 丸みのある明るいカードやアイコンを素早く実装でき、レスポンシブ対応が容易。 |
| 画面遷移 | `React Router`（`react-router-dom`） | `/`・`/result`・`/auth`・`/mypage` のURLルーティングをシンプルに管理。 |
| バックエンド | `Express`（`v5`系）＋ `TypeScript` | 過去プロジェクト（`my-express-site`）と同じで扱いやすく、REST API を分かりやすく設計可能。 |
| データベース | `Neon`（PostgreSQL）＋ `pg` | 過去プロジェクトと同じ `Pool` 接続と `sql/` ファイル管理を踏襲。無料枠で運用可能。 |
| 認証 | `bcryptjs` ＋ `jsonwebtoken` ＋ `cookie-parser` | パスワードのハッシュ化と、サーバーレス環境に適したトークン認証（JWT）を実装。 |
| 生成AI | `@google/genai`（Google Gemini API） | 過去プロジェクトと同じ公式 SDK を利用。無料枠で開発・テスト可能。 |
| 公開基盤 | `Vercel` | フロントエンドの静的配信と `/api/*` の Express 実行を1つのプロジェクトで無料公開可能。 |

### 2.3 認証方式の設計意図（なぜ `Auth.js` ではなく `bcryptjs + JWT` なのか）
- 要件検討時に候補へ挙げた `Auth.js`（旧 `NextAuth.js`）は、主に `Next.js` 向けに作られた認証ライブラリです。
- 今回はバックエンドに **`Express`**、公開先に **`Vercel`**（アクセスごとに起動する **サーバーレス**：常時起動サーバーを自分で管理しない実行方式）を採用するため、サーバーメモリ上にログイン状態を置くセッション方式では処理が切り替わった際にログインが切れてしまいます。
- そのため、ログイン成功時に **JWT**（JSON Web Token：ユーザーIDなどを暗号署名した証明データ）を発行し、**`HttpOnly` Cookie**（JavaScript から直接読み取れない安全な Cookie）に保存する方式を採用します。これにより、`Neon` 側は `users` テーブル1つだけでシンプルかつ安全に認証を実現できます。

---

## 3. ディレクトリ構成・ルーティング設計

### 3.1 フォルダ構成案

```text
ipro_後期自由制作/
├── client/                         # フロントエンド（React + Vite）
│   ├── index.html
│   ├── vite.config.ts              # 開発用 /api プロキシ設定
│   ├── package.json
│   └── src/
│       ├── main.tsx
│       ├── App.tsx                 # URLルーティング定義
│       ├── index.css               # Tailwind CSS 読み込み
│       ├── types/
│       │   └── index.ts            # 共通の型定義（Skill, Job, CompanyType など）
│       ├── data/                   # 判定ロジックから分離したマスターデータ
│       │   ├── skills.ts           # 技術スタック（6カテゴリ・約40種）
│       │   ├── jobs.ts             # 対象職業（約10職種）
│       │   └── companyTypes.ts     # 企業タイプ別・新卒基準（6タイプ）
│       ├── lib/
│       │   ├── matcher.ts          # 均等配点のマッチ度計算＆ギャップ比較ロジック
│       │   └── api.ts              # Express API を呼び出す共通関数（fetch ラッパー）
│       ├── contexts/
│       │   └── AuthContext.tsx     # ログイン状態の共有管理
│       ├── components/             # 再利用可能なUI部品
│       │   ├── Header.tsx
│       │   ├── Footer.tsx
│       │   ├── SkillSelector.tsx   # カテゴリ別技術選択＋習熟度ボタン
│       │   ├── JobCard.tsx         # マッチ度・不足スキル表示カード
│       │   ├── JobDetailModal.tsx  # 職業詳細モーダル
│       │   ├── CompanyGapSection.tsx # 企業タイプ別・新卒基準ギャップ比較
│       │   ├── AiAdvicePanel.tsx   # AIアドバイス実行・回数表示・結果表示
│       │   └── DisclaimerBanner.tsx # 参考目安・AI生成の免責注記
│       └── pages/
│           ├── HomePage.tsx        # `/` トップ兼スキル入力画面
│           ├── ResultPage.tsx      # `/result` 診断結果＋企業比較タブ
│           ├── AuthPage.tsx        # `/auth` ログイン・新規登録画面
│           └── MyPage.tsx          # `/mypage` 診断履歴一覧・再閲覧・削除
├── server/                         # バックエンド（Express + TypeScript）
│   ├── src/
│   │   ├── app.ts                  # Express アプリ本体（ローカル・Vercel共用）
│   │   ├── index.ts                # ローカル開発用起動エントリ（port 3001）
│   │   ├── db.ts                   # Neon PostgreSQL 接続（pg Pool）
│   │   ├── env.ts                  # 環境変数の検証・読み込み
│   │   ├── middleware/
│   │   │   └── requireAuth.ts      # JWT Cookie 検証ミドルウェア
│   │   ├── routes/
│   │   │   ├── auth.ts             # 認証API（/api/auth/*）
│   │   │   ├── histories.ts        # 診断履歴API（/api/histories/*）
│   │   │   └── ai.ts               # 生成AIアドバイスAPI（/api/ai/*）
│   │   └── services/
│   │       └── gemini.ts           # @google/genai 呼び出し処理
│   ├── tsconfig.json
│   └── package.json
├── api/
│   └── index.ts                    # Vercel Serverless Function の入口（server/src/app.ts を公開）
├── sql/
│   └── schema.sql                  # Neon テーブル定義 SQL
├── docs/
│   ├── requirements.md             # 要件定義書
│   ├── design.md                   # 本書（設計書）
│   └── implementation_guide.md     # 実装手順書（次フェーズ作成）
├── .env.example                    # 必要な環境変数の見本（値は空でGit管理）
├── .gitignore                      # .env・node_modules・dist などを除外
└── vercel.json                     # 本番ビルド・ルーティング設定
```

### 3.2 ローカル開発と本番（Vercel）のルーティング設計
フロントエンドとバックエンドを別々のURLで動かすと **CORS**（異なるドメイン間の通信をブラウザが制限する仕組み）の設定や Cookie 送信が複雑になります。これを避けるため、どちらも **同じオリジン（同じURLの `/api/*`）** で通信できる構成にします。

| 環境 | フロントエンド | `/api/*` の振り分け先 | 仕組み |
| --- | --- | --- | --- |
| ローカル開発 | `http://localhost:5173`（Vite） | `http://localhost:3001`（Express） | `client/vite.config.ts` の **プロキシ**（通信を裏側で中継する設定）を利用。 |
| 本番（Vercel） | `https://<app>.vercel.app`（`client/dist`） | `api/index.ts`（Express Serverless） | `vercel.json` の `rewrites` で `/api/(.*)` を `/api/index` へ、それ以外を `/index.html`（React Router 用）へ振り分け。 |

---

## 4. 画面設計・画面遷移・コンポーネント構成

### 4.1 画面遷移図

```mermaid
flowchart TD
    Home["/ トップ兼スキル入力画面"]
    Result["/result 診断結果画面"]
    Modal["職業詳細モーダル"]
    TabCompany["企業タイプ比較タブ"]
    AiPanel["AIアドバイス実行エリア"]
    Auth["/auth 新規登録・ログイン画面"]
    MyPage["/mypage マイページ（診断履歴）"]

    Home -->|"診断する（1つ以上選択）"| Result
    Result -->|"職業カードの詳細ボタン"| Modal
    Result -->|"タブ切替"| TabCompany
    Result -->|"アドバイス生成（ログイン時）"| AiPanel
    TabCompany -->|"アドバイス生成（ログイン時）"| AiPanel
    Result -->|"保存・AI利用（未ログイン時）"| Auth
    Home -->|"ヘッダー：ログイン"| Auth
    Home -->|"ヘッダー：マイページ（ログイン時）"| MyPage
    Auth -->|"ログイン・登録成功"| MyPage
    MyPage -->|"履歴を選択して再閲覧"| Result
    Result -->|"もう一度診断する"| Home
```

### 4.2 画面一覧とURL設計

| URL | 画面ID | 画面名 | 主な機能・UI要素 | 権限 |
| --- | --- | --- | --- | --- |
| `/` | `SCR-01` | トップ兼スキル入力画面 | 短いキャッチコピー・利用ステップ案内、カテゴリ切替タブ付き技術選択カード、習熟度（`Lv.1` / `Lv.2` / `Lv.3`）ボタン、画面下部の固定サマリーバー（選択数・一括リセット・「診断する」ボタン）。 | 全員（ゲスト可） |
| `/result` | `SCR-02` / `SCR-03` / `SCR-06` | 診断結果画面 | タブ切替で「おすすめ職業一覧」と「企業タイプ別・新卒基準比較」を表示。職業カードクリックで **モーダル**（今の画面の上に重ねて表示する詳細ウィンドウ）が開き詳細解説を確認。AI学習アドバイス生成エリア、結果保存ボタン（ログイン誘導含む）、免責注記を配置。 | 全員（保存・AIのみログイン必須） |
| `/auth` | `SCR-04` | 新規登録／ログイン画面 | タブまたはリンクで「ログイン」と「新規登録」を切替。メールアドレス・パスワード入力、クライアント＆サーバーのバリデーションエラー表示。 | 未ログイン推奨 |
| `/mypage` | `SCR-05` | マイページ（診断履歴） | 保存済み診断履歴を新しい順のカード一覧で表示（日時・選択スキル数・1位職業・AIアドバイス保存有無バッジ）。クリックで再閲覧、削除ボタンは確認ダイアログ付きで実行。 | ログイン必須 |

> **データ受け渡しの工夫**：`/` で選んだ技術スタックは `React Router` の `state` に加え、ブラウザの **`sessionStorage`**（タブを閉じるまでデータを一時保持する領域）にも保存します。これにより、`/result` 画面でページを再読み込み（F5）しても診断結果が消えず、未ログインで `/auth` へ移動して戻ってきた後も結果をそのまま保存できます。

### 4.3 UIデザイン方針（親しみやすいカジュアル）
- **カラーパレット案**：背景は明るいウォームホワイト系（`#F8FAFC` / `#FFFDF9`）、メインカラーは親しみやすいブルー〜ティール系（`#0EA5E9` / `#14B8A6`）、アクセント（診断ボタン・達成バッジ）は温かみのあるアンバー／オレンジ系（`#F59E0B`）。
- **質感・レイアウト**：カードは丸みのある `rounded-2xl` と控えめな影（`shadow-sm`）で整理し、初学者が迷わないよう「ステップ1 → ステップ2 → ステップ3」の短いガイド文を添えます。
- **習熟度の色分け**：`Lv.1`（基礎・入門：スカイブルー）、`Lv.2`（制作・実務：エメラルド）、`Lv.3`（得意・応用：オレンジ）。
- **免責表記（`DisclaimerBanner`）**：企業タイプ別・新卒基準とAIアドバイスのエリアに「一般的な傾向に基づく参考目安であり、最新の公式採用条件を保証するものではありません」と分かりやすく表示します。

### 4.4 主要 React コンポーネント構成

| コンポーネント名 | 役割 |
| --- | --- |
| `Header` | アプリロゴ（`/` へのリンク）、ログイン状態に応じた「ログイン」または「マイページ・ログアウト」ボタン。 |
| `SkillSelector` | カテゴリタブ、技術カード一覧、選択中カードの `Lv.1`〜`Lv.3` セグメントボタン。 |
| `JobCard` | 順位バッジ、職業名、マッチ度（`%`）とプログレスバー、習得済みスキル数・不足スキルタグ、「詳細を見る」ボタン。 |
| `JobDetailModal` | 仕事内容・主な業務・初学者の学習ポイント、必須／推奨スキルの達成状況一覧（`Esc` キー・背景クリックで閉じる）。 |
| `CompanyGapSection` | 6企業タイプの切替カード、代表企業例、ポートフォリオ・制作物・インターン目安、期待技術ごとのギャップバッジ（達成済み／レベルアップ推奨／未習得）。 |
| `AiAdvicePanel` | 対象職業・企業タイプの選択、本日の残り利用回数（例：`残り 3 / 3 回`）表示、生成ボタン、ローディング表示、アドバイス結果表示、履歴保存ボタン。 |
| `DisclaimerBanner` | 企業基準データおよびAI生成内容の免責注記。 |

---

## 5. ルールベース判定・比較ロジック詳細設計

### 5.1 職業マッチ度計算（均等配点・シンプル方式）
コードの分かりやすさと納得感を重視し、各職業に定義されたすべての必要スキル（`requiredSkills`）を **均等配点** で計算します。

1. 職業が求める各必要スキル $i$（目標習熟度 `targetLevel` $\in \{1, 2, 3\}$）について、ユーザーの選択習熟度 `userLevel`（未選択は `0`）から個別スコアを求めます。
   $$s_i = \min\left(\frac{\text{userLevel}_i}{\text{targetLevel}_i},\ 1.0\right)$$
2. すべての必要スキルの個別スコアを平均し、パーセント表示にして四捨五入します。
   $$\text{matchRate} = \operatorname{round}\left(\frac{\sum_{i=1}^{N} s_i}{N} \times 100\right)$$
3. 同率（同じ `matchRate`）の場合は、`achievedCount`（目標到達済みスキル数）が多い順 → 職業定義のID順で並べます。

#### 計算の具体例（手計算トレース）
「フロントエンドエンジニア」の必要スキルが次の4つと仮定します。
- `HTML`（目標 `Lv.2`）→ ユーザー `Lv.2`：`min(2/2, 1.0) = 1.0`（達成済み）
- `CSS`（目標 `Lv.2`）→ ユーザー `Lv.1`：`min(1/2, 1.0) = 0.5`（レベルアップ推奨）
- `JavaScript`（目標 `Lv.2`）→ ユーザー `Lv.3`：`min(3/2, 1.0) = 1.0`（達成済み・上限1.0）
- `React`（目標 `Lv.2`）→ ユーザー未選択：`0 / 2 = 0.0`（未習得）

合計スコアは `1.0 + 0.5 + 1.0 + 0.0 = 2.5`、スキル数 `N = 4` のため、
**マッチ度 = `Math.round((2.5 / 4) * 100)` = `63%`** となります。

#### 表示ラベルと不足スキル分類
| スコア範囲 | 判定ラベル |
| --- | --- |
| `80%`〜`100%` | とても近い！積極的に目指せるレベル |
| `50%`〜`79%` | いい感じ！あと少しで到達圏内 |
| `0%`〜`49%` | まずは基礎からステップアップ |

不足スキル一覧では、`priority: 'core'`（まず習得したい重要スキル）を上に、`priority: 'plus'`（あるとさらに強いスキル）を下に表示し、各スキルを以下の3状態でバッジ表示します。
- `achieved`（`userLevel >= targetLevel`）：習得済み
- `level_up`（`0 < userLevel < targetLevel`）：レベルアップ推奨（例：`Lv.1 → Lv.2`）
- `missing`（`userLevel === 0`）：未習得（目標 `Lv.X`）

### 5.2 企業タイプ別・新卒基準ギャップ比較ロジック
企業タイプ比較でも同じ `skillScore` 計算式を再利用し、学習指針をブレなく統一します。
- 期待スキルごとに `achieved` / `level_up` / `missing` の3状態へ分類し、**基準達成率（`0`〜`100%`）** を算出します。
- 結果画面では「技術ギャップ比較」に加えて、その企業タイプで重視される **ポートフォリオ・制作物・インターン経験の目安** をチェックリスト形式で表示します。

---

## 6. マスターデータ設計（TypeScript 型定義）

`client/src/types/index.ts` に定義する共通のデータ型です。職業・技術・企業タイプをこの型に沿って `client/src/data/` に書くことで、入力ミスを防ぎつつ後から自由に増やせます。

```ts
// 習熟度は 1（基礎・入門）〜 3（得意・応用）の3段階
export type SkillLevel = 1 | 2 | 3;

// 技術カテゴリ（6種類）
export type SkillCategory =
  | 'frontend'
  | 'backend'
  | 'database'
  | 'infra'
  | 'mobile'
  | 'tools';

// 技術マスターデータ1件分の型
export interface Skill {
  id: string;               // 一意の識別子（例: 'react', 'typescript'）
  name: string;             // 表示名（例: 'React'）
  category: SkillCategory;  // 所属カテゴリ
  description: string;      // 初学者向けの短い説明
}

// 職業や企業タイプが求めるスキル条件
export interface SkillRequirement {
  skillId: string;          // Skill.id への参照
  targetLevel: SkillLevel;  // 目標となる習熟度
  priority: 'core' | 'plus'; // 表示上の優先度（重要 / あると歓迎）
}

// 職業マスターデータ1件分の型
export interface Job {
  id: string;
  title: string;            // 職業名（例: 'フロントエンドエンジニア'）
  summary: string;          // 一言キャッチコピー
  description: string;      // 仕事内容の詳しい解説
  mainTasks: string[];      // 主な業務リスト
  learningTips: string[];   // 初学者が目指す際の学習ポイント
  requiredSkills: SkillRequirement[]; // 均等配点で計算する対象スキル一覧
}

// 企業タイプ別・新卒基準マスターデータ1件分の型
export interface CompanyType {
  id: string;
  name: string;                 // 例: 'Web系メガベンチャー'
  exampleCompanies: string[];   // 代表的な企業例（参考）
  summary: string;              // 企業タイプの特徴
  portfolioTips: string[];      // ポートフォリオ・制作物の目安
  internshipTips: string[];     // インターン・開発経験の目安
  expectedSkills: SkillRequirement[]; // 新卒時点で期待される技術と習熟度
}

// ユーザーが入力画面で選択したスキル1件分
export interface UserSkillSelection {
  skillId: string;
  level: SkillLevel;
}

// スキルごとの判定結果（職業・企業比較で共通利用）
export type SkillGapStatus = 'achieved' | 'level_up' | 'missing';

export interface SkillGapItem {
  skillId: string;
  skillName: string;
  userLevel: SkillLevel | 0;
  targetLevel: SkillLevel;
  priority: 'core' | 'plus';
  status: SkillGapStatus;
}

// 職業マッチ度の判定結果
export interface JobMatchResult {
  job: Job;
  matchRate: number;        // 0〜100（%）
  achievedCount: number;
  gaps: SkillGapItem[];
}

// 企業タイプ比較の判定結果
export interface CompanyGapResult {
  companyType: CompanyType;
  matchRate: number;        // 0〜100（%）
  achievedCount: number;
  gaps: SkillGapItem[];
}
```

### 初期マスターデータ件数目安
- `skills.ts`：6カテゴリ・約40種類
- `jobs.ts`：要件定義書 `7.3` の10職種
- `companyTypes.ts`：要件定義書 `7.4` の6タイプ（Web系メガベンチャー、大手SIer・ITコンサル系、外資系メガテック、大手ゲーム開発企業、大手事業会社・EC・プラットフォーム系、自社開発スタートアップ・SaaS企業）

---

## 7. データベース設計（Neon PostgreSQL）

### 7.1 ER図（テーブル同士の関係図）

```mermaid
erDiagram
    users ||--o{ diagnosis_histories : "保存する（1対多）"
    users ||--o{ ai_usage_logs : "利用記録を持つ（1対多）"

    users {
        uuid id PK
        varchar email UK
        text password_hash
        timestamptz created_at
    }

    diagnosis_histories {
        uuid id PK
        uuid user_id FK
        jsonb selected_skills
        jsonb top_jobs
        text ai_advice
        varchar ai_target_job
        varchar ai_target_company_type
        timestamptz created_at
    }

    ai_usage_logs {
        uuid id PK
        uuid user_id FK
        date used_date
        timestamptz created_at
    }
```

### 7.2 テーブル定義詳細

#### `users`（ユーザー情報）
| カラム名 | データ型 | 制約 | 説明 |
| --- | --- | --- | --- |
| `id` | `UUID` | `PRIMARY KEY`, `DEFAULT gen_random_uuid()` | ユーザーの一意ID（連番よりURL等から推測されにくい） |
| `email` | `VARCHAR(255)` | `UNIQUE`, `NOT NULL` | ログイン用メールアドレス（小文字化して保存） |
| `password_hash` | `TEXT` | `NOT NULL` | `bcryptjs` でハッシュ化したパスワード |
| `created_at` | `TIMESTAMPTZ` | `NOT NULL`, `DEFAULT NOW()` | アカウント登録日時 |

#### `diagnosis_histories`（診断履歴＋AIアドバイス保存）
| カラム名 | データ型 | 制約 | 説明 |
| --- | --- | --- | --- |
| `id` | `UUID` | `PRIMARY KEY`, `DEFAULT gen_random_uuid()` | 履歴レコードの一意ID |
| `user_id` | `UUID` | `NOT NULL`, `FK -> users(id) ON DELETE CASCADE` | 所有ユーザーのID（退会時に履歴も自動削除） |
| `selected_skills` | `JSONB` | `NOT NULL` | 選択した技術と習熟度の配列（例：`[{"skillId":"react","level":2}]`） |
| `top_jobs` | `JSONB` | `NOT NULL` | 上位マッチ結果スナップショット（例：上位3職種のID・名前・マッチ度） |
| `ai_advice` | `TEXT` | `NULL` 可 | 生成AIが作成した学習アドバイス本文（未生成なら `NULL`） |
| `ai_target_job` | `VARCHAR(100)` | `NULL` 可 | AIアドバイス生成時に選択した目標職業名 |
| `ai_target_company_type` | `VARCHAR(100)` | `NULL` 可 | AIアドバイス生成時に選択した企業タイプ名 |
| `created_at` | `TIMESTAMPTZ` | `NOT NULL`, `DEFAULT NOW()` | 診断保存日時 |

> **なぜ `JSONB` を使うのか？**：将来スキルや職業が増えてもテーブル構造を毎回変更せずに済み、さらに PostgreSQL の **`JSONB`**（高速に読み書きできる JSON 型）なら過去の診断時点の内容をそのまま安全に保存できます。

#### `ai_usage_logs`（AIアドバイス利用回数ログ）
| カラム名 | データ型 | 制約 | 説明 |
| --- | --- | --- | --- |
| `id` | `UUID` | `PRIMARY KEY`, `DEFAULT gen_random_uuid()` | 利用ログID |
| `user_id` | `UUID` | `NOT NULL`, `FK -> users(id) ON DELETE CASCADE` | 利用ユーザーのID |
| `used_date` | `DATE` | `NOT NULL` | 日本時間（JST）基準の利用日（例：`2026-12-19`） |
| `created_at` | `TIMESTAMPTZ` | `NOT NULL`, `DEFAULT NOW()` | 実行日時 |

### 7.3 `sql/schema.sql` 定義サンプル

```sql
-- UUID を自動生成するための拡張機能（PostgreSQL 13以降は標準利用可能な場合も多い）
CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- ユーザー管理テーブル
CREATE TABLE IF NOT EXISTS users (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  email VARCHAR(255) UNIQUE NOT NULL,
  password_hash TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 診断履歴テーブル（AIアドバイスも一緒に保存して見返せる）
CREATE TABLE IF NOT EXISTS diagnosis_histories (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  selected_skills JSONB NOT NULL,
  top_jobs JSONB NOT NULL,
  ai_advice TEXT,
  ai_target_job VARCHAR(100),
  ai_target_company_type VARCHAR(100),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 履歴をユーザー別・新しい順に高速取得するためのインデックス
CREATE INDEX IF NOT EXISTS idx_histories_user_created
  ON diagnosis_histories(user_id, created_at DESC);

-- AIアドバイスの1日あたり利用回数（レート制限）管理テーブル
CREATE TABLE IF NOT EXISTS ai_usage_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  used_date DATE NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 「特定ユーザーの特定日」の回数を高速集計するためのインデックス
CREATE INDEX IF NOT EXISTS idx_ai_usage_user_date
  ON ai_usage_logs(user_id, used_date);
```

### 7.4 Neon 接続設定（`server/src/db.ts`）の注意点
過去プロジェクト（`my-express-site`）と同様の接続設定を引き継ぎます。
- `connectionString: process.env.DATABASE_URL`
- `max: 2`（Vercel サーバーレス環境では同時に複数インスタンスが立つ可能性があるため、Neon の接続数上限を使い切らないよう小さめに制限）
- `ssl: { rejectUnauthorized: false }`（Neon 等のクラウド PostgreSQL とのSSL通信に必要）

---

## 8. バックエンド API 設計（Express REST API）

### 8.1 エンドポイント一覧（全11本）

| Method | Path | 認証 | 役割 |
| --- | --- | --- | --- |
| `GET` | `/api/health` | 不要 | サーバー稼働確認および DB 接続チェック。 |
| `POST` | `/api/auth/register` | 不要 | メールアドレス＋パスワードで新規登録し、JWT Cookie を発行。 |
| `POST` | `/api/auth/login` | 不要 | ログイン検証を行い、JWT Cookie を発行。 |
| `POST` | `/api/auth/logout` | 不要 | JWT Cookie を削除してログアウト。 |
| `GET` | `/api/auth/me` | 必須 | 現在のログインユーザー情報（`id`, `email`）を返却。 |
| `GET` | `/api/histories` | 必須 | ログインユーザーの診断履歴一覧を新しい順で返却。 |
| `POST` | `/api/histories` | 必須 | 診断結果（＋生成済みAIアドバイスがあれば一緒に）を保存。 |
| `GET` | `/api/histories/:id` | 必須 | 指定IDの診断履歴詳細を返却（本人のデータのみ）。 |
| `DELETE` | `/api/histories/:id` | 必須 | 指定IDの診断履歴を削除（本人のデータのみ）。 |
| `GET` | `/api/ai/usage` | 必須 | 本日（JST）のAI利用回数と残り回数（最大3回）を返却。 |
| `POST` | `/api/ai/advice` | 必須 | 回数上限を確認したうえで Gemini API を呼び出し、アドバイスを返却＋利用ログを記録。 |

### 8.2 主要APIのリクエスト／レスポンス例

#### `POST /api/auth/register`
```json
// Request
{
  "email": "student@example.com",
  "password": "password123"
}

// Response (201 Created) ※ Set-Cookie で HttpOnly の token を付与
{
  "user": {
    "id": "550e8400-e29b-41d4-a716-446655440000",
    "email": "student@example.com"
  }
}
```
※バリデーション：メールアドレス形式チェック、パスワードは **8文字以上** 必須。重複メール時は `409 Conflict`。

#### `POST /api/histories`
```json
// Request
{
  "selectedSkills": [
    { "skillId": "html", "level": 2 },
    { "skillId": "javascript", "level": 2 },
    { "skillId": "react", "level": 1 }
  ],
  "topJobs": [
    { "jobId": "frontend", "title": "フロントエンドエンジニア", "matchRate": 75 }
  ],
  "aiAdvice": "まずはTypeScriptの基礎と状態管理を...",
  "aiTargetJob": "フロントエンドエンジニア",
  "aiTargetCompanyType": "Web系メガベンチャー"
}

// Response (201 Created)
{
  "id": "9b1deb4d-3b7d-4bad-9bdd-2b0d7b3dcb6d",
  "createdAt": "2026-12-19T05:00:00.000Z"
}
```

#### `POST /api/ai/advice`
```json
// Request
{
  "selectedSkills": [
    { "name": "HTML", "level": 2 },
    { "name": "JavaScript", "level": 2 },
    { "name": "React", "level": 1 }
  ],
  "targetJobTitle": "フロントエンドエンジニア",
  "missingSkills": ["TypeScript (目標Lv.2)", "React (Lv.1→Lv.2)"],
  "targetCompanyTypeName": "Web系メガベンチャー"
}

// Response (200 OK)
{
  "advice": "### 1. 今のあなたの強み\n...",
  "usage": {
    "usedToday": 1,
    "limit": 3,
    "remaining": 2
  }
}
```

### 8.3 共通エラーレスポンス形式と HTTP ステータスコード
すべてのエラーは以下の統一形式で返却します。

```json
{
  "error": {
    "code": "RATE_LIMIT_EXCEEDED",
    "message": "本日のAIアドバイス利用上限（3回）に達しました。明日またお試しください。"
  }
}
```

| HTTP ステータスコード | 意味・主な利用場面 |
| --- | --- |
| `200 OK` | 取得・更新・削除・AI生成が正常に完了。 |
| `201 Created` | 新規ユーザー登録・診断履歴の新規保存が正常に完了。 |
| `400 Bad Request` | 入力値のバリデーションエラー（メール形式不正、パスワード短い、スキル未選択など）。 |
| `401 Unauthorized` | 未ログイン、または JWT Cookie が無効・期限切れ。 |
| `404 Not Found` | 指定された診断履歴が存在しない、または他人の履歴。 |
| `409 Conflict` | すでに登録済みのメールアドレスで新規登録しようとした。 |
| `429 Too Many Requests` | AIアドバイスの1日上限（3回）を超過した。 |
| `500 Internal Server Error` | サーバー・データベース・外部AI呼び出し時の予期しないエラー。 |

---

## 9. 生成AI連携（`@google/genai`）詳細設計

### 9.1 モデル・呼び出し方針
- SDK は過去プロジェクトと同じ **`@google/genai`** を使用します。
- モデル名は環境変数 **`GEMINI_MODEL`** で外出しし（初期値例：`gemini-2.5-flash`）、将来新しい軽量モデルが出てもコード修正なしで切り替えられるようにします。
- 処理は **ユーザーが「AI学習アドバイスを生成」ボタンを押したときだけ** 実行します（画面表示時の自動呼び出しは禁止し、無料枠消費を抑えます）。

### 9.2 送信データとプロンプト設計
- **個人情報保護**：メールアドレス・ユーザーIDなどの個人情報は **一切送信しません**。
- **システム指示の要点**：
  - 役割：プログラミング初学者・学生に寄り添う親しみやすいキャリアメンター
  - 出力構成：①今のスキルの強み、②次に学ぶべき3ステップ、③ポートフォリオ・制作物アイデア1つ、④企業タイプ別の意識ポイント（400〜700文字程度・見出し付き Markdown で読みやすく整理）
  - 制約：最新の公式採用基準を断定せず「一般的な傾向に基づく参考アドバイス」として記述すること

### 9.3 レート制限（1日3回）の SQL 実装方針
日本時間（`Asia/Tokyo`）で「本日」の日付を算出し、`ai_usage_logs` を集計します。

```sql
-- ログインユーザーの本日（日本時間）の利用回数を取得
SELECT COUNT(*)::int AS used_count
FROM ai_usage_logs
WHERE user_id = $1
  AND used_date = (NOW() AT TIME ZONE 'Asia/Tokyo')::date;
```
- `used_count >= 3` の場合は Gemini API を呼び出さず、`429 Too Many Requests` を返します。
- **カウントのタイミング**：Gemini API の呼び出しが **成功したときだけ** `ai_usage_logs` に1行 `INSERT` します（通信エラーで失敗したのに回数が減るのを防ぎます）。

### 9.4 タイムアウト・フォールバックと履歴保存
- 外部API呼び出しに約 `15` 秒のタイムアウトを想定し、生成中はボタンを無効化＋ローディングスピナーを表示して二重送信を防ぎます。
- API制限や通信エラーで生成に失敗した場合でも、ルールベースの職業マッチ結果や企業タイプ比較は問題なく閲覧でき、画面内に分かりやすい再試行メッセージを表示します。
- 生成できたアドバイス本文はフロント側の状態に保持され、「この診断結果を保存する」ボタンを押すことで `diagnosis_histories` テーブルに一緒に保存され、後から `/mypage` で見返せます。

---

## 10. セキュリティ・環境変数設計

### 10.1 必要な環境変数一覧（`.env.example`）

| 変数名 | 設定場所 | 説明・注意点 |
| --- | --- | --- |
| `DATABASE_URL` | ローカル `.env` / Vercel | Neon PostgreSQL の接続文字列（SSL付き）。 |
| `JWT_SECRET` | ローカル `.env` / Vercel | JWT 署名用の長いランダム文字列（32文字以上推奨）。 |
| `GEMINI_API_KEY` | ローカル `.env` / Vercel | Google AI Studio で発行した API キー。**絶対にフロント側（`VITE_` 付き変数）へ置かないこと**。 |
| `GEMINI_MODEL` | ローカル `.env` / Vercel | 使用するモデル名（例：`gemini-2.5-flash`）。 |
| `NODE_ENV` | 自動 / Vercel | 本番時 `production`（Cookie の `Secure` 属性切替に使用）。 |

### 10.2 セキュリティ対策チェックリスト
- [x] **SQL インジェクション対策**：すべての SQL クエリで `pg` の **プレースホルダ**（`$1`, `$2` など値と命令を分離する書き方）を使用し、文字列連結でSQLを作らない。
- [x] **パスワード保護**：`bcryptjs`（ソルトラウンド `10` 以上）でハッシュ化して保存し、レスポンスに `password_hash` を絶対に含めない。
- [x] **Cookie 保護**：認証 Cookie に `HttpOnly: true`, `SameSite: 'lax'`, 本番時は `Secure: true` を設定する（XSSによるトークン盗難対策）。
- [x] **認可制御**：履歴の取得・削除クエリには必ず `WHERE id = $1 AND user_id = $2` を付け、他人の履歴IDを指定されても操作できないようにする。
- [x] **機密情報管理**：`.env` を `.gitignore` に必ず記載し、GitHub へアップロードしない。
- [x] **免責表記**：企業名・新卒基準およびAIアドバイスが参考目安である旨を画面に表示する。

---

## 11. 設計用語集

| 用語 | 意味（初学者向け補足） |
| --- | --- |
| REST API | HTTP の `GET`（取得）・`POST`（作成）・`DELETE`（削除）などを使って、画面側とサーバー側で JSON データをやり取りする設計ルール。 |
| JWT | JSON Web Token の略。ログイン済みユーザーであることを証明する、改ざん検知用の署名付き文字列。 |
| `HttpOnly` Cookie | ブラウザの JavaScript から読み取れない Cookie。悪意あるスクリプトによるログイン情報盗難を防ぐために使う。 |
| `JSONB` | PostgreSQL で JSON 形式のデータを効率よく保存・検索できるデータ型。 |
| ER図 | データベースのテーブル構造と、テーブル同士のつながり（1対多など）を図にしたもの。 |
| SQL インジェクション | 入力欄に不正な SQL 文を混ぜ込まれ、データベースを勝手に操作されてしまう攻撃手法。 |
| プレースホルダ | SQL 文の中の値が入る場所に `$1` や `$2` を置いておき、あとから安全に値を当てはめる書き方。 |
| プロキシ | 開発時などに、フロントエンドから `/api` へ送られた通信を裏側でバックエンドサーバーへ中継する仕組み。 |
| CORS | 異なるドメイン（URLやポート番号）間の通信をブラウザが制限するセキュリティ仕組み。 |
| HTTPステータスコード | APIの応答結果を示す3桁の番号（`200` 成功、`400` 入力ミス、`401` 未ログイン、`429` 回数上限など）。 |
| サーバーレス | 常時起動するサーバーを自分で管理せず、アクセスが来たときだけコードが自動実行される仕組み（Vercel Functions など）。 |
| 型安全 | TypeScript などでデータ構造をあらかじめ決めておき、実行前にタイポや型の不一致を検知できる性質。 |
