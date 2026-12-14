// 仕様: docs/spec/design.md#受入基準 13〜15（ホーム画面への追加）
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import manifest from "../app/manifest";
import { startupImages } from "./splash";

// PNG の幅と高さは、先頭の IHDR に入っている
function size(path: string): string {
  const b = readFileSync(path);
  return `${b.readUInt32BE(16)}x${b.readUInt32BE(20)}`;
}

describe("ホーム画面への追加", () => {
  it("アプリ名・全画面表示・暗い背景を指定する", () => {
    expect(manifest()).toMatchObject({ name: "Bookshelf", display: "standalone", background_color: "#0e0e10" });
  });

  it("アイコン画像の大きさが指定と一致する", () => {
    for (const icon of manifest().icons!) expect(size(`public${icon.src}`)).toBe(icon.sizes);
    expect(size("src/app/apple-icon.png")).toBe("180x180");
  });

  it("起動画像の大きさがファイル名と一致する", () => {
    for (const { url } of startupImages) expect(`/splash/${size(`public${url}`)}.png`).toBe(url);
  });
});
