// プロフィールのリンク（各サービスのアカウント）。トップの Link 欄、構造化データ（person.ts）の sameAs、
// 「このサイトについて」（/about/）の「技術情報の発信」で共有する。
// アイコン画像は ビルドで扱うアセットなので、Node から読むテストでも使えるよう LinkSection.astro で id ごとに付ける。
const links = [
  { id: "github", title: "GitHub", url: "https://github.com/nulltemp" },
  { id: "qiita", title: "Qiita", url: "https://qiita.com/nulltemp" },
  { id: "x", title: "X", url: "https://x.com/nulltemp1" },
  // 今のブログはこのサイトの /blog/ なので、はてなブログは旧ブログと分かるようにする（#5）
  {
    id: "blog",
    title: "旧ブログ（Hatena）",
    url: "https://nulltemp.hatenablog.com/"
  },
  { id: "lapras", title: "LAPRAS", url: "https://lapras.com/public/KQD5ZUC" },
  {
    id: "teratail",
    title: "teratail",
    url: "https://teratail.com/users/nulltemp"
  }
];

export default links;

// id のリンクを返す（無ければ例外）
export function findLink(id: string) {
  const link = links.find(link => link.id === id);
  if (!link) throw new Error(`Unknown link: ${id}`);
  return link;
}
