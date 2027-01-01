const CACHE_NAME = "solar-lunar-clock-v1";
const APP_ASSETS = [
  "./",
  "./index.html",
  "./tz.js",
  "./manifest.json",
  "./icon.svg"
];

// 1. Установка: сохраняем основные файлы приложения в кэш
self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(APP_ASSETS))
  );
  self.skipWaiting();
});

// 2. Активация: удаляем устаревшие версии кэша при обновлении CACHE_NAME
self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(
        keys
          .filter((key) => key !== CACHE_NAME)
          .map((key) => caches.delete(key))
      )
    )
  );
  self.clients.claim();
});

// 3. Перехват запросов: сначала сеть (чтобы получать свежие правки), при отсутствии интернета — кэш
self.addEventListener("fetch", (event) => {
  // Запросы к API не кэшируем (в офлайне сработает встроенный JS-расчёт)
  if (event.request.url.includes("api.sunrise-sunset.org")) {
    return;
  }

  event.respondWith(
    fetch(event.request)
      .then((networkResponse) => {
        // Сохраняем в кэш успешные локальные ответы и текстуру Луны NASA
        if (
          networkResponse &&
          (networkResponse.status === 200 || networkResponse.type === "opaque")
        ) {
          const responseClone = networkResponse.clone();
          caches.open(CACHE_NAME).then((cache) => {
            cache.put(event.request, responseClone);
          });
        }
        return networkResponse;
      })
      .catch(() => caches.match(event.request))
  );
});
