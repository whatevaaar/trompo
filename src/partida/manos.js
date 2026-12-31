// Manos simuladas: el rival del juego y las del arnés de balance (ADR 0009).
// Deciden con lo mismo que ve una persona y su error es el de la mano.
import { normal } from "../base/rng.js";
import { entre } from "../base/num.js";
import { giro, inclina } from "../fisica/cuerpo.js";
import { PISO, alturaPiso } from "../fisica/mundo.js";
import { ROTA } from "./dano.js";
import { EMBESTIDA, embiste } from "./embestida.js";
import { MANO, recoge, sePuedeRecoger } from "./habilidades.js";
import { JALON, giroNominal } from "./lanzar.js";
/** @import { Azar } from "../base/rng.js" */
/** @import { Ronda } from "./ronda.js" */
/** @import { Tiro } from "./lanzar.js" */

/**
 * @typedef {object} Mano
 * @property {number} tino    error al apuntar (cm, una desviación)
 * @property {[number, number]} jalon   rapidez: media y desviación
 * @property {number} madre   qué tan seguido escoge jalar con madre
 * @property {[number, number]} fuerza  entre cuánto y cuánto
 * @property {number} adelanta  0 a 1: cuánto prevé a dónde irá el rival
 * @property {"nunca" | "azar" | "bien"} usa  cómo cuida a su trompo
 * @property {"nunca" | "siempre" | "bien"} embiste
 * @property {number} pulso   error del latigazo (rad, una desviación)
 * @property {number} reflejo   probabilidad de aprovechar una ocasión, cada vez
 *   que piensa
 * @property {number} osadia  con cuánta inclinación todavía embiste (rad)
 * @property {[number, number]} alcance  a qué distancias embiste (cm)
 */

/** @type {Record<"novato" | "aprendiz" | "experto", Mano>} */
export const MANOS = {
  novato: {
    tino: 6,
    jalon: [0.3, 0.25],
    madre: 0,
    fuerza: [0, 1],
    adelanta: 0,
    usa: "nunca",
    embiste: "nunca",
    pulso: 0.6,
    reflejo: 0,
    osadia: 0,
    alcance: [0, 0],
  },
  aprendiz: {
    tino: 3,
    jalon: [0.38, 0.17],
    madre: 0.2,
    fuerza: [0.3, 0.9],
    adelanta: 0.4,
    usa: "bien",
    embiste: "bien",
    pulso: 0.3,
    reflejo: 0.06,
    osadia: 0.2,
    alcance: [4, 24],
  },
  experto: {
    tino: 1.1,
    jalon: [0.55, 0.06],
    madre: 0.3,
    fuerza: [0.75, 1],
    adelanta: 0.9,
    usa: "bien",
    embiste: "bien",
    pulso: 0.1,
    reflejo: 0.08,
    osadia: 0.2,
    alcance: [5.5, 24],
  },
};
/** Cada cuánto decide una mano (s). */
export const PIENSA = 0.1;
export const JUICIO = {
  // Cuánto tarda un tiro en caer, para adelantarse (s).
  vuelo: 0.4,
  // Endereza al pasar de `alta` y suelta al bajar de `baja` (rad), mientras
  // le quede esta parte del giro.
  alta: 0.3,
  baja: 0.15,
  giro: 0.6,
  // A qué distancia del rival lo suelta (cm).
  aparta: 8,
  // Recoge si se inclina más que esto (rad); antes, si el otro trae algo
  // rajado y se le puede dejar caer encima.
  recoge: 0.45,
  remata: 0.2,
  // Qué tan seguido aprieta algo quien usa las habilidades al azar.
  azar: { aprieta: 0.12, suelta: 0.3, embiste: 0.03, mano: 0.03 },
  // Más arriba que esto (cm) el otro va volando: no hay a quién embestir.
  vuela: 3,
  // La rapidez de un jalón con madre.
  madre: (JALON.bueno.hasta + 1) / 2,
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
  const media = rand() < m.madre ? JUICIO.madre : m.jalon[0];
  return {
    ...meta(r, i, m, rand, JUICIO.vuelo),
    fuerza: bajo + (alto - bajo) * rand(),
    jalon: entre(media + normal(rand) * m.jalon[1], 0, 1),
    mano: 1,
    ladeo: rand() * 2 * Math.PI,
  };
}

/** Lo que hace la mano cada PIENSA segundos.
 * @type {(r: Ronda, i: number, m: Mano, rand: Azar) => void} */
export function piensa(r, i, m, rand) {
  const l = r.lados[i];
  if (!l.trompo.dentro) return;
  cuida(r, i, m, rand);
  if (m.embiste === "siempre") embisteCon(r, i, m, rand);
  else if (m.embiste === "bien" && conviene(r, i, m) && rand() < m.reflejo)
    embisteCon(r, i, m, rand);
}
/** Enderezar y a la mano. @type {(r: Ronda, i: number, m: Mano, rand: Azar) => void} */
function cuida(r, i, m, rand) {
  const l = r.lados[i];
  if (m.usa === "nunca") return;
  if (m.usa === "azar") return alAzar(r, i, m, rand);
  const a = inclina(l.trompo);
  // Mientras pueda recogerlo, enderezar es tirar giro.
  if (queda(r, i) < JUICIO.giro || l.puede.mano) l.aprieta = false;
  else if (a > JUICIO.alta) l.aprieta = true;
  else if (a < JUICIO.baja) l.aprieta = false;
  const cuando = rajado(r, 1 - i) ? JUICIO.remata : JUICIO.recoge;
  if (!l.embiste && a > cuando && sePuedeRecoger(l)) recogeCon(r, i, m, rand);
}
/** @type {(r: Ronda, i: number) => boolean} */
const rajado = (r, i) => Object.values(r.lados[i].piezas).includes(ROTA - 1);
/** La parte del giro que le queda. @type {(r: Ronda, i: number) => number} */
const queda = (r, i) => {
  const t = r.lados[i].trompo;
  return Math.abs(giro(t)) / giroNominal(t);
};
/** @type {(r: Ronda, i: number, m: Mano, rand: Azar) => void} */
function recogeCon(r, i, m, rand) {
  const { x, z } = meta(r, i, m, rand, MANO.tarda);
  // Junto al rival y del lado del centro: listo para embestir hacia afuera.
  // Si el otro trae algo rajado, encima: un picotazo lo acaba.
  const aparta = rajado(r, 1 - i) ? 0 : JUICIO.aparta;
  const k = 1 - Math.min(1, aparta / (Math.hypot(x, z) || 1));
  recoge(r, i, x * k, z * k);
}
/** @type {(r: Ronda, i: number) => { x: number, z: number, d: number }} */
function hacia(r, i) {
  const [a, b] = [r.lados[i].trompo, r.lados[1 - i].trompo];
  const [x, z] = [b.pos.x - a.pos.x, b.pos.z - a.pos.z];
  return { x, z, d: Math.hypot(x, z) };
}
/** @type {(r: Ronda, i: number) => boolean} */
function vuela(r, i) {
  const { pos, forma } = r.lados[i].trompo;
  return pos.y - forma.cm - alturaPiso(pos.x, pos.z) > JUICIO.vuela;
}
/** Si hay ocasión: el otro en el piso y al alcance, y el suyo firme.
 * @type {(r: Ronda, i: number, m: Mano) => boolean} */
function conviene(r, i, m) {
  if (!r.lados[1 - i].trompo.dentro || vuela(r, 1 - i)) return false;
  const { d } = hacia(r, i);
  const [cerca, lejos] = m.alcance;
  return d > cerca && d < lejos && inclina(r.lados[i].trompo) < m.osadia;
}
/** Latigazo hacia donde va a estar el rival, con el error de su mano.
 * @type {(r: Ronda, i: number, m: Mano, rand: Azar) => void} */
function embisteCon(r, i, m, rand) {
  const o = r.lados[1 - i].trompo;
  if (!o.dentro || r.lados[i].embiste) return;
  const { x, z, d } = hacia(r, i);
  const tarda = EMBESTIDA.aviso + d / EMBESTIDA.rapidez[1];
  const s = tarda * m.adelanta;
  const a =
    Math.atan2(z + o.vel.z * s, x + o.vel.x * s) + normal(rand) * m.pulso;
  embiste(r, i, { x: Math.cos(a), z: Math.sin(a) }, 1);
}
/** @type {(r: Ronda, i: number, m: Mano, rand: Azar) => void} */
function alAzar(r, i, m, rand) {
  const l = r.lados[i];
  const p = JUICIO.azar;
  l.aprieta = rand() < (l.aprieta ? 1 - p.suelta : p.aprieta);
  if (rand() < p.embiste) {
    const a = rand() * 2 * Math.PI;
    embiste(r, i, { x: Math.cos(a), z: Math.sin(a) }, rand());
  }
  if (rand() < p.mano) recogeCon(r, i, m, rand);
}
