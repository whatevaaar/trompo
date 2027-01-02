// Los tres golpes viejos de El Renegado (ADR 0044): la mella de Don Clavo, el raspón de
// la azotea y la rajada de la última partida. Van en la pintura, entre un nombre y otro,
// y también en su relieve, para que se hundan.
import { lista } from "../base/num.js";
import { GOLPES } from "../piezas/renegado.js";
import { VUELTA, polar, traza } from "./lienzo.js";
import { trazo } from "./plumilla.js";
/** @import { G, P } from "./lienzo.js" */

/** A qué altura de la pintura va cada uno (px). */
const ALTO = { mella: 196, raspon: 372, rajada: 262 };
/** La orilla de la mella, en vueltas y px: no es redonda. */
const MELLA = {
  orilla: [80, 47, 42, 33, 44, 58, 74, 46, 30, 41, 38, 56],
  palo: 0.86,
  hondo: 0.56,
};
const RASPON = {
  rayas: 7,
  cada: 13,
  largo: [64, 118, 92, 140, 104, 76, 48],
  corre: [0, -14, 8, -6, 16, 4, 22],
  w: 7,
  sube: 26,
};
/** De la orilla de arriba hasta abajo del nombre, quebrada. @type {P[]} */
const RAJADA = [
  [-26, -112],
  [6, -70],
  [-16, -28],
  [18, 14],
  [-8, 58],
  [14, 104],
  [0, 148],
];
const RAMA = /** @type {P[]} */ ([
  [18, 14],
  [50, 30],
  [66, 58],
]);
const GRUESO = { tinta: 21, palo: 11, rama: 7 };

/** @type {(g: G, c: { palo: string, tinta: string, hondo: string }) => void} */
function mella(g, c) {
  const { orilla, palo, hondo } = MELLA;
  const vuelta = (/** @type {number} */ k) =>
    lista(orilla.length, (i) =>
      polar(orilla[i] * k, (i / orilla.length) * VUELTA),
    );
  for (const [k, color] of /** @type {const} */ ([
    [1, c.tinta],
    [palo, c.palo],
    [hondo, c.hondo],
  ])) {
    g.fillStyle = color;
    traza(g, vuelta(k));
    g.fill();
  }
}
/** @type {(g: G, c: { palo: string, tinta: string }) => void} */
function raspon(g, { palo, tinta }) {
  const { rayas, cada, largo, corre, w, sube } = RASPON;
  for (const [grueso, color] of /** @type {const} */ ([
    [w * 2, tinta],
    [w, palo],
  ]))
    for (let i = 0; i < rayas; i++) {
      const y = (i - rayas / 2) * cada;
      const [x, l] = [corre[i], largo[i] / 2];
      trazo(
        g,
        [
          [x - l, y + sube / 2],
          [x, y],
          [x + l, y - sube / 2],
        ],
        grueso,
        color,
        0,
      );
    }
}
/** @type {(g: G, c: { palo: string, tinta: string }) => void} */
function rajada(g, { palo, tinta }) {
  trazo(g, RAJADA, GRUESO.tinta, tinta, 0);
  trazo(g, RAMA, GRUESO.palo, tinta, 0);
  trazo(g, RAJADA, GRUESO.palo, palo, 0);
  trazo(g, RAMA, GRUESO.rama / 2, palo, 0);
}

/** `ancho`, el de la pintura: lo que cae en la costura se dibuja en las dos orillas.
 * @type {(g: G, ancho: number, c: { palo: string, tinta: string, hondo: string }) => void} */
export function golpea(g, ancho, c) {
  /** @type {(x: number, y: number, dibuja: () => void) => void} */
  const en = (x, y, dibuja) => {
    for (const d of [0, ancho]) {
      g.save();
      g.translate(x + d, y);
      dibuja();
      g.restore();
    }
  };
  en(GOLPES.mella * ancho, ALTO.mella, () => mella(g, c));
  en(GOLPES.raspon * ancho, ALTO.raspon, () => raspon(g, c));
  en(GOLPES.rajada * ancho, ALTO.rajada, () => rajada(g, c));
}
