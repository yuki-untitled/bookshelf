// 仕様: docs/spec/book-management.md#実現内容（What）（詳細画面で全項目を表示）, docs/spec/design.md（詳細画面）
import Link from "next/link";
import { notFound } from "next/navigation";
import { BookDetail } from "@/components/BookDetail";
import { getBook } from "@/lib/books";

export default async function BookPage({ params }: { params: Promise<{ id: string }> }) {
  const id = Number((await params).id);
  const book = Number.isInteger(id) ? getBook(id) : null;
  if (!book) notFound();

  return (
    <div className="stack">
      <BookDetail book={book}>
        <div className="row">
          <Link href={`/books/${book.id}/edit`} className="btn btn-primary">
            編集
          </Link>
          <Link href={`/books/${book.id}/delete`} className="btn">
            削除
          </Link>
          <Link href="/" className="btn">
            本棚へ戻る
          </Link>
        </div>
      </BookDetail>
    </div>
  );
}
