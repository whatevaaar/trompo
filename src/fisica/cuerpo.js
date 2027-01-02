// Un trompo como cuerpo rígido simétrico en 3D (ADR 0006).
//
// Se guarda el momento angular L y no la velocidad angular: con él, el
// movimiento libre es exacto (el eje gira alrededor de L), y la precesión, la
// nutación y el trompo dormido salen solos, sin fuerzas inventadas.
import {
  ARRIBA,
  cruz,
  gira,
  largo,
  mas,
  por,
  punto,
  unidad,
  vec,
} from "../base/vec.js";
/** @import { Vec } from "../base/vec.js" */
/** @import { Forma } from "../piezas/catalogo.js" */

/**
 * @typedef {object} Trompo
 * @property {Forma} forma
 * @property {Vec} pos   centro de masa
 * @property {Vec} vel
 * @property {Vec} eje   unitario, de la punta a la cabeza
 * @property {Vec} L     momento angular, en el centro de masa
 * @property {number} fase  ángulo del dibujo alrededor del eje
 * @property {number} gasta  cuánto más raspa su punta: 1, lo normal
 * @property {number} ancla  cuántas veces más pesa si otro le pega de lado
 * @property {number} lastre  cuántas veces su peso cuenta al chocar de lado con otro
 * @property {boolean} dentro  ya está en la mesa
 */

/** @type {(forma: Forma) => Trompo} */
export const trompo = (forma) => ({
  forma,
  pos: vec(0, forma.cm, 0),
  vel: vec(),
  eje: vec(0, 1, 0),
  L: vec(),
  fase: 0,
  gasta: 1,
  ancla: 1,
  lastre: 1,
  dentro: true,
});

/** I⁻¹·v. @type {(t: Trompo, v: Vec) => Vec} */
export function entreInercia(t, v) {
  const { giro, vuelco } = t.forma;
  return mas(
    por(v, 1 / vuelco),
    t.eje,
    punto(v, t.eje) * (1 / giro - 1 / vuelco),
  );
}
/** Velocidad angular. @type {(t: Trompo) => Vec} */
export const omega = (t) => entreInercia(t, t.L);
/** Giro alrededor del eje, con signo. @type {(t: Trompo) => number} */
export const giro = (t) => punto(t.L, t.eje) / t.forma.giro;
/** Inclinación en radianes: 0, dormido. @type {(t: Trompo) => number} */
export const inclina = (t) => Math.acos(Math.min(1, Math.max(-1, t.eje.y)));
/** Un punto del eje, a z de la punta. @type {(t: Trompo, z: number) => Vec} */
export const enEje = (t, z) => mas(t.pos, t.eje, z - t.forma.cm);

/** Pone el giro del eje sin tocar lo demás. @type {(t: Trompo, w: number) => void} */
export function ponGiro(t, w) {
  t.L = mas(t.L, t.eje, (w - giro(t)) * t.forma.giro);
}

/** Gira el eje y su momento juntos: lo inclina sin frenarlo.
 * @type {(t: Trompo, k: Vec, ang: number) => void} */
export function ladea(t, k, ang) {
  t.eje = unidad(gira(t.eje, k, ang));
  t.L = gira(t.L, k, ang);
}
/** El eje de giro que lo inclina más. @type {(t: Trompo) => Vec} */
export const haciaAfuera = (t) => unidad(cruz(ARRIBA, t.eje), vec(1, 0, 0));
/** Que no quede más derecho que esto (rad): frenarlo lo endereza solo, porque
 * le quita la vuelta que lo ladea. @type {(t: Trompo, ang: number) => void} */
export const noEndereza = (t, ang) =>
  ladea(t, haciaAfuera(t), Math.max(0, ang - inclina(t)));
/** Impulso J en el punto a `r` del centro. @type {(t: Trompo, r: Vec, J: Vec) => void} */
export function empuja(t, r, J) {
  t.vel = mas(t.vel, J, 1 / t.forma.masa);
  t.L = mas(t.L, cruz(r, J));
}
/** Velocidad del punto a `r` del centro. @type {(t: Trompo, r: Vec) => Vec} */
export const velEn = (t, r) => mas(t.vel, cruz(omega(t), r));

/** Un paso libre: el eje precede alrededor de L. @type {(t: Trompo, dt: number) => void} */
export function libre(t, dt) {
  t.pos = mas(t.pos, t.vel, dt);
  t.fase += giro(t) * dt;
  const l = largo(t.L);
  if (!l) return;
  t.eje = unidad(gira(t.eje, por(t.L, 1 / l), (l / t.forma.vuelco) * dt));
}

/** Cinética más potencial, para las pruebas. @type {(t: Trompo, g: number) => number} */
export const energia = (t, g) =>
  (t.forma.masa * punto(t.vel, t.vel)) / 2 +
  punto(t.L, omega(t)) / 2 +
  t.forma.masa * g * t.pos.y;
