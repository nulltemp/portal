import rss from "@astrojs/rss";
import categories from "../data/categories.js";
import { SITE_NAME } from "../data/site.js";
import { getPosts } from "../lib/posts.js";

export async function GET(context) {
  const posts = await getPosts();
  return rss({
    title: `${SITE_NAME} ブログ`,
    description: "個人開発の記録や、調べたことのメモです。",
    site: context.site,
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
