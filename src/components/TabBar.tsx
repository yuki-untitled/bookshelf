"use client";
// 仕様: docs/spec/design.md#実現内容（What）（900px未満は下部タブバーと検索パネル）
import { useRef } from "react";
import Form from "next/form";
import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import { ScanCheck } from "./ScanCheck";
import { SearchFields } from "./SearchFields";
import { OFFLINE_URL } from "@/lib/offline";

export function TabBar() {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const params = pathname === "/" ? searchParams : null;
  const sheetRef = useRef<HTMLDialogElement>(null);
  const searching = !!(params?.get("q") || params?.get("owned") || (params?.get("sort") || "newest") !== "newest");
  const close = () => sheetRef.current?.close();

  // 圏外画面は専用の操作を出す（offline.md）
  if (pathname === OFFLINE_URL) return null;

  return (
    <>
      {/* 仕様: docs/spec/design.md#受入基準 11（所有確認ボタンはタブバーの右端） */}
      <nav className="tab-bar" aria-label="メイン">
        <Link href="/" className="tab" aria-current={pathname === "/" ? "page" : undefined}>
          <span className="tab-icon" aria-hidden="true">
            ▦
          </span>
          本棚
        </Link>
        <button type="button" className="tab" aria-haspopup="dialog" onClick={() => sheetRef.current?.showModal()}>
          <span className="tab-icon" aria-hidden="true">
            ⌕
          </span>
          検索
          {searching && <span className="tab-dot" role="img" aria-label="条件を指定中" />}
        </button>
        <Link href="/books/new" className="tab" aria-current={pathname === "/books/new" ? "page" : undefined}>
          <span className="tab-icon" aria-hidden="true">
            ＋
          </span>
          登録
        </Link>
        <ScanCheck variant="tab" />
      </nav>

      {/* 仕様: docs/spec/design.md#受入基準 18（検索パネル）。外側（背景）を押すと閉じる */}
      <dialog
        ref={sheetRef}
        className="sheet"
        aria-label="検索・絞り込み・並べ替え"
        onClick={(e) => {
          if (e.target === e.currentTarget) close();
        }}
      >
        <Form key={params?.toString() ?? ""} action="/" className="sheet-body" role="search" onSubmit={close}>
          <SearchFields params={params} />
          <button type="submit" className="btn btn-primary">
            検索
          </button>
          <button type="button" className="btn" onClick={close}>
            閉じる
          </button>
        </Form>
      </dialog>
    </>
  );
}
