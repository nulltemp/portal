import { execFileSync } from "node:child_process";
import { existsSync, mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test, expect } from "./fixtures.ts";
import { numberByDay } from "../../cms.ts";
import { PRODUCTION_BRANCH, SITE_URL } from "../../src/data/site.ts";
import services from "../../src/data/services.ts";
import { newestFirst } from "../../src/lib/postOrder.ts";
import { posts } from "./posts.ts";

test.describe("ブログ", () => {
  test("ナビから一覧へ移り、記事を開ける", async ({ page }) => {
    await page.goto("/");
    await page
      .getByRole("navigation", { name: "メインナビゲーション" })
      .getByRole("link", { name: "ブログ" })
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
        (await page
          .locator('script[type="application/ld+json"]')
          .textContent())!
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

  // 同じ日の記事は、管理画面の付ける番号が大きいほど新しい（#39）
  test("同じ日の記事は番号の大きいほうを新しいとみなす", ({ isMobile }) => {
    test.skip(isMobile, "画面の幅によらないので 1 回だけ");
    const sorted = [
      ["2026-12-31-1", "2026-12-31"],
      ["2026-12-31-10", "2026-12-31"],
      ["2026-12-30-3", "2026-12-30"],
      ["2027-01-01-1", "2027-01-01"],
      ["2026-12-31-2", "2026-12-31"]
    ]
      .map(([id, date]) => ({ id, data: { date: new Date(date) } }))
      .sort(newestFirst);
    expect(sorted.map(({ id }) => id)).toEqual([
      "2027-01-01-1",
      "2026-12-31-10",
      "2026-12-31-2",
      "2026-12-31-1",
      "2026-12-30-3"
    ]);
  });

  test("一覧・RSS・前後の記事のリンクが新しい順に並ぶ", async ({
    page,
    request
  }) => {
    const paths = posts
      .map(({ id, path, date }) => ({ id, path, data: { date } }))
      .sort(newestFirst)
      .map(({ path }) => path);

    await page.goto("/blog/");
    const links = page.locator("main h2 a");
    expect(
      await links.evaluateAll(list => list.map(a => a.getAttribute("href")))
    ).toEqual(paths);

    const rss = await (await request.get("/rss.xml")).text();
    const inRss = [...rss.matchAll(/<link>([^<]+\/blog\/[^<]+)<\/link>/g)];
    expect(inRss.map(([, url]) => url)).toEqual(
      paths.map(path => `${SITE_URL}${path}`)
    );

    await page.goto(paths[1]);
    const neighbor = (label: string) =>
      page.locator(".post-nav p", { hasText: label }).locator("a");
    await expect(neighbor("次の記事")).toHaveAttribute("href", paths[0]);
    await expect(neighbor("前の記事")).toHaveAttribute("href", paths[2]);
  });

  // 見本の記事には、長いコードの入った表・脚注・チェックリストがある
  test("記事の長いコードの表と長い英単語のタイトルが、スマホの幅に収まる", async ({
    page
  }) => {
    await page.goto("/blog/markdown-sample/");
    await expect(page.locator(".prose td > code").last()).toBeAttached();
    await page.locator(".page-title").evaluate(title => {
      title.textContent = "useExperimentalConcurrentRendering の使い方";
    });
    for (const width of [360, 412]) {
      await page.setViewportSize({ width, height: 800 });
      expect(
        await page.evaluate(() => document.documentElement.scrollWidth)
      ).toBe(width);
    }
  });

  test("脚注とチェックリストを日本語の名前で読み上げる", async ({ page }) => {
    await page.goto("/blog/markdown-sample/");
    await expect(
      page.getByRole("heading", { level: 2, name: "脚注" })
    ).toBeAttached();
    await expect(
      page.getByRole("link", { name: "脚注 1 の参照元に戻る", exact: true })
    ).toBeVisible();
    for (const name of ["済んだ項目", "npm test を実行する", "入れ子の項目"]) {
      await expect(
        page.getByRole("checkbox", { name, exact: true })
      ).toBeVisible();
    }
  });

  // @sveltia/cms を上げて差し替える場所が変わると、同じ日の 2 本目の URL が 2026-12-30-1-1 になる（#7）
  test("管理画面で同じ日の記事に番号を付ける差し替えが効く", ({ isMobile }) => {
    test.skip(isMobile, "画面の幅によらないので 1 回だけ");
    const source = readFileSync(
      "node_modules/@sveltia/cms/dist/sveltia-cms.js",
      "utf8"
    );
    const patched = numberByDay(source);
    const inserted = '.replace(/^(\\d{4}-\\d{2}-\\d{2})-1$/,"$1")';
    expect(patched.split(inserted)).toHaveLength(2);
    expect(patched.replace(inserted, "")).toBe(source);
  });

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
      // 管理画面（cms.ts）は開発サーバーにだけ付く
      expect(existsSync(join(outDir, "admin"))).toBe(false);
      for (const file of ["index.html", "blog/index.html", "rss.xml"]) {
        expect(readFileSync(join(outDir, file), "utf8")).not.toContain(
          "markdown-sample"
        );
      }
      // 公開する記事が 0 件のあいだだけ、/blog/ を検索・広告・サイトマップの対象から外す（#12）
      const empty = posts.every(post => post.draft);
      const blog = readFileSync(join(outDir, "blog/index.html"), "utf8");
      expect(blog.includes('<meta name="robots" content="noindex">')).toBe(
        empty
      );
      expect(blog).toMatch(new RegExp(`const ads = ${!empty};`));
      expect(
        readFileSync(join(outDir, "sitemap.xml"), "utf8").includes(
          `<loc>${SITE_URL}/blog/</loc>`
        )
      ).toBe(!empty);
    } finally {
      rmSync(outDir, { recursive: true, force: true });
    }
  });
});
