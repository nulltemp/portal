import { execFileSync } from "node:child_process";
import { existsSync, mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test, expect } from "./fixtures.js";
import { PRODUCTION_BRANCH, SITE_URL } from "../../src/data/site.js";
import services from "../../src/data/services.js";
import { posts } from "./posts.js";

test.describe("ブログ", () => {
  test("ナビから一覧へ移り、記事を開ける", async ({ page, isMobile }) => {
    await page.goto("/");
    if (isMobile) {
      await page.getByRole("button", { name: "メニュー", exact: true }).click();
    }
    await page
      .getByRole("navigation", { name: "メインナビゲーション" })
      .getByRole("link", { name: "Blog" })
      .click();
    await expect(page).toHaveURL(/\/blog\/$/);
    await expect(
      page.getByRole("heading", { level: 1, name: "ブログ" })
    ).toBeVisible();

    await page.getByRole("link", { name: posts[0].title }).click();
    await expect(page).toHaveURL(new RegExp(`${posts[0].path}$`));
    await expect(
      page.getByRole("heading", { level: 1, name: posts[0].title })
    ).toBeVisible();
  });

  for (const post of posts) {
    test(`${post.path} が一覧・カテゴリ・RSS・サイトマップに載っている`, async ({
      page,
      request
    }) => {
      for (const path of ["/blog/", `/blog/category/${post.category}/`]) {
        await page.goto(path);
        await expect(
          page.locator(`main h2 a[href="${post.path}"]`)
        ).toHaveCount(1);
      }
      for (const path of ["/rss.xml", "/sitemap.xml"]) {
        const xml = await (await request.get(path)).text();
        expect(xml).toContain(`${SITE_URL}${post.path}<`);
      }
    });

    test(`${post.path} の構造化データと関連するサービス`, async ({ page }) => {
      await page.goto(post.path);
      const data = JSON.parse(
        await page.locator('script[type="application/ld+json"]').textContent()
      );
      expect(data["@type"]).toBe("BlogPosting");
      expect(data.headline).toBe(post.title);
      expect(data.url).toBe(`${SITE_URL}${post.path}`);
      const service = services.find(({ id }) => id === post.service);
      await expect(page.locator(".related-service a")).toHaveCount(
        service ? 1 : 0
      );
      if (service) {
        await expect(page.locator(".related-service a")).toHaveAttribute(
          "href",
          service.url
        );
      }
    });
  }

  // 下書きが本番に出ないことを、本番のブランチと同じ環境変数のビルドで確かめる
  test("本番のビルドに下書きと管理画面を含めない", async ({ isMobile }) => {
    test.skip(isMobile, "画面の幅によらないので 1 回だけ");
    const outDir = mkdtempSync(join(tmpdir(), "portfolio-production-"));
    try {
      execFileSync("npx", ["astro", "build", "--outDir", outDir], {
        env: {
          ...process.env,
          SHOW_DRAFTS: "",
          WORKERS_CI: "1",
          WORKERS_CI_BRANCH: PRODUCTION_BRANCH
        },
        stdio: "pipe"
      });
      expect(existsSync(join(outDir, "blog/index.html"))).toBe(true);
      expect(existsSync(join(outDir, "blog/markdown-sample"))).toBe(false);
      // 管理画面（cms.js）は開発サーバーにだけ付く
      expect(existsSync(join(outDir, "admin"))).toBe(false);
      for (const file of ["index.html", "blog/index.html", "rss.xml"]) {
        expect(readFileSync(join(outDir, file), "utf8")).not.toContain(
          "markdown-sample"
        );
      }
    } finally {
      rmSync(outDir, { recursive: true, force: true });
    }
  });
});
