// 仕様: docs/spec/design.md#実現内容（What）（詳細画面）, docs/spec/offline.md#受入基準 3（圏外でも同じ項目を表示）
import type { ReactNode } from "react";
import type { Book } from "@/lib/books";
import { Cover, StatusBadge } from "./Cover";

export function BookDetail({ book, children }: { book: Book; children: ReactNode }) {
  return (
    <div className="detail">
      <Cover book={book} />
      <div className="stack">
        <div className="stack" style={{ gap: "var(--sp-2)" }}>
          <h1>{book.title}</h1>
          {book.altTitle && <p className="muted small">{book.altTitle}</p>}
          {book.authors.length > 0 && <p className="muted">{book.authors.join("、")}</p>}
          <div className="row">
            <StatusBadge status={book.status} inline />
            <span className="badge badge-inline">{book.owned ? "所有している" : "所有していない"}</span>
            {book.rating && (
              <span className="stars" role="img" aria-label={`評価 ${book.rating}`}>
                {"★".repeat(book.rating)}
              </span>
            )}
          </div>
        </div>

        <dl className="info">
          {book.finishedOn && (
            <>
              <dt>読了日</dt>
              <dd>{book.finishedOn}</dd>
            </>
          )}
          {book.publisher && (
            <>
              <dt>出版社</dt>
              <dd>{book.publisher}</dd>
            </>
          )}
          {book.publishedOn && (
            <>
              <dt>出版日</dt>
              <dd>{book.publishedOn}</dd>
            </>
          )}
          {book.isbn && (
            <>
              <dt>ISBN</dt>
              <dd>{book.isbn}</dd>
            </>
          )}
          {book.pages && (
            <>
              <dt>ページ数</dt>
              <dd>{book.pages}</dd>
            </>
          )}
        </dl>

        {book.description && (
          <section className="stack" style={{ gap: "var(--sp-2)" }}>
            <h2>あらすじ</h2>
            <p className="pre">{book.description}</p>
          </section>
        )}
        {book.review && (
          <section className="stack" style={{ gap: "var(--sp-2)" }}>
            <h2>レビュー</h2>
            <p className="pre">{book.review}</p>
          </section>
        )}

        {children}
      </div>
    </div>
  );
}
