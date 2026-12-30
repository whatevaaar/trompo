// La silueta de un trompo torneado: clavo, cono con surcos para la cuerda,
// panza y cabeza. Es solo dibujo: la física toca con las esferas de la forma.
import * as THREE from "three";
import { lista } from "../base/num.js";
import { polar } from "./lienzo.js";
/** @import { Forma } from "../piezas/catalogo.js" */
/** @import { P } from "./lienzo.js" */

const LADOS = 64;
const CONO = {
  // Dónde empieza la madera entre el clavo y la panza, y su grueso mínimo (cm).
  arranca: 0.5,
  aire: 0.15,
  cuello: 0.42,
  punta: 0.8,
  labio: 0.06,
  // Ángulo de la panza donde acaba el cono y qué tan recto sube.
  hasta: -0.3,
  curva: 0.86,
};
const SURCO = { hondo: 0.15, vueltas: 6, pasos: 6, hasta: 0.82 };
const PANZA = { pasos: 26, boca: 0.82 };
const CABEZA = {
  hundida: 0.05,
  cuello: 0.78,
  sube: 0.12,
  canto: 0.1,
  esquina: 6,
  cara: 10,
  alto: 0.2,
};
const CLAVO = { pasos: 8, espiga: 0.62 };

/** @type {(f: Forma) => { cuerpo: P[], cabeza: P[], clavo: P[] }} */
export function silueta({ esferas: [punta, panza], cara }) {
  const libre = (panza.z - panza.r - punta.z) * CONO.arranca;
  const y0 = punta.z + Math.max(CONO.aire, libre);
  const r0 = Math.max(CONO.cuello, punta.r * CONO.punta);
  const [r1, alza] = polar(panza.r, CONO.hasta);
  const y1 = panza.z + alza;
  const n = SURCO.vueltas * SURCO.pasos;
  const cono = lista(n, (i) => {
    const t = i / n;
    const onda = (1 - Math.cos((t * n * 2 * Math.PI) / SURCO.pasos)) / 2;
    const hondo = t < SURCO.hasta ? SURCO.hondo * onda : 0;
    const r = r0 + (r1 - r0) * t ** CONO.curva - hondo;
    return /** @type {P} */ ([r, y0 + CONO.labio + (y1 - y0 - CONO.labio) * t]);
  });
  const boca = Math.acos(Math.min(1, (cara.r * PANZA.boca) / panza.r));
  const arco = lista(PANZA.pasos + 1, (i) => {
    const a = CONO.hasta + ((boca - CONO.hasta) * i) / PANZA.pasos;
    const [r, y] = polar(panza.r, a);
    return /** @type {P} */ ([r, panza.z + y]);
  });
  return {
    cuerpo: [[0, y0], [r0, y0], ...cono, ...arco],
    cabeza: cabeza(cara, panza.z + panza.r * Math.sin(boca)),
    clavo: clavo(punta, y0, r0),
  };
}
/** @type {(cara: Forma["cara"], base: number) => P[]} */
function cabeza({ r, z, curva }, base) {
  const { canto, esquina } = CABEZA;
  const borde = Math.max(base + CABEZA.alto, z + curva * r * r - canto);
  /** @type {P[]} */
  const labio = lista(esquina + 1, (i) => {
    const [x, y] = polar(canto, (i * Math.PI) / 2 / esquina);
    return [r - canto + x, borde + y];
  });
  /** @type {P[]} */
  const tapa = lista(CABEZA.cara, (i) => {
    const q = (r - canto) * (1 - (i + 1) / CABEZA.cara);
    return [q, z + curva * q * q];
  });
  return [
    [r * PANZA.boca, base - CABEZA.hundida],
    [r * CABEZA.cuello, base + CABEZA.sube],
    ...labio,
    ...tapa,
  ];
}
/** @type {(punta: { z: number, r: number }, y0: number, r0: number) => P[]} */
function clavo({ z, r }, y0, r0) {
  /** @type {P[]} */
  const bola = lista(CLAVO.pasos + 1, (i) => {
    const [x, y] = polar(r, ((i / CLAVO.pasos - 1) * Math.PI) / 2);
    return [x, z + y];
  });
  return [...bola, [Math.max(r, r0 * CLAVO.espiga), y0], [0, y0]];
}
/** Tornea un perfil. La altura del dibujo sigue lo largo del perfil, para que
 * no se estire. @type {(pts: P[]) => THREE.LatheGeometry} */
export function tornea(pts) {
  const g = new THREE.LatheGeometry(
    pts.map(([r, y]) => new THREE.Vector2(Math.max(0, r), y)),
    LADOS,
  );
  let largo = 0;
  const hasta = pts.map(([r, y], i) => {
    const [ar, ay] = pts[Math.max(0, i - 1)];
    return (largo += Math.hypot(r - ar, y - ay));
  });
  const { uv } = g.attributes;
  for (let i = 0; i < uv.count; i++) uv.setY(i, hasta[i % pts.length] / largo);
  return g;
}
