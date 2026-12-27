// 記事の Markdown を HTML にするときの設定（astro.config.js から使う）
import { satteri } from "@astrojs/markdown-satteri";

// 要素の中の文字。入れ子のリストは別の項目なので含めない
const itemText = node => {
  if (node.type === "text") return node.value;
  if (["ul", "ol"].includes(node.tagName)) return "";
  return (node.children ?? []).map(itemText).join("");
};

// 項目のチェックボックス。項目の間に空行があると <p> の中に入る
const findCheckbox = children => {
  for (const child of children) {
    if (child.tagName === "input") return child;
    if (child.tagName === "p") return findCheckbox(child.children);
  }
};

// チェックリスト（- [ ]）のチェックボックスには名前が付かないので、項目の文字を名前にする（#13）
const taskListLabels = {
  name: "task-list-labels",
  element: {
    filter: ["li"],
    visit(node, ctx) {
      const checkbox = findCheckbox(node.children);
      if (checkbox?.properties.type !== "checkbox") return;
      const label = itemText(node).replace(/\s+/g, " ").trim();
      if (label) ctx.setProperty(checkbox, "ariaLabel", label);
    }
  }
};

export default satteri({
  features: {
    gfm: {
      // 脚注の読み上げ用の見出しと、本文へ戻るリンクの名前。既定は英語（#13）
      footnotes: {
        label: "脚注",
        backLabel: "脚注 {reference} の参照元に戻る"
      }
    }
  },
  hastPlugins: [taskListLabels]
});
