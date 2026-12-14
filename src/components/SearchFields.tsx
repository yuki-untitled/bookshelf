// 仕様: docs/spec/design.md#実現内容（What）（検索パネルと上部ツールバーで同じ検索・絞り込み・並べ替えを使う）
import type { ReadonlyURLSearchParams } from "next/navigation";

export function SearchFields({ params }: { params: ReadonlyURLSearchParams | null }) {
  return (
    <>
      {/* 本棚で絞り込んでいる読書ステータスは、検索しても保つ */}
      {params?.get("status") && <input type="hidden" name="status" value={params.get("status")!} />}
      <input
        type="search"
        name="q"
        defaultValue={params?.get("q") ?? ""}
        placeholder="タイトル・著者で検索"
        aria-label="タイトル・著者で検索"
      />
      <select name="owned" defaultValue={params?.get("owned") ?? ""} aria-label="所有で絞り込み">
        <option value="">所有: すべて</option>
        <option value="owned">所有している</option>
        <option value="not-owned">所有していない</option>
      </select>
      <select name="sort" defaultValue={params?.get("sort") || "newest"} aria-label="並べ替え">
        <option value="newest">登録が新しい順</option>
        <option value="title">タイトル順</option>
        <option value="rating">評価が高い順</option>
      </select>
    </>
  );
}
