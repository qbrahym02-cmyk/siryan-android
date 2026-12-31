/* Service Worker سيريان — يجعل التطبيق يعمل دون اتصال ويحدّث نفسه عند نشر إصدار جديد. */
const VERSION = "siryan-2.4.0";
const SHELL = [
  "./",
  "./index.html",
  "./manifest.webmanifest",
  "./version.json",
  "./icon-192.png",
  "./icon-512.png",
  "./icon-maskable-512.png",
  "./icon-180.png",
];

self.addEventListener("install", (event) => {
  event.waitUntil(
    (async () => {
      const cache = await caches.open(VERSION);
      await Promise.allSettled(SHELL.map((url) => cache.add(new Request(url, { cache: "reload" }))));
      await self.skipWaiting();
    })(),
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    (async () => {
      const keys = await caches.keys();
      await Promise.all(keys.filter((key) => key !== VERSION).map((key) => caches.delete(key)));
      await self.clients.claim();
    })(),
  );
});

self.addEventListener("fetch", (event) => {
  const request = event.request;
  if (request.method !== "GET") return;

  const url = new URL(request.url);
  // لا نتدخّل في الطلبات الخارجية (خدمة سيريان الخارجية مثلًا) ولا في غير http(s)
  if (url.origin !== self.location.origin) return;

  // ملف الإصدار: الشبكة أولًا حتى تصل التحديثات فورًا
  if (url.pathname.endsWith("/version.json")) {
    event.respondWith(
      (async () => {
        try {
          const fresh = await fetch(request, { cache: "no-store" });
          const cache = await caches.open(VERSION);
          cache.put(request, fresh.clone()).catch(() => {});
          return fresh;
        } catch {
          const cached = await caches.match(request);
          return cached || Response.json({ version: "2.4.0" });
        }
      })(),
    );
    return;
  }

  // التنقّل: الشبكة أولًا ثم النسخة المخزّنة
  if (request.mode === "navigate") {
    event.respondWith(
      (async () => {
        try {
          const fresh = await fetch(request);
          const cache = await caches.open(VERSION);
          cache.put("./index.html", fresh.clone()).catch(() => {});
          return fresh;
        } catch {
          const cached = (await caches.match("./index.html")) || (await caches.match("./"));
          return cached || new Response("سيريان غير متاح دون اتصال", { status: 503, headers: { "Content-Type": "text/plain; charset=utf-8" } });
        }
      })(),
    );
    return;
  }

  // بقية الملفات: المخزّن أولًا مع تحديث في الخلفية
  event.respondWith(
    (async () => {
      const cached = await caches.match(request);
      const network = fetch(request)
        .then(async (response) => {
          if (response && response.ok) {
            const cache = await caches.open(VERSION);
            cache.put(request, response.clone()).catch(() => {});
          }
          return response;
        })
        .catch(() => cached);
      return cached || network;
    })(),
  );
});
