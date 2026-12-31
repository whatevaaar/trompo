// Qué se hace con cada cosa que pide la página cuando la app ya está guardada
// (ADR 0028): la página, primero de la red; sus archivos, de lo guardado.

/** Con qué dirección se guarda la página. */
export const PAGINA = "/";
const PAGINAS = [PAGINA, "/index.html"];

/** `archivos`: los guardados, que llevan su contenido en el nombre y nunca
 * cambian. Lo demás (el manifiesto, los íconos) se deja pasar.
 * @type {(pedido: Pick<Request, "method" | "mode" | "url">, origen: string, archivos: string[]) => "primero" | "guardado" | "pasa"} */
export function trato({ method, mode, url }, origen, archivos) {
  const { origin, pathname } = new URL(url);
  if (method !== "GET" || origin !== origen) return "pasa";
  if (mode === "navigate")
    return PAGINAS.includes(pathname) ? "primero" : "pasa";
  return archivos.includes(pathname) ? "guardado" : "pasa";
}
/** La respuesta de la red sirve. Un error, o la página de «conéctate» de un
 * wifi, no: mejor la guardada. @type {(r: Pick<Response, "ok" | "redirected">) => boolean} */
export const sirve = ({ ok, redirected }) => ok && !redirected;
