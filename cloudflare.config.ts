import { defineConfig } from "cf/config";
import { SITE_HOST } from "./src/data/site.js";

// Cloudflare Workers の設定。サーバーのコードはなく、dist/ の静的ファイルだけを配信する
export default defineConfig({
  worker: {
    name: "portal",
    compatibilityDate: "2026-12-17",
    // 本番のドメイン。デプロイのときに DNS のレコードも作られる
    domains: [SITE_HOST],
    // 同じ内容が workers.dev でも開けると検索で重複するので、本番の URL は閉じ、プレビューの URL だけを残す
    workersDev: false,
    previewUrls: true,
    // 存在しない URL には dist/404.html をステータス 404 で返す（指定しないと本文が空になる）
    assets: { notFoundHandling: "404-page" }
  }
});
