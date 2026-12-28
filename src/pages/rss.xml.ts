import rss from "@astrojs/rss";
import type { APIContext } from "astro";
import categories from "../data/categories.ts";
import { SITE_NAME } from "../data/site.ts";
import { getPosts } from "../lib/posts.ts";

export async function GET(context: APIContext) {
  const posts = await getPosts();
  return rss({
    title: `${SITE_NAME} ブログ`,
    description: "個人開発の記録や、調べたことのメモです。",
    site: context.site!,
    customData: "<language>ja</language>",
    items: posts.map(post => ({
      title: post.data.title,
      description: post.data.description,
      pubDate: post.data.date,
      categories: [categories[post.data.category]],
      link: `/blog/${post.id}/`
    }))
  });
}
