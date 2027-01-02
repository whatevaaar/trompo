// La embestida (ADR 0014): el trompo se ladea hacia un rumbo, avisa y se
// avienta. No busca a nadie: fallar es posible. Se paga con inclinación, y
// cada instante sin tocar al otro la sube. El choque lo resuelve la física.
import { cruz, largo, punto, unidad, vec } from "../base/vec.js";
import { entre, mezcla } from "../base/num.js";
import {
  giro,
  inclina,
  haciaAfuera,
  ladea,
  ponGiro,
} from "../fisica/cuerpo.js";
import { DT, detenido } from "../fisica/mundo.js";
import { JALON, giroNominal } from "./lanzar.js";
import { amenazado } from "./picada.js";
import { plantado, topa } from "./plantarse.js";
import { tocado } from "./rival.js";
/** @import { Vec } from "../base/vec.js" */
/** @import { Trompo } from "../fisica/cuerpo.js" */
/** @import { Relieve } from "../fisica/relieve.js" */
/** @import { Lado, Ronda } from "./ronda.js" */

export const EMBESTIDA = {
  // Cuánto dura el aviso (s). El trompo se ladea desde el primer instante.
  aviso: 0.18,
  // Cuánto se ladea para avisar (rad), hasta dónde, y en cuánto se repone de
  // eso al salir (s): se ve más de lo que cuesta.
  ladea: 0.26,
  tope: 0.55,
  repone: 0.1,
  // Lo que frena lo que traía mientras avisa (1/s).
  planta: 10,
  // A qué rapidez sale (cm/s), sin potencia y con toda.
  rapidez: [80, 170],
  // Cuánto pesa (g) el que sale justo a esa rapidez.
  masa: 75,
  // Lo que pega un trompo ya cansado, en partes de uno fresco.
  cansado: 0.7,
  // Lo que se inclina siempre (rad) y lo que suma si no toca a nadie.
  cuesta: 0.07,
  falla: 0.08,
  // Si toca: la inclinación que recupera (rad) y la que le da al otro, por
  // cada cm/s que lo movió el golpe.
  recupera: 0.05,
  vuelca: 0.0055,
  // Y el giro que le roba (ADR 0045), en partes de un buen jalón: lo que gana
  // quien pega y lo que pierde el otro. Crece con el golpe (cm/s) hasta lleno, y
  // nadie pasa por esto de lo que da un buen jalón.
  gana: 0.12,
  quita: 0.08,
  lleno: 110,
  // Cuánto tiene para tocar al otro (s), desde que sale.
  ventana: 0.4,
  // De aquí no pasa lo que se ladea alguien por una embestida (rad).
  cae: 1.2,
  // Donde no hay bordo, lo que se agarra de la grava quien todavía no le pega a
  // nadie (1/s): fallar de frente no es irse siempre al vacío.
  agarra: 14,
  // Quitarse de una picada que le va a caer: avisa menos (s), no cuesta ni cuenta
  // como fallar, y sale con esta parte de la rapidez.
  quite: { aviso: 0.08, cuesta: 0, sale: 0.65 },
};

/**
 * @typedef {object} Embiste
 * @property {{ x: number, z: number }} rumbo  unitario
 * @property {number} potencia  0 a 1
 * @property {number} aviso     cuánto avisa (s)
 * @property {boolean} quite    es para quitarse de una picada
 * @property {number} sale      cuándo se avienta
 * @property {number} hasta     cuándo se da por fallada
 * @property {Vec | null} desde  el eje al empezar; null hasta el primer paso
 * @property {number} ang       la inclinación del aviso (rad)
 * @property {{ gira: number, ladeo: number }[]} venian  cómo venía cada lado
 *   antes de tocarlo
 * @property {number} devuelve  la parte de esa inclinación que era puro aviso
 */

/** Empieza una embestida. → false si no puede.
 * @type {(r: Ronda, i: number, rumbo: { x: number, z: number }, potencia: number) => boolean} */
export function embiste(r, i, rumbo, potencia) {
  const l = r.lados[i];
  const t = l.trompo;
  const q = Math.hypot(rumbo.x, rumbo.z);
  if (l.fuera || l.embiste || l.pica || l.aprieta) return false;
  if (!q || !t.dentro || detenido(t)) return false;
  const quite = amenazado(r, i) !== null;
  const { ladea: aviso, tope } = EMBESTIDA;
  const { aviso: avisa, cuesta } = quite ? EMBESTIDA.quite : EMBESTIDA;
  const sale = r.mundo.t + avisa;
  const debe = inclina(t) + cuesta;
  const ang = Math.max(debe, Math.min(tope, inclina(t) + aviso));
  l.embiste = {
    rumbo: { x: rumbo.x / q, z: rumbo.z / q },
    potencia: entre(potencia, 0, 1),
    aviso: avisa,
    quite,
    sale,
    hasta: sale + EMBESTIDA.ventana,
    desde: null,
    venian: [],
    ang,
    devuelve: ang - debe,
  };
  return true;
}

/** Lleva el eje a donde se pide, con todo y su momento.
 * @type {(t: Trompo, eje: Vec) => void} */
function inclinaHacia(t, eje) {
  const k = cruz(t.eje, eje);
  const s = largo(k);
  if (s) ladea(t, unidad(k), Math.atan2(s, punto(t.eje, eje)));
}
/** Un paso del aviso: se planta y se ladea; rápido al principio.
 * @type {(t: Trompo, e: Embiste, desde: Vec, k: number) => void} */
function avisa(t, e, desde, k) {
  const va = 1 - (1 - k) ** 2;
  const h = Math.sin(e.ang);
  const x = mezcla(desde.x, e.rumbo.x * h, va);
  const z = mezcla(desde.z, e.rumbo.z * h, va);
  inclinaHacia(t, vec(x, Math.sqrt(Math.max(0, 1 - x * x - z * z)), z));
  const queda = 1 - EMBESTIDA.planta * DT;
  t.vel.x *= queda;
  t.vel.z *= queda;
}
/** Cuántas veces más rápido sale por lo que pesa (ADR 0037): el latigazo da el
 * mismo empujón a todos, y uno ligero corre más.
 * @type {(t: Trompo) => number} */
export const ligereza = (t) => EMBESTIDA.masa / (t.forma.masa * t.lastre);
/** Lo que le falta para pesar como el común al chocar y al embestir, donde no hay
 * bordo: ahí todos salen volando igual, traigan el cuerpo que traigan (ADR 0045).
 * @type {(t: Trompo, hayFilo: boolean) => number} */
export const lastreDe = (t, hayFilo) =>
  hayFilo ? EMBESTIDA.masa / t.forma.masa : 1;
/** A qué rapidez sale (cm/s) con esa potencia, tal como está ahora.
 * @type {(l: Lado, potencia: number) => number} */
export function rapidezDe({ trompo: t, zona }, potencia) {
  const vigor = Math.min(1, Math.abs(giro(t)) / giroNominal(t));
  const [lento, veloz] = EMBESTIDA.rapidez;
  return (
    mezcla(lento, veloz, potencia) *
    mezcla(EMBESTIDA.cansado, 1, vigor) *
    JALON[zona].pega *
    ligereza(t)
  );
}
/** @type {(l: Lado, e: Embiste) => void} */
function avienta(l, e) {
  const { trompo: t } = l;
  const v = rapidezDe(l, e.potencia) * (e.quite ? EMBESTIDA.quite.sale : 1);
  t.vel = vec(e.rumbo.x * v, t.vel.y, e.rumbo.z * v);
}

/** @type {(l: Lado) => { gira: number, ladeo: number }} */
const viene = ({ trompo: t }) => ({ gira: giro(t), ladeo: inclina(t) });

/** Le roba giro al otro, según el golpe. → cuánto ganó (rad/s) y qué
 * parte fue de lo más que se roba.
 * @type {(t: Trompo, o: Trompo, golpe: number) => { robo: number, parte: number }} */
function roba(t, o, golpe) {
  const { gana, quita, lleno } = EMBESTIDA;
  const parte = Math.min(1, golpe / EMBESTIDA.masa / lleno);
  const trae = Math.abs(giro(t));
  const sube = entre(giroNominal(t) - trae, 0, gana * parte * giroNominal(t));
  ponGiro(t, Math.sign(giro(t)) * (trae + sube));
  const queda = Math.abs(giro(o)) - quita * parte * giroNominal(o);
  ponGiro(o, Math.sign(giro(o)) * Math.max(0, queda));
  return { robo: sube, parte };
}
/** Va sobre la grava sin haberle pegado a nadie: se agarra.
 * @type {(t: Trompo, rel: Relieve) => void} */
function agarra(t, { franja }) {
  if (!franja || Math.hypot(t.pos.x, t.pos.z) < franja.desde) return;
  const queda = 1 - EMBESTIDA.agarra * DT;
  t.vel.x *= queda;
  t.vel.z *= queda;
}
/** Tocó: él se endereza un poco y el otro se ladea hacia donde lo empujan,
 * según lo fuerte que salió el choque.
 * @type {(r: Ronda, i: number, e: Embiste, toque: { lado: number, fuerza: number }) => void} */
function pega(r, i, e, { lado, fuerza: golpe }) {
  const [t, o] = [r.lados[i].trompo, r.lados[lado].trompo];
  const antes = e.venian[lado] ?? viene(r.lados[lado]);
  const sube = Math.min(inclina(t), EMBESTIDA.recupera + e.devuelve);
  ladea(t, haciaAfuera(t), -sube);
  const ang = (EMBESTIDA.vuelca * golpe) / (o.forma.masa * o.lastre);
  ladea(o, vec(e.rumbo.z, 0, -e.rumbo.x), Math.min(EMBESTIDA.cae, ang));
  const suyo = roba(t, o, golpe);
  // Todavía puede alcanzar a plantarse.
  const { rumbo } = e;
  r.lados[lado].encajo = {
    t: r.mundo.t,
    de: i,
    rumbo,
    golpe,
    ...suyo,
    ...antes,
  };
}

/** Un paso de la embestida del lado i, después de la física.
 * → lo que acaba de pasar y, si tocó, a quién; o null.
 * @typedef {{ como: "avisa" | "sale" | "falla" }
 *   | { como: "acierta" | "rebota", a: number }} Embistio
 * @type {(r: Ronda, i: number) => Embistio | null} */
export function sigueEmbestida(r, i) {
  const l = r.lados[i];
  const e = l.embiste;
  if (!e) return null;
  const { trompo: t } = l;
  const ahora = r.mundo.t;
  if (ahora < e.sale) {
    const empieza = !e.desde;
    e.desde ??= { ...t.eje };
    avisa(t, e, e.desde, 1 - (e.sale - ahora) / e.aviso);
    return empieza ? { como: "avisa" } : null;
  }
  if (ahora - e.sale < DT) {
    avienta(l, e);
    return { como: "sale" };
  }
  const baja = Math.min(e.devuelve, (EMBESTIDA.ladea * DT) / EMBESTIDA.repone);
  e.devuelve -= baja;
  ladea(t, haciaAfuera(t), -Math.min(inclina(t), baja));
  const toque = tocado(r, i);
  const clavado = !!toque && plantado(r.lados[toque.lado]);
  if (clavado) topa(t);
  else if (toque) pega(r, i, e, toque);
  else {
    const sube = (EMBESTIDA.falla * DT) / EMBESTIDA.ventana;
    if (!e.quite && inclina(t) < EMBESTIDA.cae) ladea(t, haciaAfuera(t), sube);
    agarra(t, r.mundo.relieve);
    e.venian = r.lados.map(viene);
    if (ahora < e.hasta) return null;
  }
  l.embiste = null;
  if (!toque) return { como: "falla" };
  return { como: clavado ? "rebota" : "acierta", a: toque.lado };
}
