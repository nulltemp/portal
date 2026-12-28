// 記事の Markdown を HTML にするときの設定（astro.config.ts から使う）
import { satteri } from "@astrojs/markdown-satteri";

// 見るところだけを書いた、HTML の木（hast）のノード
interface HtmlNode {
  type: string;
  value?: unknown;
  tagName?: string;
  properties?: Record<string, unknown>;
  children?: readonly HtmlNode[];
}

type HastPlugin = NonNullable<
  NonNullable<Parameters<typeof satteri>[0]>["hastPlugins"]
>[number];

// 要素の中の文字。入れ子のリストは別の項目なので含めない
const itemText = (node: HtmlNode): string => {
  if (node.type === "text") return String(node.value);
  if (node.tagName === "ul" || node.tagName === "ol") return "";
  return (node.children ?? []).map(itemText).join("");
};

// 項目のチェックボックス。項目の間に空行があると <p> の中に入る
const findCheckbox = <T extends HtmlNode>(
  children: readonly T[]
): T | undefined => {
  for (const child of children) {
    if (child.tagName === "input") return child;
    if (child.tagName === "p")
      return findCheckbox((child.children ?? []) as readonly T[]);
  }
};

// チェックリスト（- [ ]）のチェックボックスには名前が付かないので、項目の文字を名前にする（#13）
const taskListLabels: HastPlugin = {
  name: "task-list-labels",
  element: {
    filter: ["li"],
    visit(node, ctx) {
      const checkbox = findCheckbox(node.children);
      if (!checkbox || !("properties" in checkbox)) return;
      if (checkbox.properties.type !== "checkbox") return;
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
