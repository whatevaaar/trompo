// El service worker: guarda la app para jugar sin internet, sin que nadie se
// quede con una versión vieja (ADR 0028).
import { borra, caja, obrero } from "./obrero.js";
import { PAGINA, sirve, trato } from "./trato.js";

const { version, archivos } = obrero.lanzamiento;
const CAJA = caja(version);
// Lo que se espera a una red que ni contesta ni se cae (ms). Si gana lo
// guardado, la versión nueva entra al volver al menú.
const PACIENCIA = 5000;

async function guarda() {
  const c = await caches.open(CAJA);
  // La página, recién traída; lo demás, si el navegador ya lo bajó, no se
  // vuelve a bajar.
  await c.addAll([new Request(PAGINA, { cache: "no-cache" }), ...archivos]);
  await obrero.skipWaiting();
}
async function entra() {
  await borra(CAJA);
  // Cada página abierta compara y, si es de otra versión, se recarga cuando no
  // estorbe (src/interfaz/version.js).
  const o = { type: "window", includeUncontrolled: true };
  for (const c of await obrero.clients.matchAll(o)) c.postMessage({ version });
}
/** @type {(url: string) => Promise<Response>} */
async function pagina(url) {
  const deRed = fetch(url, { cache: "no-cache" });
  const guardada = await caches.match(PAGINA, { cacheName: CAJA });
  if (!guardada) return deRed;
  /** @type {Promise<Response>} */
  const tarde = new Promise((ok) => setTimeout(ok, PACIENCIA, guardada));
  try {
    const r = await Promise.race([deRed, tarde]);
    return sirve(r) ? r : guardada;
  } catch {
    return guardada;
  }
}
/** @type {(pedido: Request) => Promise<Response>} */
const archivo = async (pedido) =>
  (await caches.match(pedido, { cacheName: CAJA, ignoreVary: true })) ??
  fetch(pedido);

obrero.addEventListener("install", (e) => e.waitUntil(guarda()));
obrero.addEventListener("activate", (e) => e.waitUntil(entra()));
obrero.addEventListener("fetch", (e) => {
  const que = trato(e.request, obrero.location.origin, archivos);
  if (que === "primero") e.respondWith(pagina(e.request.url));
  else if (que === "guardado") e.respondWith(archivo(e.request));
});
