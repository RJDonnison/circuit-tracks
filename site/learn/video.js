const mediaCache = `groove-lessons-${new URL("../", import.meta.url).pathname}`;

export const media = (id) => ({
  video: new URL(`../lesson-media/${id}.mp4`, import.meta.url).href,
  captions: new URL(`../lesson-media/${id}.vtt`, import.meta.url).href,
  poster: new URL(`../lesson-media/${id}.jpg`, import.meta.url).href,
});

export async function downloaded(id) {
  try {
    const cache = await caches.open(mediaCache);
    return (
      await Promise.all(Object.values(media(id)).map((url) => cache.match(url)))
    ).every(Boolean);
  } catch {
    return false;
  }
}

export async function saveMedia(id) {
  if (!navigator.serviceWorker?.controller)
    throw new Error("Offline playback is not ready.");
  const cache = await caches.open(mediaCache);
  await cache.addAll(
    Object.values(media(id)).map(
      (url) => new Request(url, { cache: "reload" }),
    ),
  );
}
