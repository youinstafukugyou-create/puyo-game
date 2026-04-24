# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

@AGENTS.md

## Commands

```bash
npm run dev      # Start dev server (Turbopack, outputs to .next/dev)
npm run build    # Production build (Turbopack)
npm run start    # Start production server
npm run lint     # Run ESLint directly (next lint is removed in v16)
```

To use Webpack instead of Turbopack: `next dev --webpack` / `next build --webpack`.

## Architecture

This is a **Next.js 16.2.4** app using the **App Router** with React 19.2.4 and plain JavaScript (no TypeScript). Entry points:

- `app/layout.js` — root layout, wraps all pages, defines `<html>/<body>` and global fonts
- `app/page.js` — home route (`/`)
- `app/globals.css` — global styles
- `eslint.config.mjs` — ESLint flat config (uses `eslint-config-next/core-web-vitals`)

## Next.js 16 Breaking Changes

**Always read `node_modules/next/dist/docs/` before writing code.** Key differences from prior versions:

### Async Request APIs (fully breaking)
`cookies()`, `headers()`, `draftMode()`, `params`, and `searchParams` are async — always `await` them:
```js
export default async function Page({ params, searchParams }) {
  const { slug } = await params
  const query = await searchParams
}
```

### Routing conventions
- `middleware.js` is renamed to `proxy.js`; the exported function is named `proxy` (not `middleware`)
- Parallel route slots (`@slot/`) require explicit `default.js` files or builds fail
- `skipMiddlewareUrlNormalize` → `skipProxyUrlNormalize`

### Caching APIs
- `revalidateTag(tag)` now requires a second `cacheLife` argument: `revalidateTag('posts', 'max')`
- `unstable_cacheLife` / `unstable_cacheTag` → `cacheLife` / `cacheTag` (stable, no prefix)
- `experimental.dynamicIO` → top-level `cacheComponents: true`
- `experimental.ppr` (PPR) → top-level `cacheComponents: true`
- New: `updateTag(tag)` for read-your-writes semantics in Server Actions
- New: `refresh()` from `next/cache` to refresh the client router from a Server Action

### Turbopack config
`experimental.turbopack` is now a top-level `turbopack` key in `next.config.mjs`.

### Images (`next/image`)
- `next/legacy/image` is deprecated — use `next/image`
- `images.domains` is deprecated — use `images.remotePatterns`
- Local images with query strings require `images.localPatterns.search` config
- Default `minimumCacheTTL` changed from 60s → 4h

### Removed APIs
- `next lint` CLI command — use `eslint` directly
- `serverRuntimeConfig` / `publicRuntimeConfig` — use `process.env` and `NEXT_PUBLIC_` prefix
- AMP (`next/amp`, `useAmp`, `config.amp`)
- `devIndicators.appIsrStatus`, `buildActivity`, `buildActivityPosition`
- `unstable_rootParams`

### Build output
- `next dev` outputs to `.next/dev`; `next build` outputs to `.next`
- `next build` no longer runs the linter automatically
- `size` and `First Load JS` metrics removed from build output

## Server vs. Client Components

All layouts and pages are Server Components by default. Add `'use client'` only when you need state, event handlers, `useEffect`, or browser APIs. Keep `'use client'` boundaries as narrow as possible.

Client-only env vars must be prefixed `NEXT_PUBLIC_`. Server env vars are never sent to the browser.

---

## ぷよぷよアプリ 要件定義

### 概要

モダン・ポップなデザインで「かわいさ」を重視したぷよぷよ対戦Webアプリ。
プレイヤー vs CPU の1対1対戦。HTML5 Canvas + `requestAnimationFrame` でなめらかな描画。

---

### ゲームルール

**フィールド**
- 6列 × 13行（標準仕様）
- 14行目（非表示）でゲームオーバー判定

**ぷよ**
- 4色（赤・青・緑・黄）
- 2個1組（上下配置）でフィールド上部中央から落下
- 同色ぷよが4個以上連結 → 消去（ポップ）
- 消去後に上部のぷよが落下し再度連結判定（連鎖）

**おじゃまぷよ**
- プレイヤーが連鎖すると相手フィールドにおじゃまぷよを送る
- 送り量 = 消去ぷよ数 × 連鎖ボーナス（係数は本家準拠）
- 自分が連鎖することで相殺できる（相殺しきれない分が降る）
- おじゃまぷよは連結判定の対象外だが隣接するぷよが消えると一緒に消える

**スコア計算**（本家ぷよぷよ準拠）
- 得点 = (10 × 消去ぷよ数) × (連鎖ボーナス + 連結ボーナス + 色ボーナス)
- 連鎖ボーナス: 1連鎖=0, 2連鎖=8, 3連鎖=16, 4連鎖=32 …

**ゲームオーバー**
- フィールド上端（14行目）にぷよが置かれたとき
- 先にゲームオーバーになった方が負け

---

### CPU AI

| 難易度 | 戦略 | 思考遅延 |
|--------|------|---------|
| Easy   | ランダムな列・回転で配置 | 0.5〜1秒 |
| Normal | 全配置を評価し最高スコア列へ（1手先読み） | 0.3〜0.7秒 |

思考遅延を入れることで人間らしい動きを演出する。

---

### コントロール

| 操作           | キーボード  | モバイル（タッチ） |
|----------------|------------|-----------------|
| 左移動         | `←`        | 左スワイプ        |
| 右移動         | `→`        | 右スワイプ        |
| 時計回り回転   | `Z` / `↑`  | 画面左半分タップ  |
| 反時計回り回転 | `X`        | 画面右半分タップ  |
| ソフトドロップ | `↓`        | 下スワイプ        |
| ハードドロップ | `Space`    | 下フリック        |

---

### UI/UX 設計

**デザインコンセプト**
- カラーパレット: パープル〜ピンク〜コーラルのグラデーション背景
- ぷよ: 光沢のある球体（`radialGradient`）、白目＋黒目の表情あり
- フォント: 丸みのあるポップ系（Nunito / M PLUS Rounded 1c）

**画面レイアウト**
```
┌──────────────────────────────────────────────────────┐
│               🎮 ぷよぷよ TITLE                       │
├───────────────┬──────────────┬───────────────────────┤
│  PLAYER       │   おじゃま   │  CPU                  │
│  NEXT: [　]  │   カウンター  │  NEXT: [　]           │
│  [Canvas]    │               │  [Canvas]             │
│  6×13        │               │  6×13                 │
│  SCORE:       │               │  SCORE:               │
│  CHAIN:       │               │  CHAIN:               │
└───────────────┴──────────────┴───────────────────────┘
```

**アニメーション一覧**

| イベント         | 内容                                           |
|------------------|------------------------------------------------|
| ぷよ落下         | 重力加速度で滑らかに落下                        |
| 回転             | ペアがピボット中心にくるっと回転                |
| ハードドロップ   | 落下軌跡を一瞬白く光らせる                      |
| ぷよ消去         | 0.3秒で拡大→透明化（ポップ）+ パーティクル散布  |
| 連鎖通知         | 「2連鎖！」テキストが弾けて表示                 |
| おじゃまぷよ降下 | 振り子揺れで落ちてくる                          |
| ゲームオーバー   | フィールドがグレースケールにフェード            |

---

### 技術設計

**ファイル構成**
```
app/
├── page.js                  # ゲームページ（Server Component）
├── layout.js                # メタデータ更新（タイトル・OG）
├── globals.css              # グローバルスタイル
├── components/
│   ├── PuyoGame.js          # ゲーム全体コンテナ（'use client'）
│   ├── GameCanvas.js        # Canvas 描画コンポーネント
│   ├── ScorePanel.js        # スコア・連鎖数・NEXT表示
│   ├── OjamaCounter.js      # おじゃまぷよカウンター
│   └── ResultModal.js       # 勝敗結果モーダル
└── lib/
    ├── constants.js         # フィールドサイズ・色・スコア係数定数
    ├── gameState.js         # useReducer の初期状態・reducer・フェーズ定義
    ├── puyoLogic.js         # 連結判定・連鎖計算（純粋関数）
    ├── renderer.js          # Canvas 描画関数（ぷよ・表情・パーティクル）
    ├── cpu.js               # CPU AI ロジック
    └── useGameLoop.js       # requestAnimationFrame ループ + 入力処理（hook）
```

**ゲームフェーズ（状態機械）**
```
idle → falling → locking → matching → popping → dropping → falling
                                           ↑___連鎖継続___↑
```

**Canvas 描画方針**
- ぷよ本体: `arc()` + `createRadialGradient()` で光沢球体
- 表情: 白目 `arc()`（白塗り）→ 黒目 `arc()`（黒塗り）を重ね描画
- パーティクル: 消去セルから 8〜12 個の小円を四散させる
- 背景: `OffscreenCanvas` に事前描画してチラつき防止

**状態管理**
- `useReducer` でゲーム状態（フィールド・現在ぷよ・スコア・おじゃまバッファ・フェーズ）を管理
- 両プレイヤー（player / cpu）の状態を1つの reducer で統合管理

---

### 実装順序（マイルストーン）

1. `constants.js` + `puyoLogic.js` — フィールド定義・連結判定・消去ロジック
2. `gameState.js` — フェーズ状態機械と reducer
3. `renderer.js` — Canvas 静的描画（ぷよ・フィールド・表情）
4. `useGameLoop.js` — 落下タイマー・入力処理
5. `GameCanvas.js` / `PuyoGame.js` — コンポーネント統合・ゲーム動作確認
6. アニメーション — 消去ポップ・連鎖テキスト・パーティクル
7. おじゃまぷよ — 送受信ロジックと降下アニメーション
8. CPU AI — 難易度 Easy / Normal
9. UI 仕上げ — スコアパネル・勝敗モーダル・モバイルタッチ対応
