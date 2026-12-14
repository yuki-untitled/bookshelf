// 仕様: docs/spec/offline.md#受入基準 4,5、制約（表紙画像の中継）
import { afterEach, describe, expect, it, vi } from "vitest";
import type { Book } from "./books";
import { relayImage } from "./covers";
import { coverPath, filterBooks, findByIsbnIn } from "./offline";

const book = (over: Partial<Book>) => ({ id: 1, title: "", altTitle: null, authors: [], isbn: null, owned: false, status: "want", ...over }) as Book;
const books = [
  book({ id: 1, title: "楽園ノイズ 8", altTitle: "Paradise NoiSe.", isbn: "9784049521351", owned: true, status: "read" }),
  book({ id: 2, title: "魔人の箱庭", authors: ["著者A"] }),
];
const ids = (f: { q?: string; status?: string; owned?: string }) => filterBooks(books, { q: "", status: "", owned: "", ...f }).map((b) => b.id);

describe("圏外の検索と所有確認", () => {
  it("タイトル・別タイトル・著者・ステータス・所有で絞り込む", () => {
    expect(ids({ q: "paradise" })).toEqual([1]);
    expect(ids({ q: "著者a" })).toEqual([2]);
    expect(ids({ status: "read" })).toEqual([1]);
    expect(ids({ owned: "not-owned" })).toEqual([2]);
  });

  it("ISBN が一致する本を返す", () => {
    const snapshot = { savedAt: "2026-12-14T00:00:00Z", books };
    expect(findByIsbnIn(snapshot, "9784049521351")?.id).toBe(1);
    expect(findByIsbnIn(snapshot, "9780000000002")).toBeUndefined();
  });

  it("表紙の URL が変わると、保存する場所も変わる", () => {
    expect(coverPath({ id: 1, coverUrl: "https://a.example/1.jpg" })).not.toBe(coverPath({ id: 1, coverUrl: "https://a.example/2.jpg" }));
    expect(coverPath({ id: 1, coverUrl: null })).toBeNull();
  });
});

describe("表紙画像の中継", () => {
  afterEach(() => vi.unstubAllGlobals());
  const respond = (type: string, status = 200) => vi.stubGlobal("fetch", async () => new Response("x", { status, headers: { "content-type": type } }));

  it("画像を返す", async () => {
    respond("image/jpeg");
    expect((await relayImage("https://a.example/1.jpg")).status).toBe(200);
  });

  it.each([["image/svg+xml", 200], ["text/html", 200], ["image/png", 500]])("%s (%i) は中継しない", async (type, status) => {
    respond(type, status);
    expect((await relayImage("https://a.example/1")).status).toBe(404);
  });
});
