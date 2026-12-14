"use client";
// 仕様: docs/spec/offline.md#実現内容（What）（端末への保存のタイミング）
import { useEffect } from "react";
import { usePathname } from "next/navigation";
import { OFFLINE_URL, saveForOffline } from "@/lib/offline";

export function OfflineSync() {
  const pathname = usePathname();

  useEffect(() => {
    // 開発時は、Service Worker が変更の反映を妨げないように使わない
    if (process.env.NODE_ENV !== "production" || pathname === OFFLINE_URL || !("serviceWorker" in navigator)) return;
    const save = () => {
      if (document.visibilityState === "visible") void saveForOffline().catch(() => {});
    };
    navigator.serviceWorker.register("/sw.js").then(save).catch(() => {});
    document.addEventListener("visibilitychange", save);
    return () => document.removeEventListener("visibilitychange", save);
  }, [pathname]);

  return null;
}
