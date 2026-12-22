# 実装手順書（StackCareer）

## 1. 文書情報・この手順書の進め方

| 項目 | 内容 |
| --- | --- |
| アプリ名（仮称） | `StackCareer`（後から変更可能） |
| バージョン | `1.0 (Draft)` |
| 作成日 | 2026-12-19 |
| 参照文書 | [requirements.md](file:///c:/Users/x42sl/Documents/ipro/ipro_後期自由制作/docs/requirements.md)（`v1.2`） / [design.md](file:///c:/Users/x42sl/Documents/ipro/ipro_後期自由制作/docs/design.md)（`v1.0`） |
| 対象フェーズ | 実装準備（次のステップ：Phase 0 から順に実装・動作確認） |
| 想定OS / シェル | Windows（PowerShell） |

### 1.1 基本方針：インクリメンタル開発
最初から全ファイルを一気に書こうとすると、エラーが起きたときに原因の特定が難しくなります。本手順書では **インクリメンタル開発**（小さな機能ごとに「作成 → 動作確認」を繰り返して少しずつ積み上げる進め方）を採用します。

特に、**Phase 3 で「ログインなしでも動くゲスト版 MVP」を先に完成** させてから、認証・履歴保存・生成AI連携・本番デプロイを順番に追加していきます。これにより、開発の早い段階から動くアプリを手元で確認できます。

### 1.2 全体フェーズ一覧

| フェーズ | 内容 | 到達ゴール（確認できること） |
| --- | --- | --- |
| **Phase 0** | 事前準備（ツール・外部サービス・キー） | 必要なアカウントと接続情報（キー）が揃う |
| **Phase 1** | プロジェクト初期化と開発環境構築 | Vite と Express が起動し、`/api/health` が応答する |
| **Phase 2** | データベース構築（Neon + `sql/schema.sql`） | Neon に3テーブルが作成され、Express から DB 接続できる |
| **Phase 3** | フロント基盤・データ・ルールベース診断 | ゲスト版として診断〜企業比較〜詳細モーダルが1秒未満で動く |
| **Phase 4** | ユーザー認証（Express JWT Cookie + React） | 新規登録・ログイン・維持・ログアウトが動作する |
| **Phase 5** | 診断履歴の保存・一覧・再閲覧・削除 | マイページで過去の診断を見返し・削除できる |
| **Phase 6** | 生成AIアドバイス（`@google/genai` + 1日3回制限） | AI生成・回数制限・フォールバック・履歴保存が動作する |
| **Phase 7** | 仕上げ・テスト・Vercel 本番デプロイ | 公開 URL から PC・スマホ両方で全機能が動作する |

### 1.3 開発フロー図

```mermaid
flowchart TD
    P0["Phase 0: 事前準備（ツール・外部サービス）"]
    P1["Phase 1: プロジェクト初期化・環境構築"]
    P2["Phase 2: DB構築（Neon + schema.sql）"]
    P3["Phase 3: ゲスト版MVP（診断・企業比較）"]
    P4["Phase 4: ユーザー認証（JWT Cookie）"]
    P5["Phase 5: 診断履歴・マイページ"]
    P6["Phase 6: 生成AIアドバイス（1日3回制限）"]
    P7["Phase 7: 仕上げ・Vercel 本番デプロイ"]

    P0 --> P1 --> P2 --> P3 --> P4 --> P5 --> P6 --> P7
```

---

## 2. Phase 0：事前準備（ツール・外部サービス・キー準備）

### 2.1 ローカル環境の確認
Windows の PowerShell で、必要な開発ツールが入っているか確認します（バージョン表示のみを行う安全なコマンドです）。

```powershell
node -v        # Node.js のバージョン確認（20以上推奨）
npm -v         # npm（パッケージ管理ツール）のバージョン確認
git --version  # Git（変更履歴管理ツール）のバージョン確認
```

### 2.2 外部サービス準備チェックリスト
過去プロジェクト（`my-express-site`）ですでに利用中のアカウントがあれば、そのまま流用できます。

- [ ] **Neon（PostgreSQL）**：新規プロジェクト（例：`stack-career`）を作成し、SSL付きの接続文字列 **`DATABASE_URL`** を控える。
- [ ] **Google AI Studio**：Gemini API 用の API キー **`GEMINI_API_KEY`** を発行して控える（無料枠でOK）。
- [ ] **GitHub**：このアプリ用の新規リポジトリ（例：`stack-career`）を作成する。
- [ ] **Vercel**：GitHub アカウントで連携できることを確認しておく（本番デプロイは Phase 7 で実施）。

### 2.3 `JWT_SECRET`（認証署名キー）の生成
ログイン状態の証明（JWT）を偽造されないよう、推測しにくい長いランダム文字列を作成して控えておきます。

```powershell
# 64文字のランダムな16進数文字列を画面に表示するだけのコマンドです
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

> **重要**：`DATABASE_URL`・`GEMINI_API_KEY`・`JWT_SECRET` は **絶対に GitHub にアップロードしない** でください。Phase 1 で `.gitignore` に `.env` を登録してから扱います。

---

## 3. Phase 1：プロジェクト初期化と開発環境構築

### 3.1 フォルダ作成
プロジェクトルート（`ipro_後期自由制作/`）に、設計書どおりのフォルダを作成します。

```powershell
# 必要な作業フォルダをまとめて作成します
New-Item -ItemType Directory -Force -Path client, server, api, sql | Out-Null
```

### 3.2 `.gitignore`・`.env.example`・`.env` の作成
1. **`.gitignore`**：機密情報や自動生成フォルダを Git の追跡対象から除外します。以下を記載します。
   - `.env`、`client/.env`、`server/.env`
   - `node_modules/`、`client/node_modules/`、`server/node_modules/`
   - `dist/`、`client/dist/`、`server/dist/`
   - `.vercel/`
2. **`.env.example`**：値は空のままにして GitHub で共有する見本ファイルです（必要な環境変数名だけ記載）。
   - `DATABASE_URL=`
   - `JWT_SECRET=`
   - `GEMINI_API_KEY=`
   - `GEMINI_MODEL=gemini-2.5-flash`
   - `NODE_ENV=development`
3. **`.env`**：`.env.example` をコピーして、Phase 0 で控えた実際の値を貼り付けます（**Git には含めない**）。

### 3.3 フロントエンド（`client/`）の初期化
`client/` に **Vite**（高速なフロントエンド開発ツール）＋ `React` ＋ `TypeScript` の環境を作り、必要なパッケージを導入します。

```powershell
# client フォルダへ Vite + React + TypeScript のテンプレートを作成します
npm create vite@latest client -- --template react-ts

# client フォルダで必要なライブラリをインストールします
Set-Location client
npm install react-router-dom lucide-react
npm install -D tailwindcss @tailwindcss/vite
Set-Location ..
```

- `client/vite.config.ts` に **プロキシ**（開発時に `/api` 宛ての通信を裏側でバックエンドへ中継する設定）を追加し、`/api` → `http://localhost:3001` へ転送されるようにします。
- `client/src/index.css` で Tailwind CSS を読み込みます。

### 3.4 バックエンド（`server/`）の初期化
`server/` に過去プロジェクト（`my-express-site`）と同じ **`Express` + `TypeScript` + `pg` + `@google/genai`** に加え、認証用パッケージを導入します。

```powershell
Set-Location server
npm init -y

# 本番実行に必要なパッケージ（Express・DB・AI・認証・環境変数）
npm install express pg @google/genai bcryptjs jsonwebtoken cookie-parser dotenv

# 開発・型チェック用のパッケージ
npm install -D typescript tsx @types/express @types/node @types/pg @types/bcryptjs @types/jsonwebtoken @types/cookie-parser
Set-Location ..
```

- `server/package.json` に `"type": "module"` と、`dev`（`tsx watch src/index.ts`）・`build`（`tsc`）の **npm scripts**（よく使うコマンドの短縮登録）を追加します。
- `server/tsconfig.json` を作成します（ES Module・厳格な型チェック設定）。

### 3.5 最小限のヘルスチェック作成と疎通確認
- `server/src/app.ts` に最小の Express アプリと `GET /api/health`（`{ status: "ok" }` を返す確認用エンドポイント）を作成します。
- `server/src/index.ts` でポート `3001` にてサーバーを起動する処理を書きます。
- **2つの PowerShell ウィンドウ** を開いて、`server` 側と `client` 側でそれぞれ `npm run dev` を実行し、疎通を確認します。

#### Phase 1 完了チェックリスト
- [ ] `.gitignore` に `.env` が記載されている。
- [ ] ブラウザで `http://localhost:5173` を開くと Vite の画面が表示される。
- [ ] ブラウザで `http://localhost:5173/api/health` を開くと `{"status":"ok"}` が返る（Vite プロキシ経由で Express に届いている確認）。

---

## 4. Phase 2：データベース構築（Neon + `sql/schema.sql`）

### 4.1 `sql/schema.sql` の作成と実行
設計書（`design.md` 第7.3節）をもとに、`sql/schema.sql` を作成します。
作成される3テーブルは以下の通りです。
1. `users`（ユーザー情報：`id`, `email`, `password_hash`, `created_at`）
2. `diagnosis_histories`（診断履歴＋生成AIアドバイス：`id`, `user_id`, `selected_skills`, `top_jobs`, `ai_advice`, `ai_target_job`, `ai_target_company_type`, `created_at`）
3. `ai_usage_logs`（AIアドバイス1日3回制限ログ：`id`, `user_id`, `used_date`, `created_at`）

手順：
1. Neon の管理画面を開き、**SQL Editor** を選択します。
2. `sql/schema.sql` の内容を貼り付けて実行（Run）します。
3. **Tables** 一覧に上記3つのテーブルが表示されていることを確認します。

### 4.2 環境変数読み込みと DB 接続ファイルの作成
- `server/src/env.ts`：起動時に必須環境変数（`DATABASE_URL`, `JWT_SECRET` など）が不足していないか検証します。
- `server/src/db.ts`：過去プロジェクト（`my-express-site`）と同じ **`pg` の `Pool`**（データベース接続を効率よく使い回す仕組み）を作成します。
  - `connectionString: process.env.DATABASE_URL`
  - `max: 2`（Vercel サーバーレス環境で接続数上限を使い切らないため）
  - `ssl: { rejectUnauthorized: false }`（クラウド PostgreSQL 接続用）

### 4.3 DB 接続テスト
- `server/src/app.ts` の `GET /api/health` を拡張し、`SELECT NOW() AS server_time` を実行して DB 時刻を JSON で返すようにします。

#### Phase 2 完了チェックリスト
- [ ] Neon の管理画面に `users`・`diagnosis_histories`・`ai_usage_logs` の3テーブルがある。
- [ ] `http://localhost:5173/api/health` にアクセスし、`db: "connected"` と現在時刻が返る。

---

## 5. Phase 3：フロントエンド基盤・マスターデータ・ルールベース診断（ゲスト版 MVP）

このフェーズを完了すると、ログインなしでも使える「診断アプリの核」が完成します。

### Step 3-1：共通の型定義
- `client/src/types/index.ts` を作成し、設計書第6章の型（`SkillLevel`, `SkillCategory`, `Skill`, `SkillRequirement`, `Job`, `CompanyType`, `UserSkillSelection`, `SkillGapStatus`, `SkillGapItem`, `JobMatchResult`, `CompanyGapResult`）を定義します。

### Step 3-2：マスターデータ作成（ロジックから分離）
- `client/src/data/skills.ts`：技術6カテゴリ・約40種類を定義。
- `client/src/data/jobs.ts`：対象10職種（仕事内容・主な業務・学習ポイント・必要スキルと目標習熟度）を定義。
- `client/src/data/companyTypes.ts`：企業6タイプ（代表企業例・ポートフォリオ／制作物・インターン経験の目安・新卒期待技術と目標習熟度）を定義。

> **ヒント**：後から職種や技術を増やしたいときは、計算コードに触れずこの3ファイルにデータを追加するだけで反映されます。

### Step 3-3：均等配点の計算ロジック（`matcher.ts`）
- `client/src/lib/matcher.ts` に、以下の2関数を作成します。
  - `calculateJobMatches(selections, jobs, skills)`：各スキルを `min(userLevel / targetLevel, 1.0)` で採点し、平均×100を四捨五入して降順ソート。
  - `calculateCompanyGaps(selections, companyTypes, skills)`：同じ計算式で企業タイプ別の達成率と `achieved` / `level_up` / `missing` の3分類を算出。
- **検算チェック**：設計書第5.1節の例（`HTML Lv.2`, `CSS Lv.1`, `JavaScript Lv.3`, `React 未選択`）を入力し、計算結果が **`63%`** になることを確認します。

### Step 3-4：共通UI と `/` トップ兼スキル入力画面
- 共通UI部品：`Header.tsx`・`Footer.tsx`・`DisclaimerBanner.tsx`（参考目安である旨の注記）。
- `SkillSelector.tsx`：カテゴリ切替タブ、技術カード一覧、選択中カードの `Lv.1`〜`Lv.3` 習熟度ボタン（色分け：スカイブルー / エメラルド / オレンジ）。
- `HomePage.tsx`：親しみやすいカジュアルな案内文、技術選択フォーム、画面下部の固定サマリーバー（選択数・一括リセット・「診断する」ボタン）。
  - 技術が0個のまま「診断する」を押した場合は、エラーメッセージを表示して遷移を止めます（バリデーション）。
  - 選択内容は `sessionStorage` に保存し、`/result` でリロードしても消えないようにします。

### Step 3-5：`/result` 診断結果画面
- `JobCard.tsx`：順位バッジ・職業名・マッチ度バー・判定ラベル・不足スキルタグ・「詳細を見る」ボタン。
- `JobDetailModal.tsx`：仕事内容・主な業務・学習ポイント・必須／推奨スキルの達成状況（`Esc` キー・背景クリックで閉じる）。
- `CompanyGapSection.tsx`：6企業タイプの切替カード、代表企業例、期待技術のギャップバッジ、ポートフォリオ・制作物・インターン経験の目安、`DisclaimerBanner`。
- `ResultPage.tsx`：「おすすめ職業一覧」と「企業タイプ別・新卒基準比較」のタブ切替、再診断ボタン。
- `App.tsx` に `React Router` で `/`・`/result` のルートを接続します（`/auth`・`/mypage` は Phase 4・5 で追加）。

#### Phase 3 完了チェックリスト
- [ ] `/` で複数技術と習熟度を選び、1秒未満で `/result` にマッチ度順の職業一覧が表示される。
- [ ] 0個選択で「診断する」を押すとエラー案内が出て遷移しない。
- [ ] 一括リセットボタンで選択状態がクリアされる。
- [ ] 職業詳細モーダルが開閉でき、企業タイプ比較タブで6タイプを切り替えられる。
- [ ] `/result` でブラウザを再読み込み（F5）しても結果が消えない。

---

## 6. Phase 4：ユーザー認証機能（Express JWT Cookie + React）

### Step 4-1：バックエンド実装
- `server/src/middleware/requireAuth.ts`：Cookie の `token` を `jsonwebtoken` で検証し、無効・未ログインなら `401 Unauthorized` を返す **ミドルウェア**（本処理の前に共通チェックを行う部品）を作成します。
- `server/src/routes/auth.ts` に以下の4エンドポイントを実装し、`server/src/app.ts` に登録（`cookie-parser` を先に適用）します。
  - `POST /api/auth/register`：メール形式チェック・パスワード8文字以上チェック・小文字化・`bcryptjs`（ソルトラウンド `10` 以上）でハッシュ化・重複メール時 `409 Conflict`・JWT Cookie 発行。
  - `POST /api/auth/login`：`bcryptjs.compare` で照合・不一致時は `401`（メール・パスワードのどちらが誤りかはぼかしたメッセージにする）・JWT Cookie 発行。
  - `POST /api/auth/logout`：JWT Cookie を削除。
  - `GET /api/auth/me`：`requireAuth` を通して `{ user: { id, email } }` を返却（`password_hash` は絶対に返さない）。
- Cookie オプション：`httpOnly: true`, `sameSite: 'lax'`, `secure: process.env.NODE_ENV === 'production'`, `maxAge: 7日間`。

### Step 4-2：フロントエンド実装
- `client/src/lib/api.ts`：`fetch` をまとめた共通関数を作成し、すべての通信で **`credentials: 'include'`**（Cookie を一緒に送受信する指定）を付けます。
- `client/src/contexts/AuthContext.tsx`：アプリ起動時に `GET /api/auth/me` を呼び、ログイン状態をアプリ全体で共有します。
- `client/src/pages/AuthPage.tsx`：`/auth` に「ログイン／新規登録」の切替フォームを実装し、バリデーションエラー・サーバーエラーを分かりやすく表示します。
- `Header.tsx` と `App.tsx` を更新し、ログイン状態に応じて「ログイン」または「マイページ・ログアウト」が表示されるようにします。

#### Phase 4 完了チェックリスト
- [ ] 新規登録ができ、Neon の `users` テーブルにハッシュ化されたパスワードで保存されている。
- [ ] 8文字未満のパスワードや重複メールで適切なエラーメッセージが表示される。
- [ ] ログイン後にブラウザをリロードしてもログイン状態が維持される。
- [ ] ログアウトするとヘッダーが「ログイン」表示へ戻る。

---

## 7. Phase 5：診断履歴の保存・一覧・再閲覧・削除（マイページ）

### Step 5-1：バックエンド実装
- `server/src/routes/histories.ts` を作成し、すべてに `requireAuth` を適用して `server/src/app.ts` に登録します。
  - `GET /api/histories`：`WHERE user_id = $1 ORDER BY created_at DESC` で本人の履歴を新しい順に返却。
  - `POST /api/histories`：バリデーション後、`selected_skills`・`top_jobs`・（あれば）`ai_advice`・`ai_target_job`・`ai_target_company_type` を `JSONB` / `TEXT` として `INSERT`。
  - `GET /api/histories/:id`：必ず `WHERE id = $1 AND user_id = $2` で **認可制御**（他人の履歴IDを指定されても `404` を返す）を実施。
  - `DELETE /api/histories/:id`：同じく `WHERE id = $1 AND user_id = $2` で削除。

### Step 5-2：フロントエンド実装
- `ResultPage.tsx`：「この診断結果を保存する」ボタンを追加します。
  - ログイン済み：`POST /api/histories` を呼び、保存完了メッセージを表示（二重保存防止のため保存済み状態に切替）。
  - ゲスト：クリック時に `/auth` へ案内します（`sessionStorage` のおかげでログイン後に戻りやすい）。
- `MyPage.tsx`（`/mypage`）：
  - 未ログインでアクセスされた場合は `/auth` へリダイレクトします。
  - 履歴0件時は「まだ保存された診断履歴がありません」の空状態表示と `/` への導線を出します。
  - 履歴カード（日時・選択スキル数・1位職業・AIアドバイスありバッジ）から、過去の結果（AIアドバイス含む）を `/result` で再閲覧できるようにします。
  - 削除ボタンは確認ダイアログを出してから `DELETE /api/histories/:id` を実行します。

#### Phase 5 完了チェックリスト
- [ ] 診断結果を保存でき、Neon の `diagnosis_histories` テーブルに追加される。
- [ ] `/mypage` で新しい順に表示され、クリックで過去の診断結果を再閲覧できる。
- [ ] 確認ダイアログを経て履歴を削除でき、リロード後も消えたままになる。
- [ ] 未ログインで `/api/histories` を直接開くと `401` が返る。

---

## 8. Phase 6：ハイブリッド生成AIアドバイス機能（`@google/genai` + 1日3回制限）

### Step 6-1：バックエンド AI サービス（`gemini.ts`）
- `server/src/services/gemini.ts` を作成し、過去プロジェクトと同じ **`@google/genai`** を初期化します。
- モデル名は `process.env.GEMINI_MODEL || 'gemini-2.5-flash'` を使用します。
- プロンプトには **個人情報（メール・ユーザーID等）を一切含めず**、選択スキル・習熟度・目標職業・不足スキル・企業タイプだけを渡します。
- 出力構成：①今の強み、②次の学習3ステップ、③おすすめポートフォリオ案1つ、④企業タイプ別の意識ポイント（400〜700文字目安・一般的な傾向に基づく参考アドバイス）。
- 約 `15` 秒のタイムアウト制御を入れ、応答が遅すぎる場合に画面が固まらないようにします。

### Step 6-2：バックエンド AI ルート（`ai.ts`）
- `server/src/routes/ai.ts` を作成し、すべてに `requireAuth` を適用して `server/src/app.ts` に登録します。
  - `GET /api/ai/usage`：日本時間（`Asia/Tokyo`）の本日利用回数 `usedToday` と `limit: 3`、`remaining` を返却。
  - `POST /api/ai/advice`：
    1. 入力値のバリデーション（文字数・配列長の上限チェック）。
    2. 設計書第9.3節の SQL で本日（JST）の利用回数を取得し、`>= 3` なら Gemini API を呼ばず **`429 Too Many Requests`** を返却。
    3. `gemini.ts` を呼び出してアドバイスを生成。
    4. **生成に成功したときだけ** `ai_usage_logs` へ1行 `INSERT` する（失敗時にユーザーの回数を消費しないため）。
    5. 失敗時は **フォールバック**（アプリ全体が落ちないエラー案内）として分かりやすいメッセージ付き JSON を返却。

### Step 6-3：フロントエンド実装（`AiAdvicePanel.tsx`）
- 対象職業（初期値：マッチ度1位）と気になる企業タイプを選択できる UI を配置します。
- ログイン時は `GET /api/ai/usage` を呼び、`本日の残り利用回数：X / 3 回` を表示します。
- ボタンを押したときのみ `POST /api/ai/advice` を呼び出し、生成中はボタンを無効化してローディング表示を行います。
- 生成されたアドバイス本文は画面に表示すると同時に `ResultPage` の状態へ渡し、「この診断結果を保存する」で診断履歴と一緒に DB 保存できるようにします。
- ゲストには「ログインすると1日3回までAI学習アドバイスを受け取れます」の案内と `/auth` へのリンクを表示します。

#### Phase 6 完了チェックリスト
- [ ] ログイン状態で AI アドバイスが生成され、残り回数が `3 → 2 → 1 → 0` と減る。
- [ ] 4回目を実行すると Gemini API が呼ばれず、`429` と上限メッセージが表示される。
- [ ] AI生成後に履歴保存すると、マイページからの再閲覧時にもアドバイス本文が表示される。
- [ ] ネットワークエラーや不正なAPIキー状態でも、職業マッチ・企業比較の閲覧は止まらない。

---

## 9. Phase 7：最終仕上げ・テスト・Vercel 本番デプロイ

### Step 7-1：レスポンシブ＆デザイン最終チェック
- ブラウザの開発者ツールでスマホ幅（`375px` 前後）と PC 幅（`1280px` 前後）を確認し、横スクロールやボタンの崩れがないか点検します。
- 親しみやすいカジュアルな配色・カード表現・免責表記（`DisclaimerBanner`）が全該当箇所に表示されているか確認します。

### Step 7-2：Vercel 本番対応ファイルの作成
1. **`api/index.ts`**：`server/src/app.ts` の Express アプリを **Serverless Function**（アクセス時のみ起動するサーバー処理）として export します。
2. **`vercel.json`**：以下を設定します。
   - ビルドコマンド（例：`client` をビルドして `client/dist` を出力）
   - `rewrites`：
     - `/api/(.*)` → `/api/index`（Express API へ振り分け）
     - `/((?!api/).*)` → `/index.html`（`/result` や `/mypage` を直接リロードしても 404 にならない SPA 対応）

### Step 7-3：GitHub へのプッシュ（機密情報チェック必須）
```powershell
# コミット対象に .env が含まれていないことを必ず確認します
git status

# 問題なければステージング・コミット・プッシュを行います
git add .
git commit -m "Initial StackCareer implementation"
git push -u origin main
```

### Step 7-4：Vercel デプロイ＆環境変数設定
1. Vercel のダッシュボードで GitHub リポジトリを Import します。
2. **Environment Variables** に以下の5項目を設定します（Preview / Production 両方を推奨）。
   - `DATABASE_URL`
   - `JWT_SECRET`
   - `GEMINI_API_KEY`
   - `GEMINI_MODEL`（例：`gemini-2.5-flash`）
   - `NODE_ENV`（`production`）
3. **Deploy** を実行し、発行された本番 URL（`https://<project>.vercel.app`）を確認します。

### Step 7-5：本番URLでの受け入れテストチェックリスト
- [ ] `https://<project>.vercel.app/api/health` が正常応答する（DB接続OK）。
- [ ] ゲストでスキル選択 → 診断結果 → 職業詳細モーダル → 企業タイプ比較まで問題なく動く。
- [ ] `/result` や `/mypage` でページを再読み込み（F5）しても 404 エラーにならない。
- [ ] 新規登録・ログイン・リロード後のログイン維持・ログアウトが動作する。
- [ ] AIアドバイス生成・1日3回制限・エラー時フォールバックが動作する。
- [ ] 診断結果（＋AIアドバイス）の保存・マイページでの再閲覧・確認ダイアログ付き削除が動作する。
- [ ] スマートフォン実機またはエミュレーションで見やすく操作できる。

---

## 10. よくあるつまずきポイント＆トラブルシューティング

| 症状 | 主な原因と確認・対処ポイント |
| --- | --- |
| ログイン直後なのに `/api/auth/me` が `401` になる | ① `fetch` に `credentials: 'include'` を付け忘れていないか確認。<br>② ローカル開発（HTTP）時に Cookie の `Secure: true` が有効になっていないか確認（`NODE_ENV === 'production'` のときだけ `true` にする）。 |
| Vercel 本番で `/result` をリロードすると `404` になる | `vercel.json` に SPA 用の `rewrites`（`/((?!api/).*)` → `/index.html`）が設定されているか確認する。 |
| Neon への DB 接続でエラーが出る | ① `.env`（本番は Vercel 環境変数）に `DATABASE_URL` が正しく設定されているか確認。<br>② `pg.Pool` に `ssl: { rejectUnauthorized: false }` と `max: 2` が入っているか確認。 |
| Gemini API がエラーになる | ① `GEMINI_API_KEY` がサーバー側で読み込まれているか確認（`VITE_` を付けていないか）。<br>② 指定した `GEMINI_MODEL` が無料枠で利用可能か Google AI Studio で確認する。 |
| PowerShell でコマンドが連結できない | Windows PowerShell 5.1 では `&&` が使えないため、1行ずつ実行するか `;` で区切る。 |
| GitHub に誤って `.env` を上げかけた | `git status` と `git diff --cached --name-only` でコミット前に確認する。もしプッシュしてしまった場合は、すぐに `DATABASE_URL` のパスワード・`GEMINI_API_KEY`・`JWT_SECRET` を再発行（ローテーション）する。 |

---

## 11. 実装手順書・用語集

| 用語 | 意味（初学者向け補足） |
| --- | --- |
| インクリメンタル開発 | すべてを一度に作らず、小さな機能単位で「作る → 動かす → 確認する」を繰り返しながら完成させる開発手法。 |
| ミドルウェア | Express で、各APIのメイン処理の前に挟み込む共通処理（例：ログイン済みチェックや Cookie 読み取り）。 |
| npm scripts | `package.json` の `"scripts"` に登録した短縮コマンドのこと（`npm run dev` など）。 |
| `credentials: 'include'` | ブラウザの `fetch` 通信で、Cookie（認証情報）を一緒に送受信するための指定。 |
| SPA（Single Page Application） | ページ全体を再読み込みせず、JavaScript（React）が画面を書き換えて遷移するアプリ構成。 |
| ローテーション | 漏洩の恐れがある API キーやパスワードを無効化し、新しい値に作り直すセキュリティ作業。 |
