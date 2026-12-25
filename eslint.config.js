import js from "@eslint/js";
import pluginAstro from "eslint-plugin-astro";
import prettierRecommended from "eslint-plugin-prettier/recommended";
import globals from "globals";

export default [
  {
    // npm run lint・CI は "." を渡すので、ビルドと Playwright の出力（レポートの JS など）は除く（portfolio#140）
    ignores: [
      "dist/**",
      ".astro/**",
      "playwright-report/**",
      "test-results/**",
      "blob-report/**"
    ]
  },
  js.configs.recommended,
  ...pluginAstro.configs["flat/recommended"],
  prettierRecommended,
  {
    // .astro の <script> の中身は、ファイル全体の整形でまとめて検査する
    files: ["**/*.astro/*.js", "*.astro/*.js"],
    rules: { "prettier/prettier": "off" }
  },
  {
    files: ["**/*.{js,astro}"],
    languageOptions: {
      globals: {
        ...globals.browser,
        ...globals.node
      }
    }
  }
];
