import { readFileSync, readdirSync } from "node:fs";

// src/content/blog/ の記事。テストのビルドは SHOW_DRAFTS=1 なので下書きも含む
const dir = new URL("../../src/content/blog/", import.meta.url);

export const posts = readdirSync(dir)
  .filter(file => file.endsWith(".md"))
  .map(file => {
    const source = readFileSync(new URL(file, dir), "utf8");
    const field = name => source.match(new RegExp(`^${name}: (.+)$`, "m"))?.[1];
    return {
      path: `/blog/${file.replace(/\.md$/, "")}/`,
      title: field("title"),
      category: field("category"),
      service: field("service")
    };
  });

export const categoryPaths = [
  ...new Set(posts.map(post => `/blog/category/${post.category}/`))
];

export const blogPaths = [...posts.map(post => post.path), ...categoryPaths];
