import { defineCollection } from "astro:content";
import { glob } from "astro/loaders";
import { z } from "astro/zod";
import categories from "./data/categories.js";
import services from "./data/services.js";

// ブログの記事。src/content/blog/{slug}.md が /blog/{slug}/ になる。
// 先頭の項目の書き忘れや間違いは、ここでビルドを失敗させて公開前に気づけるようにする
const blog = defineCollection({
  loader: glob({
    pattern: "*.md",
    base: "./src/content/blog"
  }),
  schema: z.strictObject({
    title: z.string().min(1),
    description: z.string().min(1),
    date: z.coerce.date(),
    updated: z.coerce.date().optional(),
    category: z.enum(Object.keys(categories)),
    // 関連するサービス（services.js の id）
    service: z.enum(services.map(service => service.id)).optional(),
    // true の間は本番に出さない（src/lib/posts.js）
    draft: z.boolean().default(false)
  })
});

export const collections = { blog };
