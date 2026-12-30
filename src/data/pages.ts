// サイトマップに載せるページの一覧（/blog/ は公開する記事が 0 件のあいだ外す）。ブログの記事とカテゴリは src/content/blog/ から足す（src/pages/sitemap.xml.ts）。
// Node（UI テスト）からも読むので、ここでは .astro を import しない。
export const pages = ["/", "/about/", "/blog/", "/career/", "/privacy/"];

// ページごとに、sitemap.xml の lastmod（最後に変わったコミットの日付）を調べるファイル（リポジトリ直下からのパス）
export const pageSources: Record<string, string[]> = {
  // トップページには、作品（services.ts とその絵）・新着記事・経験の要約がある
  "/": [
    "src/pages/index.astro",
    "src/data/services.ts",
    "src/assets/services",
    "src/data/skills.ts",
    "src/content/blog"
  ],
  // 運営者情報は person.ts、サービスの一覧は services.ts、「技術情報の発信」と sameAs のリンクは links.ts から来る
  "/about/": [
    "src/pages/about.astro",
    "src/data/person.ts",
    "src/data/services.ts",
    "src/data/links.ts"
  ],
  "/blog/": ["src/pages/blog/index.astro", "src/content/blog"],
  "/career/": [
    "src/pages/career.astro",
    "src/data/works.ts",
    "src/data/skills.ts"
  ],
  "/privacy/": ["src/pages/privacy.astro"]
};
