// 仕様: docs/spec/offline.md（蔵書データと表紙画像を端末に保存し、接続できないときに使う）
import type { Book } from "./books";

export const OFFLINE_URL = "/offline";
const SHELF_URL = "/api/shelf";
// 名前は public/sw.js と一致させる
const DATA_CACHE = "bookshelf-data";
const STATIC_CACHE = "bookshelf-static";
const COVER_CACHE = "bookshelf-covers";

export type Snapshot = { savedAt: string; books: Book[] };

// 表紙の URL が変わったら別の画像として扱えるように、URL から作った値を付ける
export function coverPath(book: Pick<Book, "id" | "coverUrl">): string | null {
  if (!book.coverUrl) return null;
  let h = 5381;
  for (const c of book.coverUrl) h = ((h * 33) ^ c.codePointAt(0)!) >>> 0;
  return `/covers/${book.id}?v=${h.toString(36)}`;
}

export function findByIsbnIn(snapshot: Snapshot, isbn: string): Book | undefined {
  return snapshot.books.find((b) => b.isbn === isbn);
}

export function filterBooks(books: Book[], f: { q: string; status: string; owned: string }): Book[] {
  const q = f.q.trim().toLowerCase();
  return books.filter(
    (b) =>
      (!q || [b.title, b.altTitle ?? "", ...b.authors].some((v) => v.toLowerCase().includes(q))) &&
      (!f.status || b.status === f.status) &&
      (!f.owned || b.owned === (f.owned === "owned")),
  );
}

export function formatSavedAt(iso: string): string {
  return new Date(iso).toLocaleString("ja-JP", { dateStyle: "short", timeStyle: "short" });
}

export async function readSnapshot(): Promise<Snapshot | null> {
  // HTTPS（または localhost）以外では、caches が無い
  if (!("caches" in window)) return null;
  try {
    const res = await caches.match(SHELF_URL, { ignoreVary: true });
    return res ? ((await res.json()) as Snapshot) : null;
  } catch {
    return null;
  }
}

// 保存済みのものは取得し直さない。同時に取得するのは4件まで
async function addMissing(cache: Cache, paths: Iterable<string>, onError: (e: unknown) => void): Promise<void> {
  const queue = [...paths];
  const worker = async () => {
    for (let path = queue.pop(); path; path = queue.pop()) {
      if (!(await cache.match(path, { ignoreVary: true }))) await cache.add(path).catch(onError);
    }
  };
  await Promise.all([worker(), worker(), worker(), worker()]);
}

// 仕様: docs/spec/offline.md（圏外でも同じフォントで表示する）。フォントは文字の範囲ごとに分かれているため、すべて対象にする
async function fontPaths(cache: Cache, urls: Set<string>): Promise<string[]> {
  const fonts: string[] = [];
  for (const u of urls) {
    if (!u.split("?")[0].endsWith(".css")) continue;
    const css = await (await cache.match(u, { ignoreVary: true }))!.text();
    for (const m of css.matchAll(/url\(["']?([^)"']+\.woff2)/g)) fonts.push(new URL(m[1], new URL(u, location.origin)).pathname);
  }
  return fonts;
}

// 圏外画面の表示に必要なファイルを保存する
async function savePage(): Promise<void> {
  // バーコード読み取りの部品は使うときに読み込むため、先に読み込んで保存の対象にする
  await Promise.all([import("@zxing/browser"), import("@zxing/library")]);
  const res = await fetch(OFFLINE_URL, { cache: "no-store" });
  if (!res.ok) return;
  const html = await res.clone().text();
  const urls = new Set(html.match(/\/_next\/static\/[^"'\\\s)<>]+/g));
  for (const e of performance.getEntriesByType("resource")) {
    const u = new URL(e.name);
    if (u.origin === location.origin && u.pathname.startsWith("/_next/static/")) urls.add(u.pathname + u.search);
  }
  const cache = await caches.open(STATIC_CACHE);
  await addMissing(cache, urls, (e) => {
    throw e;
  });
  // 部品がそろってからページを差し替える（途中で失敗しても、前の内容で動く）
  await cache.put(OFFLINE_URL, res);
  const fonts = await fontPaths(cache, urls);
  // フォントは無くても端末のフォントで表示できるため、取得の失敗は無視する
  await addMissing(cache, fonts, () => {});
  const keep = new Set([...urls, ...fonts]);
  for (const req of await cache.keys()) {
    const u = new URL(req.url);
    if (/\.(js|woff2)$/.test(u.pathname) && !keep.has(u.pathname + u.search)) await cache.delete(req);
  }
}

async function saveCovers(books: Book[]): Promise<void> {
  const cache = await caches.open(COVER_CACHE);
  const wanted = new Set(books.map(coverPath).filter((p): p is string => !!p));
  // 仕様: docs/spec/offline.md#受入基準 10（削除した本・差し替えた表紙は端末からも消す）
  for (const req of await cache.keys()) {
    const u = new URL(req.url);
    if (!wanted.has(u.pathname + u.search)) await cache.delete(req);
  }
  // 取得できない表紙は飛ばし、次の保存で再び試す
  await addMissing(cache, wanted, () => {});
}

async function saveOnce(): Promise<void> {
  if (!("caches" in window)) return;
  const res = await fetch(SHELF_URL, { cache: "no-store" });
  if (!res.ok) return;
  const snapshot = (await res.clone().json()) as Snapshot;
  await (await caches.open(DATA_CACHE)).put(SHELF_URL, res);
  await savePage();
  await saveCovers(snapshot.books);
}

let running: Promise<void> | null = null;
let again = false;

// 保存中に呼ばれた場合は、終わった後にもう1回だけ保存する
export function saveForOffline(): Promise<void> {
  if (running) {
    again = true;
    return running;
  }
  running = saveOnce().finally(() => {
    running = null;
    if (again) {
      again = false;
      void saveForOffline().catch(() => {});
    }
  });
  return running;
}
