// Lo que enseñan las pantallas de la campaña y la partida rápida (ADR 0041), ya
// resuelto: quién sigue, qué pide, qué da y con qué se pinta cada quien. No cambia
// nada; las reglas son de `campana.js` y `rapida.js`.
import { azar, deTexto } from "../base/rng.js";
import { CAMPANAS, CUADRA, conEstampa, dueloDe } from "../piezas/campanas.js";
import { pintaDe } from "../piezas/familias.js";
import { activo, terminada, trompo } from "../piezas/juego.js";
import { contraria, contrarias, pinta } from "../piezas/pinta.js";
import { paraRivales } from "../piezas/pintado.js";
import { pintaDeTrompo } from "../piezas/sello.js";
import { VECINOS } from "../piezas/trofeos.js";
import { UNICOS, unicoDe } from "../piezas/unicos.js";
import { mesaDe, pasoDe, porGusto, tratoDe } from "./campana.js";
import { MANAS } from "./manas.js";
import { PAREJAS } from "./parejas.js";
/** @import { Paso } from "../piezas/campanas.js" */
/** @import { Armado } from "../piezas/catalogo.js" */
/** @import { Ejemplar } from "../piezas/coleccion.js" */
/** @import { Escenario } from "../piezas/escenarios.js" */
/** @import { Juego } from "../piezas/juego.js" */
/** @import { Unico } from "../piezas/unicos.js" */
/** @import { Pinta, Tinta } from "../piezas/pinta.js" */
/** @import { Cambio, Cual } from "./campana.js" */

/**
 * @typedef {{ que: "pieza", pieza: Ejemplar }
 *   | { que: "pintura", cual: string }
 *   | { que: "trompo", nombre: string, pinta: Pinta, armado: Armado }} Da  lo que se
 *   gana, como para enseñarlo
 * @typedef {"ya" | "va" | "falta"} Como  cómo va un paso
 * @typedef {Extract<Da, { que: "trompo" }>} DaTrompo
 * @typedef {object} Cuadro  un paso del camino
 * @property {number} n       desde 1
 * @property {string[]} contra
 * @property {Escenario} donde
 * @property {Como} como
 * @property {Da} da
 * @property {DaTrompo | null} trae  su trompo, si todavía no cambia de manos
 *
 * @typedef {object} Camino
 * @property {Cuadro[]} cuadros
 * @property {boolean} terminada
 *
 * @typedef {object} Frente  con quién te vas a parar
 * @property {number} n
 * @property {string[]} contra
 * @property {Escenario} donde
 * @property {boolean} gusto      ya le ganaste y no hay nada de por medio
 * @property {DaTrompo | null} trae  su trompo, si todavía es suyo
 * @property {string | null} mia  el tuyo, si se queda con él quien gane
 * @property {Da | null} da       el premio del paso; nada, si ya lo tienes
 *
 * @typedef {object} Pendiente  la que dejaste a medias
 * @property {string[]} contra
 * @property {Escenario} donde
 * @property {number[]} van
 */

const SEMILLAS = 1e9;
/** El de diario lleva el nombre del vecino; el suyo, el del trompo.
 * @type {(vecino: string, semilla: number, suyo?: Unico | null) => Pinta} */
export const pintaDeVecino = (vecino, semilla, suyo) =>
  suyo
    ? pintaDe(suyo.familia, suyo.modelo, suyo.nombre)
    : { ...pinta(semilla), nombre: VECINOS[vecino] };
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

/** @type {(de: { nombre: string, familia: string, modelo: string, armado: Armado }) => DaTrompo} */
const trompoDe = ({ nombre, familia, modelo, armado }) => ({
  que: "trompo",
  nombre,
  pinta: pintaDe(familia, modelo, nombre),
  armado,
});
/** El trompo que ese vecino todavía trae, si es contra uno solo.
 * @type {(j: Juego, contra: string[]) => Unico | null} */
export function loTrae(j, contra) {
  const ya = j.campanas[CUADRA].suyos.includes(contra[0]);
  return ya || contra.length > 1 ? null : unicoDe(contra[0]);
}
/** @type {(j: Juego, contra: string[]) => DaTrompo | null} */
function suTrompo(j, contra) {
  const suyo = loTrae(j, contra);
  return suyo && trompoDe(suyo);
}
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
  const { paso: va } = j.campanas[CUADRA];
  /** @type {(i: number) => Como} */
  const como = (i) => {
    if (i === va) return "va";
    return i > va ? "falta" : "ya";
  };
  const cuadros = campana.pasos.map((paso, i) => ({
    n: i + 1,
    contra: paso.contra,
    donde: paso.donde,
    como: como(i),
    da: daEse(j, paso),
    trae: suTrompo(j, paso.contra),
  }));
  return { cuadros, terminada: terminada(j, CUADRA) };
}
/** @type {(j: Juego, cual?: Cual) => Frente | null} */
export function frente(j, cual = {}) {
  const paso = pasoDe(j, cual);
  if (!paso) return null;
  const { contra, donde, n } = paso;
  const gusto = porGusto(j, cual);
  return {
    n,
    contra,
    donde,
    gusto,
    trae: suTrompo(j, contra),
    mia: gusto ? null : tratoDe(j, cual).mia,
    da: cual.repite ? null : daEse(j, paso),
  };
}
/** Las siete estampas, en el orden del camino: las de quien ya venciste.
 * @type {(j: Juego) => { vecino: string, nombre: string, es: "normal" | null }[]} */
export const estampas = (j) =>
  conEstampa(CAMPANAS[CUADRA]).map((vecino) => ({
    vecino,
    nombre: VECINOS[vecino],
    es:
      dueloDe(CAMPANAS[CUADRA], vecino) < j.campanas[CUADRA].paso
        ? "normal"
        : null,
  }));
/** Los trompos de la cuadra que nunca has ganado, y de quién son.
 * @type {(j: Juego) => { quien: string, dice: string }[]} */
export function apartados(j) {
  const { pasos } = CAMPANAS[CUADRA];
  /** @type {(vecino: string) => { quien: string, dice: string }} */
  const de = (vecino) => ({
    quien: `el de ${VECINOS[vecino]}`,
    dice: `${VECINOS[vecino]} todavía lo trae`,
  });
  return pasos.flatMap(({ contra, premio }, i) => {
    const porPremio = premio.que === "trompo" && i >= j.campanas[CUADRA].paso;
    return loTrae(j, contra) || porPremio ? [de(contra[0])] : [];
  });
}
/** La partida que quedó a medias. @type {(j: Juego) => Pendiente | null} */
export function pendiente(j) {
  const mesa = mesaDe(j);
  if (!mesa) return null;
  const { paso, marcador } = mesa;
  return { contra: paso.contra, donde: paso.donde, van: marcador };
}

/** Lo que llegó o se fue, en el orden en que se enseña. Los trompos que llegan van
 * aparte: cada uno en su pantalla.
 * @type {(c: Cambio) => { da: Da, como: "gana" | "pierde" }[]} */
export function cosasDe({ gana, pintura, pierde }) {
  /** @type {{ da: Da, como: "gana" | "pierde" }[]} */
  const van = gana.map((pieza) => ({
    da: { que: "pieza", pieza },
    como: "gana",
  }));
  if (pintura)
    van.push({ da: { que: "pintura", cual: pintura }, como: "gana" });
  if (pierde) {
    const pinta = pintaDeTrompo(pierde.trompo);
    const { armado } = pierde;
    const da = { que: TROMPO, nombre: pinta.nombre, pinta, armado };
    van.push({ da, como: "pierde" });
  }
  return van;
}
const TROMPO = /** @type {const} */ ("trompo");
/** El trompo que llegó, para estrenarlo. `deQuien`: el vecino que lo traía; vacío, si es
 * el premio de la campaña.
 * @type {(j: Juego, id: string) => { nombre: string, deQuien: string }} */
export function estreno(j, id) {
  const t = trompo(j, id);
  const [vecino = ""] = Object.entries(UNICOS).flatMap(([v, u]) =>
    u.familia === t?.familia && u.modelo === t.modelo ? [v] : [],
  );
  return { nombre: t ? pintaDeTrompo(t).nombre : "", deQuien: vecino };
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
/** Con qué se para: el suyo, si se dice, o el de diario.
 * @type {(vecino: string, suyo?: Unico | null) => Armado} */
export const armadoDeVecino = (vecino, suyo) =>
  suyo?.armado ?? MANAS[vecino].armado;
