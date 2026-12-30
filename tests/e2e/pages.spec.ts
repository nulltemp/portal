import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import type { Page } from "@playwright/test";
import { test, expect } from "./fixtures.ts";
import { pages } from "../../src/data/pages.ts";
import { SITE_HOST, SITE_URL } from "../../src/data/site.ts";
import services from "../../src/data/services.ts";
import { blogPaths } from "./posts.ts";

test.describe("プリレンダリング", () => {
  test("JavaScript なしでも本文が HTML に含まれている", async ({ browser }) => {
    const context = await browser.newContext({ javaScriptEnabled: false });
    const page = await context.newPage();
    await page.goto("/about/");
    await expect(
      page.getByRole("heading", { level: 1, name: "このサイトについて" })
    ).toBeVisible();
    await context.close();
  });

  const paths = [...pages, ...blogPaths, "/404.html"];
  for (const path of paths) {
    test(`${path} の HTML の言語が日本語になっている`, async ({ request }) => {
      const html = await (await request.get(path)).text();
      expect(html).toMatch(/<html[^>]*\blang="ja"/);
    });
  }
});

test.describe("404 ページ", () => {
  test("存在しない URL では「ページが見つかりません」を表示する", async ({
    page
  }) => {
    const response = await page.goto("/no-such-page/");
    expect(response?.status()).toBe(404);
    await expect(
      page.getByRole("heading", { level: 1, name: "ページが見つかりません" })
    ).toBeVisible();
    await expect(page.locator('meta[name="robots"]')).toHaveAttribute(
      "content",
      "noindex"
    );
  });

  test("dist/404.html が出力されている", async ({ page }) => {
    await page.goto("/404.html");
    await expect(
      page.getByRole("heading", { level: 1, name: "ページが見つかりません" })
    ).toBeVisible();
  });
});

test("sitemap.xml に全ページが載っている", async ({ request }) => {
  const response = await request.get("/sitemap.xml");
  expect(response.ok()).toBe(true);
  const xml = await response.text();
  for (const path of [...pages, ...blogPaths]) {
    expect(xml).toContain(`<loc>${SITE_URL}${path}</loc>`);
  }
  expect(xml).not.toContain("/404");
  expect(xml).not.toContain("/services/");
  // <lastmod> は浅いクローンの境界のコミットなど、正しい日付が分からないときは省かれる（portfolio#132）
  for (const [, date] of xml.matchAll(/<lastmod>(.*?)<\/lastmod>/g)) {
    expect(date).toMatch(/^\d{4}-\d{2}-\d{2}$/);
  }
});

// astro preview は _redirects を解釈しない（配信もしない）ので、書き出した dist/_redirects の中身を確かめる
test("削除したサービス紹介ページの旧 URL を各サービスのサイトへ 301 で転送する", () => {
  const text = readFileSync("dist/_redirects", "utf8");
  const rules = text
    .split("\n")
    .map(line => line.trim())
    .filter(line => line && !line.startsWith("#"))
    .map(line => line.split(/\s+/));
  const redirects = new Map(
    rules.map(([from, to, status]) => [from, { to, status }])
  );
  const oldPages = {
    "coin-catching-game": "https://coin-catching-game.nulltemp.com/",
    "life-game": "https://life-game-vue.nulltemp.com/",
    "dev-tools": "https://dev-tools.nulltemp.com/",
    jinro: "https://jinro.nulltemp.com/",
    "proc-quest": "https://proc-quest.nulltemp.com/"
  };
  const serviceUrls = services.map(service => service.url);
  for (const [slug, url] of Object.entries(oldPages)) {
    // 転送先は今も services.ts に載っているサービスのサイト
    expect(serviceUrls).toContain(url);
    for (const from of [`/services/${slug}/`, `/services/${slug}`]) {
      expect(redirects.get(from)).toEqual({ to: url, status: "301" });
    }
  }
  expect(rules).toHaveLength(Object.keys(oldPages).length * 2);
});

// astro preview は _headers を解釈しない（配信もしない）ので、書き出した dist/_headers の中身を確かめる（portfolio#111）
test("_headers でセキュリティ関連のヘッダーと、ハッシュ付きファイルのキャッシュを指定する", () => {
  const text = readFileSync("dist/_headers", "utf8");
  // パスの行（インデントなし）ごとに、その下のインデントされたヘッダーをまとめる
  const rules = new Map<string, Map<string, string>>();
  let current = "";
  for (const line of text.split("\n")) {
    if (!line.trim() || line.trim().startsWith("#")) continue;
    if (/^\s/.test(line)) {
      const [name, ...value] = line.trim().split(":");
      rules
        .get(current)!
        .set(name.trim().toLowerCase(), value.join(":").trim());
    } else {
      current = line.trim();
      rules.set(current, new Map());
    }
  }
  expect(Object.fromEntries(rules.get("/*")!)).toEqual({
    "x-content-type-options": "nosniff",
    "referrer-policy": "strict-origin-when-cross-origin",
    "x-frame-options": "DENY",
    "content-security-policy": "frame-ancestors 'none'"
  });
  expect(Object.fromEntries(rules.get("/assets/*")!)).toEqual({
    "cache-control": "public, max-age=31536000, immutable"
  });
  // HTML などハッシュの付かないファイルには、長いキャッシュを付けない
  for (const [path, headers] of rules) {
    if (path !== "/assets/*") {
      expect(headers.get("cache-control") ?? "").not.toContain("immutable");
    }
  }
});

test.describe("OGP 画像", () => {
  for (const path of [...pages, ...blogPaths]) {
    test(`${path} に og:image と twitter:image がある`, async ({ page }) => {
      await page.goto(path);
      const ogImage = await page
        .locator('meta[property="og:image"]')
        .getAttribute("content");
      expect(ogImage).toBe(`${SITE_URL}/og.png`);
      expect(
        await page.locator('meta[name="twitter:image"]').getAttribute("content")
      ).toBe(ogImage);
      expect(
        await page.locator('meta[name="twitter:card"]').getAttribute("content")
      ).toBe("summary_large_image");
      await expect(page.locator('meta[property="og:image"]')).toHaveCount(1);
    });
  }

  test("og.png が 1200×630 の PNG として配信される", async ({ request }) => {
    const response = await request.get("/og.png");
    expect(response.ok()).toBe(true);
    expect(response.headers()["content-type"]).toBe("image/png");
    const body = await response.body();
    // PNG の IHDR チャンクにある幅と高さ
    expect(body.readUInt32BE(16)).toBe(1200);
    expect(body.readUInt32BE(20)).toBe(630);
  });
});

test.describe("構造化データ", () => {
  for (const [path, type] of [
    ["/", "ProfilePage"],
    ["/about/", "AboutPage"]
  ]) {
    test(`${path} に ${type} の JSON-LD があり、url が canonical と一致する`, async ({
      page
    }) => {
      await page.goto(path);
      const json = await page
        .locator('script[type="application/ld+json"]')
        .textContent();
      const data = JSON.parse(json!);
      expect(data["@type"]).toBe(type);
      expect(data.url).toBe(
        await page.locator('link[rel="canonical"]').getAttribute("href")
      );
      expect(data.mainEntity).toMatchObject({
        "@type": "Person",
        name: "nulltemp"
      });
    });
  }
});

test.describe("Google アナリティクス・AdSense", () => {
  const trackers =
    /googletagmanager\.com|google-analytics\.com|googlesyndication\.com|doubleclick\.net/;
  for (const path of ["/", "/about/", "/blog/"]) {
    test(`本番以外のホスト名では ${path} で読み込まない`, async ({ page }) => {
      const requested: string[] = [];
      page.on("request", req => requested.push(req.url()));
      await page.goto(path);
      await page.waitForLoadState("load");
      expect(requested.filter(url => trackers.test(url))).toEqual([]);
      expect(
        await page.evaluate(() => typeof Reflect.get(window, "gtag"))
      ).toBe("undefined");
    });
  }

  // テストの終わりに処理中のルートが残っていてもエラーにしない
  test.afterEach(({ page }) => page.unrouteAll({ behavior: "ignoreErrors" }));

  // 本番の URL へのリクエストは手元の dist/ から返し、計測・広告のホストへは送らずに記録だけする
  async function openAsProduction(
    page: Page,
    baseURL: string | undefined,
    url: string
  ) {
    const requested: string[] = [];
    await page.route(`${SITE_URL}/**`, async route => {
      const url = new URL(route.request().url());
      const response = await route.fetch({
        url: new URL(url.pathname + url.search, baseURL).toString()
      });
      await route.fulfill({ response });
    });
    await page.route(trackers, route => {
      requested.push(route.request().url());
      return route.abort();
    });
    await page.goto(url);
    await page.waitForLoadState("load");
    return () => requested.map(url => new URL(url).hostname).sort();
  }

  for (const path of ["/", "/about/", "/blog/"]) {
    test(`本番のホスト名では ${path} で読み込む`, async ({ page, baseURL }) => {
      const hosts = await openAsProduction(page, baseURL, `${SITE_URL}${path}`);
      // /privacy/ には AdSense を入れていない
      const expected =
        path === "/privacy/"
          ? ["www.googletagmanager.com"]
          : ["pagead2.googlesyndication.com", "www.googletagmanager.com"];
      await expect.poll(hosts).toEqual(expected);
      expect(
        await page.evaluate(() => typeof Reflect.get(window, "gtag"))
      ).toBe("function");
    });
  }

  // Cloudflare Workers は存在しない URL に dist/404.html を返す。コンテンツのない画面なので広告は読み込まない（portfolio#105）
  test("本番のホスト名でも 404 ページでは AdSense を読み込まない", async ({
    page,
    baseURL
  }) => {
    const hosts = await openAsProduction(page, baseURL, `${SITE_URL}/404.html`);
    await expect(
      page.getByRole("heading", { level: 1, name: "ページが見つかりません" })
    ).toBeVisible();
    await expect.poll(hosts).toEqual(["www.googletagmanager.com"]);
    expect(hosts()).not.toContain("pagead2.googlesyndication.com");
  });
});

test.describe("プライバシーポリシー", () => {
  test("お問い合わせフォームと運営者情報（/about/）へのリンクがある", async ({
    page
  }) => {
    // お問い合わせフォームの URL は、全ページのフッターと同じもの
    await page.goto("/");
    const formUrl = await page
      .getByRole("link", { name: "お問い合わせフォーム" })
      .getAttribute("href");
    expect(formUrl).toMatch(/^https:\/\/docs\.google\.com\/forms\//);

    await page.goto("/privacy/");
    await expect(
      page.locator("main").getByRole("link", { name: "お問い合わせフォーム" })
    ).toHaveAttribute("href", formUrl!);
    await expect(
      page.locator("main").getByRole("link", { name: "このサイトについて" })
    ).toHaveAttribute("href", "/about/");
  });

  // 各サービスはそれぞれのサイトに自前のプライバシーポリシーを持つので、/privacy/ は当サイトのことだけを書く
  test("各サービスのサイトに触れていない", async ({ page }) => {
    await page.goto("/privacy/");
    const hrefs = await page
      .locator("main a")
      .evaluateAll(links => links.map(a => (a as HTMLAnchorElement).href));
    const text = await page.locator("main").innerText();
    for (const { title, url } of services) {
      expect(hrefs, `${title} へのリンクがない`).not.toContain(url);
      expect(text, `${title} の名前がない`).not.toContain(title);
      expect(text).not.toContain(new URL(url).hostname);
    }
  });
});

// URL は src/data/site.ts の SITE_URL だけで変えられるようにしておく。ほかのファイルにドメイン名を直接書いていないことを見る
test("サイトの URL を 1 か所で変えられる", async ({ request }) => {
  const robots = await (await request.get("/robots.txt")).text();
  expect(robots).toContain(`Sitemap: ${SITE_URL}/sitemap.xml`);
  const files = readdirSync("src", { recursive: true, withFileTypes: true })
    .filter(file => file.isFile() && /\.(astro|ts|css)$/.test(file.name))
    .map(file => join(file.parentPath, file.name));
  // サブドメインのサービス（services.ts）は別のサイトなので除く
  const pattern = new RegExp(`(?<![\\w.-])${SITE_HOST.replaceAll(".", "\\.")}`);
  expect(
    files.filter(file => pattern.test(readFileSync(file, "utf8")))
  ).toEqual([join("src", "data", "site.ts")]);
});
