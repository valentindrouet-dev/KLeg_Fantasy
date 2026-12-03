# Déploiement

Le site est publié sur GitHub Pages depuis la branche `gh-pages` (spec section 13.1).
À chaque push, GitHub Actions (`.github/workflows/deploy.yml`) installe, lance les tests,
construit `dist/` et le pousse sur `gh-pages`. Aucune commande à lancer depuis le Mac.

Adresse : https://valentindrouet-dev.github.io/KLeg_Fantasy/

## Réglage (une seule fois)

Settings > Pages > Build and deployment :
- Source : **Deploy from a branch**
- Branch : **gh-pages**, dossier **/ (root)**, puis **Save**.

Si la branche choisie est celle du code source, GitHub publie les fichiers bruts et la page reste blanche.

## Écart par rapport à la spec

La spec prévoyait `npm run deploy` depuis le Mac. Le Mac ne pouvant pas pousser sur GitHub, c'est
GitHub Actions qui construit et pousse `gh-pages`. `base: "/KLeg_Fantasy/"` dans `vite.config.ts` reste valable.

## Mises à jour et cache

GitHub Pages garde `index.html` 10 minutes en cache dans le navigateur. Le workflow conserve donc les anciens fichiers
sur `gh-pages` (`keep_files: true`) pour qu'une page en cache trouve encore ses scripts. Si l'appli ne démarre pas au bout
de 6 secondes, `index.html` affiche un bouton « Recharger ». En cas de doute : Cmd+Maj+R.

## Hors connexion (v0.70)

Le build écrit `dist/sw.js` à partir de `pwa/sw.js` (plugin `offlinePlugin` de `vite.config.ts`), avec la version et la
liste de tous les fichiers publiés. Le service worker, enregistré par `src/ui/common/offline.ts`, les garde tous dans le
cache `kleg-<version>` à la première visite avec du réseau ; la page est demandée au réseau d'abord (3,5 s au plus), puis
servie depuis l'appareil. `version.json` passe toujours par le réseau (bandeau de mise à jour). À chaque nouvelle
version, le nouveau cache est rempli en arrière-plan (les fichiers de `assets/` déjà gardés sont repris), puis l'ancien
est effacé. Les royaumes (IndexedDB) ne passent pas par le service worker.
