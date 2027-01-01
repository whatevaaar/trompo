// Las ganadas de Tu trompo, para el dedo, el teclado y el lector de pantalla
// (ADR 0032): cada una es una opción más de su lugar. La rota no se pone: es un
// botón. Aquí también se paga en el taller.
import { LUGARES } from "../piezas/catalogo.js";
import { ROTA } from "../piezas/estados.js";
import { vecinoDe } from "../piezas/trofeos.js";
import { repetidas } from "./armario.js";
import { comoSeLee } from "./opciones.js";
/** @import { Ejemplar } from "../piezas/coleccion.js" */
/** @import { Cajon } from "../piezas/trofeos.js" */

/** @type {(id: string) => HTMLElement} */
const $ = (id) => /** @type {HTMLElement} */ (document.getElementById(id));

/** @typedef {(e: Ejemplar) => string} Estado  «punta rajada» */
/** «alto, era de Paloma, cuerpo rajado». @type {(e: Ejemplar, estado: Estado) => string} */
export function seOye(e, estado) {
  const de = vecinoDe(e);
  const partes = [comoSeLee(e.lugar, e.modelo)];
  partes.push(de ? `era de ${de}` : "ganada");
  if (e.estado) partes.push(estado(e));
  return partes.join(", ");
}

/** @typedef {HTMLInputElement | HTMLButtonElement} Blanco */
/** El botón u opción de una ganada.
 * @type {(grupo: string, e: Ejemplar, tipo: string) => Blanco} */
function blanco(grupo, e, tipo) {
  const o = document.createElement(tipo === "button" ? "button" : "input");
  Object.assign(o, {
    type: tipo,
    name: grupo,
    value: e.id,
    id: `${grupo}-${e.id}`,
    className: "blanco",
  });
  o.dataset.de = `${grupo}:${e.id}`;
  o.dataset.corre = "ganada";
  return o;
}
/** Deja en `caja` una por ejemplar, en su orden y después de las iniciales. Las
 * que ya estaban no se mueven: el foco se queda donde iba.
 * @type {(caja: HTMLElement, grupo: string, suyas: Ejemplar[], tipo: (e: Ejemplar) => string) => [Blanco, Ejemplar][]} */
function empareja(caja, grupo, suyas, tipo) {
  const tipos = new Map(suyas.map((e) => [e.id, tipo(e)]));
  /** @type {Map<string, Blanco>} */
  const hay = new Map();
  /** @type {NodeListOf<Blanco>} */
  const antes = caja.querySelectorAll("[data-corre=ganada]");
  for (const o of antes)
    if (tipos.get(o.value) === o.type) hay.set(o.value, o);
    else o.remove();
  let previa = [...caja.children].findLast(
    (o) => !(/** @type {HTMLElement} */ (o).dataset.corre === "ganada"),
  );
  return suyas.map((e) => {
    const o = hay.get(e.id) ?? blanco(grupo, e, tipo(e));
    const sigue = previa ? previa.nextElementSibling : caja.firstElementChild;
    if (sigue !== o) caja.insertBefore(o, sigue);
    previa = o;
    return [o, e];
  });
}

/** Lo pone todo como está el cajón. @type {(c: Cajon, estado: Estado) => void} */
export function acomoda(c, estado) {
  const { banca: b, puestas } = c;
  for (const lugar of LUGARES) {
    const caja = $(`grupo-${lugar}`);
    const suyas = c.ganadas.filter((e) => e.lugar === lugar);
    const tipo = (/** @type {Ejemplar} */ e) =>
      e.estado === ROTA ? "button" : "radio";
    for (const [o, e] of empareja(caja, lugar, suyas, tipo)) {
      o.ariaLabel = seOye(e, estado);
      if (o.type === "button") o.ariaPressed = String(b?.pieza.id === e.id);
    }
    for (const o of caja.querySelectorAll("input"))
      o.checked = o.value === puestas[lugar];
  }
  if ($("taller-dice").textContent !== c.dice)
    $("taller-dice").textContent = c.dice;
  if (!b) return;
  const { pieza, piden, van } = b;
  const que = estado(pieza);
  $("reparar").ariaLabel =
    `Reparar: ${que}. Cuesta ${repetidas(pieza.lugar, piden)}`;
  $("reparar").ariaDisabled = String(!b.alcanza);
  $("paga-titulo").textContent =
    `Reparar: ${que}. Escoge ${repetidas(pieza.lugar, piden)}`;
  const sirven = c.paga ? b.sirven : [];
  for (const [o, e] of empareja($("pagos"), "paga", sirven, () => "checkbox")) {
    o.ariaLabel = seOye(e, estado);
    if (o instanceof HTMLInputElement) o.checked = van.includes(e.id);
  }
  $("pagar").ariaLabel = `Pagar: llevas ${van.length} de ${piden}`;
  $("pagar").ariaDisabled = String(van.length !== piden);
}
