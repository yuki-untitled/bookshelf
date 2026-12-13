// 仕様: docs/spec/isbn-lookup.md#実現内容（What）（本の登録後に、空の項目を裏で補う）
import { fillEmptyFields, getBook } from "./books";
import { lookupAllForFill, mergeForFill } from "./lookup";

// 登録した本の、空の項目を補う。失敗しても、登録した本や画面の表示には影響させない。
export async function enrichBook(id: number): Promise<void> {
  try {
    const book = getBook(id);
    if (!book?.isbn) return; // ISBN が無い本は、問い合わせようがない
    const infos = await lookupAllForFill(book.isbn);
    fillEmptyFields(id, mergeForFill(infos));
  } catch (e) {
    console.warn(`[enrich] 本 ${id} の補完に失敗しました:`, e);
  }
}
