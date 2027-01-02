// La pintura de un trompo: quieto, en relieve y girando. Girando no se
// difumina: se dibuja el barrido, para que el nombre se siga leyendo.
import { azar, rango } from "../base/rng.js";
import {
  ALTURA,
  MADERA,
  TINTA,
  TINTAS,
  aguada,
  dePixel,
} from "../piezas/tintas.js";
import { esElRenegado } from "../piezas/renegado.js";
import { adorna, dibujaCono } from "./adornos.js";
import { golpea } from "./cicatrices.js";
import { rotula } from "./letras.js";
import { disco, lienzo } from "./lienzo.js";
import { raya, trazo } from "./plumilla.js";
/** @import { Azar } from "../base/rng.js" */
/** @import { Pinta } from "../piezas/pinta.js" */
/** @import { G } from "./lienzo.js" */

export const TEX = { ancho: 2048, alto: 768 };
// Alturas en el lienzo, de arriba (el hombro) a abajo (la punta).
const ALTO = {
  petalos: 65,
  filoAlto: 120,
  nombre: 280,
  puntos: 403,
  filoBajo: 411,
  tinta: 434,
  cono: 460,
};
/** Dónde empieza el cono, en partes de lo alto de la pintura. */
export const CONO = ALTO.cono / TEX.alto;
const FILETE = { alto: 30, bajo: 9, tinta: 26, sombra: 14 };
const PETALO = { cuantos: 36, ancho: 10, alto: 24 };
// Uno por cada lado: van a un cuarto y a tres cuartos del lienzo.
const NOMBRES = 4;
const NOMBRE = { px: 230, ancho: 630, grueso: 10, fondo: 15 };
const SEMITONO = { filas: 5, paso: 16, sube: 14, radio: 6.4, baja: 1.25 };
const VETA = {
  cuantas: 420,
  color: MADERA.vieja,
  cubre: 11,
  w: [0.6, 3.6],
};
const TORNO = {
  paso: 6,
  color: MADERA.quemada,
  cubre: 13,
  w: 0.8,
};
const RASPON = { y: [92, 437], largo: [6, 96], curva: 3, w: [1.5, 6.5] };
const RASPON_TINTA = { desde: 16, extra: 5, corre: 2 };
const INCLINA = 0.12;
// El mismo dibujo en grises: lo claro queda levantado, como pintura gruesa.
// El rastro del nombre: copias, separación y cuánto pesa cada una.
const RASTRO = {
  copias: 46,
  paso: 7,
  pesa: [0.05, 0.21],
  cara: 0.95,
  y: 154,
  alto: 245,
};
/** Lo que ocupan los nombres, quietos y barridos: nada se les pone encima. */
export const LETRERO = {
  x: [TEX.ancho / NOMBRES, TEX.ancho - TEX.ancho / NOMBRES],
  medio: NOMBRE.ancho / 2 + NOMBRE.grueso + NOMBRE.fondo,
  y: [RASTRO.y, RASTRO.y + RASTRO.alto],
};
const RAYAS = { cuantas: 58, largo: [90, 510], w: [4, 16], papel: 0.45 };
// Para el barrido: se mira un pixel de cada tantos, se juntan colores vecinos
// y se salta la tinta, que sola haría gris el promedio.
const BARRE = { salto: 4, junta: 4, tinta: [60, 60, 120], manda: 0.78 };
const RGBA = 4;

/** @typedef {{ base: string, madera: string, palo: string, tinta: string, cara: string, filo: string }} Tonos */
/** @type {(p: Pinta) => Tonos} */
const tonos = ({ colores: c, madera, palo = madera }) => ({
  base: TINTAS[c.base],
  cara: TINTAS[c.cara],
  filo: TINTAS[c.filo],
  madera,
  palo,
  tinta: TINTA,
});
// Cuántas vetas, renglones o copias del nombre se pintan de una vez.
const TANDA = 40;
const COPIAS = 4;
const EN_ALTURA = {
  ...ALTURA,
  base: ALTURA.fondo,
  madera: ALTURA.fondo,
  palo: ALTURA.hondo,
};

/** @type {(g: G, p: Pinta, c: Tonos) => void} */
function decora(g, p, c) {
  const { ancho, alto } = TEX;
  g.fillStyle = c.madera;
  g.fillRect(0, 0, ancho, alto);
  g.fillStyle = c.base;
  g.fillRect(0, 0, ancho, ALTO.cono);
  g.save();
  g.translate(0, ALTO.cono);
  if (p.cono) dibujaCono(g, p.cono, ancho, alto - ALTO.cono);
  g.restore();
  /** @type {(y: number, h: number, color: string) => void} */
  const banda = (y, h, color) => {
    g.fillStyle = color;
    g.fillRect(0, y, ancho, h);
  };
  banda(ALTO.tinta, FILETE.tinta, c.tinta);
  banda(ALTO.filoBajo, FILETE.bajo, c.filo);
  banda(ALTO.filoAlto, FILETE.alto + FILETE.sombra, c.tinta);
  banda(ALTO.filoAlto, FILETE.alto, c.filo);
  for (let i = 0; i < PETALO.cuantos; i++) {
    const x = ((i + 1 / 2) * ancho) / PETALO.cuantos;
    g.beginPath();
    g.ellipse(x, ALTO.petalos, PETALO.ancho, PETALO.alto, 0, 0, 2 * Math.PI);
    g.fill();
  }
}
/** @type {(g: G, p: Pinta, c: Tonos) => Generator<void>} */
function* rotulado(g, p, c) {
  const { ancho } = TEX;
  for (const lado of [-1, 1]) {
    rotula(g, p.nombre, (ancho * (2 + lado)) / NOMBRES, ALTO.nombre, {
      ...NOMBRE,
      letra: p.letra,
      cara: c.cara,
      tinta: c.tinta,
    });
    yield;
  }
  // El de la orilla se dibuja en las dos, para que no se note la costura.
  for (const x of [0, ancho / 2, ancho]) adorna(g, p.adorno, x, ALTO.nombre, c);
}
function semitono(/** @type {G} */ g) {
  for (let f = 0; f < SEMITONO.filas; f++)
    for (let x = (f % 2) * (SEMITONO.paso / 2); x < TEX.ancho;) {
      const y = ALTO.puntos - f * SEMITONO.sube;
      disco(g, x, y, SEMITONO.radio - f * SEMITONO.baja, TINTA);
      x += SEMITONO.paso;
    }
}
/** @type {(g: G, r: Azar) => Generator<void>} */
function* veta(g, r) {
  for (let i = 0; i < VETA.cuantas; i++) {
    if (i % TANDA === 0) yield;
    raya(
      g,
      r() * TEX.ancho,
      0,
      Math.PI / 2,
      TEX.alto,
      rango(r, VETA.w),
      aguada(VETA.color, VETA.cubre),
    );
  }
}
/** Raspones que dejan ver el palo; los largos llevan su raya de tinta.
 * @type {(g: G, r: Azar, n: number, color: string, tinta: boolean) => void} */
function raspa(g, r, n, color, tinta) {
  for (let i = 0; i < n; i++) {
    const [x, y] = [r() * TEX.ancho, rango(r, RASPON.y)];
    const [min, max] = RASPON.largo;
    const largo = min + (max - min) * r() ** RASPON.curva;
    const a = rango(r, [-INCLINA, INCLINA]);
    const w = rango(r, RASPON.w);
    const { desde, extra, corre } = RASPON_TINTA;
    if (tinta && largo > desde)
      raya(g, x + corre, y + corre, a, largo + extra, w + extra, TINTA);
    raya(g, x, y, a, largo, w, color);
  }
}
/** Se detiene entre capa y capa: pintarlo de corrido traba la pantalla.
 * @type {(p: Pinta, c: Tonos, gris: boolean, parte: number) => Generator<void, G>} */
function* pinta(p, c, gris, parte) {
  const g = lienzo(TEX.ancho * parte, TEX.alto * parte);
  g.scale(parte, parte);
  const r = azar((p.de?.cuerpo ?? p).semilla);
  decora(g, p, c);
  seca(g);
  yield;
  if (!gris) semitono(g);
  seca(g);
  yield;
  for (const _ of rotulado(g, p, c)) {
    seca(g);
    yield;
  }
  // Los raspones van antes que la veta: así caen igual en color y en relieve.
  raspa(g, r, p.raspones, c.palo, !gris);
  if (esElRenegado(p.de?.cuerpo ?? p))
    golpea(g, TEX.ancho, {
      palo: c.palo,
      tinta: gris ? c.palo : c.tinta,
      hondo: gris ? ALTURA.hondo : MADERA.quemada,
    });
  seca(g);
  yield;
  if (!gris) {
    for (const _ of veta(g, r)) {
      seca(g);
      yield;
    }
  }
  g.fillStyle = aguada(TORNO.color, TORNO.cubre);
  for (let y = 0; y < TEX.alto; y += TORNO.paso)
    g.fillRect(0, y, TEX.ancho, TORNO.w);
  seca(g);
  return g;
}
/** El lienzo apunta los trazos y los pinta todos cuando alguien lee: así los
 * pinta ya. */
export function seca(/** @type {G} */ g) {
  g.getImageData(0, 0, 1, 1);
}
/** `parte`: de qué tamaño, contra el completo.
 * @type {(p: Pinta, parte?: number) => Generator<void, G>} */
export const quietaPorPasos = (p, parte = 1) =>
  pinta(p, tonos(p), false, parte);
/** @type {(p: Pinta) => Generator<void, G>} */
export const relievePorPasos = (p) => pinta(p, EN_ALTURA, true, 1);
/** @template T @param {Generator<unknown, T>} pasos @returns {T} */
export function deCorrido(pasos) {
  let r = pasos.next();
  while (!r.done) r = pasos.next();
  return r.value;
}

/** El color de un renglón que gira: manda el que más ocupa.
 * @type {(datos: Uint8ClampedArray, y: number) => string} */
function renglon(datos, y) {
  /** @type {Map<string, { c: number[], n: number }>} */
  const cuenta = new Map();
  const suma = [0, 0, 0];
  let n = 0;
  for (let x = 0; x < TEX.ancho; x += BARRE.salto) {
    const i = (y * TEX.ancho + x) * RGBA;
    const c = [datos[i], datos[i + 1], datos[i + 2]];
    if (c.every((v, k) => v < BARRE.tinta[k])) continue;
    const clave = c.map((v) => v >> BARRE.junta).join();
    const e = cuenta.get(clave) ?? { c, n: 0 };
    e.n++;
    cuenta.set(clave, e);
    n++;
    c.forEach((v, k) => (suma[k] += v));
  }
  if (!n) return TINTA;
  const [{ c }] = [...cuenta.values()].sort((a, b) => b.n - a.n);
  const { manda } = BARRE;
  return dePixel(c.map((v, k) => v * manda + (suma[k] / n) * (1 - manda)));
}
/** Franjas de color, el nombre con su rastro y rayas de velocidad. También se detiene:
 * de corrido son muchos cuadros. Entrega el lienzo para que quien la lleve lo seque.
 * @type {(g: G, semilla: number) => Generator<G, G>} */
export function* girandoPorPasos(g, semilla) {
  const { ancho, alto } = TEX;
  const o = lienzo(ancho, alto);
  const r = azar(semilla);
  const { data } = g.getImageData(0, 0, ancho, alto);
  yield o;
  for (let y = 0; y < alto; y++) {
    if (y % TANDA === 0) yield o;
    o.fillStyle = renglon(data, y);
    o.fillRect(0, y, ancho, 1);
  }
  const { copias, paso, pesa, y, alto: h } = RASTRO;
  for (let k = copias; k >= 0; k--) {
    const cerca = (1 - k / copias) ** 2;
    o.globalAlpha = k ? pesa[0] + (pesa[1] - pesa[0]) * cerca : RASTRO.cara;
    for (const x of [-k * paso, ancho - k * paso])
      o.drawImage(g.canvas, 0, y, ancho, h, x, y, ancho, h);
    if (k % COPIAS === 0) yield o;
  }
  o.globalAlpha = 1;
  for (let i = 0; i < RAYAS.cuantas; i++) {
    const [x, ry] = [r() * ancho, r() * alto];
    const [l, w] = [rango(r, RAYAS.largo), rango(r, RAYAS.w)];
    const color = r() < RAYAS.papel ? TINTAS.papel : TINTA;
    for (const c of [x, x - ancho])
      trazo(
        o,
        [
          [c, ry],
          [c + l / 2, ry],
          [c + l, ry],
        ],
        w,
        color,
        0,
      );
  }
  return o;
}
/** @type {(g: G, semilla: number) => G} */
export const girando = (g, semilla) => deCorrido(girandoPorPasos(g, semilla));
