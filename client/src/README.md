# `client/src/` 直下ファイルの責務

このフォルダはフロントエンドアプリの入口・ルーティング・グローバルスタイルを置きます。各サブフォルダのファイル責務は、それぞれの `README.md`（`types/`・`data/`・`lib/`・`components/`・`pages/`）を参照してください。

## `main.tsx`

### このファイルは何をするのか
ブラウザ上の HTML（`index.html`）にある `#root` 要素を取得し、React アプリ全体（`App`）を描画（マウント）する起動入口です。

### どこまでが責務なのか
- `index.css` の読み込みと `StrictMode` での初期マウント

### どこから先は別のファイルなのか
- URL ルーティングやヘッダー／フッターの配置 → `client/src/App.tsx`
- 各画面の中身 → `client/src/pages/`

---

## `App.tsx`

### このファイルは何をするのか
アプリ全体を `AuthProvider` で包み、共通外枠（`Header`・`Footer`）と `React Router` による URL ルーティングを定義します。

### どこまでが責務なのか
- `/`・`/result`・`/auth`・`/mypage` などのURLパスとページコンポーネントの対応付け
- 存在しないURLをトップ（`/`）へリダイレクトする設定

### どこから先は別のファイルなのか
- 各画面の入力管理・状態管理・計算呼び出し → `client/src/pages/`
- ヘッダーやフッターの見た目 → `client/src/components/Header.tsx`・`Footer.tsx`

---

## `index.css`

### このファイルは何をするのか
Tailwind CSS v4 を読み込み、アプリ全体のベース背景色・文字色・フォントを指定します。

### どこまでが責務なのか
- サイト全体に共通する基礎スタイルのみ

### どこから先は別のファイルなのか
- 個別のカード・ボタン・モーダルなどの装飾 → 各コンポーネント内の Tailwind クラス

---

## `vite-env.d.ts`

### このファイルは何をするのか
Vite 固有の型定義（`.css` や画像ファイルの `import` を許可する宣言）を TypeScript に伝えます。

### どこまでが責務なのか
- Vite クライアント型参照（`/// <reference types="vite/client" />`）の1行宣言のみ

### どこから先は別のファイルなのか
- アプリ独自のデータ型 → `client/src/types/index.ts`
