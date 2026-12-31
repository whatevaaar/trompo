// Que nadie se quede con una versión vieja (ADR 0028): registra el service
// worker, busca versiones nuevas y recarga cuando no estorba.

/** @type {(id: string) => HTMLElement} */
const $ = (id) => /** @type {HTMLElement} */ (document.getElementById(id));
// Cada cuánto se fija si ya puede recargar (ms).
const RATO = 1000;

/** Recargar no tira nada: en Inicio, sin preguntas abiertas ni entrando a jugar. */
const libre = () =>
  document.body.dataset.fase === "arma" &&
  !$("inicio").hidden &&
  $("telon").hidden &&
  !document.querySelector("dialog[open]");
const jugando = () =>
  !["arma", "fin"].includes(document.body.dataset.fase ?? "");

/** → busca si hay otra versión. Se llama antes que nada: así una versión que no
 * arranque también se puede cambiar. @type {() => () => void} */
export function version() {
  const obrero = navigator.serviceWorker;
  // Sin https no hay.
  if (!obrero) return () => {};
  const { version: mia } = document.documentElement.dataset;
  let espera = 0;
  obrero.addEventListener("message", ({ data }) => {
    if (data?.version === mia || espera) return;
    espera = setInterval(() => {
      if (!libre()) return;
      clearInterval(espera);
      location.reload();
    }, RATO);
  });
  /** @type {ServiceWorkerRegistration | undefined} */
  let registro;
  obrero
    .register("/sw.js", { updateViaCache: "none" })
    .then((r) => (registro = r))
    .catch(() => {});
  // A media partida no se baja nada.
  const busca = () => {
    if (!jugando()) registro?.update().catch(() => {});
  };
  // Una app instalada puede pasar días sin cerrarse.
  document.addEventListener("visibilitychange", () => {
    if (!document.hidden) busca();
  });
  return busca;
}
