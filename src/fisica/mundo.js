// La mesa: gravedad, piso con hoyito y contactos entre trompos (ADR 0006).
// Sin azar ni reloj: el mismo estado da siempre el mismo resultado.
import { largo, mas, menos, por, punto, unidad, vec } from "../base/vec.js";
import { choca } from "./contacto.js";
import { enEje, giro, inclina, ladea, libre } from "./cuerpo.js";
/** @import { Vec } from "../base/vec.js" */
/** @import { Lugar } from "../piezas/catalogo.js" */
/** @import { Toque } from "./contacto.js" */
/** @import { Trompo } from "./cuerpo.js" */

// Pasos por segundo.
const PASOS = 960;
/** Segundos por paso. */
export const DT = 1 / PASOS;
export const G = 981;

export const PISO = {
  // Radio del círculo de gis (cm).
  circulo: 24,
  // Radio de curvatura del hoyito: se nota poco, pero los junta.
  hondonada: 100,
  rebote: 0.25,
  // Fuera del círculo el pavimento es rugoso: gasta más giro.
  rugoso: 3,
  // Lo que frena una panza que rueda en el piso (1/s) y su huella (cm).
  panza: { freno: 2.5, huella: 0.5, roce: 0.4 },
};
// El bordo: una guarnición alrededor de la tierra. Detiene a la panza.
export const BORDO = {
  // Hasta dónde llega el trompo (cm desde el centro).
  radio: 28,
  rebote: 0.6,
  roce: 0.2,
  huella: 0.06,
  // Desde qué golpe (cm/s) lo ladea, cuánto por cada cm/s de más (rad) y hasta
  // dónde (rad). Rodar hasta él no cuesta; estrellarse, sí.
  desde: 40,
  tropieza: 0.0025,
  tope: 0.5,
};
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
 * @property {number} t
 * @property {Golpe[]} golpes  los del último paso
 * @property {Tope[]} topes  contra el bordo, en el último paso
 *
 * @typedef {object} Tope
 * @property {number} i
 * @property {number} fuerza  impulso normal (g·cm/s)
 * @property {Vec} donde
 */

/** @type {(trompos: Trompo[]) => Mundo} */
export const mundo = (trompos) => ({ trompos, t: 0, golpes: [], topes: [] });

/** Altura del piso: una hondonada hasta el bordo; de ahí en fuera, plano.
 * @type {(x: number, z: number) => number} */
export const alturaPiso = (x, z) =>
  Math.min(x * x + z * z, BORDO.radio ** 2) / (2 * PISO.hondonada);
/** @type {(x: number, z: number) => Vec} */
const normalPiso = (x, z) =>
  unidad(vec(-x / PISO.hondonada, 1, -z / PISO.hondonada));
/** @type {(p: Vec) => boolean} */
export const afuera = (p) => Math.hypot(p.x, p.z) > PISO.circulo;
/** @type {(t: Trompo) => boolean} */
export const detenido = (t) => Math.abs(giro(t)) < DETENIDO;

// Desde qué altura de la punta (cm) ya no toca el piso.
const DESPEGA = 0.5;
/** @type {(t: Trompo) => boolean} */
export function enElAire(t) {
  const p = enEje(t, 0);
  return p.y - alturaPiso(p.x, p.z) > DESPEGA;
}

/** @type {(t: Trompo) => void} */
function pisa(t) {
  for (const { z, r, lugar } of t.forma.esferas) {
    const c = enEje(t, z);
    const n = normalPiso(c.x, c.z);
    const hondo = r - (c.y - alturaPiso(c.x, c.z)) * n.y;
    if (hondo < 0) continue;
    const punta = lugar === "punta";
    const { huella, roce } = punta ? t.forma.pisa : PISO.panza;
    const jn = choca(t, null, {
      donde: mas(c, n, -r),
      n,
      hondo,
      roce,
      rebote: PISO.rebote,
      huella: huella * (afuera(c) ? PISO.rugoso : 1) * (punta ? t.gasta : 1),
    });
    if (jn && !punta) t.L = por(t.L, 1 - PISO.panza.freno * DT);
  }
}

/** Contra el bordo: rebota, y el golpe lo ladea hacia afuera.
 * @type {(m: Mundo, i: number) => void} */
function topa(m, i) {
  const t = m.trompos[i];
  for (const { z, r } of t.forma.esferas) {
    const c = enEje(t, z);
    const lejos = Math.hypot(c.x, c.z);
    const hondo = lejos + r - BORDO.radio;
    if (hondo < 0) continue;
    const n = vec(-c.x / lejos, 0, -c.z / lejos);
    const donde = mas(c, n, -r);
    const fuerza = choca(t, null, { donde, n, hondo, ...BORDO });
    if (!fuerza) continue;
    m.topes.push({ i, fuerza, donde });
    const sobra = Math.max(0, fuerza / t.forma.masa - BORDO.desde);
    const ang = Math.min(BORDO.tope, sobra * BORDO.tropieza);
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
  m.trompos.forEach((t, i) => t.dentro && topa(m, i));
  for (const t of vivos) {
    pisa(t);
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
