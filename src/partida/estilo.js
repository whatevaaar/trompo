// Lo que una maña le agrega a una mano (ADR 0029): cuándo se planta a esperar,
// para qué guarda la picada y cuándo le entran más ganas de embestir. Juzga con
// lo que se ve. Sin maña, nada de esto corre ni gasta azar.
import { giro, inclina } from "../fisica/cuerpo.js";
import { ROTA } from "./dano.js";
import { giroNominal } from "./lanzar.js";
import { plantado } from "./plantarse.js";
import { distancia, otros, rival } from "./rival.js";
/** @import { Mano } from "./manos.js" */
/** @import { Lado, Ronda } from "./ronda.js" */

export const ESTILO = {
  // Ya no espera a quien se ladeó más que esto (rad): le toca ir por él.
  tambalea: 0.35,
  // Se acerca si viene a más de esto (cm/s).
  viene: 4,
  // Plantado, aguanta hasta que se aleje tantas veces más.
  terco: 1.2,
  // Con más de uno enfrente, espera a quien tenga así de más cerca.
  varios: 0.5,
  // Desde más cerca que esto (cm), al saltar lo roza y falla.
  pegado: 7,
  // Clavado de veras es que ya no corre más que esto (cm/s). Quieto del todo no
  // se queda nunca.
  quieto: 15,
  // Con menos que esta parte de un buen giro ya no le alcanza para plantarse.
  sobra: 0.45,
};
/** Con qué parte del giro de un buen jalón anda. @type {(l: Lado) => number} */
const brio = ({ trompo: t }) => Math.abs(giro(t)) / giroNominal(t);

/** Si trae algo rajado: otro picotazo lo acaba. @type {(l: Lado) => boolean} */
export const rajado = (l) => Object.values(l.piezas).includes(ROTA - 1);

/** Si está para la picada que se guardó: clavado o rajado.
 * @type {(o: Lado) => boolean} */
export const aPunto = (o) => plantado(o) || rajado(o);

/** Si ya está bien clavado: recién plantado todavía se resbala.
 * @type {(o: Lado) => boolean} */
export const firme = (o) =>
  plantado(o) && Math.hypot(o.trompo.vel.x, o.trompo.vel.z) < ESTILO.quieto;

/** Cuántas veces más (o menos) se le antoja picar: quien la guarda espera a
 * verlo clavado o rajado. Pegado a él no alcanza a subírsele.
 * @type {(r: Ronda, i: number, m: Mano) => number} */
export function hambre(r, i, m) {
  if (m.guarda === undefined) return 1;
  const j = rival(r, i);
  const o = r.lados[j];
  const pegado = distancia(r, i, j) < ESTILO.pegado;
  return !pegado && (firme(o) || rajado(o)) ? 1 : m.guarda;
}

/** Si se planta a esperarlo: lo tiene cerca y viene para acá. No mira el aviso de
 * la embestida: ese lo contesta con su reflejo, como cualquiera.
 *
 * @type {(r: Ronda, i: number, m: Mano) => boolean} */
export const espera = (r, i, m) =>
  !!m.espera &&
  esperaA(
    r,
    i,
    m.espera * (otros(r, i).length > 1 ? ESTILO.varios : 1),
    rival(r, i),
  );
/** @type {(r: Ronda, i: number, cerca: number, j: number) => boolean} */
function esperaA(r, i, cerca, j) {
  const [l, o] = [r.lados[i], r.lados[j]];
  if (!o.lanzado || l.embiste || l.pica) return false;
  // De la picada que ya vio, mejor se quita; la que no vio lo agarra clavado.
  if (o.pica) return l.mente.avisos[j].actua === Infinity && !!l.planta;
  const { pos: a, vel: v } = l.trompo;
  const { pos: b, vel: w } = o.trompo;
  const [x, z] = [b.x - a.x, b.z - a.z];
  const d = Math.hypot(x, z);
  if (inclina(o.trompo) > ESTILO.tambalea || brio(l) < ESTILO.sobra)
    return false;
  // Ya plantado, ahí se queda mientras ande cerca.
  if (l.planta) return d < cerca * ESTILO.terco;
  const cierra = -((w.x - v.x) * x + (w.z - v.z) * z) / (d || 1);
  return d < cerca && cierra > ESTILO.viene;
}
/** Cuántas veces más (o menos) se le antoja embestir ahora.
 * @type {(r: Ronda, i: number, m: Mano) => number} */
export function antojo(r, i, m) {
  const [l, o] = [r.lados[i], r.lados[rival(r, i)]];
  let veces = 1;
  if (m.brio && brio(l) > m.brio[0]) veces *= m.brio[1];
  if (m.empuja)
    veces *= m.empuja[haciaFuera(l.trompo.pos, o.trompo.pos) ? 0 : 1];
  return veces;
}
/** Si empujar de `a` a `b` es llevarlo a la orilla.
 * @type {(a: { x: number, z: number }, b: { x: number, z: number }) => boolean} */
export const haciaFuera = (a, b) => b.x * (b.x - a.x) + b.z * (b.z - a.z) > 0;

/** Si j es de los que busca su maña: el rajado o clavado de quien guarda la
 * picada, el plantado que da coraje, el que se tambalea para el paciente o el
 * que tiene la orilla atrás.
 * @type {(r: Ronda, i: number, m: Mano, j: number) => boolean} */
export function gusta(r, i, m, j) {
  const [l, o] = [r.lados[i], r.lados[j]];
  if (m.guarda !== undefined && aPunto(o)) return true;
  if (m.coraje && firme(o)) return true;
  if (m.paciente && inclina(o.trompo) > ESTILO.tambalea) return true;
  return !!m.empuja && haciaFuera(l.trompo.pos, o.trompo.pos);
}
