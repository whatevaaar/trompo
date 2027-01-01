// Por dónde se raja un trompo (ADR 0030). Todo sale de su semilla y de la pieza:
// el mismo se raja siempre igual. Aquí solo hay puntos; los pinta `grietas.js`.
import { lista, mezcla } from "../base/num.js";
import { azar, rango } from "../base/rng.js";
import { LUGARES } from "../piezas/catalogo.js";
import { LETRERO, TEX } from "./pintura.js";
import { ramifica } from "./plumilla.js";
/** @import { Azar } from "../base/rng.js" */
/** @import { Lugar } from "../piezas/catalogo.js" */
/** @import { P } from "./lienzo.js" */
/** @import { Rama } from "./plumilla.js" */

/**
 * La punta y el cuerpo se miden en la pintura (`TEX`), de arriba a abajo; la
 * cabeza, desde su centro y en partes de su radio. El grueso, en cm.
 * @typedef {{ pts: P[], w: number }} Raya
 */

/** Cuántos estados se ven: marcada, rajada y rota. */
export const ESTADOS = 3;
const RAJADA = 2;
// Lo que se aparta del nombre (px): la mitad de la más gruesa, con su orilla.
const AIRE = 38;
// De tantas que se le ocurren, se queda con la que más se ve.
const INTENTOS = 8;
// Grueso de la grieta (cm) en cada estado, y de la que da la vuelta.
const GRUESO = [0.16, 0.2, 0.32];
const ABAJO = Math.PI / 2;
// La del cuerpo baja desde el hombro y la de la punta sube desde el filete, entre
// un nombre y el otro, cada una de su lado (`corre`, px). Los brazos van por donde
// el nombre no llega, para que de frente también se vea. `corta`: qué tanto del
// tronco es la raya corta. `vuelta`: por dónde la rota la parte.
const ZONAS = {
  cuerpo: {
    y: [8, 300],
    sale: 10,
    a: ABAJO,
    corre: 45,
    largo: 330,
    corta: [0, 0.55],
    brazos: { y: 62, largo: 330 },
    vuelta: { y: 84, quiebra: 24 },
    barre: { y: [62, 104, 24], quiebra: 9 },
  },
  punta: {
    y: [200, 745],
    sale: 470,
    a: -ABAJO,
    corre: -45,
    largo: 300,
    corta: [0, 0.6],
    brazos: { y: 450, largo: 330 },
    vuelta: { y: 446, quiebra: 10 },
    barre: { y: [0, 0.42, 0.84], quiebra: 0.09 },
  },
};
const CABEZA = {
  // Pasa de la orilla y se asoma por el canto.
  tope: 1.3,
  sale: 1.25,
  // A media tapa: en la orilla, el domo la esconde.
  corta: [0.3, 0.72],
  largo: 2,
  // Qué tanto se desvía del centro (rad).
  desvia: 0.3,
  quiebra: 0.16,
  barre: { y: [0.12, -0.28, 0.45], quiebra: 0.07, ancho: 3.8 },
};
const CORRE = 25;
const BRAZO = { baja: 0.12, fino: 0.65 };
// Lo que barre una grieta al girar: qué tanto de la vuelta y qué tan quebrada.
const BARRE = {
  arco: [0.28, 0.4],
  corre: 0.05,
  tramos: 11,
  grueso: [0.15, 0.2, 0.2],
};
const TRAMOS = { vuelta: 13, cabeza: 7 };

/** @type {(pts: P[]) => number} */
const mide = (pts) =>
  pts.slice(1).reduce((s, [x, y], i) => {
    const [ax, ay] = pts[i];
    return s + Math.hypot(x - ax, y - ay);
  }, 0);

/** Si ahí va un nombre. @type {(x: number, y: number) => boolean} */
export const enLetrero = (x, y) =>
  y > LETRERO.y[0] - AIRE &&
  y < LETRERO.y[1] + AIRE &&
  LETRERO.x.some((c) => {
    const lejos = Math.abs((((x - c) % TEX.ancho) + TEX.ancho) % TEX.ancho);
    return Math.min(lejos, TEX.ancho - lejos) < LETRERO.medio + AIRE;
  });

/** Una rama hasta donde la dejan, y sus hijas con ella: no quedan pedazos
 * sueltos ni un trazo cortado, porque después acaba en punta.
 * @type {(rama: Rama, cabe: (p: P) => boolean) => Raya[]} */
function poda({ pts, w, hijas }, cabe) {
  const PASOS = 12;
  /** @type {P[]} */
  const suyos = cabe(pts[0]) ? [pts[0]] : [];
  let llega = 0;
  for (let i = 1; i < pts.length && suyos.length === i; i++) {
    /** @type {P | null} */
    let hasta = null;
    for (let k = 1; k <= PASOS; k++) {
      const [a, b] = [pts[i - 1], pts[i]];
      const p = /** @type {P} */ ([
        mezcla(a[0], b[0], k / PASOS),
        mezcla(a[1], b[1], k / PASOS),
      ]);
      if (!cabe(p)) break;
      hasta = p;
      if (k === PASOS) llega = i;
    }
    if (hasta) suyos.push(hasta);
    if (llega < i) break;
  }
  if (suyos.length < 2) return [];
  const quedan = hijas.filter(({ en }) => en <= llega);
  return [{ pts: suyos, w }, ...quedan.flatMap(({ rama }) => poda(rama, cabe))];
}
/** La que más se ve de varias. La primera raya es el tronco.
 * @type {(una: () => Raya[]) => Raya[]} */
function mejor(una) {
  const todas = lista(INTENTOS, una);
  /** @type {(rayas: Raya[]) => number} */
  const vale = (rayas) =>
    rayas.reduce((s, { pts }, i) => s + mide(pts) / (i ? 2 : 1), 0);
  return todas.reduce((a, b) => (vale(b) > vale(a) ? b : a), todas[0]);
}
/** Un tramo de una raya, en partes de su largo.
 * @type {(raya: Raya, tramo: number[], w: number) => Raya} */
function corta({ pts }, tramo, w) {
  const [desde, hasta] = tramo.map((parte) => parte * mide(pts));
  /** @type {P[]} */
  const suyos = [];
  let va = 0;
  for (let i = 1; i < pts.length; i++) {
    const [a, b] = [pts[i - 1], pts[i]];
    const largo = Math.hypot(b[0] - a[0], b[1] - a[1]);
    /** @type {(s: number) => P} */
    const en = (s) => [
      mezcla(a[0], b[0], (s - va) / largo),
      mezcla(a[1], b[1], (s - va) / largo),
    ];
    if (va + largo > desde && va < hasta) {
      if (!suyos.length) suyos.push(en(Math.max(desde, va)));
      suyos.push(en(Math.min(hasta, va + largo)));
    }
    va += largo;
  }
  return { pts: suyos, w };
}
/** De un punto a otro, quebrándose. @type {(r: Azar, a: P, b: P, n: number, quiebra: number) => P[]} */
function quebrada(r, a, b, n, quiebra) {
  const largo = Math.hypot(b[0] - a[0], b[1] - a[1]);
  const [nx, ny] = [(a[1] - b[1]) / largo, (b[0] - a[0]) / largo];
  return lista(n + 1, (i) => {
    const d = i % n ? rango(r, [-quiebra, quiebra]) : 0;
    return [
      mezcla(a[0], b[0], i / n) + nx * d,
      mezcla(a[1], b[1], i / n) + ny * d,
    ];
  });
}

/** Una de cada lado, como el nombre: siempre hay una de este.
 * @type {(r: Azar, zona: typeof ZONAS["punta"], estado: number) => Raya[]} */
function enPintura(r, zona, estado) {
  const [arriba, abajo] = zona.y;
  /** @type {(p: P) => boolean} */
  const cabe = ([x, y]) => y >= arriba && y <= abajo && !enLetrero(x, y);
  return [0, TEX.ancho / 2].flatMap((centro) => {
    const x = centro + zona.corre + rango(r, [-CORRE, CORRE]);
    const w = GRUESO[estado - 1];
    const sale = { x, y: zona.sale, a: zona.a, largo: zona.largo, w };
    const tronco = mejor(() => poda(ramifica(r, sale, 1), cabe));
    const { y, largo } = zona.brazos;
    const brazos = [0, Math.PI].flatMap((hacia) => {
      const a = hacia + rango(r, [-BRAZO.baja, BRAZO.baja]);
      const brazo = { x, y, a, largo, w: w * BRAZO.fino };
      return mejor(() => poda(ramifica(r, brazo, 0), cabe));
    });
    const { vuelta } = zona;
    const da = quebrada(
      r,
      [x, vuelta.y],
      [centro + TEX.ancho / 2, vuelta.y],
      TRAMOS.vuelta,
      vuelta.quiebra,
    );
    if (estado < RAJADA) return [corta(tronco[0], zona.corta, w)];
    const rajada = [...tronco, ...brazos];
    return estado > RAJADA ? [...rajada, { pts: da, w }] : rajada;
  });
}
/** De una orilla hacia la otra. @type {(r: Azar, estado: number) => Raya[]} */
function enCabeza(r, estado) {
  const { tope, largo, desvia } = CABEZA;
  const w = GRUESO[estado - 1];
  const de = r() * 2 * Math.PI;
  const a = de + Math.PI + rango(r, [-desvia, desvia]);
  /** @type {P} */
  const [x, y] = [CABEZA.sale * Math.cos(de), CABEZA.sale * Math.sin(de)];
  /** @type {(p: P) => boolean} */
  const cabe = (p) => Math.hypot(...p) <= tope;
  const rayas = mejor(() => poda(ramifica(r, { x, y, a, largo, w }, 1), cabe));
  if (estado < RAJADA) return [corta(rayas[0], CABEZA.corta, w)];
  if (estado === RAJADA) return rayas;
  const pts = quebrada(r, [x, y], [-x, -y], TRAMOS.cabeza, CABEZA.quiebra);
  return [{ pts, w }, ...rayas.slice(1)];
}

/** El azar de una pieza: ni otra ni otro trompo lo repiten.
 * @type {(semilla: number, lugar: Lugar) => Azar} */
const suyo = (semilla, lugar) =>
  azar(semilla * LUGARES.length + LUGARES.indexOf(lugar));

/** Las grietas de una pieza en ese estado. Sana, ninguna.
 * @type {(semilla: number, lugar: Lugar, estado: number) => Raya[]} */
export function rajas(semilla, lugar, estado) {
  if (estado <= 0) return [];
  const r = suyo(semilla, lugar);
  return lugar === "cabeza"
    ? enCabeza(r, estado)
    : enPintura(r, ZONAS[lugar], estado);
}
/** Lo que se ve de ellas a giro rápido: rayas que no giran con el trompo, de
 * frente a quien mira. Una por estado. La cabeza lleva la suya de lado a lado;
 * la punta, que la panza tapa, al aire y en cm (`enFalda`, en `grietas.js`).
 * @type {(semilla: number, lugar: Lugar, estado: number) => Raya[]} */
export function barridas(semilla, lugar, estado) {
  const r = suyo(semilla, lugar);
  const { arco, corre, tramos, grueso } = BARRE;
  const enTapa = lugar === "cabeza";
  const { barre } = enTapa ? CABEZA : ZONAS[lugar];
  const mide = enTapa ? CABEZA.barre.ancho : TEX.ancho;
  return lista(ESTADOS, (i) => {
    const medio = rango(r, [-corre, corre]) * mide;
    const largo = rango(r, arco) * mide;
    /** @type {P[]} */
    const pts = lista(tramos + 1, (k) => [
      medio + largo * (k / tramos - 1 / 2),
      barre.y[i] + rango(r, [-barre.quiebra, barre.quiebra]),
    ]);
    return { pts, w: grueso[Math.max(0, estado - 1)] };
  }).slice(0, Math.max(0, estado));
}
