import { defineConfig } from "cf/config";

// Cloudflare Workers の設定。サーバーのコードはなく、dist/ の静的ファイルだけを配信する
export default defineConfig({
  worker: {
    name: "portal",
    compatibilityDate: "2026-12-17",
    // 存在しない URL には dist/404.html をステータス 404 で返す（指定しないと本文が空になる）
    assets: { notFoundHandling: "404-page" }
  }
});
