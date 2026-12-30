import { getCollection, type CollectionEntry } from "astro:content";
import services from "../data/services.ts";
import { PRODUCTION_BRANCH } from "../data/site.ts";

export type Post = CollectionEntry<"blog">;

// 下書き（draft: true）は、開発サーバーと Cloudflare Workers のプレビュー（本番以外のブランチ）と
// SHOW_DRAFTS=1 を付けたビルド（UI テスト）でだけ出す。本番のビルドには含めない
const showDrafts =
  import.meta.env.DEV ||
  process.env.SHOW_DRAFTS === "1" ||
  (process.env.WORKERS_CI === "1" &&
    process.env.WORKERS_CI_BRANCH !== PRODUCTION_BRANCH);

// 公開する記事を新しい順に返す
export async function getPosts() {
  const posts = await getCollection(
    "blog",
    ({ data }) => showDrafts || !data.draft
  );
  return posts.sort(
    (a, b) =>
      b.data.date.getTime() - a.data.date.getTime() || a.id.localeCompare(b.id)
  );
}

// 日付だけの値（2026-12-25）は UTC の 0 時として読まれるので、UTC のまま取り出す
export function isoDate(date: Date) {
  return date.toISOString().slice(0, 10);
}

export function displayDate(date: Date) {
  const [year, month, day] = isoDate(date).split("-");
  return `${year}年${month}月${day}日`;
}

// 記事に関連するサービス（無ければ undefined）
export function serviceOf(post: Post) {
  return services.find(({ id }) => id === post.data.service);
}
