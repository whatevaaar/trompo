// La barda pintada como etiqueta de cerillos, y la etiqueta de la cajita.
import * as THREE from "three";
import { lista } from "../base/num.js";
import { azar, rango, una } from "../base/rng.js";
import { MADERA, TINTA, TINTAS, aguada, rojo } from "../piezas/tintas.js";
import { rotula } from "./letras.js";
import {
  disco,
  lienzo,
  polar,
  rayos,
  textura,
  traza,
  VUELTA,
} from "./lienzo.js";
import { achura, grieta, trazo } from "./plumilla.js";
import { entinta, UMBRAL } from "./tinta.js";
/** @import { Azar } from "../base/rng.js" */
/** @import { G, P } from "./lienzo.js" */
/** @import { Pausado } from "./terreno.js" */

/** Cómo es la barda de un lugar: los dos colores de sus rayos, los de abajo de
 * la pintura, si ahí se ven ladrillos, y lo que se pinta antes del letrero.
 * @typedef {{ rayos: { claro: string, oscuro: string }, pelado: string[], ladrillo: boolean, encima?: (g: G, w: number, h: number) => void }} Barda */

const TITULO = "Trompo";
const RAYOS = { n: 28, claro: TINTAS.oro, oscuro: rojo.base };
// Tamaño (cm), lienzo (px), dónde va y a qué altura están el centro de los
// rayos y el letrero.
const BARDA = {
  cm: [64, 40],
  px: [2048, 1280],
  en: [0, 15, -11],
  centro: 0.717,
  letrero: 0.475,
};
const LETRERO = { px: 118, ancho: 430, grueso: 11, fondo: 14 };
/** Lo que ocupa el letrero ya pintado, con su sombra (cm): dos esquinas. */
export const TITULAR = titular();
function titular() {
  const { px, ancho, grueso, fondo } = LETRERO;
  const cm = BARDA.cm[0] / BARDA.px[0];
  const y = BARDA.en[1] + (1 / 2 - BARDA.letrero) * BARDA.cm[1];
  const [dx, dy] = [(ancho / 2 + grueso) * cm, (px / 2 + grueso) * cm];
  const z = BARDA.en[2];
  return [
    { x: -dx, y: y + dy, z },
    { x: dx + fondo * cm, y: y - dy - fondo * cm, z },
  ];
}
const SOL = { radio: 270, papel: 252, puntos: 20, paso: 22, borde: 0.45 };
const PELADO = {
  cuantos: 110,
  y: 0.14,
  // Detrás del trompo (parte del ancho) no hay: parecerían parte de él.
  libre: 0.13,
  tam: [6, 70],
  curva: 4,
  puntas: 13,
  radio: [0.6, 1.3],
  ancho: 1.4,
  // Desde este tamaño se le ven los ladrillos; desde este otro, su sombra.
  ladrillo: 11,
  sombra: 21,
  tinta: [3.5, 8],
};
const LADRILLO = {
  color: MADERA.honda,
  ancho: 52,
  alto: 24,
  junta: 3,
  filas: 9,
};
const SOMBRA = { corre: 0.9, a: 0.7, n: 7, largo: 33, paso: 9, w: 3.5 };
const GRIETAS = { n: 16, y: [0.17, 0.95], largo: [114, 285], w: 6 };
const MUGRE = {
  n: 400,
  ancho: [2, 20],
  alto: [1, 5],
  color: MADERA.vieja,
  cubre: 9,
};

/** El sol de la etiqueta, con sus puntos de imprenta.
 * @type {(g: G, k: number, color: string) => void} */
function sol(g, k, color) {
  disco(g, 0, 0, SOL.radio * k, TINTA);
  disco(g, 2, 2, SOL.papel * k, TINTAS.papel);
  for (let y = -SOL.puntos; y <= SOL.puntos; y++)
    for (let x = -SOL.puntos; x <= SOL.puntos; x++) {
      const lejos = (Math.hypot(x, y) * SOL.paso) / SOL.papel;
      if (lejos < SOL.borde || lejos > 1) continue;
      const q = (lejos - SOL.borde) * SOL.paso * k;
      disco(g, x * SOL.paso * k, y * SOL.paso * k, q, color);
    }
}
/** Los ladrillos que asoman, dentro del recorte ya puesto.
 * @type {(g: G, x: number, y: number) => void} */
function ladrillos(g, x, y) {
  const { color, ancho, alto, junta, filas } = LADRILLO;
  g.fillStyle = color;
  for (let f = 0; f < filas; f++) {
    const fy = y + (f - filas / 2) * alto;
    g.fillRect(x - filas * ancho, fy, 2 * filas * ancho, junta);
    for (let c = -filas; c < filas; c++)
      g.fillRect(x + (c + (f % 2) / 2) * ancho, fy, junta, alto);
  }
}
/** Un pedazo descarapelado.
 * @type {(g: G, r: Azar, x: number, y: number, q: number, b: Barda) => void} */
function pelado(g, r, x, y, q, b) {
  const n = PELADO.puntas;
  /** @type {P[]} */
  const pts = lista(n, (i) => {
    const [dx, dy] = polar(q * rango(r, PELADO.radio), (i * VUELTA) / n);
    return [x + dx * PELADO.ancho, y + dy];
  });
  g.fillStyle = una(r, b.pelado);
  traza(g, pts);
  g.fill();
  if (q < PELADO.ladrillo) return;
  g.save();
  g.clip();
  if (b.ladrillo) ladrillos(g, x, y);
  g.restore();
  pts.forEach((a, i) => {
    const b = pts[(i + 1) % n];
    /** @type {P} */
    const mitad = [(a[0] + b[0]) / 2 + 1, (a[1] + b[1]) / 2];
    trazo(g, [a, mitad, b], rango(r, PELADO.tinta), TINTA, 1 / 2);
  });
  const { corre, ...rayas } = SOMBRA;
  if (q > PELADO.sombra)
    achura(g, r, { x: x + q * corre, y: y + q * corre, ...rayas }, TINTA);
}
/** @type {(b: Barda) => Pausado<G>} */
function* pintada(b) {
  const [w, h] = BARDA.px;
  const g = lienzo(w, h);
  const r = azar(w);
  g.save();
  g.translate(w / 2, h * BARDA.centro);
  rayos(g, w, b.rayos.claro, b.rayos.oscuro, RAYOS.n);
  sol(g, 1, b.rayos.oscuro);
  g.restore();
  yield;
  const { cuantos, tam, curva } = PELADO;
  for (let i = 0; i < cuantos; i++) {
    const y = h * (PELADO.y + (1 - PELADO.y) * Math.sqrt(r()));
    const x = r();
    if (Math.abs(x - 1 / 2) < PELADO.libre) continue;
    pelado(g, r, x * w, y, tam[0] + (tam[1] - tam[0]) * r() ** curva, b);
  }
  yield;
  for (let i = 0; i < GRIETAS.n; i++) {
    const raja = { x: r() * w, y: h * rango(r, GRIETAS.y), a: r() * VUELTA };
    const largo = rango(r, GRIETAS.largo);
    grieta(g, r, { ...raja, largo, w: GRIETAS.w }, TINTA);
  }
  g.fillStyle = aguada(MUGRE.color, MUGRE.cubre);
  for (let i = 0; i < MUGRE.n; i++) {
    const [a, b] = [rango(r, MUGRE.ancho), rango(r, MUGRE.alto)];
    g.fillRect(r() * w, r() * h, a, b);
  }
  b.encima?.(g, w, h);
  yield;
  // El letrero al final: nada lo tapa.
  const letra = /** @type {const} */ ("bloque");
  const cara = TINTAS.papel;
  rotula(g, TITULO, w / 2, h * BARDA.letrero, { ...LETRERO, letra, cara });
  return g;
}
/** @type {(b: Barda) => Pausado<THREE.Mesh>} */
export function* barda(b) {
  const g = yield* pintada(b);
  const m = new THREE.Mesh(
    new THREE.PlaneGeometry(BARDA.cm[0], BARDA.cm[1]),
    entinta(new THREE.MeshLambertMaterial({ map: textura(g) }), UMBRAL.mate),
  );
  m.position.set(BARDA.en[0], BARDA.en[1], BARDA.en[2]);
  m.receiveShadow = true;
  return m;
}

const ETIQUETA = {
  px: [380, 520],
  sol: 0.37,
  centro: 0.7,
  titulo: 0.2,
  letra: { px: 78, ancho: 310, grueso: 9, fondo: 5 },
  marco: { orilla: 15, w: 10 },
};
/** La cara de la caja de cerillos. @type {() => G} */
export function etiqueta() {
  const [w, h] = ETIQUETA.px;
  const { orilla, w: grueso } = ETIQUETA.marco;
  const g = lienzo(w, h);
  g.save();
  g.translate(w / 2, h * ETIQUETA.centro);
  rayos(g, h, RAYOS.claro, RAYOS.oscuro, RAYOS.n);
  sol(g, ETIQUETA.sol, RAYOS.oscuro);
  g.restore();
  const letra = /** @type {const} */ ("bloque");
  const cara = TINTAS.papel;
  const y = h * ETIQUETA.titulo;
  rotula(g, TITULO, w / 2, y, { ...ETIQUETA.letra, letra, cara });
  g.strokeStyle = TINTAS.papel;
  g.lineWidth = grueso;
  g.strokeRect(orilla, orilla, w - 2 * orilla, h - 2 * orilla);
  return g;
}
