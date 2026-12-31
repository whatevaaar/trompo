// Lo que hay en la cancha. Todo en cm, con el origen en el piso.
import { lista } from "../base/num.js";
import { TONO } from "./bulto.js";
import { polar, VUELTA } from "./lienzo.js";
import { BARRO, rojo } from "../piezas/tintas.js";
/** @import { Pieza } from "./bulto.js" */

/** @type {Pieza[]} */
export const BALON = [
  { bola: [7, 7, 7], en: [0, 7, 0], color: TONO.papel },
  {
    costuras: 7,
    en: [0, 7, 0],
    gira: [0.5, 0.35, 0.2],
    color: TONO.tinta,
    sinFilo: true,
  },
];

const CORCHOLATA = { dientes: 21, fuera: 2, dentro: 1.72 };
/** @type {(color: string, encima: string) => Pieza[]} */
export const corcholata = (color, encima) => [
  {
    recorte: lista(2 * CORCHOLATA.dientes, (i) =>
      polar(
        i % 2 ? CORCHOLATA.dentro : CORCHOLATA.fuera,
        (i * VUELTA) / (2 * CORCHOLATA.dientes),
      ),
    ),
    grueso: 0.6,
    en: [0, 0.3, 0],
    gira: [-Math.PI / 2, 0, 0],
    color,
  },
  { palo: [1.45, 1.6, 0.5], en: [0, 0.8, 0], color, sinFilo: true },
  {
    palo: [0.95, 0.95, 0.12],
    en: [0, 1.08, 0],
    color: encima,
    sinFilo: true,
  },
];

/** @type {Pieza[]} */
export const CONO = [
  { caja: [9, 1, 9], en: [0, 0.5, 0], color: TONO.rojo },
  { palo: [2.5, 3.5, 4.4], en: [0, 3, 0], color: rojo.luz },
  { palo: [1.75, 2.5, 3.4], en: [0, 6.8, 0], color: TONO.papel },
  { palo: [0.8, 1.75, 4.4], en: [0, 10.6, 0], color: rojo.luz },
];

/** Un refresco de vidrio, a medias. @type {Pieza[]} */
export const REFRESCO = [
  {
    torno: [
      [0, 0],
      [2.5, 0],
      [2.7, 0.6],
      [2.5, 4],
      [2.7, 7.4],
    ],
    color: BARRO.hondo,
  },
  { palo: [2.74, 2.6, 3], en: [0, 5.4, 0], color: TONO.papel },
  { palo: [2.8, 2.7, 1.2], en: [0, 5.4, 0], color: TONO.rojo, sinFilo: true },
  {
    torno: [
      [2.7, 7],
      [2.5, 8.8],
      [1.4, 11.6],
      [1, 13.4],
      [1, 15],
      [1.3, 15.2],
      [1.3, 15.9],
      [0, 16],
    ],
    color: TONO.vidrio,
  },
];

/** Una llanta enterrada a la mitad y pintada. @type {(color: string) => Pieza[]} */
export const llanta = (color) => [
  { dona: [6, 2.3, Math.PI], color },
  { dona: [6, 1.2, Math.PI], en: [0, 0, 1.4], color: TONO.papel },
];

const PORTERIA = { ancho: 62, alto: 21, hondo: 9, hilo: 0.22, paso: 3.4 };
/** @type {(medidas: number[], en: number[], gira?: number[]) => Pieza} */
const hilo = (caja, en, gira) => ({
  caja,
  en,
  gira,
  sinFilo: true,
  color: TONO.papel,
});
/** La portería con su red. El fondo va inclinado. @type {() => Pieza[]} */
export function porteria() {
  const { ancho, alto, hondo, hilo: w, paso } = PORTERIA;
  const largo = Math.hypot(alto, hondo);
  const cae = Math.atan2(hondo, alto);
  const n = Math.round(ancho / paso);
  const m = Math.round(alto / paso);
  /** @type {Pieza} */
  const travesano = {
    palo: [1.1, 1.1, ancho + 2],
    en: [0, alto, 0],
    gira: [0, 0, Math.PI / 2],
    color: TONO.papel,
  };
  return [
    travesano,
    ...[-1, 1].map((s) => ({
      palo: [1.1, 1.1, alto],
      en: [(s * ancho) / 2, alto / 2, 0],
      color: TONO.papel,
    })),
    ...lista(n + 1, (i) =>
      hilo(
        [w, largo, w],
        [(i / n - 1 / 2) * ancho, alto / 2, -hondo / 2],
        [cae, 0, 0],
      ),
    ),
    ...lista(m, (i) =>
      hilo([ancho, w, w], [0, (i * alto) / m, -hondo * (1 - i / m)]),
    ),
    ...[-1, 1].flatMap((s) =>
      lista(m, (i) => {
        const d = hondo * (1 - i / m);
        return hilo([w, w, d], [(s * ancho) / 2, (i * alto) / m, -d / 2]);
      }),
    ),
  ];
}

const GRADAS = [0, 1, 2];
const GRADA = { alto: 6, hondo: 9, largo: 70 };
/** Tres escalones de cemento pintado. @type {Pieza[]} */
export const TRIBUNA = GRADAS.flatMap((i) => {
  const { alto, hondo, largo } = GRADA;
  const h = alto * (i + 1);
  return [
    { caja: [largo, h, hondo], en: [0, h / 2, -i * hondo], color: TONO.barro },
    {
      caja: [largo + 1, 1, hondo + 1],
      en: [0, h, -i * hondo],
      color: i % 2 ? TONO.oro : TONO.papel,
    },
  ];
});
