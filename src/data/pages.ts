// サイトマップに載せるページの一覧（/blog/ は公開する記事が 0 件のあいだ外す）。ブログの記事とカテゴリは src/content/blog/ から足す（src/pages/sitemap.xml.ts）。
// Node（UI テスト）からも読むので、ここでは .astro を import しない。
export const pages = ["/", "/about/", "/blog/", "/privacy/"];

// ページごとに、sitemap.xml の lastmod（最後に変わったコミットの日付）を調べるファイル（リポジトリ直下からのパス）
export const pageSources: Record<string, string[]> = {
  // トップページの内容は各欄のコンポーネントとデータにある
  "/": ["src/pages/index.astro", "src/components", "src/data"],
  // 運営者情報は person.ts、サービスの一覧は services.ts、「技術情報の発信」と sameAs のリンクは links.ts から来る
  "/about/": [
    "src/pages/about.astro",
    "src/data/person.ts",
    "src/data/services.ts",
    "src/data/links.ts"
  ],
  "/blog/": ["src/pages/blog/index.astro", "src/content/blog"],
  "/privacy/": ["src/pages/privacy.astro"]
};
