// Manos simuladas: el rival del juego y las del arnés de balance (ADR 0009).
// Deciden con lo mismo que ve una persona y su error es el de la mano.
import { normal } from "../base/rng.js";
import { entre } from "../base/num.js";
import { inclina } from "../fisica/cuerpo.js";
import { PISO, alturaPiso, mundo, paso } from "../fisica/mundo.js";
import { EMBESTIDA, embiste } from "./embestida.js";
import { JALON } from "./lanzar.js";
import { PICADA, pica } from "./picada.js";
/** @import { Vec } from "../base/vec.js" */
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
 * @property {"nunca" | "siempre" | "azar" | "bien"} embiste
 * @property {"nunca" | "siempre" | "azar" | "bien"} planta
 * @property {"nunca" | "huye" | "azar" | "bien"} pica
 * @property {number} pulso   error del latigazo (rad, una desviación)
 * @property {number} reflejo   probabilidad de aprovechar una ocasión, cada vez
 *   que piensa
 * @property {number} osadia  con cuánta inclinación todavía embiste (rad)
 * @property {[number, number]} alcance  a qué distancias embiste (cm)
 * @property {number} ojo   probabilidad de notar un aviso del otro
 * @property {[number, number]} reaccion  cuánto tarda en contestarlo (s):
 *   media y desviación
 * @property {number} yerra   qué tanto falla al adivinar a dónde va el otro, en
 *   partes de lo que se mueva
 * @property {number} malicia  probabilidad de aprovechar una ocasión de picar,
 *   cada vez que piensa
 */

/** @type {Record<"novato" | "aprendiz" | "experto", Mano>} */
export const MANOS = {
  novato: {
    tino: 6,
    jalon: [0.3, 0.25],
    madre: 0,
    fuerza: [0, 1],
    adelanta: 0,
    embiste: "nunca",
    planta: "nunca",
    pica: "nunca",
    pulso: 0.6,
    reflejo: 0,
    osadia: 0,
    alcance: [0, 0],
    ojo: 0,
    reaccion: [1, 0],
    yerra: 1,
    malicia: 0,
  },
  aprendiz: {
    tino: 3,
    jalon: [0.38, 0.17],
    madre: 0.2,
    fuerza: [0.3, 0.9],
    adelanta: 0.4,
    embiste: "bien",
    planta: "bien",
    pica: "bien",
    pulso: 0.3,
    reflejo: 0.06,
    osadia: 0.2,
    alcance: [4, 24],
    ojo: 0.4,
    reaccion: [0.34, 0.08],
    yerra: 0.4,
    malicia: 0.05,
  },
  experto: {
    tino: 1.1,
    jalon: [0.55, 0.06],
    madre: 0.3,
    fuerza: [0.75, 1],
    adelanta: 0.9,
    embiste: "bien",
    planta: "bien",
    pica: "bien",
    pulso: 0.1,
    reflejo: 0.08,
    osadia: 0.2,
    alcance: [5.5, 24],
    ojo: 0.7,
    reaccion: [0.27, 0.05],
    yerra: 0.2,
    malicia: 0.1,
  },
};
/** Cada cuánto decide una mano (s). */
export const PIENSA = 0.1;
export const JUICIO = {
  // Cuánto tarda un tiro en caer, para adelantarse (s).
  vuelo: 0.4,
  // Lo más pronto que alguien contesta un aviso (s).
  minimo: 0.2,
  // Cree que la embestida va contra él si el rumbo pasa a menos de esto (rad).
  viene: 0.6,
  // Se quita de una picada que va a caerle a menos de esto (cm).
  encima: 5,
  // Pica si cree que el otro no va a moverse más que esto (cm); huye si se
  // inclina más que esto (rad).
  lejos: 6,
  huye: 0.35,
  // Qué tan seguido hace algo quien juega al azar.
  azar: { aprieta: 0.12, suelta: 0.3, embiste: 0.03, pica: 0.03 },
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
  if (m.embiste === "azar") return alAzar(r, i, m, rand);
  const l = r.lados[i];
  contesta(r, i, m, rand);
  if (m.planta === "siempre") l.aprieta = true;
  if (l.aprieta) return;
  if (!l.pico && quierePicar(r, i, m) && rand() < m.malicia)
    return picaCon(r, i, m, rand);
  if (m.embiste === "siempre") embisteCon(r, i, m, rand);
  else if (m.embiste === "bien" && conviene(r, i, m) && rand() < m.reflejo)
    embisteCon(r, i, m, rand);
}
/** Ve el aviso del otro y, cuando le da el reflejo, se planta o se quita.
 * @type {(r: Ronda, i: number, m: Mano, rand: Azar) => void} */
function contesta(r, i, m, rand) {
  const [l, o] = [r.lados[i], r.lados[1 - i]];
  const { mente } = l;
  const aviso = o.embiste ?? o.pica;
  if (aviso && aviso !== mente.visto) {
    const tarda = m.reaccion[0] + normal(rand) * m.reaccion[1];
    const nota = rand() < m.ojo;
    mente.visto = aviso;
    mente.actua = nota ? r.mundo.t + Math.max(JUICIO.minimo, tarda) : Infinity;
  }
  const ya = r.mundo.t >= mente.actua;
  // Ya pasó el golpe: suelta.
  if (!aviso && ya) mente.actua = Infinity;
  l.aprieta = ya && m.planta === "bien" && vieneA(r, i);
  if (!ya || !o.pica || m.embiste === "nunca" || !leCae(r, i, o.pica)) return;
  l.aprieta = false;
  mente.actua = Infinity;
  const a = rand() * 2 * Math.PI;
  embiste(r, i, { x: Math.cos(a), z: Math.sin(a) }, 1);
}
/** Si la embestida del otro parece ir contra él.
 * @type {(r: Ronda, i: number) => boolean} */
function vieneA(r, i) {
  const e = r.lados[1 - i].embiste;
  // Acaba de pasar: todavía aprieta.
  if (!e) return true;
  const { x, z, d } = hacia(r, 1 - i);
  return (e.rumbo.x * x + e.rumbo.z * z) / (d || 1) > Math.cos(JUICIO.viene);
}
/** @type {(r: Ronda, i: number, p: { x: number, z: number }) => boolean} */
function leCae(r, i, p) {
  const { pos } = r.lados[i].trompo;
  return Math.hypot(pos.x - p.x, pos.z - p.z) < JUICIO.encima;
}
/** Si quiere picar: para pegarle o, quien huye, para salvarse.
 * @type {(r: Ronda, i: number, m: Mano) => boolean} */
function quierePicar(r, i, m) {
  if (m.pica === "huye") return inclina(r.lados[i].trompo) > JUICIO.huye;
  return m.pica === "bien" && r.lados[1 - i].lanzado && !vuela(r, 1 - i);
}
/** A dónde va a dar el otro si nadie lo toca. @type {(r: Ronda, i: number) => Vec} */
function adivina(r, i) {
  const { trompo: t, planta } = r.lados[i];
  if (planta) return t.pos;
  const m = mundo([{ ...t }]);
  while (m.t < PICADA.aviso + PICADA.vuela) paso(m);
  return m.trompos[0].pos;
}
/** Pica a donde cree que va a estar el otro, si no se mueve mucho.
 * @type {(r: Ronda, i: number, m: Mano, rand: Azar) => void} */
function picaCon(r, i, m, rand) {
  const { pos } = r.lados[1 - i].trompo;
  const va = adivina(r, 1 - i);
  const d = Math.hypot(va.x - pos.x, va.z - pos.z);
  if (m.pica === "bien" && d > JUICIO.lejos) return;
  const falla = m.tino + m.yerra * d;
  // Huir es caer del otro lado del patio.
  const k = m.pica === "huye" ? -1 : 1;
  const x = k * va.x + normal(rand) * falla;
  const z = k * va.z + normal(rand) * falla;
  const cabe = Math.min(1, PISO.circulo / (Math.hypot(x, z) || 1));
  pica(r, i, x * cabe, z * cabe);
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
  if (rand() < p.pica) picaCon(r, i, m, rand);
}
