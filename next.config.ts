import type { NextConfig } from "next";

// 個人用でデータは常に最新を表示するため、Cache Components は使わない。
const nextConfig: NextConfig = {
  // 仕様: docs/spec/deployment.md（Docker のイメージを作るときだけ、単体で動く形式で出力する。npm run start はそのまま使える）
  output: process.env.NEXT_OUTPUT === "standalone" ? "standalone" : undefined,
};

export default nextConfig;
