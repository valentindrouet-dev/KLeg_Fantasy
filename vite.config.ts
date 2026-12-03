import { readdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import react from "@vitejs/plugin-react";
import { defineConfig, type Plugin } from "vitest/config";
import pkg from "./package.json";

/** Publie version.json à côté du site : l'appli le consulte pour proposer la mise à jour (src/ui/common/UpdateBanner.tsx). */
function versionFile(): Plugin {
  return {
    name: "version-file",
    generateBundle() {
      this.emitFile({ type: "asset", fileName: "version.json", source: JSON.stringify({ version: pkg.version }) });
    },
  };
}

/**
 * Hors connexion (demande du 2026-12-03) : écrit dist/sw.js à partir de pwa/sw.js, avec la version et la liste de tous
 * les fichiers publiés (code, images des cartes, icônes), que le service worker garde sur l'appareil.
 */
function offlinePlugin(): Plugin {
  let outDir = "dist";
  return {
    name: "offline-service-worker",
    apply: "build",
    configResolved(config) {
      outDir = config.build.outDir;
    },
    closeBundle() {
      const skip = new Set(["sw.js", "version.json", "index.html", ".nojekyll"]);
      const files = (readdirSync(outDir, { recursive: true, withFileTypes: true }) as import("node:fs").Dirent[])
        .filter((e) => e.isFile())
        .map((e) => path.relative(outDir, path.join(e.parentPath, e.name)).split(path.sep).join("/"))
        .filter((f) => !skip.has(f))
        .sort();
      const source = readFileSync("pwa/sw.js", "utf8")
        .replace("const VERSION = __VERSION__;", `const VERSION = ${JSON.stringify(pkg.version)};`)
        .replace("const FILES = __FILES__;", `const FILES = ${JSON.stringify(files)};`);
      writeFileSync(path.join(outDir, "sw.js"), source);
    },
  };
}

// base = nom exact du dépôt GitHub (sensible à la casse), voir spec section 13.1
export default defineConfig({
  base: "/KLeg_Fantasy/",
  plugins: [react(), versionFile(), offlinePlugin()],
  define: { __APP_VERSION__: JSON.stringify(pkg.version) }, // affiché dans l'appli (src/version.ts)
  test: {
    include: ["tests/**/*.test.ts"],
  },
});
