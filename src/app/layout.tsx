// 仕様: docs/spec/design.md（ダークテーマのみ・Noto Sans JP・900px未満は下部タブバー、900px以上は上部ツールバー）
import type { Metadata, Viewport } from "next";
import { Suspense } from "react";
import { Noto_Sans_JP } from "next/font/google";
import "./globals.css";
import { OfflineSync } from "@/components/OfflineSync";
import { TabBar } from "@/components/TabBar";
import { Toolbar } from "@/components/Toolbar";
import { startupImages } from "@/lib/splash";

const notoSansJp = Noto_Sans_JP({
  variable: "--font-noto-sans-jp",
  subsets: ["latin"],
  display: "swap",
});

export const metadata: Metadata = {
  title: "Bookshelf",
  description: "自分専用の本棚",
  applicationName: "Bookshelf",
  // 仕様: docs/spec/design.md#受入基準 13〜15（iPhone のホーム画面への追加）
  appleWebApp: { title: "Bookshelf", statusBarStyle: "black", startupImage: startupImages },
  // Next.js は mobile-web-app-capable だけを出力する。起動画像には Apple 独自の指定も必要
  other: { "apple-mobile-web-app-capable": "yes" },
};

export const viewport: Viewport = {
  themeColor: "#0e0e10",
  colorScheme: "dark",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="ja" className={notoSansJp.variable}>
      <body>
        {/* useSearchParams を使うため Suspense で囲む。ツールバーは表示前も高さを確保する */}
        <Suspense fallback={<div className="toolbar" />}>
          <Toolbar />
        </Suspense>
        <main className="container">{children}</main>
        <Suspense>
          <TabBar />
        </Suspense>
        <OfflineSync />
      </body>
    </html>
  );
}
