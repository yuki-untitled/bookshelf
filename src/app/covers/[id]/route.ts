// 仕様: docs/spec/offline.md#制約・関連機能（登録されている本の表紙画像だけを中継する）
import { getBook } from "@/lib/books";
import { relayImage } from "@/lib/covers";

export async function GET(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const id = Number((await params).id);
  const url = Number.isInteger(id) ? getBook(id)?.coverUrl : null;
  return url ? relayImage(url) : new Response(null, { status: 404 });
}
