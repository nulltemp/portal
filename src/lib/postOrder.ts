// 記事を新しい順に並べる。公開日が同じときは、後から書いた記事ほど URL の番号が大きいので
// （2026-12-31-1、2026-12-31-2 …）、番号を数として比べ、大きいほうを先にする（#39）
export function newestFirst(
  a: { id: string; data: { date: Date } },
  b: { id: string; data: { date: Date } }
) {
  return (
    b.data.date.getTime() - a.data.date.getTime() ||
    b.id.localeCompare(a.id, "en", { numeric: true })
  );
}
