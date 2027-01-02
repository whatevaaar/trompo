// Quedar fuera (ADR 0035): quien se detiene, se rompe o se cae deja la ronda, y
// los demás siguen. Cuando queda uno, ese ganó.
import {
  giro,
  haciaAfuera,
  inclina,
  ladea,
  ponGiro,
} from "../fisica/cuerpo.js";
import { DT, detenido } from "../fisica/mundo.js";
import { sigueCayendo } from "./caida.js";
import { otros } from "./rival.js";
/** @import { Vec } from "../base/vec.js" */
/** @import { Trompo } from "../fisica/cuerpo.js" */
/** @import { Lado, Ronda } from "./ronda.js" */

export const FUERA = {
  // Cuánto se queda en la mesa quien se detuvo o se rompió (s). Es lo que dura
  // una embestida ya lanzada (`EMBESTIDA.ventana`): quien iba sobre él todavía lo
  // encuentra, y nadie más alcanza a tropezarse. Acostarse tarda 0.27.
  retira: 0.4,
  // Mientras, se frena (1/s) y se va de lado (rad/s) hasta acostarse (rad).
  frena: 9,
  ladea: 5,
  acostado: 1.35,
};

/**
 * @typedef {"detenido" | "rotura" | "caida"} Motivo
 *
 * @typedef {object} Salida
 * @property {number} lado
 * @property {Motivo} motivo
 * @property {number} puesto  en qué lugar quedó: con tres, el primero en salir es 3
 * @property {Vec} donde      dónde estaba al salir
 * @property {number} t       cuándo (s)
 * @property {number | null} saco  quién lo sacó (puntos.js), o null si salió solo
 */

/** Lo que traía a medias se acaba. @type {(l: Lado) => void} */
export function suelta(l) {
  l.aprieta = false;
  l.embiste = l.pica = l.choca = null;
  l.planta = 0;
  l.trompo.ancla = 1;
}

/** Saca a uno. → su salida si la ronda sigue, o null si con él se acabó. El último
 * queda en la lista, pero no se marca su lado: ya no hay de qué apartarlo, y por
 * eso en un duelo nadie trae la marca.
 * @type {(r: Ronda, lado: number, motivo: Motivo, saco: number | null) => Salida | null} */
export function sale(r, lado, motivo, saco) {
  const l = r.lados[lado];
  if (r.gana !== null || l.fuera) return null;
  const quedan = otros(r, lado);
  const donde = { ...l.trompo.pos };
  const puesto = quedan.length + 1;
  const salida = { lado, motivo, puesto, donde, t: r.mundo.t, saco };
  r.fuera.push(salida);
  if (quedan.length > 1) {
    suelta(l);
    l.fuera = salida;
    return salida;
  }
  r.gana = quedan[0];
  r.motivo = motivo;
  return null;
}

/** Los que se detuvieron, en el orden en que salen: primero el que gira menos.
 * Empatados hasta el último decimal, el de número más bajo.
 * @type {(r: Ronda) => number[]} */
export function detenidos({ lados }) {
  if (!lados.every((l) => l.lanzado)) return [];
  const gira = (/** @type {number} */ i) => Math.abs(giro(lados[i].trompo));
  return lados
    .flatMap((l, i) => (!l.fuera && detenido(l.trompo) ? [i] : []))
    .sort((a, b) => gira(a) - gira(b) || a - b);
}

/** Un paso de quien se está acostando. @type {(t: Trompo) => void} */
export function acuesta(t) {
  ponGiro(t, giro(t) * (1 - FUERA.frena * DT));
  if (inclina(t) < FUERA.acostado) ladea(t, haciaAfuera(t), FUERA.ladea * DT);
}

/** Un paso de los que ya salieron, mientras los demás siguen: el que se cayó
 * acaba de caer; los otros se acuestan y luego dejan la mesa libre.
 * @type {(r: Ronda) => void} */
export function retira({ fuera, lados, mundo }) {
  for (const { lado, motivo, t: cuando } of fuera) {
    const { trompo: t } = lados[lado];
    if (!t.dentro) continue;
    if (motivo === "caida") sigueCayendo(t, mundo.relieve);
    else if (mundo.t - cuando < FUERA.retira) acuesta(t);
    else t.dentro = false;
  }
}

/** Cómo quedaron, del primero al último. Vacío mientras siga la ronda. Si se acabó
 * a media ronda, los que seguían girando van antes que los que ya habían salido.
 * @type {(r: Ronda) => number[]} */
export function llegada(r) {
  const { gana, fuera } = r;
  if (gana === null) return [];
  const salieron = fuera.map((s) => s.lado).reverse();
  const siguen = r.lados
    .map((_, i) => i)
    .filter((i) => i !== gana && !salieron.includes(i));
  return [gana, ...siguen, ...salieron.filter((i) => i !== gana)];
}
