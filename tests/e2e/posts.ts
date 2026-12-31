import { readFileSync, readdirSync } from "node:fs";

// src/content/blog/ の記事。テストのビルドは SHOW_DRAFTS=1 なので下書きも含む
const dir = new URL("../../src/content/blog/", import.meta.url);

export const posts = readdirSync(dir)
  .filter(file => file.endsWith(".md"))
  .map(file => {
    const source = readFileSync(new URL(file, dir), "utf8");
    const field = (name: string) => {
      const value = source.match(new RegExp(`^${name}: (.+)$`, "m"))?.[1];
      // 記号を含むタイトルなどは、管理画面が引用符で囲んで書き出す
      if (value?.startsWith('"')) return JSON.parse(value);
      if (value?.startsWith("'"))
        return value.slice(1, -1).replaceAll("''", "'");
      return value;
    };
    return {
      id: file.replace(/\.md$/, ""),
      path: `/blog/${file.replace(/\.md$/, "")}/`,
      title: field("title"),
      category: field("category"),
      service: field("service"),
      date: new Date(field("date")),
      draft: field("draft") === "true"
    };
  });

export const categoryPaths = [
  ...new Set(posts.map(post => `/blog/category/${post.category}/`))
];

export const blogPaths = [...posts.map(post => post.path), ...categoryPaths];
