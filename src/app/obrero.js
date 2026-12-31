// Lo que TypeScript no sabe del lugar donde corre un service worker.

/**
 * @typedef {{ waitUntil: (p: Promise<unknown>) => void }} Espera
 * @typedef {Espera & { request: Request, respondWith: (r: Promise<Response>) => void }} Pedido
 * @typedef {object} Obrero
 * @property {Location} location
 * @property {ServiceWorkerRegistration} registration
 * @property {() => Promise<void>} skipWaiting
 * @property {{ matchAll: (o: object) => Promise<{ postMessage: (m: unknown) => void }[]> }} clients
 * @property {{ version: string, archivos: string[] }} lanzamiento  lo pone
 *   tools/build.js
 * @property {((que: "install" | "activate", haz: (e: Espera) => void) => void) & ((que: "fetch", haz: (e: Pedido) => void) => void)} addEventListener
 */
export const obrero = /** @type {Obrero} */ (/** @type {unknown} */ (self));
const PREFIJO = "trompo-";
/** @type {(version: string) => string} */
export const caja = (version) => PREFIJO + version;
/** Borra lo guardado por otras versiones, menos `queda`.
 * @type {(queda?: string) => Promise<unknown>} */
export const borra = async (queda) =>
  Promise.all(
    (await caches.keys())
      .filter((k) => k.startsWith(PREFIJO) && k !== queda)
      .map((k) => caches.delete(k)),
  );
