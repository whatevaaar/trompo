// Los puntos de la bolita (ADR 0035), con tres o más: uno por sacar a alguien y
// otro por quedar girando al último, si también peleó. Aquí se sabe quién sacó a
// quién. El duelo no lleva puntos.
import { lista } from "../base/num.js";
import { plantado } from "./plantarse.js";
/** @import { Golpe } from "../fisica/mundo.js" */
/** @import { Pasa, Ronda } from "./ronda.js" */

export const PUNTOS = {
  // Con tantos se gana la partida.
  gana: 3,
  // Por cuánto tiempo (s) la salida de alguien es de quien lo tocó. La mitad sale
  // antes de 2 y casi todos los que un golpe dejó bamboleando, antes de esto.
  plazo: 4,
  // Un choque sin jugada cuenta desde esta fuerza (g·cm/s). De cada 100 sueltos, 82
  // son más leves: roces.
  choque: 3000,
};

/**
 * @typedef {object} Toque  lo último que le pegó fuerte
 * @property {number} de  quién se lo dio
 * @property {number} t   cuándo (s)
 */

/** Si esta ronda lleva puntos. @type {(r: Ronda) => boolean} */
export const porPuntos = ({ lados }) => lados.length > 2;

/** El marcador al empezar. @type {(n: number, marcador?: number[]) => number[]} */
export const enCero = (n, marcador) => lista(n, (i) => marcador?.[i] ?? 0);

/** `de` le pegó fuerte a `a`. @type {(r: Ronda, de: number, a: number) => void} */
export function toca(r, de, a) {
  r.lados[a].toque = { de, t: r.mundo.t };
}

/** Un choque fuerte toca a los dos, menos a quien se aventó a darlo y a quien lo
 * aguantó plantado. @type {(r: Ronda, golpe: Golpe) => void} */
export function choca(r, { a, b, fuerza }) {
  if (fuerza < PUNTOS.choque) return;
  for (const [de, i] of [
    [a, b],
    [b, a],
  ]) {
    const l = r.lados[i];
    if (!l.embiste && !l.pica && !plantado(l)) toca(r, de, i);
  }
}

/** Alcanzó a plantarse: aquel golpe ya no le cuenta.
 * @type {(r: Ronda, i: number, de: number) => void} */
export function perdona(r, i, de) {
  const l = r.lados[i];
  if (l.toque?.de === de) l.toque = null;
}

/** Quién lo sacó: el último que le pegó fuerte, si fue hace poco. Si no, nadie.
 * @type {(r: Ronda, lado: number) => number | null} */
export function quienSaco(r, lado) {
  const { toque } = r.lados[lado];
  return toque && r.mundo.t - toque.t <= PUNTOS.plazo ? toque.de : null;
}

/** Si a quien quedó girando le toca su punto: sacó a alguien en esta ronda, o nadie
 * sacó a nadie. Ver cómo se pelean los demás no paga.
 * @type {(r: Ronda, lado: number) => boolean} */
export const cobraPorQuedar = ({ fuera }, lado) =>
  fuera.some((s) => s.saco === lado) || fuera.every((s) => s.saco === null);

/** Anota un punto. Con el que llega a la meta se acaba todo ahí, aunque a media
 * ronda sigan girando otros.
 * @type {(r: Ronda, lado: number, motivo: "saca" | "queda", a: number | null, pasa: Pasa) => void} */
export function punto(r, lado, motivo, a, pasa) {
  if (r.campeon !== null) return;
  r.marcador[lado]++;
  pasa({ que: "punto", lado, motivo, a, lleva: r.marcador[lado] });
  if (r.marcador[lado] < PUNTOS.gana) return;
  r.campeon = lado;
  r.gana ??= lado;
}
