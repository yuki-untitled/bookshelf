"use client";
// 仕様: docs/spec/offline.md#実現内容（What）（圏外画面: 一覧・検索・絞り込み・詳細・所有確認・再接続）
// 再接続は、サーバーからページ全体を読み直すため、next/link ではなく通常のリンクを使う。
/* eslint-disable @next/next/no-html-link-for-pages */
import { useEffect, useRef, useState } from "react";
import { coverPath, filterBooks, formatSavedAt, readSnapshot, type Snapshot } from "@/lib/offline";
import { STATUSES, STATUS_LABEL } from "@/lib/status";
import { BookDetail } from "./BookDetail";
import { Cover } from "./Cover";
import { ScanCheck } from "./ScanCheck";

export function OfflineShelf() {
  // undefined は読み込み中、null は保存データなし
  const [snapshot, setSnapshot] = useState<Snapshot | null | undefined>(undefined);
  const [openId, setOpenId] = useState<number | null>(null);
  const [q, setQ] = useState("");
  const [status, setStatus] = useState("");
  const [owned, setOwned] = useState("");
  const listScroll = useRef(0);

  useEffect(() => {
    void readSnapshot().then(setSnapshot);
    // 本の詳細は URL の「#番号」で表し、端末の「戻る」で一覧に戻れるようにする
    const onHash = () => {
      const id = Number(location.hash.slice(1)) || null;
      if (id) listScroll.current = window.scrollY;
      setOpenId(id);
      requestAnimationFrame(() => window.scrollTo(0, id ? 0 : listScroll.current));
    };
    onHash();
    window.addEventListener("hashchange", onHash);
    return () => window.removeEventListener("hashchange", onHash);
  }, []);

  if (snapshot === undefined) return null;

  const all = snapshot?.books ?? [];
  const books = filterBooks(all, { q, status, owned });
  const open = all.find((b) => b.id === openId);

  return (
    <div className="stack">
      <h1>Bookshelf</h1>
      <p className="notice" role="status">
        {snapshot
          ? `⚠ 圏外モード: 端末に保存した内容（${formatSavedAt(snapshot.savedAt)} 時点）を表示しています。登録・編集・削除はできません。`
          : "⚠ 接続できません。蔵書データも端末に保存されていません。"}
      </p>
      <div className="row offline-actions">
        <ScanCheck variant="toolbar" offline />
        <a href="/" className="btn">
          再接続
        </a>
      </div>

      {open ? (
        <BookDetail book={{ ...open, coverUrl: coverPath(open) }}>
          <div className="row">
            <a href="#" className="btn">
              一覧へ戻る
            </a>
          </div>
        </BookDetail>
      ) : (
        snapshot && (
          <>
            <div className="chips" role="group" aria-label="読書ステータスで絞り込み">
              {["", ...STATUSES].map((s) => (
                <button key={s} type="button" className="chip" aria-current={status === s} onClick={() => setStatus(s)}>
                  {s ? STATUS_LABEL[s as keyof typeof STATUS_LABEL] : "すべて"} {s ? all.filter((b) => b.status === s).length : all.length}
                </button>
              ))}
            </div>
            <div className="offline-filters" role="search">
              <input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="タイトル・著者で検索" aria-label="タイトル・著者で検索" />
              <select value={owned} onChange={(e) => setOwned(e.target.value)} aria-label="所有で絞り込み">
                <option value="">所有: すべて</option>
                <option value="owned">所有している</option>
                <option value="not-owned">所有していない</option>
              </select>
            </div>
            {books.length === 0 ? (
              <p className="empty muted">条件に一致する本がありません。</p>
            ) : (
              <ul className="grid">
                {books.map((b) => (
                  <li key={b.id}>
                    <a href={`#${b.id}`} className="book-link">
                      <Cover book={{ ...b, coverUrl: coverPath(b) }} badge />
                      <div className="book-meta">
                        <div className="book-title">{b.title}</div>
                        {b.authors.length > 0 && <div className="book-author">{b.authors.join("、")}</div>}
                      </div>
                    </a>
                  </li>
                ))}
              </ul>
            )}
          </>
        )
      )}

      <nav className="tab-bar" aria-label="メイン">
        <a href="#" className="tab" aria-current={open ? undefined : "page"}>
          <span className="tab-icon" aria-hidden="true">
            ▦
          </span>
          本棚
        </a>
        <a href="/" className="tab">
          <span className="tab-icon" aria-hidden="true">
            ↻
          </span>
          再接続
        </a>
        <ScanCheck variant="tab" offline />
      </nav>
    </div>
  );
}
