// Manos simuladas: el rival del juego y las del arnés de balance (ADR 0009).
// Deciden con lo mismo que ve una persona y su error es el de la mano.
import { normal } from "../base/rng.js";
import { entre } from "../base/num.js";
import { giro, inclina } from "../fisica/cuerpo.js";
import { PISO } from "../fisica/mundo.js";
import { MANO, recoge, respinga, sePuedeRecoger } from "./habilidades.js";
import { giroDeSalida } from "./lanzar.js";
/** @import { Azar } from "../base/rng.js" */
/** @import { Lado, Ronda } from "./ronda.js" */
/** @import { Tiro } from "./lanzar.js" */

/**
 * @typedef {object} Mano
 * @property {number} tino    error al apuntar (cm, una desviación)
 * @property {[number, number]} jalon   media y desviación
 * @property {[number, number]} fuerza  entre cuánto y cuánto
 * @property {number} adelanta  0 a 1: cuánto prevé a dónde irá el rival
 * @property {"nunca" | "azar" | "bien"} usa  cómo usa las habilidades
 * @property {number} reflejo   probabilidad de acertar un respingo
 */

/** @type {Record<"novato" | "aprendiz" | "experto", Mano>} */
export const MANOS = {
  novato: {
    tino: 6,
    jalon: [0.3, 0.25],
    fuerza: [0, 1],
    adelanta: 0,
    usa: "nunca",
    reflejo: 0,
  },
  aprendiz: {
    tino: 3,
    jalon: [0.65, 0.2],
    fuerza: [0.3, 0.9],
    adelanta: 0.4,
    usa: "bien",
    reflejo: 0.25,
  },
  experto: {
    tino: 1.1,
    jalon: [0.92, 0.07],
    fuerza: [0.75, 1],
    adelanta: 0.9,
    usa: "bien",
    reflejo: 0.6,
  },
};
/** Cada cuánto decide una mano (s). */
export const PIENSA = 0.1;
const JUICIO = {
  // Cuánto tarda un tiro en caer, para adelantarse (s).
  vuelo: 0.27,
  // Endereza al pasar de `alta` y suelta al bajar de `baja` (rad), mientras
  // le quede esta parte del giro.
  alta: 0.2,
  baja: 0.08,
  giro: 0.35,
  // Recoge si se inclina más que esto o si el rival está así de cerca (cm).
  recoge: 0.42,
  // Qué tan seguido aprieta algo quien usa las habilidades al azar.
  azar: { aprieta: 0.12, suelta: 0.3, respingo: 0.03, mano: 0.03 },
  // Un choque así de próximo (cm entre centros, de más) pide respingo.
  cerca: 0.6,
};

/** Dónde apunta: al rival si ya está en la mesa, y si no, al centro.
 * @type {(r: Ronda, i: number, m: Mano, rand: Azar, tarda: number) => { x: number, z: number }} */
function meta(r, i, m, rand, tarda) {
  const o = r.lados[1 - i];
  const { pos, vel } = o.trompo;
  const hay = o.lanzado && o.trompo.dentro;
  const s = tarda * m.adelanta;
  const x = (hay ? pos.x + vel.x * s : 0) + normal(rand) * m.tino;
  const z = (hay ? pos.z + vel.z * s : 0) + normal(rand) * m.tino;
  const k = Math.min(1, PISO.circulo / (Math.hypot(x, z) || 1));
  return { x: x * k, z: z * k };
}

/** @type {(r: Ronda, i: number, m: Mano, rand: Azar) => Tiro} */
export function tiroDe(r, i, m, rand) {
  const [bajo, alto] = m.fuerza;
  return {
    ...meta(r, i, m, rand, JUICIO.vuelo),
    fuerza: bajo + (alto - bajo) * rand(),
    jalon: entre(m.jalon[0] + normal(rand) * m.jalon[1], 0, 1),
    mano: 1,
    ladeo: rand() * 2 * Math.PI,
  };
}

/** Lo que hace la mano cada PIENSA segundos.
 * @type {(r: Ronda, i: number, m: Mano, rand: Azar) => void} */
export function piensa(r, i, m, rand) {
  const l = r.lados[i];
  if (m.usa === "nunca" || !l.trompo.dentro) return;
  if (m.usa === "azar") return alAzar(r, i, m, rand);
  const a = inclina(l.trompo);
  const queda = Math.abs(giro(l.trompo)) / giroDeSalida(l.trompo, 1);
  if (queda < JUICIO.giro) l.aprieta = false;
  else if (a > JUICIO.alta) l.aprieta = true;
  else if (a < JUICIO.baja) l.aprieta = false;

  if (a > JUICIO.recoge && sePuedeRecoger(l)) recogeCon(r, i, m, rand);
  else if (vaAChocar(r, l) && l.puede.respingo && rand() < m.reflejo)
    respinga(r, i);
}
/** @type {(r: Ronda, i: number, m: Mano, rand: Azar) => void} */
function recogeCon(r, i, m, rand) {
  const { x, z } = meta(r, i, m, rand, MANO.tarda);
  recoge(r, i, x, z);
}
/** @type {(r: Ronda, l: Lado) => boolean} */
function vaAChocar(r, l) {
  const o = r.lados.find((q) => q !== l);
  if (!o?.trompo.dentro) return false;
  const [a, b] = [l.trompo, o.trompo];
  const dx = b.pos.x - a.pos.x;
  const dz = b.pos.z - a.pos.z;
  const d = Math.hypot(dx, dz);
  const acerca = ((a.vel.x - b.vel.x) * dx + (a.vel.z - b.vel.z) * dz) / d;
  return d < a.forma.radio + b.forma.radio + JUICIO.cerca && acerca > 0;
}
/** @type {(r: Ronda, i: number, m: Mano, rand: Azar) => void} */
function alAzar(r, i, m, rand) {
  const l = r.lados[i];
  const p = JUICIO.azar;
  l.aprieta = rand() < (l.aprieta ? 1 - p.suelta : p.aprieta);
  if (rand() < p.respingo) respinga(r, i);
  if (rand() < p.mano) recogeCon(r, i, m, rand);
}
