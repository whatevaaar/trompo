// Contactos por impulso (ADR 0006): normal, fricción de Coulomb y el roce de
// pivotar. Todos quitan energía o la pasan de un trompo a otro.
import { cruz, largo, mas, menos, por, punto } from "../base/vec.js";
import { empuja, entreInercia, omega, velEn } from "./cuerpo.js";
/** @import { Vec } from "../base/vec.js" */
/** @import { Trompo } from "./cuerpo.js" */

/**
 * @typedef {object} Toque
 * @property {Vec} donde
 * @property {Vec} n       normal, hacia `a`
 * @property {number} hondo  cuánto se encajan
 * @property {number} roce
 * @property {number} rebote
 * @property {number} huella  radio del contacto que pivota
 */

const SEPARA = {
  // Parte del encaje que se corrige por paso, y lo que se deja (cm).
  parte: 0.2,
  deja: 0.002,
  // Por debajo de esta velocidad (cm/s) un contacto no rebota.
  quieto: 12,
};
// El radio medio de un disco que pivota.
const DISCO = 0.667;
const NADA = 1e-9;

/** 1/masa efectiva en la dirección d. @type {(t: Trompo, r: Vec, d: Vec) => number} */
const blando = (t, r, d) =>
  1 / t.forma.masa + punto(d, cruz(entreInercia(t, cruz(r, d)), r));
/** @type {(t: Trompo, n: Vec) => number} */
const blandoGiro = (t, n) => punto(n, entreInercia(t, n));

/** Resuelve un contacto de `a` contra `b` (o el piso, null).
 * → el impulso normal, 0 si se separan.
 * @type {(a: Trompo, b: Trompo | null, q: Toque) => number} */
export function choca(a, b, q) {
  const { n } = q;
  const ra = menos(q.donde, a.pos);
  const rb = b ? menos(q.donde, b.pos) : ra;
  const relativa = () => (b ? menos(velEn(a, ra), velEn(b, rb)) : velEn(a, ra));
  /** @type {(d: Vec) => number} */
  const k = (d) => blando(a, ra, d) + (b ? blando(b, rb, d) : 0);
  /** @type {(J: Vec) => void} */
  const da = (J) => {
    empuja(a, ra, J);
    if (b) empuja(b, rb, por(J, -1));
  };

  separa(a, b, q);
  const vn = punto(relativa(), n);
  if (vn >= 0) return 0;
  const e = vn < -SEPARA.quieto ? q.rebote : 0;
  const jn = (-vn * (1 + e)) / k(n);
  da(por(n, jn));

  const v = relativa();
  const vt = mas(v, n, -punto(v, n));
  const s = largo(vt);
  if (s > NADA) {
    const d = por(vt, -1 / s);
    da(por(d, Math.min(q.roce * jn, s / k(d))));
  }
  pivota(a, b, q, jn);
  return jn;
}

/** @type {(a: Trompo, b: Trompo | null, q: Toque) => void} */
function separa(a, b, q) {
  const sobra = q.hondo - SEPARA.deja;
  if (sobra <= 0) return;
  const parte = b ? b.forma.masa / (a.forma.masa + b.forma.masa) : 1;
  const mueve = sobra * SEPARA.parte;
  a.pos = mas(a.pos, q.n, mueve * parte);
  if (b) b.pos = mas(b.pos, q.n, -mueve * (1 - parte));
}

/** El roce de girar sobre el mismo punto: así se gasta un trompo dormido.
 * @type {(a: Trompo, b: Trompo | null, q: Toque, jn: number) => void} */
function pivota(a, b, q, jn) {
  const { n } = q;
  const w = punto(omega(a), n) - (b ? punto(omega(b), n) : 0);
  const k = blandoGiro(a, n) + (b ? blandoGiro(b, n) : 0);
  const tope = q.roce * jn * q.huella * DISCO;
  const j = -Math.sign(w) * Math.min(tope, Math.abs(w) / k);
  a.L = mas(a.L, n, j);
  if (b) b.L = mas(b.L, n, -j);
}
