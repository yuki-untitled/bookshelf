// 仕様: docs/spec/offline.md#制約・関連機能（中継するのは 5MB 以下の JPEG・PNG・WebP・GIF・AVIF だけ）
const MAX_BYTES = 5 * 1024 * 1024;
// SVG はスクリプトを含められるため、中継しない
const IMAGE_TYPE = /^image\/(jpeg|png|webp|gif|avif)\b/i;

export async function relayImage(url: string): Promise<Response> {
  const missing = new Response(null, { status: 404 });
  try {
    const res = await fetch(url, { signal: AbortSignal.timeout(10_000), cache: "no-store" });
    const type = res.headers.get("content-type") ?? "";
    if (!res.ok || !IMAGE_TYPE.test(type) || Number(res.headers.get("content-length")) > MAX_BYTES) return missing;
    const body = await res.arrayBuffer();
    if (body.byteLength > MAX_BYTES) return missing;
    return new Response(body, {
      headers: {
        "Content-Type": type,
        "X-Content-Type-Options": "nosniff",
        // URL に表紙ごとの値を付けて使うため、長く保持してよい
        "Cache-Control": "private, max-age=31536000, immutable",
      },
    });
  } catch {
    return missing;
  }
}
