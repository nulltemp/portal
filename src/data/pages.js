// サイトマップに載せるページの一覧（/blog/ は公開する記事が 0 件のあいだ外す）。ブログの記事とカテゴリは src/content/blog/ から足す（src/pages/sitemap.xml.js）。
// Node（UI テスト）からも読むので、ここでは .astro を import しない。
export const pages = ["/", "/about/", "/blog/", "/privacy/"];

// ページごとに、sitemap.xml の lastmod（最後に変わったコミットの日付）を調べるファイル（リポジトリ直下からのパス）
export const pageSources = {
  // トップページの内容は各欄のコンポーネントとデータにある
  "/": ["src/pages/index.astro", "src/components", "src/data"],
  // 運営者情報は person.js、サービスの一覧は services.js、「技術情報の発信」と sameAs のリンクは links.js から来る
  "/about/": [
    "src/pages/about.astro",
    "src/data/person.js",
    "src/data/services.js",
    "src/data/links.js"
  ],
  "/blog/": ["src/pages/blog/index.astro", "src/content/blog"],
  "/privacy/": ["src/pages/privacy.astro"]
};
