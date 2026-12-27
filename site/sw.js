const cachePrefix = `groove-shell-${self.registration.scope}-`;
const cacheName = `${cachePrefix}__BUILD_ID__`;
const mediaPath = new URL("./lesson-media/", self.registration.scope).href;
const mediaCache = `groove-lessons-${new URL(self.registration.scope).pathname}`;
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
  "./learn/panel.js",
  "./learn/engine.js",
  "./learn/checks.js",
  "./learn/video.js",
  "./learn/lessons/index.js",
  "./learn/lessons/shared.js",
  "./learn/lessons/first-beat.js",
  "./learn/lessons/home-note.js",
  "./learn/lessons/change-pattern.js",
  "./learn/lessons/shape-song.js",
  "./learn/lessons/move-sound.js",
  "./learn/lessons/house.js",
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

async function lessonMedia(request) {
  if (request.cache === "reload") return fetch(request);
  const cache = await caches.open(mediaCache);
  const response = await cache.match(request);
  if (!response) return fetch(request);
  const range = request.headers.get("Range");
  if (!range) return response;
  const blob = await response.blob();
  const match = /^bytes=(\d*)-(\d*)$/.exec(range);
  const start =
    !match || (!match[1] && !match[2])
      ? NaN
      : match[1]
        ? Number(match[1])
        : Math.max(0, blob.size - Number(match[2]));
  const end =
    match?.[1] && match[2]
      ? Math.min(Number(match[2]), blob.size - 1)
      : blob.size - 1;
  if (!Number.isSafeInteger(start) || start >= blob.size || start > end) {
    return new Response(null, {
      status: 416,
      headers: { "Content-Range": `bytes */${blob.size}` },
    });
  }
  return new Response(blob.slice(start, end + 1), {
    status: 206,
    headers: {
      "Content-Type": response.headers.get("Content-Type") ?? "video/mp4",
      "Content-Length": end - start + 1,
      "Content-Range": `bytes ${start}-${end}/${blob.size}`,
      "Accept-Ranges": "bytes",
    },
  });
}

self.addEventListener("fetch", (event) => {
  const url = new URL(event.request.url);
  if (
    event.request.method !== "GET" ||
    !url.href.startsWith(self.registration.scope)
  )
    return;
  if (url.href.startsWith(mediaPath)) {
    event.respondWith(lessonMedia(event.request));
    return;
  }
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
