const cachePrefix = `groove-shell-${self.registration.scope}-`;
const cacheName = `${cachePrefix}__BUILD_ID__`;
const shell = [
  "./",
  "./index.html",
  "./review.css",
  "./groove.svg",
  "./manifest.webmanifest",
  "./start.js",
  "./groove.js",
  "./listen.js",
  "./arrangement.js",
  "./audio.js",
  "./capture.js",
  "./capture-worklet.js",
  "./sequencer.js",
  "./sounds.js",
  "./samples.js",
  "./mix.js",
  "./projects.js",
  "./library.js",
];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches
      .open(cacheName)
      .then((cache) =>
        cache.addAll(
          shell.map(
            (url) =>
              new Request(new URL(url, self.location), { cache: "reload" }),
          ),
        ),
      ),
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys
            .filter((key) => key.startsWith(cachePrefix) && key !== cacheName)
            .map((key) => caches.delete(key)),
        ),
      )
      .then(() => self.clients.claim()),
  );
});

self.addEventListener("message", (event) => {
  if (event.data === "apply-update") event.waitUntil(self.skipWaiting());
});

self.addEventListener("fetch", (event) => {
  const url = new URL(event.request.url);
  if (
    event.request.method !== "GET" ||
    !url.href.startsWith(self.registration.scope)
  )
    return;
  event.respondWith(
    caches.open(cacheName).then(async (cache) => {
      const request =
        event.request.mode === "navigate"
          ? new URL("./", self.location)
          : event.request;
      return (await cache.match(request)) ?? fetch(event.request);
    }),
  );
});
