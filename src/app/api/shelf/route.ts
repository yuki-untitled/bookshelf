// 仕様: docs/spec/offline.md#実現内容（What）（端末に保存する全冊の蔵書データ）
import { listBooks } from "@/lib/books";

export const dynamic = "force-dynamic";

export function GET() {
  return Response.json({ savedAt: new Date().toISOString(), books: listBooks({}) }, { headers: { "Cache-Control": "no-store" } });
}
