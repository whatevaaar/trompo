// El que retira a un service worker descompuesto (ADR 0028): toma su lugar,
// borra lo guardado y se quita. No recarga: podría haber una partida.
import { borra, obrero } from "./obrero.js";

obrero.addEventListener("install", (e) => e.waitUntil(obrero.skipWaiting()));
obrero.addEventListener("activate", (e) =>
  e.waitUntil(borra().then(() => obrero.registration.unregister())),
);
