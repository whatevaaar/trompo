// Manos simuladas: el rival del juego y las del arnés de balance (ADR 0009).
// Deciden con lo mismo que ve una persona y su error es el de la mano.
import { normal } from "../base/rng.js";
import { entre } from "../base/num.js";
import { giro, inclina } from "../fisica/cuerpo.js";
import { alturaPiso, mundo, paso } from "../fisica/mundo.js";
import { atiende, calma, esParaEl } from "./atiende.js";
import { EMBESTIDA, embiste } from "./embestida.js";
import { antojo, espera, firme, hambre, rajado } from "./estilo.js";
import { JALON } from "./lanzar.js";
import { camino } from "./lomas.js";
import { ORILLA, loTira, medida, sePasa } from "./orilla.js";
import { PICADA, contrapica, pica } from "./picada.js";
import { siguePlantado } from "./plantarse.js";
import { otros, rival } from "./rival.js";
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
 * @property {number} quita   probabilidad de notar una picada
 * @property {[number, number]} reaccion  cuánto tarda en contestarlo (s),
 *   media y desviación. Con lo que espera a pensar (PIENSA) es 0.1 s más
 * @property {number} yerra   qué tanto falla al adivinar a dónde va el otro, en
 *   partes de lo que se mueva
 * @property {number} orilla  qué tanto le falla al medir la orilla, donde hay (en
 *   partes, una desviación)
 * @property {number} choca   probabilidad de contestar una picada con la suya, si
 *   la notó y la trae; si no, se quita
 * @property {number} malicia  probabilidad de aprovechar una ocasión de picar,
 *   cada vez que piensa
 *
 * Lo que pone una maña (ADR 0029). Sin esto, la mano es la de siempre:
 * @property {number} [espera]  se planta a esperar a quien se le acerque a esto (cm)
 * @property {number} [lee]     cuánto tarda de más en leer una picada (s)
 * @property {number} [guarda]  si no está plantado ni rajado, cuántas veces
 *   menos se le antoja picarlo
 * @property {number} [coraje]  ver a uno plantado le da coraje: lo embiste
 *   tantas veces más, aunque se esté cayendo
 * @property {number} [paciente]  a quien no se tambalea ni anda en otra cosa, cuántas veces
 *   menos lo embiste
 * @property {[number, number]} [brio]  con más que esta parte del giro de un buen
 *   jalón, cuántas veces más embiste
 * @property {[number, number]} [empuja]  cuántas veces más embiste hacia la orilla,
 *   y hacia adentro
 * @property {"orilla" | "pesado"} [contradice]  si tira después, gira al revés que
 *   el otro donde no hay bordo, o si pesa más; si no, gira igual
 * @property {number} [centro]  0 a 1: qué tanto tira al centro y no al otro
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
    quita: 0,
    reaccion: [1, 0],
    yerra: 1,
    orilla: 0.6,
    choca: 0,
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
    quita: 0.25,
    reaccion: [0.22, 0.08],
    yerra: 0.4,
    orilla: 0.25,
    choca: 0.15,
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
    quita: 0.5,
    reaccion: [0.14, 0.04],
    yerra: 0.1,
    orilla: 0.08,
    choca: 0.25,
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
  lee: 0.3,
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
  const o = r.lados[rival(r, i)];
  const { pos, vel } = o.trompo;
  const hay = o.lanzado;
  const s = JUICIO.vuelo * m.adelanta;
  const x = (hay ? pos.x + vel.x * s : 0) + normal(rand) * m.tino;
  const z = (hay ? pos.z + vel.z * s : 0) + normal(rand) * m.tino;
  const cabe = Math.min(1, r.mundo.relieve.circulo / (Math.hypot(x, z) || 1));
  const k = cabe * (1 - (m.centro ?? 0));
  return { x: x * k, z: z * k };
}

/** Hacia dónde lo echa: a la derecha, salvo quien se fija en cómo gira el otro
 * (ADR 0043). @type {(r: Ronda, i: number, m: Mano) => 1 | -1} */
function lado(r, i, { contradice }) {
  const o = r.lados[rival(r, i)];
  if (!contradice || !o.lanzado) return 1;
  const pesado = o.trompo.forma.masa > r.lados[i].trompo.forma.masa;
  const va = contradice === "orilla" ? !!r.mundo.relieve.filo : pesado;
  return giro(o.trompo) > 0 === va ? -1 : 1;
}

/** @type {(r: Ronda, i: number, m: Mano, rand: Azar) => Tiro} */
export function tiroDe(r, i, m, rand) {
  atiende(r, i, m);
  const [bajo, alto] = m.fuerza;
  const media = rand() < m.madre ? JUICIO.madre : m.jalon[0];
  return {
    ...meta(r, i, m, rand),
    fuerza: bajo + (alto - bajo) * rand(),
    jalon: entre(media + normal(rand) * m.jalon[1], 0, 1),
    mano: lado(r, i, m),
    ladeo: rand() * 2 * Math.PI,
  };
}

/** Lo que hace la mano cada PIENSA segundos.
 * @type {(r: Ronda, i: number, m: Mano, rand: Azar) => void} */
export function piensa(r, i, m, rand) {
  atiende(r, i, m);
  if (m.embiste === "azar") return alAzar(r, i, m, rand);
  const l = r.lados[i];
  contesta(r, i, m, rand);
  if (m.planta === "siempre" || espera(r, i, m)) l.aprieta = true;
  if (l.aprieta) return;
  if (
    !l.pico &&
    quierePicar(r, i, m) &&
    rand() < m.malicia * ganas(r, i) * hambre(r, i, m)
  )
    return picaCon(r, i, m, rand);
  if (m.embiste === "siempre") embisteCon(r, i, m, rand);
  else if (
    m.embiste === "bien" &&
    conviene(r, i, m) &&
    rand() < ocasion(r, i, m) * antojo(r, i, m) * camino(r, i) * calma(r, i, m)
  )
    embisteCon(r, i, m, rand);
}
/** Ve los avisos, vengan de quien vengan, y cuando le da el reflejo se planta o
 * se quita. @type {(r: Ronda, i: number, m: Mano, rand: Azar) => void} */
function contesta(r, i, m, rand) {
  const l = r.lados[i];
  const ya = otros(r, i).filter((j) => noto(r, i, j, m, rand));
  l.aprieta = m.planta === "bien" && ya.some((j) => vieneA(r, i, j));
  const de = ya.find((j) => leCae(r, i, r.lados[j].pica));
  if (de === undefined || m.embiste === "nunca") return;
  l.aprieta = false;
  l.mente.avisos[de].actua = Infinity;
  if (!l.pico && m.choca && rand() < m.choca && contrapica(r, i)) return;
  const a = rand() * 2 * Math.PI;
  const lejos = { x: Math.cos(a), z: Math.sin(a) };
  const fuerza = medida(r, i, lejos, m, rand);
  if (fuerza !== null) embiste(r, i, lejos, fuerza);
}
/** Si ya alcanza a contestarle a j. Lo que va para otro no lo toma en cuenta.
 * @type {(r: Ronda, i: number, j: number, m: Mano, rand: Azar) => boolean} */
function noto(r, i, j, m, rand) {
  const { embiste: va, pica } = r.lados[j];
  const mente = r.lados[i].mente.avisos[j];
  const aviso = va ?? pica;
  if (aviso && !esParaEl(r, i, j)) return false;
  if (aviso && aviso !== mente.visto) {
    const tarda = m.reaccion[0] + normal(rand) * m.reaccion[1];
    const nota = rand() < (pica ? m.quita : m.ojo);
    mente.visto = aviso;
    mente.actua = nota ? r.mundo.t + Math.max(JUICIO.minimo, tarda) : Infinity;
  }
  const ya = r.mundo.t >= mente.actua + (pica ? (m.lee ?? JUICIO.lee) : 0);
  // Ya pasó el golpe: suelta.
  if (!aviso && ya) mente.actua = Infinity;
  return ya;
}
/** Si la embestida de j parece ir contra él.
 * @type {(r: Ronda, i: number, j: number) => boolean} */
function vieneA(r, i, j) {
  const e = r.lados[j].embiste;
  // Acaba de pasar: todavía aprieta.
  if (!e) return true;
  const { x, z } = hacia(r, j, i);
  const { rumbo } = e;
  const lado = Math.abs(rumbo.x * z - rumbo.z * x);
  return rumbo.x * x + rumbo.z * z > 0 && lado < JUICIO.viene;
}
/** @type {(r: Ronda, i: number, p: { x: number, z: number } | null) => boolean} */
function leCae(r, i, p) {
  if (!p) return false;
  const { pos } = r.lados[i].trompo;
  return Math.hypot(pos.x - p.x, pos.z - p.z) < JUICIO.encima;
}
/** Si quiere picar: para pegarle o, quien huye, para salvarse.
 * @type {(r: Ronda, i: number, m: Mano) => boolean} */
function quierePicar(r, i, m) {
  if (m.pica === "huye") return inclina(r.lados[i].trompo) > JUICIO.huye;
  return (
    m.pica === "bien" && r.lados[rival(r, i)].lanzado && !vuela(r, rival(r, i))
  );
}
/** A dónde va a dar el otro si nadie lo toca. A uno plantado le tira a donde
 * está; quien guarda la picada, a donde se va a resbalar.
 * @type {(r: Ronda, i: number, mide: boolean) => Vec} */
function adivina(r, i, mide) {
  const l = { ...r.lados[i], trompo: { ...r.lados[i].trompo } };
  if (l.planta && !mide) return l.trompo.pos;
  // Imaginárselo no lo mueve. Sin maña todavía le roza la velocidad: quitarlo
  // cambia todas las cifras de la compuerta.
  if (mide) l.trompo.vel = { ...l.trompo.vel };
  const m = mundo([l.trompo], r.mundo.relieve);
  while (m.t < PICADA.aviso + PICADA.vuela) {
    if (l.planta) siguePlantado(l, r.mundo.relieve);
    paso(m);
  }
  return l.trompo.pos;
}
/** Si el otro trae algo rajado, un picotazo lo acaba: hay más ganas de picar.
 * @type {(r: Ronda, i: number) => number} */
const ganas = (r, i) => (rajado(r.lados[rival(r, i)]) ? JUICIO.remata : 1);
/** Lo entero que está: giro, y qué tan derecho. @type {(l: Lado) => number} */
const entero = ({ trompo: t }) => Math.abs(giro(t)) * Math.cos(inclina(t));
/** @type {(r: Ronda, i: number) => number} */
const arriesga = (r, i) =>
  entero(r.lados[i]) > entero(r.lados[rival(r, i)])
    ? JUICIO.gana
    : JUICIO.pierde;
/** Pica a donde cree que va a estar el otro, si no se mueve mucho.
 * @type {(r: Ronda, i: number, m: Mano, rand: Azar) => void} */
function picaCon(r, i, m, rand) {
  const { pos } = r.lados[rival(r, i)].trompo;
  const mide = m.guarda !== undefined;
  const va = adivina(r, rival(r, i), mide);
  const d = Math.hypot(va.x - pos.x, va.z - pos.z);
  const quieto = mide && firme(r.lados[rival(r, i)]);
  if (
    m.pica === "bien" &&
    !quieto &&
    d > JUICIO.lejos * arriesga(r, i) * ganas(r, i)
  )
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
/** @type {(r: Ronda, i: number, j: number) => { x: number, z: number, d: number }} */
function hacia(r, i, j) {
  const [a, b] = [r.lados[i].trompo, r.lados[j].trompo];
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
/** Si verlo ahí clavado le da coraje. @type {(o: Lado, m: Mano) => boolean} */
const provoca = (o, m) => !!m.coraje && firme(o);
/** Si hay ocasión: el otro en el piso y al alcance, y el suyo firme.
 * @type {(r: Ronda, i: number, m: Mano) => boolean} */
function conviene(r, i, m) {
  const o = r.lados[rival(r, i)];
  if (!o.trompo.dentro || vuela(r, rival(r, i))) return false;
  if (o.planta && !m.coraje) return false;
  const { d } = hacia(r, i, rival(r, i));
  const [cerca, lejos] = m.alcance;
  if (d < cerca || d > lejos) return false;
  return provoca(o, m) || inclina(r.lados[i].trompo) < m.osadia;
}
/** A quien anda en otra cosa o se tambalea, ahí se le aprovecha.
 * @type {(r: Ronda, i: number, m: Mano) => number} */
function ocasion(r, i, m) {
  const { embiste, pica, trompo } = r.lados[rival(r, i)];
  if (provoca(r.lados[rival(r, i)], m)) return m.reflejo * (m.coraje ?? 1);
  // Al que ya va saliendo casi nunca se le atina: junto al vacío, ni intentarlo.
  const ocupado = !r.mundo.relieve.filo && (embiste || pica);
  const facil = ocupado || inclina(trompo) > JUICIO.tambalea;
  if (facil) return m.reflejo * JUICIO.facil;
  const calma = m.paciente ?? 1;
  return calma * (loTira(r, i) ? m.malicia * ORILLA.tienta : m.reflejo);
}
/** Latigazo hacia donde va a estar el rival, con el error de su mano.
 * @type {(r: Ronda, i: number, m: Mano, rand: Azar) => void} */
function embisteCon(r, i, m, rand) {
  const o = r.lados[rival(r, i)].trompo;
  if (!o.dentro || r.lados[i].embiste) return;
  const { x, z, d } = hacia(r, i, rival(r, i));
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
