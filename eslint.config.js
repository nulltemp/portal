import js from "@eslint/js";
import pluginAstro from "eslint-plugin-astro";
import prettierRecommended from "eslint-plugin-prettier/recommended";
import globals from "globals";
import tseslint from "typescript-eslint";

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
  ...tseslint.configs.recommended,
  ...pluginAstro.configs["flat/recommended"],
  prettierRecommended,
  {
    // .astro の <script> の中身は、ファイル全体の整形でまとめて検査する
    files: ["**/*.astro/*.{js,ts}", "*.astro/*.{js,ts}"],
    rules: { "prettier/prettier": "off" }
  },
  {
    // 未定義の名前は型チェック（astro check）が見つける。ESLint は Astro の型（ImageMetadata など）を知らない
    files: ["**/*.astro"],
    rules: { "no-undef": "off" }
  },
  {
    files: ["**/*.{js,ts,astro}"],
    languageOptions: {
      globals: {
        ...globals.browser,
        ...globals.node
      }
    }
  }
];
