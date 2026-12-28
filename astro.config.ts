import { defineConfig } from "astro/config";
import cms from "./cms.ts";
import markdownProcessor from "./markdown.ts";
import { SITE_URL } from "./src/data/site.ts";

// https://docs.astro.build/ja/reference/configuration-reference/
export default defineConfig({
  site: SITE_URL,
  // 全ページを /about/index.html の形で静的に書き出し、URL は末尾スラッシュ付きに揃える
  output: "static",
  // 記事の管理画面。開発サーバーにだけ付く
  integrations: [cms()],
  trailingSlash: "always",
  build: {
    format: "directory",
    // public/_headers で長くキャッシュさせるディレクトリと揃える
    assets: "assets"
  },
  markdown: {
    processor: markdownProcessor,
    shikiConfig: {
      // 色は global.css で OS の設定に合わせて切り替える
      themes: {
        light: "github-light-high-contrast",
        dark: "github-dark-high-contrast"
      },
      defaultColor: false,
      wrap: false
    }
  },
  // npm run serve（astro preview）と UI テストのサーバー。兄弟サイトの E2E と重ならないポートにする
  // （4173: life-game-vue、4183: proc-quest、4193: coin-catching-game、4203: dev-tools、4213: Itineos、4223: portfolio）。
  // Playwright は手元では既に動いているサーバーを再利用するため、同じポートだと別のサイトをテストしてしまう（portfolio#136）
  server: ({ command }) => ({
    port: command === "preview" ? 4233 : 4321,
    host: "127.0.0.1"
  })
});
