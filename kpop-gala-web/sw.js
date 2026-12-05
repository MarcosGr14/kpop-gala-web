// Bump the version when any precached file changes.
const CACHE_PREFIX = `bloomrank:${self.registration.scope}:`;
const CACHE_NAME = `${CACHE_PREFIX}v8`;
const PRECACHE = [
  "./",
  "manifest.webmanifest",
  "analytics.html",
  "catalogo.html",
  "datos.html",
  "hall-of-fame.html",
  "index.html",
  "offline.html",
  "registro.html",
  "semanas.html",
  "temporadas.html",
  "css/analytics.css",
  "css/catalogo.css",
  "css/datos.css",
  "css/design-system.css",
  "css/global.css",
  "css/hall-of-fame.css",
  "css/index.css",
  "css/registro.css",
  "css/semanas.css",
  "css/temporadas.css",
  "js/analytics.js",
  "js/app.js",
  "js/artistas-candidatos.js",
  "js/backup.js",
  "js/catalogo.js",
  "js/data.js",
  "js/hall-of-fame.js",
  "js/navigation.js",
  "js/pwa.js",
  "js/registro.js",
  "js/semanas.js",
  "js/sync-merge.js",
  "js/sync.js",
  "js/temporadas.js",
  "js/theme.js",
  "assets/albumes/ALBUM2.jpg",
  "assets/albumes/ALDP.jpg",
  "assets/albumes/ANDTEAM.jpg",
  "assets/albumes/BTS.jpg",
  "assets/albumes/JAYPARK.png",
  "assets/albumes/KICKFLIP.jpg",
  "assets/albumes/KK.jpg",
  "assets/albumes/LEMON.jpg",
  "assets/albumes/LNGSHOT.jpg",
  "assets/albumes/NMIXX.jpg",
  "assets/albumes/RIIZE7.webp",
  "assets/albumes/STRAYKIDS.jpg",
  "assets/albumes/TANG.jpg",
  "assets/albumes/TREASURE.jpg",
  "assets/albumes/XG.jpg",
  "assets/artistas/BI.jpg",
  "assets/artistas/Chuu.jpg",
  "assets/artistas/Ev.webp",
  "assets/artistas/H2HH.jpg",
  "assets/artistas/Haon.jpg",
  "assets/artistas/Jaebeom.jpg",
  "assets/artistas/Jihyo.jpg",
  "assets/artistas/KICKFLIP.jpg",
  "assets/artistas/LNGS.jpg",
  "assets/artistas/Loco.jpg",
  "assets/artistas/Milli.jpg",
  "assets/artistas/Osun.jpg",
  "assets/artistas/RC.jpg",
  "assets/artistas/RZZ.jpg",
  "assets/artistas/Sikk.jpg",
  "assets/artistas/Woodz.jpg",
  "assets/artistas/YP.jpg",
  "assets/artistas/Yena.jpg",
  "assets/artistas/Yves.jpg",
  "assets/artistas/aespa.jpg",
  "assets/artistas/allday.jpg",
  "assets/artistas/andteam.jpg",
  "assets/artistas/bm.jpg",
  "assets/artistas/bts.jpg",
  "assets/artistas/capi.jpg",
  "assets/artistas/cortis.jpg",
  "assets/artistas/cravity.jpg",
  "assets/artistas/enhypen.jpg",
  "assets/artistas/h2h.jpg",
  "assets/artistas/idle.jpg",
  "assets/artistas/jmin.webp",
  "assets/artistas/kk.jpg",
  "assets/artistas/lesserafim.jpg",
  "assets/artistas/niziu.jpg",
  "assets/artistas/nmixx.jpg",
  "assets/artistas/qwer.jpg",
  "assets/artistas/redvelvet.jpg",
  "assets/artistas/skz.jpg",
  "assets/artistas/svt.jpg",
  "assets/artistas/treasure.jpg",
  "assets/artistas/twice.jpg",
  "assets/artistas/txt.jpg",
  "assets/artistas/xdh.jpg",
  "assets/artistas/xg.jpg",
  "assets/bloomrank/apple-touch-icon.png",
  "assets/bloomrank/icon-192.png",
  "assets/bloomrank/icon-512.png",
  "assets/bloomrank/icon-maskable-512.png",
  "assets/bloomrank/logo.png",
  "assets/canciones/AESPA.jpg",
  "assets/canciones/ALDP.jpg",
  "assets/canciones/ANDTEAM.jpg",
  "assets/canciones/BTS.jpg",
  "assets/canciones/Break.jpg",
  "assets/canciones/CORTIS.jpg",
  "assets/canciones/CR.jpg",
  "assets/canciones/CRAVITY.png",
  "assets/canciones/Evan.jpg",
  "assets/canciones/Forever.webp",
  "assets/canciones/H2H.png",
  "assets/canciones/IDLE.png",
  "assets/canciones/JAYPARK.png",
  "assets/canciones/KICKFLIP.jpg",
  "assets/canciones/KIIIKIII.jpg",
  "assets/canciones/KK.webp",
  "assets/canciones/Kard.avif",
  "assets/canciones/L3.jpg",
  "assets/canciones/LNGSHOT.jpg",
  "assets/canciones/NMIXX.jpg",
  "assets/canciones/RIIZE.jpg",
  "assets/canciones/STM.jpg",
  "assets/canciones/STRAYKIDS.jpg",
  "assets/canciones/TREASURE.jpg",
  "assets/canciones/TXT.webp",
  "assets/canciones/V8.png",
  "assets/canciones/XDINARYHEROES.png",
  "assets/canciones/XG.jpg",
  "assets/favicon.png",
  "assets/bloomrank/interface.svg",
  "assets/fonts/fredoka.woff2",
  "assets/fonts/nunito.woff2",
];
const OFFLINE_URL = new URL("offline.html", self.registration.scope).href;
const APP_URLS = new Set(PRECACHE.map(path => new URL(path, self.registration.scope).href));

self.addEventListener("install", event => {
  event.waitUntil(
    caches.open(CACHE_NAME).then(cache => cache.addAll(
      [...APP_URLS].map(url => new Request(url, { cache: "reload" }))
    ))
  );
});

self.addEventListener("activate", event => {
  event.waitUntil((async () => {
    const names = await caches.keys();
    await Promise.all(names
      .filter(name => name.startsWith(CACHE_PREFIX) && name !== CACHE_NAME)
      .map(name => caches.delete(name)));
    await self.clients.claim();
  })());
});

self.addEventListener("fetch", event => {
  const { request } = event;
  const url = new URL(request.url);
  if (request.method !== "GET" || !url.href.startsWith(self.registration.scope)) return;

  // Analytics uses query parameters for profile links, but serves the same HTML.
  url.search = "";
  const navigation = request.mode === "navigate";
  const cleanUrl = navigation && APP_URLS.has(url.href + ".html") ? url.href + ".html" : url.href;
  if (APP_URLS.has(cleanUrl) || navigation) {
    event.respondWith(respond(request, cleanUrl));
  }
});

async function respond(request, url) {
  const cache = await caches.open(CACHE_NAME);
  const saved = APP_URLS.has(url) && await cache.match(url);
  if (saved) {
    // Pages redirects .html to clean URLs. A navigation cannot be answered
    // with the followed redirect response stored during precaching.
    if (request.mode === "navigate" && saved.redirected) return cachedPage(saved);
    return saved;
  }

  try {
    return await fetch(request);
  } catch (error) {
    if (request.mode === "navigate") {
      const fallback = await cache.match(OFFLINE_URL);
      return fallback ? cachedPage(fallback) : Response.error();
    }
    throw error;
  }
}

function cachedPage(response) {
  const headers = new Headers(response.headers);
  headers.delete("Content-Encoding");
  headers.delete("Content-Length");
  return new Response(response.body, { headers, status: response.status });
}
