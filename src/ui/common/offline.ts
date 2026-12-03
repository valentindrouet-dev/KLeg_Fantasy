import { useEffect, useState } from "react";

// Hors connexion (demande du 2026-12-03) : le service worker (pwa/sw.js, écrit au build) garde toute l'appli sur
// l'appareil. Ici : son enregistrement au démarrage, et l'état affiché en bas de l'accueil.

declare const __APP_VERSION__: string;
const VERSION = typeof __APP_VERSION__ === "string" ? __APP_VERSION__ : "0.0.0";
const BASE = import.meta.env.BASE_URL;

/** Enregistre le service worker (site publié seulement : en développement, rien n'est gardé). */
export function registerOffline(): void {
  if (import.meta.env.DEV || !("serviceWorker" in navigator)) return;
  window.addEventListener("load", () => {
    navigator.serviceWorker.register(`${BASE}sw.js`, { scope: BASE }).catch(() => {
      // Navigation privée, ou service worker refusé : l'appli marche comme avant, en ligne.
    });
  });
}

export type OfflineState = "ready" | "downloading" | "unavailable";

/**
 * Tous les fichiers d'une version sont-ils gardés sur l'appareil ? (Celle de la page, ou une plus récente déjà
 * téléchargée en arrière-plan : c'est elle qui s'ouvrira au prochain lancement, réseau ou pas.)
 */
async function isReady(): Promise<boolean> {
  try {
    if (!("caches" in window)) return false;
    const scope = new URL(BASE, window.location.href).href;
    if ((await caches.match(`${scope}__offline__/${VERSION}`)) !== undefined) return true;
    for (const name of await caches.keys()) {
      if (!name.startsWith("kleg-")) continue;
      const keys = await (await caches.open(name)).keys();
      if (keys.some((r) => r.url.startsWith(`${scope}__offline__/`))) return true;
    }
    return false;
  } catch {
    return false;
  }
}

export function useOfflineState(): OfflineState {
  const [state, setState] = useState<OfflineState>(() => (import.meta.env.DEV || !("serviceWorker" in navigator) ? "unavailable" : "downloading"));
  useEffect(() => {
    if (state === "unavailable") return;
    let stop = false;
    const check = () => void isReady().then((ok) => !stop && ok && setState("ready"));
    check();
    const timer = window.setInterval(check, 3000);
    const onMessage = (e: MessageEvent) => {
      if ((e.data as { type?: string } | null)?.type === "offline-ready") check();
    };
    navigator.serviceWorker.addEventListener("message", onMessage);
    return () => {
      stop = true;
      window.clearInterval(timer);
      navigator.serviceWorker.removeEventListener("message", onMessage);
    };
  }, [state]);
  return state;
}
