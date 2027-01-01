// Los cerillos del menú, la llama y la lija donde se raspan.
import * as THREE from "three";
import { OFICIOS, oro, papel, rojo, tinta } from "../../piezas/tintas.js";
import { azar, rango } from "../../base/rng.js";
import { TONO } from "../bulto.js";
import { disco } from "../lienzo.js";
import { en, escribe, traza } from "./cosas.js";
/** @import { Pieza } from "../bulto.js" */
/** @import { Dibuja } from "./cosas.js" */

const { juega, peligro, fondo, texto } = OFICIOS;

const PALO = 0.42;
// La cabeza: radio y altura.
const CABEZA = [
  [0, -0.55],
  [0.3, -0.5],
  [0.42, 0.05],
  [0.46, 0.4],
  [0.3, 0.78],
  [0, 0.9],
];
/** Un cerillo parado en el origen; `ladea` (rad), hacia la izquierda.
 * @type {(largo: number, o?: { ladea?: number, baja?: number, color?: string }) => Pieza[]} */
export function cerillo(
  largo,
  { ladea = 0, baja = 0, color = rojo.base } = {},
) {
  const [s, c] = [Math.sin(ladea), Math.cos(ladea)];
  /** @type {(k: number) => number[]} */
  const a = (k) => [-s * largo * k, c * largo * k - baja, 0];
  const gira = [0, 0, ladea];
  return [
    { caja: [PALO, largo, PALO], en: a(1 / 2), gira, color: TONO.palo },
    { torno: CABEZA, en: a(1), gira, color },
  ];
}

// Las lenguas, de afuera a adentro: su tamaño y su tinta.
const LENGUAS = [
  { k: 1.13, color: tinta.base },
  { k: 1, color: rojo.base },
  { k: 0.74, color: oro.base },
  { k: 0.42, color: papel.base },
];
const LLAMA = { ancho: 0.36, separa: 0.02, lados: 14 };
// Media lengua y la otra: tiradores y punta, en partes de lo ancho y lo alto.
const LENGUA = [
  [1.5, -0.4, 0.9, 0.45, 0.1, 1],
  [-0.2, 0.55, -1.7, 0.3, 0, 0],
];
/** Una llama de papel, siempre de frente, con su base en el origen.
 * @type {(alto: number) => THREE.Group} */
export function llama(alto) {
  const g = new THREE.Group();
  LENGUAS.forEach(({ k, color }, i) => {
    const [h, w] = [alto * k, alto * k * LLAMA.ancho];
    const s = new THREE.Shape();
    s.moveTo(0, -w / 2);
    const [ida, vuelta] = LENGUA;
    s.bezierCurveTo(
      ida[0] * w,
      ida[1] * w,
      ida[2] * w,
      ida[3] * h,
      ida[4] * w,
      h,
    );
    s.bezierCurveTo(
      vuelta[0] * w,
      vuelta[1] * h,
      vuelta[2] * w,
      vuelta[3] * h,
      0,
      -w / 2,
    );
    const m = new THREE.Mesh(
      new THREE.ShapeGeometry(s, LLAMA.lados),
      new THREE.MeshBasicMaterial({
        color,
        toneMapped: false,
        side: THREE.DoubleSide,
      }),
    );
    m.position.z = i * LLAMA.separa;
    g.add(m);
  });
  g.visible = false;
  return g;
}

const LIJA = {
  // El grano: cuántos por cm², su tamaño y cuáles brillan.
  granos: 26,
  radio: [0.025, 0.075],
  brilla: 0.16,
  semilla: 12,
  marco: { orilla: 0.12, w: 0.22, dentro: 0.32, fino: 0.07 },
  // Dónde van la palabra y las flechas, en partes de lo ancho.
  letra: { x: 0.345, px: 0.5, ancho: 0.53, grueso: 0.2, macizo: 0.2 },
  flechas: { x: 0.735, aparta: 0.72, k: 0.13, cuantas: 3, w: 0.17 },
};
const FLECHA = "M.42 -1L0 0L.42 1L.72 1L.3 0L.72 -1Z";
/** La lija, roja porque es jugar. Las flechas dicen para dónde se raspa.
 * @type {(dice: string) => Dibuja} */
export const lija = (dice) => (g, w, h) => {
  const { granos, radio, brilla, marco, letra, flechas } = LIJA;
  const r = azar(LIJA.semilla);
  g.fillStyle = juega;
  g.fillRect(0, 0, w, h);
  for (let i = 0; i < granos * w * h; i++)
    disco(
      g,
      r() * w,
      r() * h,
      rango(r, radio),
      r() < brilla ? rojo.luz : peligro,
    );
  g.strokeStyle = texto;
  g.lineWidth = marco.w;
  const { orilla, dentro, fino } = marco;
  g.strokeRect(orilla, orilla, w - 2 * orilla, h - 2 * orilla);
  g.strokeStyle = fondo;
  g.lineWidth = fino;
  g.strokeRect(dentro, dentro, w - 2 * dentro, h - 2 * dentro);
  escribe(g, dice, w * letra.x, h / 2, {
    ...letra,
    px: h * letra.px,
    ancho: w * letra.ancho,
    color: fondo,
    letra: "bloque",
  });
  const k = h * flechas.k;
  for (let i = 0; i < flechas.cuantas; i++)
    en(g, w * flechas.x - i * flechas.aparta, h / 2, 1, k, () =>
      traza(g, [[FLECHA, fondo, texto, flechas.w]]),
    );
};
