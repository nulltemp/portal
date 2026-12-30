import { test, expect } from "./fixtures.ts";
import services from "../../src/data/services.ts";
import links from "../../src/data/links.ts";
import {
  otherBackendSkills,
  otherFrontendSkills,
  skills
} from "../../src/data/skills.ts";
import { works } from "../../src/data/works.ts";
import { SITE_URL } from "../../src/data/site.ts";

test.describe("トップページ", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto("/");
  });

  test("タイトルと canonical が設定されている", async ({ page }) => {
    await expect(page).toHaveTitle(/nulltemp's portfolio/);
    await expect(page.locator('link[rel="canonical"]')).toHaveAttribute(
      "href",
      `${SITE_URL}/`
    );
  });

  test("サイト名が h1 になっている", async ({ page }) => {
    await expect(
      page.getByRole("heading", { level: 1, name: "nulltemp", exact: true })
    ).toBeVisible();
  });

  test("本文の Tab の止まり先が操作できるものだけになっている（portfolio#154）", async ({
    page
  }) => {
    await page.goto("/");
    const others = await page
      .locator("main [tabindex]")
      .evaluateAll(elements =>
        elements
          .filter(
            el => el.tabIndex >= 0 && !el.matches("a[href], button, summary")
          )
          .map(el => el.outerHTML.slice(0, 120))
      );
    expect(others).toEqual([]);

    // 実際に Tab で本文を最後まで進む。最初の Tab は「本文へスキップ」
    await page.keyboard.press("Tab");
    await page.keyboard.press("Enter");
    await expect(page.locator("#main-content")).toBeFocused();
    const targets = await page
      .locator("main")
      .locator("a[href], button, summary")
      .count();
    for (let i = 0; i < targets; i++) {
      await page.keyboard.press("Tab");
      await expect(
        page.locator(
          "main a[href]:focus, main button:focus, main summary:focus"
        )
      ).toHaveCount(1);
    }
    await page.keyboard.press("Tab");
    await expect(page.locator("main :focus")).toHaveCount(0);
  });

  test("作品がすべて、絵と種類を付けて services.ts の順に並ぶ（#6、#22）", async ({
    page
  }) => {
    const tiles = page.locator("#works .service-tile");
    await expect(tiles).toHaveCount(services.length);
    for (const [index, service] of services.entries()) {
      const tile = tiles.nth(index);
      await expect(tile).toHaveAttribute("href", service.url);
      await expect(tile.locator(".service-title")).toHaveText(service.title);
      await expect(tile.locator(".service-kind")).toHaveText(
        service.kind === "game" ? "ゲーム" : "ツール"
      );
      // 絵のファイルが読めている
      await expect
        .poll(() =>
          tile
            .locator("img")
            .evaluate(img => (img as HTMLImageElement).naturalWidth)
        )
        .toBeGreaterThan(0);
    }
    // サービスごとの紹介ページは廃止した（portfolio#97）
    await expect(page.locator('main a[href^="/services/"]')).toHaveCount(0);
  });

  test("フッターのプロフィールのリンクが構造化データの sameAs と同じ順に並ぶ", async ({
    page
  }) => {
    const hrefs = await page
      .locator(".profile-links a")
      .evaluateAll(els => els.map(el => el.getAttribute("href")));
    const urls = links.map(link => link.url);
    expect(hrefs).toEqual(urls);
    const json = await page
      .locator('script[type="application/ld+json"]')
      .textContent();
    expect(JSON.parse(json!).mainEntity.sameAs).toEqual(urls);
  });
});

for (const path of ["/", "/career/", "/blog/", "/about/", "/privacy/"]) {
  test(`${path} の見出しのレベルが飛んでいない`, async ({ page }) => {
    await page.goto(path);
    const levels = await page
      .locator("h1, h2, h3, h4, h5, h6")
      .evaluateAll(els => els.map(el => Number(el.tagName.slice(1))));
    expect(levels.filter(level => level === 1)).toHaveLength(1);
    let previous = 0;
    for (const level of levels) {
      expect(level, `h${previous} の次が h${level}`).toBeLessThanOrEqual(
        previous + 1
      );
      previous = level;
    }
  });
}

test.describe("経歴", () => {
  test("案件がすべて並び、押すと担当内容と使用技術が開く", async ({ page }) => {
    await page.goto("/career/");
    const items = page.locator(".timeline details");
    await expect(items.locator("h3")).toHaveText(
      works.map(({ title }) => title)
    );
    // 最初の案件だけ開いている
    const details = page.locator(".work-detail");
    await expect(details.filter({ visible: true })).toHaveCount(1);

    const second = items.nth(1);
    await second.locator("summary").focus();
    await page.keyboard.press("Enter");
    await expect(second.locator(".work-detail")).toBeVisible();
    for (const text of [...works[1].contents, ...works[1].technologies]) {
      await expect(second.locator(".work-detail")).toContainText(text);
    }
  });

  test("年表の帯が、枠の中に古い案件ほど左に並ぶ", async ({ page }) => {
    await page.goto("/career/");
    const bars = await page.locator(".timeline-bar").evaluateAll(els =>
      els.map(el => {
        const bar = el.getBoundingClientRect();
        const track = el.parentElement!.getBoundingClientRect();
        return {
          left: bar.left - track.left,
          right: track.right - bar.right,
          width: bar.width
        };
      })
    );
    expect(bars).toHaveLength(works.length);
    for (const [index, bar] of bars.entries()) {
      expect(bar.width).toBeGreaterThan(0);
      expect(bar.left).toBeGreaterThanOrEqual(-0.5);
      expect(bar.right).toBeGreaterThanOrEqual(-0.5);
      if (index > 0) expect(bar.left).toBeLessThan(bars[index - 1].left);
    }
  });

  test("案件の使用技術がすべてスキルに同じ表記で載っている", () => {
    // 社外に名前のない「自社フレームワーク」はスキルに載せない（portfolio#45）
    const listed = [
      "自社フレームワーク",
      ...skills.map(({ title }) => title),
      ...otherFrontendSkills,
      ...otherBackendSkills.flatMap(({ skills }) => skills)
    ];
    const missing = works
      .flatMap(({ technologies }) => technologies)
      .filter(tech => !listed.includes(tech));
    expect(missing).toEqual([]);
  });
});

test.describe("ナビゲーション", () => {
  test("ナビで各ページへ移り、今いるページに aria-current が付く", async ({
    page
  }) => {
    await page.goto("/about/");
    const nav = page.getByRole("navigation", { name: "メインナビゲーション" });
    await expect(nav.locator("[aria-current]")).toHaveCount(0);
    for (const [name, path] of [
      ["経歴", "/career/"],
      ["ブログ", "/blog/"],
      ["つくったもの", "/"]
    ]) {
      await nav.getByRole("link", { name }).click();
      await expect(page).toHaveURL(new RegExp(`:\\d+${path}$`));
      await expect(nav.locator("[aria-current]")).toHaveText(name);
    }
  });

  test("「このサイトについて」のお問い合わせのリンクで、フッターへ移る", async ({
    page
  }) => {
    await page.goto("/about/");
    await page.locator('main a[href="#contact"]').first().click();
    await expect(page.locator("#contact")).toBeFocused();
    await expect(page.locator("#contact .contact-button")).toBeInViewport();
  });

  test("フッターから /about/ に移ると、ページの先頭から操作できる", async ({
    page
  }) => {
    await page.goto("/");
    const link = page.getByRole("link", { name: "このサイトについて" });
    await link.focus();
    await page.keyboard.press("Enter");
    await expect(page).toHaveURL(/\/about\/$/);
    expect(await page.evaluate(() => window.scrollY)).toBe(0);

    // フッターのリンクの位置が残らず、最初の Tab は「本文へスキップ」に進む（portfolio#162）
    await page.keyboard.press("Tab");
    await expect(
      page.getByRole("link", { name: "本文へスキップ" })
    ).toBeFocused();
  });

  test("お問い合わせはフォームを埋め込まず、新しいタブで開くリンクを置く", async ({
    page
  }) => {
    await page.goto("/");
    const link = page
      .locator("#contact")
      .getByRole("link", { name: /お問い合わせフォーム/ });
    await expect(link).toHaveAttribute(
      "href",
      /^https:\/\/docs\.google\.com\/forms\/.+\/viewform$/
    );
    await expect(link).toHaveAttribute("target", "_blank");
    await expect(page.locator("iframe")).toHaveCount(0);
  });

  for (const path of ["/", "/career/", "/about/", "/privacy/"]) {
    test(`${path} の新しいタブで開くリンクは、そのことを名前で知らせる`, async ({
      page
    }) => {
      await page.goto(path);
      const links = page.locator('a[target="_blank"]');
      expect(await links.count()).toBeGreaterThan(0);
      for (const link of await links.all()) {
        await expect(link).toHaveAccessibleName(/新しいタブで開きます/);
        await expect(link).toHaveAttribute("rel", /\bnoopener\b/);
      }
    });
  }

  test("フッターから「このサイトについて」へ移動する", async ({ page }) => {
    await page.goto("/");
    await page.getByRole("link", { name: "このサイトについて" }).click();
    await expect(page).toHaveURL(/\/about\/$/);
    await expect(
      page.getByRole("heading", { level: 1, name: "このサイトについて" })
    ).toBeVisible();
  });
});

test.describe("レイアウト", () => {
  for (const width of [320, 360, 600, 900]) {
    test(`幅 ${width}px で横にはみ出さない`, async ({ page }) => {
      await page.setViewportSize({ width, height: 640 });
      for (const path of ["/", "/career/", "/blog/", "/about/"]) {
        await page.goto(path);
        expect(
          await page.evaluate(() => document.documentElement.scrollWidth),
          path
        ).toBe(width);
      }
    });
  }

  test("中身の少ないページでもフッターが縦に伸びず、下端に付く", async ({
    page
  }) => {
    const footer = page.locator(".site-footer");
    await page.goto("/about/");
    const { height } = (await footer.boundingBox())!;
    await page.setViewportSize({
      width: page.viewportSize()!.width,
      height: 1600
    });
    await page.goto("/this-page-does-not-exist/");
    const box = (await footer.boundingBox())!;
    expect(box.height).toBeCloseTo(height, 0);
    expect(box.y + box.height).toBeCloseTo(1600, 0);
  });
});

test.describe("アイコン", () => {
  test("プリレンダリングした HTML にアイコンの SVG が含まれている", async ({
    request
  }) => {
    const html = await (await request.get("/404.html")).text();
    expect(html).toContain("<svg");
    expect(html).not.toContain("materialdesignicons");
  });

  test("favicon と apple-touch-icon が設定され、取得できる", async ({
    page,
    request
  }) => {
    await page.goto("/");
    for (const [rel, contentType] of [
      ["icon", "image/svg+xml"],
      ["apple-touch-icon", "image/png"]
    ]) {
      const href = await page
        .locator(`link[rel="${rel}"]`)
        .getAttribute("href");
      const res = await request.get(href!);
      expect(res.status()).toBe(200);
      expect(res.headers()["content-type"]).toContain(contentType);
    }
  });
});

test.describe("スキップリンク", () => {
  test("最初の Tab で「本文へスキップ」にフォーカスし、押すと本文へ移る", async ({
    page
  }) => {
    await page.goto("/");
    const skipLink = page.getByRole("link", { name: "本文へスキップ" });
    await page.keyboard.press("Tab");
    await expect(skipLink).toBeFocused();
    await expect(skipLink).toBeInViewport();
    await page.keyboard.press("Enter");
    await expect(page.locator("main")).toBeFocused();
  });
});
