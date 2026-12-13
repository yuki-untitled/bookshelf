import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

// DB の保存先は、読み込み時に決まるため、先に環境変数を設定してから読み込む
let dir: string;
let books: typeof import("./books");

beforeAll(async () => {
  dir = mkdtempSync(join(tmpdir(), "bookshelf-test-"));
  process.env.BOOKSHELF_DB = join(dir, "test.db");
  books = await import("./books");
});

afterAll(() => rmSync(dir, { recursive: true, force: true }));

const base = {
  title: "タイトル", altTitle: null, authors: [], publisher: null, publishedOn: null, isbn: "9784101092058", pages: null,
  coverUrl: null, description: null, owned: false, status: "want" as const, rating: null, review: null, finishedOn: null,
};

// 仕様: docs/spec/isbn-lookup.md#受入基準 32,33,34
describe("fillEmptyFields", () => {
  it("空の項目だけを補い、入力済みの値は上書きしない。タイトルは変えない", () => {
    const id = books.insertBook({ ...base, publisher: "手入力の出版社", pages: 999 });
    books.fillEmptyFields(id, {
      authors: ["著者"], publisher: "取得した出版社", publishedOn: "1992-11", pages: 357, coverUrl: "https://c/1", description: "説明", altTitle: "Alt",
    });
    const b = books.getBook(id)!;
    expect(b.publisher).toBe("手入力の出版社"); // 上書きしない
    expect(b.pages).toBe(999); // 上書きしない
    expect(b.authors).toEqual(["著者"]);
    expect(b.publishedOn).toBe("1992-11");
    expect(b.coverUrl).toBe("https://c/1");
    expect(b.description).toBe("説明");
    expect(b.altTitle).toBe("Alt");
    expect(b.title).toBe("タイトル");
  });

  it("空文字の項目も、空として補う", () => {
    const id = books.insertBook({ ...base, isbn: "9784101010014", description: "" });
    books.fillEmptyFields(id, { description: "補った説明" });
    expect(books.getBook(id)!.description).toBe("補った説明");
  });

  it("補う値が空・不正なら、何も変えない", () => {
    const id = books.insertBook({ ...base, isbn: "9784088807232" });
    books.fillEmptyFields(id, { publisher: "  ", pages: 0, authors: [] });
    const b = books.getBook(id)!;
    expect(b.publisher).toBeNull();
    expect(b.pages).toBeNull();
    expect(b.authors).toEqual([]);
  });

  it("存在しない ID でも、例外にならない", () => {
    expect(() => books.fillEmptyFields(99999, { pages: 100 })).not.toThrow();
  });
});
