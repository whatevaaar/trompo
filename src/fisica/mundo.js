// La mesa: gravedad, el piso del lugar y contactos entre trompos (ADR 0006).
// Sin azar ni reloj: el mismo estado da siempre el mismo resultado.
import { largo, mas, menos, por, punto, unidad, vec } from "../base/vec.js";
import { choca } from "./contacto.js";
import { enEje, giro, inclina, ladea, libre } from "./cuerpo.js";
import { CERCADO, PISO, alturaPiso, apoya } from "./relieve.js";
/** @import { Vec } from "../base/vec.js" */
/** @import { Lugar } from "../piezas/catalogo.js" */
/** @import { Toque } from "./contacto.js" */
/** @import { Trompo } from "./cuerpo.js" */
/** @import { BORDO, Relieve } from "./relieve.js" */

export { BORDO, PISO, alturaPiso } from "./relieve.js";

// Pasos por segundo.
const PASOS = 960;
/** Segundos por paso. */
export const DT = 1 / PASOS;
export const G = 981;

// Trompo contra trompo.
export const CHOQUE = { roce: 0.12, rebote: 0.55, huella: 0.06 };
// Aire: par = aire · r⁴ · ω (g·cm²/s²).
const AIRE = 0.06;
/** Por debajo de este giro (rad/s) un trompo ya se detuvo. */
export const DETENIDO = 14;

/**
 * @typedef {object} Golpe
 * @property {number} a   índice del que pega (el de la normal)
 * @property {number} b
 * @property {Lugar} conA  con qué pieza toca cada uno
 * @property {Lugar} conB
 * @property {number} fuerza  impulso normal (g·cm/s)
 * @property {Vec} donde
 * @property {Vec} n
 *
 * @typedef {object} Mundo
 * @property {Trompo[]} trompos
 * @property {Relieve} relieve  el piso y su orilla
 * @property {number} t
 * @property {Golpe[]} golpes  los del último paso
 * @property {Tope[]} topes  contra el bordo, en el último paso
 *
 * @typedef {object} Tope
 * @property {number} i
 * @property {number} fuerza  impulso normal (g·cm/s)
 * @property {Vec} donde
 */

/** @type {(trompos: Trompo[], relieve?: Relieve) => Mundo} */
export const mundo = (trompos, relieve = CERCADO) => ({
  trompos,
  relieve,
  t: 0,
  golpes: [],
  topes: [],
});

/** @type {(t: Trompo) => boolean} */
export const detenido = (t) => Math.abs(giro(t)) < DETENIDO;

// Desde qué altura de la punta (cm) ya no toca el piso.
const DESPEGA = 0.5;
/** @type {(t: Trompo, rel?: Relieve) => boolean} */
export function enElAire(t, rel) {
  const p = enEje(t, 0);
  return p.y - alturaPiso(p.x, p.z, rel) > DESPEGA;
}

/** @type {(t: Trompo, rel: Relieve) => void} */
function pisa(t, rel) {
  let toca = false;
  for (const { z, r, lugar } of t.forma.esferas) {
    const c = enEje(t, z);
    const q = apoya(c, r, rel);
    if (!q) continue;
    toca = true;
    const punta = lugar === "punta";
    const { huella, roce } = punta ? t.forma.pisa : PISO.panza;
    const rugoso = Math.hypot(c.x, c.z) > rel.circulo ? PISO.rugoso : 1;
    const jn = choca(t, null, {
      ...q,
      roce,
      rebote: PISO.rebote,
      huella: huella * rugoso * (punta ? t.gasta : 1),
    });
    if (jn && !punta) t.L = por(t.L, 1 - PISO.panza.freno * DT);
  }
  const { franja } = rel;
  if (!toca || !franja) return;
  if (Math.hypot(t.pos.x, t.pos.z) < franja.desde) return;
  const queda = 1 - franja.frena * DT;
  t.vel.x *= queda;
  t.vel.z *= queda;
}

/** Contra el bordo: rebota, y el golpe lo ladea hacia afuera.
 * @type {(m: Mundo, i: number, bordo: typeof BORDO) => void} */
function topa(m, i, bordo) {
  const t = m.trompos[i];
  for (const { z, r } of t.forma.esferas) {
    const c = enEje(t, z);
    const lejos = Math.hypot(c.x, c.z);
    const hondo = lejos + r - bordo.radio;
    if (hondo < 0) continue;
    const n = vec(-c.x / lejos, 0, -c.z / lejos);
    const donde = mas(c, n, -r);
    const fuerza = choca(t, null, { donde, n, hondo, ...bordo });
    if (!fuerza) continue;
    m.topes.push({ i, fuerza, donde });
    const sobra = Math.max(0, fuerza / t.forma.masa - bordo.desde);
    const ang = Math.min(bordo.tope, sobra * bordo.tropieza);
    ladea(t, vec(-n.z, 0, n.x), ang);
  }
}

/** La punta de `a` sobre la cara de `b`: la cara es un paraboloide.
 * @type {(a: Trompo, b: Trompo) => Toque | null} */
export function encima(a, b) {
  const { r, z } = a.forma.esferas[0];
  const { cara } = b.forma;
  const c = enEje(a, z);
  const d = menos(c, enEje(b, cara.z));
  const s = punto(d, b.eje);
  const radial = mas(d, b.eje, -s);
  const rho = largo(radial);
  if (rho > cara.r || s < -cara.r || s > cara.r) return null;
  const n = unidad(mas(b.eje, radial, 2 * -cara.curva), b.eje);
  const hondo = r - (s - cara.curva * rho * rho) * punto(n, b.eje);
  if (hondo < 0) return null;
  return {
    donde: mas(c, n, -r),
    n,
    hondo,
    ...CHOQUE,
    huella: a.forma.pisa.huella,
  };
}

/** @type {(m: Mundo, i: number, j: number) => void} */
function entreDos(m, i, j) {
  const a = m.trompos[i];
  const b = m.trompos[j];
  if (largo(menos(a.pos, b.pos)) > a.forma.alto + b.forma.alto) return;
  /** @type {(i: number, j: number, conA: Lugar, conB: Lugar, q: Toque) => void} */
  const pega = (i, j, conA, conB, q) => {
    const fuerza = choca(m.trompos[i], m.trompos[j], q);
    if (fuerza)
      m.golpes.push({ a: i, b: j, conA, conB, fuerza, donde: q.donde, n: q.n });
  };
  const ab = encima(a, b);
  const ba = encima(b, a);
  if (ab) pega(i, j, "punta", "cabeza", ab);
  if (ba) pega(j, i, "punta", "cabeza", ba);
  for (const p of a.forma.esferas)
    for (const q of b.forma.esferas) {
      // La punta sobre la cara ya se resolvió arriba.
      if (ab && p.lugar === "punta") continue;
      if (ba && q.lugar === "punta") continue;
      const cb = enEje(b, q.z);
      const d = menos(enEje(a, p.z), cb);
      const hondo = p.r + q.r - largo(d);
      if (hondo < 0) continue;
      const n = unidad(d);
      const donde = mas(cb, n, q.r);
      pega(i, j, p.lugar, q.lugar, { donde, n, hondo, ...CHOQUE });
    }
}

/** Avanza un paso. @type {(m: Mundo) => void} */
export function paso(m) {
  m.golpes = [];
  m.topes = [];
  const vivos = m.trompos.filter((t) => t.dentro);
  for (const t of vivos) {
    t.vel.y -= G * DT;
    const { radio, giro: I } = t.forma;
    t.L = por(t.L, 1 - ((AIRE * (radio * radio) ** 2) / I) * DT);
  }
  for (let i = 0; i < m.trompos.length; i++)
    for (let j = i + 1; j < m.trompos.length; j++)
      if (m.trompos[i].dentro && m.trompos[j].dentro) entreDos(m, i, j);
  const { bordo } = m.relieve;
  if (bordo) m.trompos.forEach((t, i) => t.dentro && topa(m, i, bordo));
  for (const t of vivos) {
    pisa(t, m.relieve);
    libre(t, DT);
  }
  m.t += DT;
}

/** Lo que se ve de un trompo sin barra de vida.
 * @type {(t: Trompo) => "dormido" | "cabecea" | "bambolea" | "cae" | "detenido"} */
export function semblante(t) {
  if (detenido(t)) return "detenido";
  const a = inclina(t);
  if (a < SEMBLANTE.dormido) return "dormido";
  if (a < SEMBLANTE.cabecea) return "cabecea";
  return a < SEMBLANTE.bambolea ? "bambolea" : "cae";
}
// Hasta qué inclinación (rad) dura cada semblante.
const SEMBLANTE = { dormido: 0.07, cabecea: 0.25, bambolea: 0.7 };
