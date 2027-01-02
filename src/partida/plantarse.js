// Plantarse (ADR 0017): mientras aprietas, tu trompo se clava. De lado casi no
// lo mueven y quien lo embiste rebota. Quema giro y no endereza.
import { entre } from "../base/num.js";
import {
  giro,
  haciaAfuera,
  inclina,
  ladea,
  noEndereza,
  ponGiro,
} from "../fisica/cuerpo.js";
import { DT, enElAire } from "../fisica/mundo.js";
/** @import { Trompo } from "../fisica/cuerpo.js" */
/** @import { Relieve } from "../fisica/relieve.js" */
/** @import { Lado, Ronda } from "./ronda.js" */

export const PLANTARSE = {
  // Cuánto tarda en clavarse y en soltarse (s).
  entra: 0.05,
  sale: 0.1,
  // Cuántas veces más pesa para quien le pega de lado.
  ancla: 12,
  // Lo que frena lo que traía (1/s).
  frena: 16,
  // Parte del giro que quema cada segundo.
  cuesta: 0.15,
  // Todavía vale si aprieta a esto del golpe (s): el aviso de la embestida es
  // más corto que la reacción de una persona.
  tarde: 0.12,
  // Con qué parte de lo que pegó sale rebotado quien lo embistió a tiempo de
  // que el otro alcanzara a plantarse.
  regresa: 0.5,
  // Lo que se ladea quien topa con un plantado (rad), hasta dónde,
  // y la parte del giro que pierde.
  vuelca: 0.34,
  quita: 0.1,
  cae: 1.2,
};

/**
 * @typedef {object} Encajo  una embestida que lo agarró sin plantarse
 * @property {number} t
 * @property {number} de     quién se la dio
 * @property {{ x: number, z: number }} rumbo
 * @property {number} golpe  impulso (g·cm/s)
 * @property {number} robo    el giro que le quitó quien se la dio (rad/s)
 * @property {number} parte   y qué parte es de lo más que se roba
 * @property {number} gira    cómo venía: su giro (rad/s)
 * @property {number} ladeo   y su inclinación (rad)
 */

/** Si ya está clavado. @type {(l: Lado) => boolean} */
export const plantado = (l) => l.planta > 1 / 2;

/** Un paso: se clava si aprieta y no anda en otra cosa.
 * @type {(l: Lado, relieve: Relieve) => void} */
export function siguePlantado(l, relieve) {
  const { trompo: t } = l;
  const puede = l.aprieta && !l.embiste && !l.pica && !enElAire(t, relieve);
  const { entra, sale, ancla, frena, cuesta } = PLANTARSE;
  const empieza = !l.planta;
  l.planta = entre(l.planta + (puede ? DT / entra : -DT / sale), 0, 1);
  t.ancla = 1 + (ancla - 1) * l.planta;
  if (!puede) return;
  if (empieza) l.ladeo = inclina(t);
  noEndereza(t, l.ladeo);
  const queda = 1 - frena * l.planta * DT;
  t.vel.x *= queda;
  t.vel.z *= queda;
  ponGiro(t, giro(t) * (1 - cuesta * DT));
}

/** Topó con uno plantado: el que se tambalea es él.
 * @type {(t: Trompo) => void} */
export function topa(t) {
  const { vuelca, cae, quita } = PLANTARSE;
  ponGiro(t, giro(t) * (1 - quita));
  ladea(t, haciaAfuera(t), Math.min(vuelca, Math.max(0, cae - inclina(t))));
}

/** Se plantó apenas después del golpe: queda como venía y el que pegó sale
 * rebotado. → a quién rebotó, o null si no alcanzó.
 * @type {(r: Ronda, i: number) => number | null} */
export function alcanza(r, i) {
  const l = r.lados[i];
  const e = l.encajo;
  if (!e || !l.aprieta || l.embiste || l.pica) return null;
  l.encajo = null;
  if (r.mundo.t - e.t > PLANTARSE.tarde) return null;
  const [t, o] = [l.trompo, r.lados[e.de].trompo];
  l.planta = 1;
  t.vel.x = t.vel.z = 0;
  ladea(t, haciaAfuera(t), Math.min(0, e.ladeo - inclina(t)));
  ponGiro(t, e.gira);
  const v = (PLANTARSE.regresa * e.golpe) / o.forma.masa;
  o.vel.x = -e.rumbo.x * v;
  o.vel.z = -e.rumbo.z * v;
  ponGiro(o, Math.sign(giro(o)) * Math.max(0, Math.abs(giro(o)) - e.robo));
  topa(o);
  return e.de;
}
