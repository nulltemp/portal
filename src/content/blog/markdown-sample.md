---
title: 記事の見本（表示の確認用）
description: 見出し・リンク・表・コードなどの表示を確かめるための下書きです。本番には公開されません。
date: 2026-12-25
category: tech
service: dev-tools
draft: true
---

これは表示を確かめるための見本です。`draft: true` を付けているので、本番には公開されません。

## 見出しと文章

記事は Markdown で書きます。**太字**や、[このサイトについて](/about/)のようなリンク、`npm run dev` のような短いコードを使えます。

### 箇条書き

- 1つ目の項目
- 2つ目の項目
  - 入れ子の項目

1. 番号付きの項目
2. 番号付きの項目

> 引用した文章は、このように表示します。

## コード

```js
// 記事の日付を「2026年12月25日」の形にする
export function displayDate(date) {
  const [year, month, day] = date.toISOString().slice(0, 10).split("-");
  return `${year}年${month}月${day}日`;
}
```

## 表

| 項目       | 書くこと            | 必須   |
| ---------- | ------------------- | ------ |
| `title`    | 記事のタイトル      | はい   |
| `date`     | 公開日              | はい   |
| `category` | カテゴリ            | はい   |
| `service`  | 関連するサービス    | いいえ |
| `draft`    | `true` の間は下書き | いいえ |
