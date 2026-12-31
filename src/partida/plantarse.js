// Plantarse (ADR 0017): mientras aprietas, tu trompo se clava. De lado casi no
// lo mueven y quien lo embiste rebota. Quema giro y no endereza.
import { entre } from "../base/num.js";
import {
  giro,
  haciaAfuera,
  inclina,
  ladea,
  ponGiro,
} from "../fisica/cuerpo.js";
import { DT, enElAire } from "../fisica/mundo.js";
/** @import { Trompo } from "../fisica/cuerpo.js" */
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
  cuesta: 0.35,
  // Todavía vale si aprieta a esto del golpe (s): el aviso de la embestida es
  // más corto que la reacción de una persona.
  tarde: 0.1,
  // Con qué parte de lo que pegó sale rebotado quien lo embistió a tiempo de
  // que el otro alcanzara a plantarse.
  regresa: 0.5,
  // Quien topa con un plantado: lo que se ladea (rad) por cada cm/s que
  // rebotó, y hasta dónde.
  vuelca: 0.0022,
  cae: 1.2,
};

/**
 * @typedef {object} Encajo  una embestida que lo agarró sin plantarse
 * @property {number} t
 * @property {{ x: number, z: number }} rumbo
 * @property {number} golpe  impulso (g·cm/s)
 * @property {number} ang    lo que lo ladeó (rad)
 */

/** Si ya está clavado. @type {(l: Lado) => boolean} */
export const plantado = (l) => l.planta > 1 / 2;

/** Un paso: se clava si aprieta y no anda en otra cosa.
 * @type {(l: Lado) => void} */
export function siguePlantado(l) {
  const { trompo: t } = l;
  const puede = l.aprieta && !l.embiste && !l.pica && !enElAire(t);
  const { entra, sale, ancla, frena, cuesta } = PLANTARSE;
  l.planta = entre(l.planta + (puede ? DT / entra : -DT / sale), 0, 1);
  t.ancla = 1 + (ancla - 1) * l.planta;
  if (!puede) return;
  const queda = 1 - frena * l.planta * DT;
  t.vel.x *= queda;
  t.vel.z *= queda;
  ponGiro(t, giro(t) * (1 - cuesta * DT));
}

/** Topó con uno plantado: el golpe se le regresa.
 * @type {(t: Trompo, golpe: number) => void} */
export function topa(t, golpe) {
  const { vuelca, cae } = PLANTARSE;
  const cabe = Math.max(0, cae - inclina(t));
  ladea(t, haciaAfuera(t), Math.min(cabe, (vuelca * golpe) / t.forma.masa));
}

/** Se plantó apenas después del golpe: se detiene, recupera lo que lo ladearon
 * y el que pegó sale rebotado. → true si alcanzó.
 * @type {(r: Ronda, i: number) => boolean} */
export function alcanza(r, i) {
  const l = r.lados[i];
  const e = l.encajo;
  if (!e || !l.aprieta) return false;
  l.encajo = null;
  if (r.mundo.t - e.t > PLANTARSE.tarde) return false;
  const [t, o] = [l.trompo, r.lados[1 - i].trompo];
  l.planta = 1;
  t.vel.x = t.vel.z = 0;
  ladea(t, haciaAfuera(t), -Math.min(e.ang, inclina(t)));
  const v = (PLANTARSE.regresa * e.golpe) / o.forma.masa;
  o.vel.x = -e.rumbo.x * v;
  o.vel.z = -e.rumbo.z * v;
  topa(o, e.golpe);
  return true;
}
