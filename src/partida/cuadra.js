// Lo que enseñan las pantallas de la campaña y la partida rápida (ADR 0041), ya
// resuelto: quién sigue, qué pide, qué da y con qué se pinta cada quien. No cambia
// nada; las reglas son de `campana.js` y `rapida.js`.
import { azar, deTexto } from "../base/rng.js";
import { CAMPANAS, CUADRA, conEstampa } from "../piezas/campanas.js";
import { pintaDe } from "../piezas/familias.js";
import { activo, terminada, trompo } from "../piezas/juego.js";
import { contraria, contrarias, pinta } from "../piezas/pinta.js";
import { paraRivales } from "../piezas/pintado.js";
import { pintaDeTrompo } from "../piezas/sello.js";
import { VECINOS } from "../piezas/trofeos.js";
import { falta, mesaDe, pasoDe, pide } from "./campana.js";
import { MANAS } from "./manas.js";
import { PAREJAS } from "./parejas.js";
/** @import { Paso } from "../piezas/campanas.js" */
/** @import { Armado } from "../piezas/catalogo.js" */
/** @import { Ejemplar } from "../piezas/coleccion.js" */
/** @import { Escenario } from "../piezas/escenarios.js" */
/** @import { Estampa, Juego } from "../piezas/juego.js" */
/** @import { Pinta, Tinta } from "../piezas/pinta.js" */
/** @import { Cambio, Cual } from "./campana.js" */

/**
 * @typedef {{ que: "pieza", pieza: Ejemplar }
 *   | { que: "pintura", cual: string }
 *   | { que: "trompo", nombre: string, pinta: Pinta, armado: Armado }
 *   | { que: "estampa", vecino: string, es: Estampa }} Da  lo que se gana, como para
 *   enseñarlo
 * @typedef {"ya" | "dorada" | "va" | "falta"} Como  cómo va un paso
 * @typedef {object} Cuadro  un paso del camino
 * @property {number} n       desde 1
 * @property {string[]} contra
 * @property {Escenario} donde
 * @property {Como} como
 * @property {Da} da
 * @property {boolean} revancha  ya se puede ir por su dorada
 *
 * @typedef {object} Camino
 * @property {Cuadro[]} cuadros
 * @property {boolean} terminada
 * @property {number} doradas  cuántas llevas
 * @property {number} de       de cuántas
 * @property {boolean} completa
 * @property {Da} premio  lo que dan todas las doradas
 *
 * @typedef {object} Frente  con quién te vas a parar
 * @property {number} n
 * @property {string[]} contra
 * @property {Escenario} donde
 * @property {boolean} revancha
 * @property {Ejemplar | null} pide   la tuya que quiere
 * @property {Ejemplar | null} tiene  la tuya que ya se quedó
 * @property {boolean} repite     ya le ganaste: va por puro gusto
 * @property {Da | null} da       nada, si va por gusto
 * @property {boolean} dorada    si le ganas así, su estampa es dorada
 * @property {string | null} falta  por qué no se puede todavía
 *
 * @typedef {object} Pendiente  la que dejaste a medias
 * @property {string[]} contra
 * @property {Escenario} donde
 * @property {number[]} van
 */

const SEMILLAS = 1e9;
/** Un vecino, con su nombre en el trompo. @type {(vecino: string, semilla: number) => Pinta} */
export const pintaDeVecino = (vecino, semilla) => ({
  ...pinta(semilla),
  nombre: VECINOS[vecino],
});
/** Las semillas de las pintas de esos vecinos, que no se confundan con tu trompo ni
 * entre ellos. Con lo mismo, salen siempre las mismas: lo que se enseña en el camino
 * es lo que te vas a encontrar. @type {(mia: Pinta, contra: string[]) => number[]} */
export function semillasDe(mia, contra) {
  const suya = paraRivales(mia);
  const r = azar(deTexto(`${contra.join()} ${suya.colores.base}`));
  const otra = () => Math.floor(r() * SEMILLAS);
  /** La primera de ese color. @type {(base: Tinta) => number} */
  const con = (base) => {
    let semilla = otra();
    while (pinta(semilla).colores.base !== base) semilla = otra();
    return semilla;
  };
  if (contra.length === 1) return [contraria(suya, otra).semilla];
  return contrarias(suya, otra).map((p) => con(p.colores.base));
}
/** @type {(j: Juego, contra: string[]) => number[]} */
export const susSemillas = (j, contra) =>
  semillasDe(pintaDeTrompo(activo(j)), contra);

/** @type {(de: { nombre: string, familia: string, modelo: string, armado: Armado }) => Da} */
const trompoDe = ({ nombre, familia, modelo, armado }) => ({
  que: "trompo",
  nombre,
  pinta: pintaDe(familia, modelo, nombre),
  armado,
});
/** @type {(j: Juego, paso: Paso) => Da} */
function daEse(j, { premio, contra }) {
  if (premio.que === "pintura") return premio;
  if (premio.que === "trompo") return trompoDe(premio);
  const [vecino] = contra;
  const [semilla] = susSemillas(j, contra);
  const { lugar, modelo } = premio;
  const origen = { vecino, semilla };
  const suya = { lugar, modelo, estado: 0, origen, inicial: false };
  return { que: "pieza", pieza: { id: `g${semilla}`, ...suya } };
}

/** @type {(j: Juego) => Camino} */
export function camino(j) {
  const campana = CAMPANAS[CUADRA];
  const va = j.campanas[CUADRA];
  const ya = terminada(j, CUADRA);
  const todas = conEstampa(campana);
  /** @type {(paso: Paso, i: number) => Como} */
  const como = ({ contra }, i) => {
    if (i === va.paso) return "va";
    if (i > va.paso) return "falta";
    const suya = contra.length === 1 && va.estampas[contra[0]];
    return suya === "dorada" ? "dorada" : "ya";
  };
  const cuadros = campana.pasos.map((paso, i) => {
    const es = como(paso, i);
    return {
      n: i + 1,
      contra: paso.contra,
      donde: paso.donde,
      como: es,
      da: daEse(j, paso),
      revancha: ya && es === "ya" && paso.contra.length === 1,
    };
  });
  return {
    cuadros,
    terminada: ya,
    doradas: todas.filter((v) => va.estampas[v] === "dorada").length,
    de: todas.length,
    completa: va.completa,
    premio: trompoDe(campana.doradas),
  };
}
/** @type {(j: Juego, cual?: Cual) => Frente | null} */
export function frente(j, cual = {}) {
  const paso = pasoDe(j, cual);
  if (!paso) return null;
  const { contra, donde, n } = paso;
  const [vecino] = contra;
  const suya = pide(j, cual);
  const { prendas } = j.campanas[CUADRA];
  const tiene = prendas.find((p) => p.tiene === vecino)?.pieza ?? null;
  const sola = contra.length === 1;
  const revancha = cual.revancha !== undefined;
  if (cual.repite)
    return {
      ...{ n, contra, donde, revancha, repite: true, da: null },
      ...{ pide: null, tiene: null, dorada: false, falta: null },
    };
  return {
    n,
    contra,
    donde,
    revancha,
    repite: false,
    pide: suya,
    tiene: sola ? tiene : null,
    da: revancha ? { que: "estampa", vecino, es: "dorada" } : daEse(j, paso),
    dorada: sola && !!(suya || tiene),
    falta: falta(j, cual),
  };
}
/** Las siete estampas, en el orden del camino; `es` vacío, todavía no la da.
 * @type {(j: Juego) => { vecino: string, nombre: string, es: Estampa | null }[]} */
export const estampas = (j) =>
  conEstampa(CAMPANAS[CUADRA]).map((vecino) => ({
    vecino,
    nombre: VECINOS[vecino],
    es: j.campanas[CUADRA].estampas[vecino] ?? null,
  }));
/** Los trompos que da la campaña y todavía no llegan: de quién son y cómo se ganan.
 * @type {(j: Juego) => { quien: string, dice: string }[]} */
export function apartados({ trompos }) {
  const { pasos, doradas } = CAMPANAS[CUADRA];
  const final = pasos[pasos.length - 1].premio;
  /** @type {(p: Paso["premio"]) => boolean} */
  const falta = (p) =>
    p.que === "trompo" &&
    !trompos.some((t) => t.familia === p.familia && t.modelo === p.modelo);
  const deSeno = {
    quien: "el de La Seño",
    dice: "La Seño te da su trompo al final de La cuadra",
  };
  const deDoradas = {
    quien: "el de las 7 doradas",
    dice: "Junta las siete estampas doradas y te dan otro trompo",
  };
  return [
    ...(falta(final) ? [deSeno] : []),
    ...(falta(doradas) ? [deDoradas] : []),
  ];
}
/** La partida que quedó a medias. @type {(j: Juego) => Pendiente | null} */
export function pendiente(j) {
  const mesa = mesaDe(j);
  if (!mesa) return null;
  const { paso, marcador } = mesa;
  return { contra: paso.contra, donde: paso.donde, van: marcador };
}

/** Lo que llegó o se fue, en el orden en que se enseña. Los trompos van aparte: cada
 * uno en su pantalla. @type {(c: Cambio) => { da: Da, como: "gana" | "regresa" | "pierde" }[]} */
export function cosasDe({ gana, regresan, pintura, estampa, pierde }) {
  /** @type {(como: "gana" | "regresa" | "pierde") => (pieza: Ejemplar) => { da: Da, como: "gana" | "regresa" | "pierde" }} */
  const de = (como) => (pieza) => ({ da: { que: "pieza", pieza }, como });
  return [
    ...gana.map(de("gana")),
    ...(pintura ? [{ da: pinturaDe(pintura), como: GANA }] : []),
    ...(estampa?.estrena ? [{ da: estampaDe(estampa), como: GANA }] : []),
    ...regresan.map(de("regresa")),
    ...(pierde ? [de("pierde")(pierde)] : []),
  ];
}
const GANA = /** @type {const} */ ("gana");
/** @type {(cual: string) => Da} */
const pinturaDe = (cual) => ({ que: "pintura", cual });
/** @type {(e: { vecino: string, es: Estampa }) => Da} */
const estampaDe = ({ vecino, es }) => ({ que: "estampa", vecino, es });
/** El trompo que llegó, para estrenarlo. @type {(j: Juego, id: string) => { nombre: string, deDoradas: boolean }} */
export function estreno(j, id) {
  const t = trompo(j, id);
  const { doradas } = CAMPANAS[CUADRA];
  return {
    nombre: t ? pintaDeTrompo(t).nombre : "",
    deDoradas: t?.familia === doradas.familia && t.modelo === doradas.modelo,
  };
}

/** Quién juega en cada lugar, de a uno. @type {Record<Escenario, string[]>} */
export const VIVEN = {
  patio: ["chicharo", "aguja"],
  carpinteria: ["clavo"],
  cancha: ["chispa", "cuete", "seno"],
  azotea: ["paloma"],
};
/** Quiénes te tocan en la rápida: se turnan. `turno`: cuántas van en ese lugar.
 * @type {(donde: Escenario, enemigos: number, turno: number) => string[]} */
export function teTocan(donde, enemigos, turno) {
  const solos = VIVEN[donde];
  const parejas = PAREJAS[donde];
  if (enemigos > 1 && parejas.length) return parejas[turno % parejas.length];
  return [solos[turno % solos.length]];
}
/** @type {(vecino: string) => Armado} */
export const armadoDeVecino = (vecino) => MANAS[vecino].armado;
