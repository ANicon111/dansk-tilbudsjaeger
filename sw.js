const CACHE_NAME = "tilbudsjaeger-v8";
const MAX_CACHED_IMAGES = 150;

const LOCALES = ["da", "de", "en", "fr", "ro", "sv", "nb", "pl"];

const SHELL_ASSETS = [
    "./",
    "./index.html",
    "./style.css",
    "./assets/configure.webp",
    "./assets/help.webp",
    "./assets/language.webp",
    "./assets/product.webp",
    "./assets/icon-192.png",
    "./assets/icon-512.png",
    "./assets/icon-maskable-512.png",
    "./assets/apple-touch-icon.png",
    "./js/barcode.js",
    "./js/coop.js",
    "./js/data.js",
    "./js/keywords.js",
    "./js/lidl.js",
    "./js/qrcode.js",
    "./js/rema.js",
    "./js/salling.js",
    "./js/script.js",
    ...LOCALES.flatMap(l => [
        `./${l}/index.html`,
        `./${l}/lang.js`,
        `./${l}/manifest.json`,
    ]),
];

const DATA_API_HOSTS = new Set([
    "raw.githubusercontent.com",
    "squid-api.tjek.com",
    "p-club.dsgapps.dk",
]);

self.addEventListener("install", event => {
    event.waitUntil(
        caches.open(CACHE_NAME)
            .then(cache => Promise.allSettled(SHELL_ASSETS.map(url => cache.add(url))))
            .then(() => self.skipWaiting())
    );
});

self.addEventListener("activate", event => {
    event.waitUntil(
        caches.keys()
            .then(keys => Promise.all(keys.filter(key => key !== CACHE_NAME).map(key => caches.delete(key))))
            .then(() => self.clients.claim())
    );
});

async function trimExternalImages(cache) {
    const keys = await cache.keys();
    const externalKeys = keys.filter(req => new URL(req.url).origin !== self.location.origin);
    if (externalKeys.length <= MAX_CACHED_IMAGES) return;
    const excess = externalKeys.length - MAX_CACHED_IMAGES;
    await Promise.all(externalKeys.slice(0, excess).map(key => cache.delete(key)));
}

self.addEventListener("fetch", event => {
    const { request } = event;
    if (request.method !== "GET") return;

    const url = new URL(request.url);
    if (url.protocol !== "http:" && url.protocol !== "https:") return;

    // Never cache store data API / GitHub data branch responses so 404s propagate honestly
    if (DATA_API_HOSTS.has(url.hostname)) return;

    // Same-origin app shell: stale-while-revalidate with offline cache fallback
    if (url.origin === self.location.origin) {
        event.respondWith(
            caches.open(CACHE_NAME).then(async cache => {
                const cached = await cache.match(request, { ignoreSearch: true });
                const networkPromise = fetch(request)
                    .then(response => {
                        if (response.ok) cache.put(request, response.clone());
                        return response;
                    })
                    .catch(() => cached ?? Response.error());
                return cached ?? networkPromise;
            })
        );
        return;
    }

    // External product/leaflet images: bounded cache-first inside the same cache
    if (request.destination === "image") {
        event.respondWith(
            caches.open(CACHE_NAME).then(async cache => {
                const cached = await cache.match(request);
                if (cached) return cached;
                try {
                    const response = await fetch(request);
                    if (response.ok || response.type === "opaque") {
                        cache.put(request, response.clone()).then(() => trimExternalImages(cache));
                    }
                    return response;
                } catch {
                    return (await cache.match("./assets/product.webp")) ?? Response.error();
                }
            })
        );
    }
});
