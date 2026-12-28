// 複数のページで使う値

// 公開する URL（末尾の / なし）。URL を変えるときはここだけを直す。canonical・OGP・サイトマップ・RSS・robots.txt・
// 本文中のドメイン名・計測と広告を出すホスト名は、すべてここから決まる。astro.config.ts と UI テストも読む
export const SITE_URL = "https://nulltemp.com";
export const SITE_HOST = new URL(SITE_URL).host;

// Cloudflare Workers の本番のブランチ。これ以外のブランチのプレビューには下書きの記事も出す
export const PRODUCTION_BRANCH = "main";

export const SITE_NAME = "nulltemp's portfolio";

// お問い合わせの Google フォーム。Contact 欄とプライバシーポリシーで使う
export const CONTACT_FORM_URL =
  "https://docs.google.com/forms/d/e/1FAIpQLSdDA-fXdX0pxWWJZY6KDD15joN2WCk6xoF1G3VnKciYL3uVKA/viewform";

// ページから絶対 URL を作る（構造化データなど）
export const absoluteUrl = (path: string) => new URL(path, SITE_URL).href;
