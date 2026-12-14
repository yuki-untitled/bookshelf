"use client";
// 仕様: docs/spec/design.md#実現内容（What）（900px以上は上部ツールバー）
import Form from "next/form";
import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import { ScanCheck } from "./ScanCheck";
import { SearchFields } from "./SearchFields";
import { OFFLINE_URL } from "@/lib/offline";

export function Toolbar() {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  // 本棚以外の画面では、URL の値を検索条件として扱わない
  const params = pathname === "/" ? searchParams : null;

  // 圏外画面は専用の操作を出す（offline.md）
  if (pathname === OFFLINE_URL) return null;

  return (
    <header className="toolbar">
      <div className="toolbar-inner">
        <Link href="/" className="toolbar-brand">
          Bookshelf
        </Link>
        {/* key: URL の条件が変わったら、入力欄の値を作り直す */}
        <Form key={params?.toString() ?? ""} action="/" className="toolbar-search" role="search">
          <SearchFields params={params} />
          <button type="submit" className="btn">
            検索
          </button>
        </Form>
        <ScanCheck variant="toolbar" />
        <Link href="/books/new" className="btn" aria-current={pathname === "/books/new" ? "page" : undefined}>
          ＋ 登録
        </Link>
      </div>
    </header>
  );
}
