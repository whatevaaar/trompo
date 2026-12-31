// Manos simuladas: el rival del juego y las del arnés de balance (ADR 0009).
// Deciden con lo mismo que ve una persona y su error es el de la mano.
import { normal } from "../base/rng.js";
import { entre } from "../base/num.js";
import { giro, inclina } from "../fisica/cuerpo.js";
import { alturaPiso, mundo, paso } from "../fisica/mundo.js";
import { ROTA } from "./dano.js";
import { EMBESTIDA, embiste } from "./embestida.js";
import { JALON } from "./lanzar.js";
import { ORILLA, loTira, medida, sePasa } from "./orilla.js";
import { PICADA, pica } from "./picada.js";
/** @import { Vec } from "../base/vec.js" */
/** @import { Azar } from "../base/rng.js" */
/** @import { Lado, Ronda } from "./ronda.js" */
/** @import { Tiro } from "./lanzar.js" */

/**
 * @typedef {object} Mano
 * @property {number} tino    error al apuntar (cm, una desviación)
 * @property {[number, number]} jalon   rapidez: media y desviación
 * @property {number} madre   qué tan seguido escoge jalar con madre
 * @property {[number, number]} fuerza  entre cuánto y cuánto
 * @property {number} adelanta  0 a 1: cuánto prevé a dónde irá el rival
 * @property {"nunca" | "siempre" | "bien" | "azar"} embiste  al azar, hace de
 *   todo sin mirar
 * @property {"nunca" | "siempre" | "bien"} planta
 * @property {"nunca" | "huye" | "bien"} pica
 * @property {number} pulso   error del latigazo (rad, una desviación)
 * @property {number} reflejo   probabilidad de aprovechar una ocasión, cada vez
 *   que piensa
 * @property {number} osadia  con cuánta inclinación todavía embiste (rad)
 * @property {[number, number]} alcance  a qué distancias embiste (cm)
 * @property {number} ojo   probabilidad de notar un aviso del otro
 * @property {[number, number]} reaccion  cuánto tarda en contestarlo (s),
 *   media y desviación. Con lo que espera a pensar (PIENSA) es 0.1 s más
 * @property {number} yerra   qué tanto falla al adivinar a dónde va el otro, en
 *   partes de lo que se mueva
 * @property {number} orilla  qué tanto le falla al medir la orilla, donde hay (en
 *   partes, una desviación)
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
    orilla: 0.6,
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
    reaccion: [0.22, 0.08],
    yerra: 0.4,
    orilla: 0.25,
    malicia: 0.03,
  },
  experto: {
    tino: 0.8,
    jalon: [0.55, 0.06],
    madre: 0.3,
    fuerza: [0.75, 1],
    adelanta: 0.9,
    embiste: "bien",
    planta: "bien",
    pica: "bien",
    pulso: 0.1,
    reflejo: 0.03,
    osadia: 0.2,
    alcance: [5.5, 24],
    ojo: 0.9,
    reaccion: [0.14, 0.04],
    yerra: 0.1,
    orilla: 0.08,
    malicia: 0.06,
  },
};
/** Cada cuánto decide una mano (s). */
export const PIENSA = 0.1;
export const JUICIO = {
  // Cuánto tarda un tiro en caer, para adelantarse (s).
  vuelo: 0.4,
  // Lo más pronto que alguien contesta un aviso (s).
  minimo: 0.1,
  // Lo que se tarda de más en ver dónde cae una picada y quitarse (s).
  lee: 0.4,
  // Cree que la embestida va contra él si va a pasarle a menos de esto (cm).
  viene: 6,
  // Se quita de una picada que va a caerle a menos de esto (cm).
  encima: 5,
  // Cuántas veces más seguido embiste a quien no puede plantarse o ya se
  // ladeó más que esto (rad).
  facil: 12,
  tambalea: 0.35,
  // Ganando, solo pica a la segura; perdiendo, se la juega más (veces).
  gana: 0.4,
  pierde: 2,
  // Y si trae algo rajado, cuántas veces más ganas.
  remata: 4,
  // Pica si cree que el otro no va a moverse más que esto (cm); huye si se
  // inclina más que esto (rad).
  lejos: 4,
  huye: 0.35,
  // Qué tan seguido hace algo quien juega al azar.
  azar: { aprieta: 0.12, suelta: 0.3, embiste: 0.03, pica: 0.03 },
  // Más arriba que esto (cm) el otro va volando: no hay a quién embestir.
  vuela: 3,
  // La rapidez de un jalón con madre.
  madre: (JALON.bueno.hasta + 1) / 2,
};

/** Dónde apunta: al rival si ya está en la mesa, y si no, al centro.
 * @type {(r: Ronda, i: number, m: Mano, rand: Azar) => { x: number, z: number }} */
function meta(r, i, m, rand) {
  const o = r.lados[1 - i];
  const { pos, vel } = o.trompo;
  const hay = o.lanzado;
  const s = JUICIO.vuelo * m.adelanta;
  const x = (hay ? pos.x + vel.x * s : 0) + normal(rand) * m.tino;
  const z = (hay ? pos.z + vel.z * s : 0) + normal(rand) * m.tino;
  const k = Math.min(1, r.mundo.relieve.circulo / (Math.hypot(x, z) || 1));
  return { x: x * k, z: z * k };
}

/** @type {(r: Ronda, i: number, m: Mano, rand: Azar) => Tiro} */
export function tiroDe(r, i, m, rand) {
  const [bajo, alto] = m.fuerza;
  const media = rand() < m.madre ? JUICIO.madre : m.jalon[0];
  return {
    ...meta(r, i, m, rand),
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
  if (!l.pico && quierePicar(r, i, m) && rand() < m.malicia * ganas(r, i))
    return picaCon(r, i, m, rand);
  if (m.embiste === "siempre") embisteCon(r, i, m, rand);
  else if (
    m.embiste === "bien" &&
    conviene(r, i, m) &&
    rand() < ocasion(r, i, m)
  )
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
  const ya = r.mundo.t >= mente.actua + (o.pica ? JUICIO.lee : 0);
  // Ya pasó el golpe: suelta.
  if (!aviso && ya) mente.actua = Infinity;
  l.aprieta = ya && m.planta === "bien" && vieneA(r, i);
  if (!ya || !o.pica || m.embiste === "nunca" || !leCae(r, i, o.pica)) return;
  l.aprieta = false;
  mente.actua = Infinity;
  const a = rand() * 2 * Math.PI;
  const lejos = { x: Math.cos(a), z: Math.sin(a) };
  const fuerza = medida(r, i, lejos, m, rand);
  if (fuerza !== null) embiste(r, i, lejos, fuerza);
}
/** Si la embestida del otro parece ir contra él.
 * @type {(r: Ronda, i: number) => boolean} */
function vieneA(r, i) {
  const e = r.lados[1 - i].embiste;
  // Acaba de pasar: todavía aprieta.
  if (!e) return true;
  const { x, z } = hacia(r, 1 - i);
  const { rumbo } = e;
  const lado = Math.abs(rumbo.x * z - rumbo.z * x);
  return rumbo.x * x + rumbo.z * z > 0 && lado < JUICIO.viene;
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
  const m = mundo([{ ...t }], r.mundo.relieve);
  while (m.t < PICADA.aviso + PICADA.vuela) paso(m);
  return m.trompos[0].pos;
}
/** Si el otro trae algo rajado, un picotazo lo acaba: hay más ganas de picar.
 * @type {(r: Ronda, i: number) => number} */
const ganas = (r, i) =>
  Object.values(r.lados[1 - i].piezas).includes(ROTA - 1) ? JUICIO.remata : 1;
/** Lo entero que está: giro, y qué tan derecho. @type {(l: Lado) => number} */
const entero = ({ trompo: t }) => Math.abs(giro(t)) * Math.cos(inclina(t));
/** @type {(r: Ronda, i: number) => number} */
const arriesga = (r, i) =>
  entero(r.lados[i]) > entero(r.lados[1 - i]) ? JUICIO.gana : JUICIO.pierde;
/** Pica a donde cree que va a estar el otro, si no se mueve mucho.
 * @type {(r: Ronda, i: number, m: Mano, rand: Azar) => void} */
function picaCon(r, i, m, rand) {
  const { pos } = r.lados[1 - i].trompo;
  const va = adivina(r, 1 - i);
  const d = Math.hypot(va.x - pos.x, va.z - pos.z);
  if (m.pica === "bien" && d > JUICIO.lejos * arriesga(r, i) * ganas(r, i))
    return;
  const falla = m.tino + m.yerra * d;
  // Huir es caer del otro lado del patio.
  const k = m.pica === "huye" ? -1 : 1;
  const x = k * va.x + normal(rand) * falla;
  const z = k * va.z + normal(rand) * falla;
  const cabe = Math.min(1, r.mundo.relieve.circulo / (Math.hypot(x, z) || 1));
  const p = { x: x * cabe, z: z * cabe };
  if (!sePasa(r, i, p, m, rand)) pica(r, i, p.x, p.z);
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
  return (
    pos.y - forma.cm - alturaPiso(pos.x, pos.z, r.mundo.relieve) > JUICIO.vuela
  );
}
/** Si hay ocasión: el otro en el piso y al alcance, y el suyo firme.
 * @type {(r: Ronda, i: number, m: Mano) => boolean} */
function conviene(r, i, m) {
  const o = r.lados[1 - i];
  if (!o.trompo.dentro || o.planta || vuela(r, 1 - i)) return false;
  const { d } = hacia(r, i);
  const [cerca, lejos] = m.alcance;
  return d > cerca && d < lejos && inclina(r.lados[i].trompo) < m.osadia;
}
/** A quien anda en otra cosa o se tambalea, ahí se le aprovecha.
 * @type {(r: Ronda, i: number, m: Mano) => number} */
function ocasion(r, i, m) {
  const { embiste, pica, trompo } = r.lados[1 - i];
  // Al que ya va saliendo casi nunca se le atina: junto al vacío, ni intentarlo.
  const ocupado = !r.mundo.relieve.filo && (embiste || pica);
  const facil = ocupado || inclina(trompo) > JUICIO.tambalea;
  if (facil) return m.reflejo * JUICIO.facil;
  return loTira(r, i) ? m.malicia * ORILLA.tienta : m.reflejo;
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
  const rumbo = { x: Math.cos(a), z: Math.sin(a) };
  const fuerza = medida(r, i, rumbo, m, rand);
  if (fuerza !== null) embiste(r, i, rumbo, fuerza);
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
