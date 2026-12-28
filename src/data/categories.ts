// ブログのカテゴリ。キーは URL（/blog/category/{キー}/）と記事の category に、値は表示に使う。
// 記事の category がここに無いと、ビルドが失敗する（src/content.config.ts）
const categories = {
  development: "開発記録",
  tech: "技術メモ",
  diary: "雑記"
};

export type Category = keyof typeof categories;

export const categoryIds = Object.keys(categories) as Category[];

export default categories;
