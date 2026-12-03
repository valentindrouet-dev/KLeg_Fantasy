// Service worker de Kingdom Legacy Digital : l'appli entière (code, images des cartes, icônes) est gardée sur
// l'appareil pour jouer hors connexion (demande du 2026-12-03). Généré au build par vite.config.ts (offlinePlugin) :
// la version et la liste des fichiers publiés y sont inscrites (VERSION, FILES).
// Les royaumes ne passent jamais par ici : ils sont dans la base IndexedDB du navigateur.

const VERSION = __VERSION__;
const FILES = __FILES__;
const CACHE = `kleg-${VERSION}`;
const SCOPE = self.registration.scope;
/** Marque posée quand tous les fichiers sont gardés : l'accueil affiche « Hors connexion : prêt ». */
const READY = `${SCOPE}__offline__/${VERSION}`;
/** Page de l'appli : servie depuis l'appareil si le réseau ne répond pas assez vite. */
const INDEX = `${SCOPE}index.html`;
const NAVIGATION_TIMEOUT_MS = 3500;

self.addEventListener("install", (event) => {
  event.waitUntil(
    (async () => {
      const cache = await caches.open(CACHE);
      // Par paquets. Un fichier de assets/ déjà gardé par une version précédente est repris : son nom change avec son
      // contenu. Les autres (page, icônes, manifeste) sont toujours téléchargés à nouveau.
      const urls = [INDEX, ...FILES.map((f) => SCOPE + f)];
      for (let i = 0; i < urls.length; i += 40) {
        await Promise.all(
          urls.slice(i, i + 40).map(async (url) => {
            if (await cache.match(url, { ignoreVary: true })) return;
            const old = url.startsWith(`${SCOPE}assets/`) ? await caches.match(url, { ignoreVary: true }) : undefined;
            if (old) return cache.put(url, old);
            const res = await fetch(url, { cache: "reload" });
            if (!res.ok) throw new Error(`${url} : ${res.status}`);
            await cache.put(url, res);
          }),
        );
      }
      await cache.put(READY, new Response(VERSION));
      await self.skipWaiting();
    })(),
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    (async () => {
      for (const key of await caches.keys()) if (key.startsWith("kleg-") && key !== CACHE) await caches.delete(key);
      await self.clients.claim();
      for (const client of await self.clients.matchAll()) client.postMessage({ type: "offline-ready", version: VERSION });
    })(),
  );
});

/** Réseau d'abord pour la page (les mises à jour arrivent), l'appareil s'il ne répond pas. */
async function navigation(request) {
  const cached = () => caches.match(INDEX, { ignoreVary: true });
  try {
    const res = await Promise.race([
      fetch(request),
      new Promise((_, reject) => setTimeout(() => reject(new Error("délai dépassé")), NAVIGATION_TIMEOUT_MS)),
    ]);
    if (res.ok) {
      const copy = res.clone();
      void caches.open(CACHE).then((c) => c.put(INDEX, copy));
      return res;
    }
    return (await cached()) ?? res;
  } catch {
    return (await cached()) ?? Response.error();
  }
}

/** Fichiers (noms uniques par version) : l'appareil d'abord, le réseau sinon, gardé au passage. */
async function file(request) {
  // ignoreVary : la page demande ses scripts avec un en-tête Origin que la copie gardée n'a pas (Vary: Origin).
  const hit = await caches.match(request, { ignoreVary: true });
  if (hit) return hit;
  const res = await fetch(request);
  if (res.ok && res.type === "basic") {
    const copy = res.clone();
    void caches.open(CACHE).then((c) => c.put(request, copy));
  }
  return res;
}

self.addEventListener("fetch", (event) => {
  const { request } = event;
  if (request.method !== "GET") return;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin || !request.url.startsWith(SCOPE)) return;
  // version.json : toujours le réseau (bandeau « mise à jour disponible ») ; hors connexion, il échoue sans bruit.
  if (url.pathname.endsWith("/version.json")) return;
  if (request.mode === "navigate") event.respondWith(navigation(request));
  else event.respondWith(file(request));
});
