// 仕様: docs/spec/book-management.md#実現内容（What）（一覧・絞り込み・検索・並べ替え）, docs/spec/design.md（本棚）
import Link from "next/link";
import { Cover } from "@/components/Cover";
import {
  STATUSES,
  STATUS_LABEL,
  countByStatus,
  listBooks,
  type OwnedFilter,
  type Sort,
  type Status,
} from "@/lib/books";

type SearchParams = Promise<Record<string, string | string[] | undefined>>;

function one(v: string | string[] | undefined): string {
  return (Array.isArray(v) ? v[0] : v) ?? "";
}

function href(params: Record<string, string>): string {
  const sp = new URLSearchParams(Object.entries(params).filter(([, v]) => v));
  const s = sp.toString();
  return s ? `/?${s}` : "/";
}

export default async function ShelfPage({ searchParams }: { searchParams: SearchParams }) {
  const sp = await searchParams;
  const q = one(sp.q).trim();
  const status = (STATUSES as readonly string[]).includes(one(sp.status)) ? (one(sp.status) as Status) : undefined;
  const owned = (["owned", "not-owned"] as const).includes(one(sp.owned) as OwnedFilter)
    ? (one(sp.owned) as OwnedFilter)
    : undefined;
  const sort = (["newest", "title", "rating"] as const).includes(one(sp.sort) as Sort)
    ? (one(sp.sort) as Sort)
    : "newest";

  const books = listBooks({ q, status, owned, sort });
  const counts = countByStatus();
  const total = STATUSES.reduce((n, s) => n + counts[s], 0);
  const keep = { q, owned: owned ?? "", sort: sort === "newest" ? "" : sort };
  const conditions = [
    q && `検索: ${q}`,
    owned && (owned === "owned" ? "所有している" : "所有していない"),
    sort !== "newest" && (sort === "title" ? "タイトル順" : "評価が高い順"),
  ].filter(Boolean);

  return (
    <div>
      <div className="shelf-head">
        <h1 className="shelf-title">Bookshelf</h1>

        <nav className="chips" aria-label="読書ステータスで絞り込み">
          <Link href={href(keep)} className="chip" aria-current={!status}>
            すべて {total}
          </Link>
          {STATUSES.map((s) => (
            <Link key={s} href={href({ ...keep, status: s })} className="chip" aria-current={status === s}>
              {STATUS_LABEL[s]} {counts[s]}
            </Link>
          ))}
        </nav>

        {/* 仕様: docs/spec/design.md#受入基準 18（指定中の条件と解除。900px以上はツールバーの入力欄で分かる） */}
        {conditions.length > 0 && (
          <div className="active-search">
            <span className="muted small">{conditions.join(" ／ ")}</span>
            <Link href={href({ status: status ?? "" })} className="chip">
              解除
            </Link>
          </div>
        )}
      </div>

      {books.length === 0 ? (
        <div className="empty muted">
          {total === 0 ? (
            <p>
              まだ本がありません。<Link href="/books/new">本を登録</Link>してください。
            </p>
          ) : (
            <p>条件に一致する本がありません。</p>
          )}
        </div>
      ) : (
        <ul className="grid">
          {books.map((b) => (
            <li key={b.id}>
              <Link href={`/books/${b.id}`} className="book-link">
                <Cover book={b} badge />
                <div className="book-meta">
                  <div className="book-title">{b.title}</div>
                  {b.authors.length > 0 && <div className="book-author">{b.authors.join("、")}</div>}
                </div>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
