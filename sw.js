// 大メモ Service Worker
// 方針:
//  - アプリ本体(index.html)は「ネットワーク優先」: 更新したらすぐ反映され、
//    オフライン時はキャッシュから起動する
//  - アイコン等の静的ファイルは「キャッシュ優先」
const CACHE = "oomemo-v1";
const ASSETS = ["./", "./index.html", "./manifest.json", "./icon-192.png", "./icon-512.png", "./apple-touch-icon.png"];

self.addEventListener("install", e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(ASSETS)).then(() => self.skipWaiting()));
});

self.addEventListener("activate", e => {
  e.waitUntil(
    caches.keys().then(keys =>
      Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k)))
    ).then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", e => {
  const url = new URL(e.request.url);
  // API呼び出しなど外部リクエストには関与しない
  if (url.origin !== location.origin) return;

  const isAppShell = e.request.mode === "navigate" || url.pathname.endsWith("index.html");
  if (isAppShell) {
    // ネットワーク優先 → 失敗したらキャッシュ
    e.respondWith(
      fetch(e.request).then(res => {
        const copy = res.clone();
        caches.open(CACHE).then(c => c.put("./index.html", copy));
        return res;
      }).catch(() => caches.match("./index.html"))
    );
  } else {
    // キャッシュ優先 → なければネットワーク
    e.respondWith(
      caches.match(e.request).then(hit => hit || fetch(e.request).then(res => {
        const copy = res.clone();
        caches.open(CACHE).then(c => c.put(e.request, copy));
        return res;
      }))
    );
  }
});
