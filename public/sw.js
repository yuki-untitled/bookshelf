// 仕様: docs/spec/offline.md（接続できないときに、端末に保存した圏外画面を表示する）
// 端末への保存は src/lib/offline.ts が行う。ここは保存した内容を返すだけにする。
const OFFLINE_URL = "/offline";
const TIMEOUT_MS = 5000;

self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", (event) => event.waitUntil(self.clients.claim()));

const saved = (request) => caches.match(request, { ignoreVary: true });

async function openPage(request) {
  const url = new URL(request.url);
  if (url.pathname === OFFLINE_URL) return (await caches.match(OFFLINE_URL, { ignoreVary: true })) ?? fetch(request);

  const fallback = async () => {
    if (!(await saved(OFFLINE_URL))) return null;
    // 本の詳細を開こうとした場合は、圏外画面でも同じ本を開く
    const book = url.pathname.match(/^\/books\/(\d+)/);
    return Response.redirect(book ? `${OFFLINE_URL}#${book[1]}` : OFFLINE_URL);
  };
  const network = fetch(request);
  network.catch(() => {});
  let timer;
  try {
    const res = await Promise.race([network, new Promise((_, reject) => (timer = setTimeout(reject, TIMEOUT_MS)))]);
    // 入口（リバースプロキシ）だけが応答し、アプリに届かない場合も、接続できないものとして扱う
    if ([502, 503, 504].includes(res.status)) return (await fallback()) ?? res;
    return res;
  } catch {
    return (await fallback()) ?? network;
  } finally {
    clearTimeout(timer);
  }
}

self.addEventListener("fetch", (event) => {
  const { request } = event;
  const url = new URL(request.url);
  if (request.method !== "GET" || url.origin !== self.location.origin) return;
  if (request.mode === "navigate") {
    event.respondWith(openPage(request));
  } else if (/^\/(_next\/static|covers|icons)\//.test(url.pathname)) {
    event.respondWith(saved(request).then((res) => res ?? fetch(request)));
  }
});
