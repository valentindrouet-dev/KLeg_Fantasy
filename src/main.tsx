import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { App } from "./ui/App";
import { requestPersistentStorage } from "./persistence/db";
import { applyTheme, usePrefs } from "./ui/common/prefs";
import { registerOffline } from "./ui/common/offline";
import "./ui/theme.css";

const root = document.getElementById("root");
if (!root) throw new Error("Élément #root introuvable");

void requestPersistentStorage(); // spec 7.6 bis : éviter que Safari efface les sauvegardes
applyTheme(usePrefs.getState().theme);
registerOffline(); // jouer hors connexion : toute l'appli gardée sur l'appareil

createRoot(root).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
