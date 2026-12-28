import { test as base, expect } from "@playwright/test";

export { expect };

// 各テストで共通にすること（portfolio#137）:
// - テスト対象（astro preview のオリジン）以外への通信は止めて記録する。Google Fonts などの外部のネットワークに
//   テストが左右されず、GA・AdSense にも送られない。本番のホスト名を page.route で
//   手元の dist/ に差し替えるテストは、テストの中で後から登録したルートのほうが優先されるので、そのまま上書きできる
// - ページで起きた例外（pageerror）と、コンソールのエラーでテストを失敗させる。
//   止めた外部への通信の「Failed to load resource」だけは除く
// pageErrors は、意図的にエラーを起こすテストが確認後に空にできるよう公開している
export const test = base.extend<{
  externalRequests: string[];
  pageErrors: string[];
}>({
  externalRequests: [
    async ({ page, baseURL }, use) => {
      const requests: string[] = [];
      const origin = new URL(baseURL!).origin;
      await page.route(
        url => url.origin !== origin,
        route => {
          requests.push(route.request().url());
          return route.abort();
        }
      );
      await use(requests);
    },
    // テストで使わなくても必ず有効にする
    { auto: true }
  ],
  // eslint-disable-next-line no-empty-pattern -- Playwright のフィクスチャは第1引数を分割代入で受け取る必要がある
  pageErrors: async ({}, use) => {
    await use([]);
  },
  page: async ({ page, pageErrors }, use) => {
    page.on("pageerror", error => pageErrors.push(String(error)));
    page.on("console", message => {
      if (
        message.type() === "error" &&
        !message.text().startsWith("Failed to load resource")
      ) {
        pageErrors.push(message.text());
      }
    });
    await use(page);
    expect(
      pageErrors,
      "ページで JavaScript のエラーかコンソールのエラーが起きた"
    ).toEqual([]);
  }
});
