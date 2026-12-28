import { test, expect } from "./fixtures.ts";
import type { Page } from "@playwright/test";
import services, { servicesOf } from "../../src/data/services.ts";
import links from "../../src/data/links.ts";
import { SITE_URL } from "../../src/data/site.ts";

const sections = [
  "profile",
  "link",
  "skill",
  "work",
  "service",
  "game",
  "contact"
];

// Skill 欄に操作できるものはない（portfolio#154）ので、欄にフォーカスしたあとの Tab は欄より後ろの本文の操作できるもの
//（Works 欄の「以前の案件」）へ進む
async function expectFocusAfterSkill(page: Page) {
  await expect(
    page.locator("main a[href]:focus, main summary:focus")
  ).toHaveCount(1);
  expect(
    await page.evaluate(
      () =>
        !!(
          document
            .getElementById("skill")!
            .compareDocumentPosition(document.activeElement!) &
          Node.DOCUMENT_POSITION_FOLLOWING
        )
    )
  ).toBe(true);
}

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
      page.getByRole("heading", { level: 1, name: "nulltemp's Portfolio" })
    ).toBeVisible();
  });

  test("見出しのレベルが飛んでいない", async ({ page }) => {
    const levels = await page
      .locator("h1, h2, h3, h4, h5, h6")
      .evaluateAll(els => els.map(el => Number(el.tagName.slice(1))));
    expect(levels.length).toBeGreaterThan(0);
    let previous = 0;
    for (const level of levels) {
      expect(level, `h${previous} の次が h${level}`).toBeLessThanOrEqual(
        previous + 1
      );
      previous = level;
    }
  });

  test("Skill・Works 欄の小見出しが見出しの要素になっている", async ({
    page
  }) => {
    // 見た目だけの小見出しにせず、見出しジャンプでたどれるようにする（portfolio#148）
    const skill = page.locator("#skill");
    for (const name of ["使用技術", "IT資格"]) {
      await expect(
        skill.getByRole("heading", { level: 3, name, exact: true })
      ).toBeVisible();
    }
    for (const name of [
      "その他（バックエンド）",
      "その他（フロントエンド）",
      "その他資格"
    ]) {
      await expect(
        skill.getByRole("heading", { level: 4, name, exact: true })
      ).toBeVisible();
    }
    for (const name of ["DB", "Framework", "Others"]) {
      await expect(
        skill.getByRole("heading", { level: 5, name, exact: true })
      ).toBeVisible();
    }

    const work = page.locator("#work");
    await work.locator("summary").click();
    const workCount = await work.getByRole("heading", { level: 3 }).count();
    expect(workCount).toBe(await work.locator("h3").count());
    for (const name of ["主な担当内容", "期間", "主な使用技術"]) {
      await expect(
        work.getByRole("heading", { level: 4, name, exact: true })
      ).toHaveCount(workCount);
    }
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

  test("Works 欄は最近の案件だけを見せ、以前の案件は開くと読める（portfolio#66）", async ({
    page
  }) => {
    const work = page.locator("#work");
    const titles = work.locator("h3");
    const summary = work.locator("summary");
    const total = await titles.count();
    await expect(titles.filter({ visible: true })).toHaveCount(3);
    await expect(summary).toHaveText(`以前の案件（${total - 3}件）`);

    await summary.focus();
    await page.keyboard.press("Enter");
    await expect(titles.filter({ visible: true })).toHaveCount(total);
  });

  test("Skill・Works 欄のカードを入れ子にしない（portfolio#66）", async ({
    page
  }) => {
    await expect(
      page.locator("#skill .card .card, #work .card .card")
    ).toHaveCount(0);
  });

  test("ナビゲーションの各セクションが存在する", async ({ page }) => {
    for (const id of sections) {
      await expect(page.locator(`#${id}`)).toBeAttached();
    }
  });

  test("Service 欄にサービス、Game 欄にゲームが分かれて表示される（#6）", async ({
    page
  }) => {
    for (const kind of ["service", "game"] as const) {
      const items = servicesOf(kind);
      expect(items.length).toBeGreaterThan(0);
      const section = page.locator(`#${kind}`);
      await expect(section.getByRole("heading", { level: 3 })).toHaveText(
        items.map(({ title }) => title)
      );
      for (const { url } of items) {
        await expect(
          section.locator(`a[href="${url}"][target="_blank"]`)
        ).toBeVisible();
      }
    }
    // どちらの欄にも出ないものがない
    expect(servicesOf("service").length + servicesOf("game").length).toBe(
      services.length
    );
    // サービスごとの紹介ページは廃止した（portfolio#97）
    await expect(page.locator('main a[href^="/services/"]')).toHaveCount(0);
  });

  test("Works 欄の使用技術がすべて Skill 欄に同じ表記で載っている", async ({
    page
  }) => {
    // 社外に名前のない「自社フレームワーク」は Skill 欄に載せない（portfolio#45）
    const notInSkill = ["自社フレームワーク"];
    const skillChips = (
      await page.locator("#skill .chip, #skill .item-title").allTextContents()
    ).map(text => text.trim());
    const workChips = (await page.locator("#work .chip").allTextContents())
      .map(text => text.trim())
      .filter(text => !notInSkill.includes(text));
    expect(workChips.length).toBeGreaterThan(0);
    const missing = [...new Set(workChips)].filter(
      tech => !skillChips.includes(tech)
    );
    expect(missing).toEqual([]);
  });

  test("Link 欄のリンクが構造化データの sameAs と同じ順に並ぶ", async ({
    page
  }) => {
    const hrefs = await page
      .locator("#link a")
      .evaluateAll(els => els.map(el => el.getAttribute("href")));
    const urls = links.map(link => link.url);
    expect(hrefs).toEqual(urls);
    const json = await page
      .locator('script[type="application/ld+json"]')
      .textContent();
    expect(JSON.parse(json!).mainEntity.sameAs).toEqual(urls);
  });
});

test.describe("ナビゲーション", () => {
  test("デスクトップではアプリバーのリンクでセクションへ移動する", async ({
    page,
    isMobile
  }) => {
    test.skip(isMobile, "デスクトップ幅のみ");
    await page.goto("/");
    await page
      .getByRole("navigation", { name: "メインナビゲーション" })
      .getByRole("link", { name: "Service" })
      .click();
    await expect(page).toHaveURL(/\/#service$/);
    await expect(page.locator("#service")).toBeInViewport();
  });

  test("モバイルではドロワーからセクションへ移動する", async ({
    page,
    isMobile
  }) => {
    test.skip(!isMobile, "モバイル幅のみ");
    await page.goto("/");
    await page.getByRole("button", { name: "メニュー", exact: true }).click();
    const drawer = page.getByRole("navigation", {
      name: "メインナビゲーション"
    });
    await drawer.getByRole("link", { name: "Contact" }).click();
    await expect(page).toHaveURL(/\/#contact$/);
    await expect(page.locator("#contact")).toBeInViewport();
  });

  test("トップページのナビ・ドロワーの欄へのリンクに aria-current が付かない", async ({
    page,
    request
  }) => {
    // 欄へのリンクは今いるページを指すわけではないので付けない（portfolio#153）
    const html = await (await request.get("/")).text();
    const prerendered = html.match(/<a[^>]*href="\/#[a-z]+"[^>]*>/g) ?? [];
    expect(prerendered.length).toBeGreaterThan(0);
    for (const tag of prerendered) expect(tag).not.toContain("aria-current");

    await page.goto("/");
    const links = page.locator(
      '#nav-drawer a[href^="/#"], header a[href^="/#"]'
    );
    await expect(links).toHaveCount(14);
    await expect(page.locator('a[href^="/#"][aria-current]')).toHaveCount(0);
  });

  test("デスクトップのナビで欄を選ぶと、その欄にフォーカスが移る", async ({
    page,
    isMobile
  }) => {
    test.skip(isMobile, "デスクトップ幅のみ");
    await page.goto("/");
    const nav = page.getByRole("navigation", { name: "メインナビゲーション" });
    const skill = page.locator("#skill");
    await nav.getByRole("link", { name: "Skill" }).focus();
    await page.keyboard.press("Enter");
    await expect(page).toHaveURL(/\/#skill$/);
    await expect(skill).toBeFocused();
    await expect(skill).toBeInViewport();

    // 次の Tab は移動先の欄から先へ進む（portfolio#155）
    await page.keyboard.press("Tab");
    await expectFocusAfterSkill(page);

    // 同じ欄をもう一度選んでも、欄へ戻ってフォーカスが移る
    await page.evaluate(() => window.scrollTo(0, 0));
    await nav.getByRole("link", { name: "Skill" }).click();
    await expect(skill).toBeFocused();
    await expect(skill).toBeInViewport();
  });

  test("別のページのナビで欄を選ぶと、トップページのその欄にフォーカスが移る", async ({
    page,
    isMobile
  }) => {
    await page.goto("/about/");
    if (isMobile) {
      await page.getByRole("button", { name: "メニュー", exact: true }).click();
    }
    await page
      .locator(isMobile ? "#nav-drawer" : "header")
      .getByRole("link", { name: "Works" })
      .click();
    await expect(page).toHaveURL(/\/#work$/);
    await expect(page.locator("#work")).toBeFocused();
    await expect(page.locator("#work")).toBeInViewport();
  });

  test("モバイルのメニューで欄を選ぶと、閉じてその欄にフォーカスが移る", async ({
    page,
    isMobile
  }) => {
    test.skip(!isMobile, "モバイル幅のみ");
    await page.goto("/");
    const button = page.getByRole("button", { name: "メニュー", exact: true });
    const skill = page.locator("#skill");
    await button.focus();
    await page.keyboard.press("Enter");
    const link = page
      .locator("#nav-drawer")
      .getByRole("link", { name: "Skill" });
    await link.focus();
    await page.keyboard.press("Enter");
    await expect(button).toHaveAttribute("aria-expanded", "false");
    await expect(page).toHaveURL(/\/#skill$/);
    // body に落ちず（portfolio#155）、次の Tab でページ先頭に戻らない
    await expect(skill).toBeFocused();
    await expect(skill).toBeInViewport();
    await page.keyboard.press("Tab");
    await expectFocusAfterSkill(page);
    expect(await page.evaluate(() => window.scrollY)).toBeGreaterThan(0);

    // タップで選んだときも同じ
    await button.click();
    await page
      .locator("#nav-drawer")
      .getByRole("link", { name: "Contact" })
      .click();
    await expect(button).toHaveAttribute("aria-expanded", "false");
    await expect(page.locator("#contact")).toBeFocused();
  });

  test("モバイルのメニューボタンが開閉の状態とドロワーを伝える", async ({
    page,
    isMobile
  }) => {
    test.skip(!isMobile, "モバイル幅のみ");
    await page.goto("/");
    const button = page.getByRole("button", { name: "メニュー", exact: true });
    await expect(button).toHaveAttribute("aria-expanded", "false");
    const controls = await button.getAttribute("aria-controls");
    expect(controls).toBeTruthy();
    const drawer = page.locator(`#${controls}`);
    await expect(drawer).toHaveCount(1);

    await button.click();
    await expect(button).toHaveAttribute("aria-expanded", "true");
    await expect(drawer).toHaveAccessibleName("メニュー");
    await expect(drawer.getByRole("link", { name: "Contact" })).toBeVisible();

    // ドロワーの外（幕）を押して閉じると false に戻る
    const { width } = page.viewportSize()!;
    await page.mouse.click(width - 10, 300);
    await expect(button).toHaveAttribute("aria-expanded", "false");
  });

  test("モバイルのメニューを開くとフォーカスが中に移り、Escape で閉じてボタンに戻る", async ({
    page,
    isMobile
  }) => {
    test.skip(!isMobile, "モバイル幅のみ");
    await page.goto("/");
    const button = page.getByRole("button", { name: "メニュー", exact: true });
    const drawer = page.locator("#nav-drawer");
    const first = drawer.getByRole("link", { name: "Profile" });
    const last = drawer.getByRole("link", { name: "Contact" });

    // キーボードで開いても、最初の項目にフォーカスが移る（portfolio#150）
    await button.focus();
    await page.keyboard.press("Enter");
    await expect(button).toHaveAttribute("aria-expanded", "true");
    await expect(first).toBeFocused();

    // 開いている間、Tab はドロワーの中を巡回し、幕で覆われた部分に出ない
    await page.keyboard.press("Shift+Tab");
    await expect(last).toBeFocused();
    await page.keyboard.press("Tab");
    await expect(first).toBeFocused();

    await page.keyboard.press("Escape");
    await expect(button).toHaveAttribute("aria-expanded", "false");
    await expect(button).toBeFocused();
  });

  test("モバイルのメニューを幕を押して閉じるとボタンにフォーカスが戻る", async ({
    page,
    isMobile
  }) => {
    test.skip(!isMobile, "モバイル幅のみ");
    await page.goto("/");
    const button = page.getByRole("button", { name: "メニュー", exact: true });
    await button.click();
    await expect(
      page.locator("#nav-drawer").getByRole("link", { name: "Profile" })
    ).toBeFocused();
    const { width } = page.viewportSize()!;
    await page.mouse.click(width - 10, 300);
    await expect(button).toHaveAttribute("aria-expanded", "false");
    await expect(button).toBeFocused();
  });

  test("メニューを開いたまま幅が広がると、幕を消して閉じ、Tab でナビに進める", async ({
    page
  }) => {
    // タブレットを横に回したとき（portfolio#161）
    await page.setViewportSize({ width: 820, height: 1180 });
    await page.goto("/");
    const button = page.getByRole("button", { name: "メニュー", exact: true });
    const drawer = page.locator("#nav-drawer");
    await button.click();
    await expect(
      page.locator("#nav-drawer").getByRole("link", { name: "Profile" })
    ).toBeFocused();
    await expect(drawer).toBeVisible();

    await page.setViewportSize({ width: 1180, height: 820 });
    await expect(drawer).toBeHidden();
    await expect(page.locator("header .site-title a")).toBeFocused();
    await page.keyboard.press("Tab");
    await expect(
      page.locator("header").getByRole("link", { name: "Profile" })
    ).toBeFocused();

    // 幅を戻しても、メニューは勝手に開かない
    await page.setViewportSize({ width: 820, height: 1180 });
    await expect(button).toHaveAttribute("aria-expanded", "false");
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

  test("Contact はフォームを埋め込まず、新しいタブで開くリンクを置く", async ({
    page
  }) => {
    await page.goto("/");
    const link = page
      .locator("#contact")
      .getByRole("link", { name: /お問い合わせフォームを開く/ });
    await expect(link).toHaveAttribute(
      "href",
      /^https:\/\/docs\.google\.com\/forms\/.+\/viewform$/
    );
    await expect(link).toHaveAttribute("target", "_blank");
    await expect(page.locator("iframe")).toHaveCount(0);
  });

  for (const path of ["/", "/about/", "/privacy/"]) {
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
  for (const width of [320, 360, 900, 1100]) {
    test(`幅 ${width}px でもサイト名が切れずに表示される`, async ({ page }) => {
      await page.setViewportSize({ width, height: 640 });
      await page.goto("/");
      const title = page.locator(".site-title");
      const { scrollWidth, clientWidth } = await title.evaluate(el => ({
        scrollWidth: el.scrollWidth,
        clientWidth: el.clientWidth
      }));
      expect(scrollWidth).toBeLessThanOrEqual(clientWidth);
    });
  }

  test("中身の少ないページでもフッターが縦に伸びない", async ({ page }) => {
    await page.goto("/this-page-does-not-exist/");
    const box = await page.locator(".site-footer").boundingBox();
    expect(box!.height).toBeLessThan(80);
  });
});

test.describe("アイコン", () => {
  test("外部のアイコンフォントに頼らず、ハンバーガーメニューが SVG で表示される", async ({
    page,
    isMobile
  }) => {
    test.skip(!isMobile, "モバイル幅のみ");
    const requested: string[] = [];
    page.on("request", req => requested.push(req.url()));
    await page.goto("/");
    await expect(page.locator(".menu-button svg path")).toHaveAttribute(
      "d",
      /\S/
    );
    expect(
      requested.filter(url => url.includes("materialdesignicons"))
    ).toEqual([]);
  });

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
