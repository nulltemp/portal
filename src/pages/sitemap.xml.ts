import { pages, pageSources } from "../data/pages.ts";
import { SITE_URL } from "../data/site.ts";
import { lastModified } from "../lib/lastModified.ts";
import { getPosts, isoDate, type Post } from "../lib/posts.ts";

export async function GET() {
  const posts = await getPosts();
  const postDate = (post: Post) => isoDate(post.data.updated ?? post.data.date);
  const newest = (list: Post[]) => list.map(postDate).sort().at(-1);
  const categories = [...new Set(posts.map(post => post.data.category))];

  // 記事が 0 件のあいだの /blog/ は noindex なので載せない（src/pages/blog/index.astro、#12）
  const listed = pages.filter(path => path !== "/blog/" || posts.length > 0);

  const entries = [
    ...listed.map(path => ({ path, date: lastModified(pageSources[path]) })),
    ...posts.map(post => ({ path: `/blog/${post.id}/`, date: postDate(post) })),
    ...categories.map(category => ({
      path: `/blog/category/${category}/`,
      date: newest(posts.filter(post => post.data.category === category))
    }))
  ];
  const urls = entries
    .map(({ path, date }) => {
      const lastmod = date ? `\n    <lastmod>${date}</lastmod>` : "";
      return `  <url>\n    <loc>${SITE_URL}${path}</loc>${lastmod}\n  </url>`;
    })
    .join("\n");
  return new Response(
    `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}\n</urlset>\n`,
    { headers: { "Content-Type": "application/xml" } }
  );
}
