import type { IncomingMessage, ServerResponse } from "node:http";
import type { AstroIntegration } from "astro";
import { readFile } from "node:fs/promises";
import { extname } from "node:path";
import categories from "./src/data/categories.ts";
import services from "./src/data/services.ts";
import { PRODUCTION_BRANCH } from "./src/data/site.ts";

// 記事を書く管理画面（Sveltia CMS）。npm run dev のときだけ http://127.0.0.1:4321/admin/ で開け、
// PC の中のファイルを直接読み書きする。GitHub へのログインも鍵も使わない。
//
// 公開サイトには置かない。置くと、GitHub に書き込める鍵がブラウザ（localStorage）に残り、同じドメインで動く
// GA・AdSense のスクリプトからも読めてしまうため。astro:server:setup は開発サーバーでしか動かないので、
// ビルドした dist/ には入らない（テストでも確かめている）

// 項目は src/content.config.ts のスキーマと揃える
const config = {
  load_config_file: false,
  // 手元のフォルダーだけを使うので GitHub にはつながないが、バックエンドの指定は必須
  backend: {
    name: "github",
    repo: "nulltemp/portal",
    branch: PRODUCTION_BRANCH
  },
  media_folder: "public/images/blog",
  public_folder: "/images/blog",
  output: { omit_empty_optional_fields: true },
  collections: [
    {
      name: "blog",
      label: "ブログ",
      label_singular: "記事",
      folder: "src/content/blog",
      create: true,
      // URL（/blog/{ここ}/）は、公開日と、その日の何本目かの番号（2026-12-30-1）で自動で決まる（#7）。
      // 2 本目からの番号は numberByDay で付ける。記事を作るときに手で書き換えることもできる
      slug: {
        template: "{{year}}-{{month}}-{{day}}-1",
        editable: ["create"],
        hint: "記事の URL になります（/blog/ここ/）。公開日と番号で自動で決まり、作るときだけ書き換えられます",
        pattern: [
          "^[a-z0-9]+(-[a-z0-9]+)*$",
          "半角の小文字・数字・ハイフンで書いてください"
        ]
      },
      summary: "{{title}}",
      sortable_fields: ["date", "title"],
      fields: [
        { name: "title", label: "タイトル", widget: "string" },
        {
          name: "description",
          label: "説明",
          widget: "string",
          hint: "記事の一覧と検索結果に出る短い文"
        },
        {
          name: "date",
          label: "公開日",
          widget: "datetime",
          type: "date",
          format: "YYYY-MM-DD",
          default: "{{now}}"
        },
        {
          name: "updated",
          label: "更新日",
          widget: "datetime",
          type: "date",
          format: "YYYY-MM-DD",
          default: "",
          required: false
        },
        {
          name: "category",
          label: "カテゴリ",
          widget: "select",
          options: Object.entries(categories).map(([value, label]) => ({
            value,
            label
          }))
        },
        {
          name: "service",
          label: "関連するサービス",
          widget: "select",
          required: false,
          options: services.map(({ id, title }) => ({
            value: id,
            label: title
          }))
        },
        {
          name: "draft",
          label: "下書き",
          widget: "boolean",
          default: true,
          required: false,
          hint: "オンの間は本番に出ません"
        },
        { name: "body", label: "本文", widget: "markdown" }
      ]
    }
  ]
};

// Sveltia CMS は画面の部品や翻訳を実行時に unpkg.com から読み込む。フォルダーを読み書きできる画面で外のスクリプトを
// 動かさないよう、読み込み先を node_modules の同じファイル（/admin/cms/）に差し替える
const packageDir = new URL("./node_modules/@sveltia/cms/", import.meta.url);
const remote = /https:\/\/unpkg\.com\/@sveltia\/cms@[\d.]+\//g;

// Sveltia CMS は、同じ名前の記事があると後ろに番号を足すので、同じ日の 2 本目が 2026-12-30-1-1 になる。
// 設定では変えられないので、名前が「日付-1」のときは「-1」を外してから番号を付けさせ、2026-12-30-2 にする（#7）。
// 差し替える場所が見つからなければそのまま返す（番号が -1-1 になるだけで、記事は書ける。テストで気づける）
const slugNumbering = /\{filename:([\w$]+),extension:void 0\}/g;
export function numberByDay(source: string) {
  return source.replace(
    slugNumbering,
    (_, name) =>
      `{filename:${name}.replace(/^(\\d{4}-\\d{2}-\\d{2})-1$/,"$1"),extension:void 0}`
  );
}

const types: Record<string, string> = {
  ".js": "text/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".wasm": "application/wasm",
  ".woff2": "font/woff2"
};

// Astro のページにすると、記事を保存するたびに開発サーバーが画面を読み直して書きかけが消えるので、
// 自動の読み直しが入らない素の HTML を返す
const html = `<!doctype html>
<html lang="ja">
  <head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width,initial-scale=1.0">
    <title>記事の管理</title>
  </head>
  <body>
    <script>window.CMS_MANUAL_INIT = true;</script>
    <script src="/admin/cms/dist/sveltia-cms.js"></script>
    <script>CMS.init({ config: ${JSON.stringify(config).replace(/</g, "\\u003c")} });</script>
  </body>
</html>
`;

async function serve(
  req: IncomingMessage,
  res: ServerResponse,
  next: () => void
) {
  const { pathname } = new URL(req.url ?? "/", "http://localhost");
  if (pathname === "/admin/") {
    res.setHeader("Content-Type", "text/html; charset=utf-8");
    res.end(html);
    return;
  }
  const type = types[extname(pathname)];
  if (!pathname.startsWith("/admin/cms/") || !type) return next();
  try {
    const file = await readFile(
      new URL(pathname.slice("/admin/cms/".length), packageDir)
    );
    res.setHeader("Content-Type", type);
    res.end(
      type.startsWith("text/javascript")
        ? numberByDay(file.toString().replace(remote, "/admin/cms/"))
        : file
    );
  } catch {
    next();
  }
}

export default function cms(): AstroIntegration {
  return {
    name: "cms",
    hooks: {
      "astro:server:setup": ({ server }) => {
        server.middlewares.use(serve);
      }
    }
  };
}
