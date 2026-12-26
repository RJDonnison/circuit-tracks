const cachePrefix = `groove-shell-${self.registration.scope}-`;
const cacheName = `${cachePrefix}__BUILD_ID__`;
const shell = [
  "./",
  "./index.html",
  "./review.css",
  "./groove.svg",
  "./manifest.webmanifest",
  "./groove.js",
  "./audio.js",
  "./capture.js",
  "./capture-worklet.js",
  "./sequencer.js",
  "./sounds.js",
  "./samples.js",
  "./players.js",
  "./mix.js",
  "./projects.js",
  "./library.js",
  "./learn.js",
  "./groove-walkthrough.mp4",
  "./groove-walkthrough.vtt",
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
      const cached = await cache.match(request);
      if (!cached) return fetch(event.request);
      const range = event.request.headers.get("Range");
      if (range && url.pathname.endsWith("/groove-walkthrough.mp4"))
        return videoRange(cached, range);
      return cached;
    }),
  );
});

async function videoRange(response, header) {
  const match = /^bytes=(\d*)-(\d*)$/.exec(header);
  if (!match || (!match[1] && !match[2])) return response;
  const video = await response.blob();
  const start = match[1]
    ? Number(match[1])
    : Math.max(0, video.size - Number(match[2]));
  const end =
    match[1] && match[2]
      ? Math.min(video.size - 1, Number(match[2]))
      : video.size - 1;
  if (start > end) {
    return new Response(null, {
      status: 416,
      headers: { "Content-Range": `bytes */${video.size}` },
    });
  }
  return new Response(video.slice(start, end + 1), {
    status: 206,
    headers: {
      "Accept-Ranges": "bytes",
      "Content-Length": end - start + 1,
      "Content-Range": `bytes ${start}-${end}/${video.size}`,
      "Content-Type": "video/mp4",
    },
  });
}
