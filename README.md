# StackCareer（仮称）

自分の技術スタックと習熟度から、目指せるIT職業・不足スキル・企業タイプ別の新卒基準目安を割り出し、必要に応じて Gemini AI の学習アドバイスも受け取れるWebアプリです。

## フォルダ構成と各 `README.md`

| パス | 役割 | 詳細 README |
| --- | --- | --- |
| `docs/` | 要件定義書・設計書・実装手順書 | [requirements.md](docs/requirements.md) / [design.md](docs/design.md) / [implementation_guide.md](docs/implementation_guide.md) |
| `client/` | フロントエンド（React + Vite + TypeScript + Tailwind CSS） | [client/src/README.md](client/src/README.md) |
| `server/` | バックエンド（Express + TypeScript + pg + @google/genai） | [server/src/README.md](server/src/README.md) |
| `sql/` | Neon（PostgreSQL）のテーブル定義 SQL | [sql/README.md](sql/README.md) |

## ルート直下・設定ファイルの責務

### `vercel.json`

- **このファイルは何をするのか**：Vercel の Multi-Service Project として `client`（Vite）と `server`（Express）の2サービスを登録し、公開URLの振り分けを定義します。
- **どこまでが責務なのか**：`/api/(.*)` を `server` サービスへ、それ以外 `/(.*)` を `client` サービスへ転送する設定。
- **どこから先は別のファイルなのか**：フロント側の SPA リロード対策 → `client/vercel.json`／API 処理本体 → `server/src/index.ts`・`server/src/app.ts`。

### `client/vercel.json`

- **このファイルは何をするのか**：Vercel の `client` サービス側で `/result`・`/auth`・`/mypage` を直接開いた・リロードした際に `404` にならないよう `index.html` を返す設定です。
- **どこまでが責務なのか**：`client` サービス内の `rewrites`（`/(.*)` → `/index.html`）。
- **どこから先は別のファイルなのか**：各 URL と画面コンポーネントの対応 → `client/src/App.tsx`。

### `package.json`

- **このファイルは何をするのか**：プロジェクト全体の開発・ビルド用ショートカットコマンドを管理します。
- **どこまでが責務なのか**：`dev:server` / `dev:client` / `build` / `vercel-build` / `db:init` スクリプトの定義。
- **どこから先は別のファイルなのか**：フロントエンド固有の依存関係 → `client/package.json`／バックエンドの依存関係 → `server/package.json`。

### `.gitignore`

- **このファイルは何をするのか**：Git の管理対象から除外するファイル・フォルダを指定します。
- **どこまでが責務なのか**：`.env`（機密情報）・`node_modules/`・ビルド出力（`dist/`）・`.vercel/`・OS一時ファイルの除外指定。
- **どこから先は別のファイルなのか**：環境変数の一覧見本 → `.env.example`。

### `.env.example`

- **このファイルは何をするのか**：アプリ起動に必要な環境変数名と説明を記した見本ファイルです（秘密の値は空のまま Git で共有）。
- **どこまでが責務なのか**：必要な環境変数キー名と既定モデル名などのサンプルを一覧化すること。
- **どこから先は別のファイルなのか**：実際の接続文字列やAPIキー → `.env`（Git管理外）／環境変数の読み込みと検証 → `server/src/env.ts`。

## ローカル起動方法

PowerShell を 2 つ開いて以下を実行し、ブラウザで `http://localhost:5173` を開きます。

```powershell
# ターミナル1（バックエンド）
npm run dev:server

# ターミナル2（フロントエンド）
npm run dev:client
```

## Vercel 本番デプロイ手順

1. **GitHub へプッシュ**（事前に `git status` で `.env` が含まれていないことを必ず確認）
2. **Vercel にリポジトリを Import**（`vercel.json` の Multi-Service 設定が自動認識されます）
3. **Environment Variables** に以下の5項目を登録（Preview / Production、または `server` サービス）
   - `DATABASE_URL`（Neon 接続文字列）
   - `JWT_SECRET`（64文字ランダム文字列など）
   - `GEMINI_API_KEY`（Google AI Studio で発行したキー）
   - `GEMINI_MODEL`（例：`gemini-3.5-flash-lite`）
   - `NODE_ENV`（`production`）
4. **Deploy** 後、本番 URL の `/api/health`・診断・ログイン・履歴保存・AIアドバイス・リロード404非発生を確認
