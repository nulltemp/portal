// ブログのカテゴリ。キーは URL（/blog/category/{キー}/）と記事の category に、値は表示に使う。
// 記事の category がここに無いと、ビルドが失敗する（src/content.config.js）
export default {
  development: "開発記録",
  tech: "技術メモ",
  diary: "雑記"
};
