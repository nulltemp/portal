# portal

nulltemp のポートフォリオとブログを合わせたポータルサイト。Astro で作り、全ページを静的な HTML に書き出して Cloudflare Workers で配信しています。

## 必要なもの

- Node.js 24 以上（`.node-version`）
- npm

## 開発

```
npm install       # 依存パッケージのインストール
npm run dev       # 開発サーバー（http://127.0.0.1:4321。下書きも表示）
npm run build     # 全ページを静的 HTML に書き出して dist/ に出力
npm run serve     # ビルド結果のプレビュー（http://127.0.0.1:4233）
npm run lint      # ESLint と Prettier（--fix 付き。リポジトリ全体が対象）
```

## 記事を書く

### 管理画面で書く

PC の中だけで動く管理画面（Sveltia CMS）があります。GitHub へのログインや鍵は要りません。Chrome か Edge で開いてください（Firefox と Safari は未対応です）。

1. `npm run dev` を実行し、http://127.0.0.1:4321/admin/ を開く（最後の `/` も必要です）
2. 「ローカルリポジトリで作業」を押し、このリポジトリのフォルダーを選ぶ
3. 「新規作成」で記事を書いて保存する。URL は公開日と番号で自動で決まり（`/blog/2026-12-30-1/`、同じ日の 2 本目は `-2`）、変えたいときは保存する前に右の「スラッグ」を書き換える。保存した記事は http://127.0.0.1:4321/blog/ で確かめられます
4. 本番に出してよくなったら「下書き」をオフにして保存する
5. 変わったファイルを Git でコミットして push し、`develop` に向けた PR を出す（管理画面は GitHub には送りません）

画像は `public/images/blog/` に入ります。管理画面は開発サーバーにだけ付き、公開サイトには入りません（理由は `cms.ts`）。

### ファイルを直接書く

`src/content/blog/` に Markdown ファイルを1つ足すと、ファイル名が URL になります（`my-post.md` → `/blog/my-post/`）。一覧・カテゴリ・RSS・サイトマップ・トップの新着には自動で載ります。

```
---
title: 記事のタイトル
description: 一覧と検索結果に出る短い説明
date: 2026-12-25
category: development   # src/data/categories.ts のキー
service: proc-quest     # 任意。関連するサービス（src/data/services.ts の id）
updated: 2026-12-31     # 任意。更新日
draft: true             # 任意。true の間は本番に出ない
---

本文
```

公開する記事が 0 件のあいだ、`/blog/` は検索結果とサイトマップに出さず、広告も読み込みません。

必須の項目を書き忘れたり、無いカテゴリを書いたりすると、ビルドが失敗します。下書きは開発サーバーと Cloudflare Workers のプレビューには表示されます。リポジトリは公開なので、下書きも GitHub では読めます。

## サービスやゲームを足す

`src/data/services.ts` に1件足し、絵を `src/assets/services/{id}.svg`（420×250）に置きます。トップの「つくったもの」と「このサイトについて」に載ります。絵がないとビルドが失敗します。

## テスト

UI テストは Playwright です（`tests/e2e/`）。テストのたびに `npm run build` と `npm run serve` が走り、書き出した `dist/` に対してデスクトップとモバイル（Pixel 7）で実行します。ポートは兄弟サイトの E2E と重ならない 4233 です。テストは `tests/e2e/fixtures.ts` の `test`・`expect` を使い、外部への通信を止め、ページのエラーがあれば失敗にします。アクセシビリティの自動テスト（axe-core）も含みます。

```
npx playwright install chromium   # 初回と、@playwright/test の版を上げたとき。ブラウザをダウンロードする
npm run typecheck                 # 型チェック（astro check）。ビルドは型を見ない
npm test                          # テストを実行
npm run test:ui                   # Playwright の UI モードで実行
```

GitHub Actions（`.github/workflows/ci.yml`）が PR と、`develop`・`main` への push のたびに Lint（警告も失敗にする）・型チェック・テストを実行します。

`@playwright/test` は入れたブラウザと版を合わせるため、正確な版で固定しています。

## ブランチ

- `develop` がデフォルトブランチです。作業の PR と Dependabot の更新 PR は `develop` に向けて出し、CI が通ってからマージします。
- まとまったら `develop` → `main` の PR で本番に出します。`main` が Cloudflare Workers の本番のブランチです（`src/data/site.ts` の `PRODUCTION_BRANCH`）。
- `develop` のプレビューには下書きの記事も表示されます。

## サイトの URL を変えるとき

`src/data/site.ts` の `SITE_URL` だけを直します。canonical・OGP・サイトマップ・RSS・robots.txt・本文中のドメイン名・計測と広告を出すホスト名は、すべてここから決まります。`public/og.png` の絵にはドメイン名が入っているので、画像は作り直します。

## デプロイ

Cloudflare Workers の静的ファイル配信を使います（サーバーのコードはありません）。設定は `cloudflare.config.ts`、Cloudflare 側のビルド設定は次のとおりです。

- 本番のブランチ: `main`
- ビルドコマンド: 空欄（次の2つがそれぞれビルドも行う）
- デプロイコマンド: `npx cf deploy`
- プレビューのコマンド（`main` 以外のブランチ）: `npx cf previews deploy`

デプロイの前に中身だけ確かめるには `npx cf deploy --dry-run` を実行します。

レスポンスヘッダーは `public/_headers`、リダイレクトは `public/_redirects` で指定しています。
