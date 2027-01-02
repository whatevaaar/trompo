// La picada (ADR 0018): una vez por ronda, el trompo salta y cae de punta donde
// se pidió. El golpe es de la física; se ve venir y el otro puede quitarse o
// contestar con la suya (ADR 0045).
import { vec } from "../base/vec.js";
import {
  giro,
  haciaAfuera,
  inclina,
  ladea,
  ponGiro,
  noEndereza,
} from "../fisica/cuerpo.js";
import { DT, G, alturaPiso, detenido, enElAire } from "../fisica/mundo.js";
import { giroNominal } from "./lanzar.js";
import { plantado, topa } from "./plantarse.js";
import { otros, tocado } from "./rival.js";
/** @import { Trompo } from "../fisica/cuerpo.js" */
/** @import { Ronda } from "./ronda.js" */

export const PICADA = {
  // Cuánto avisa antes de saltar y cuánto tarda en caer (s).
  aviso: 0.3,
  vuela: 0.42,
  // Lo que frena lo que traía mientras avisa (1/s).
  frena: 16,
  // Más inclinado que esto (rad) ya no puede saltar.
  tope: 0.8,
  // Parte del giro que pierde si cae en el piso.
  falla: 0.13,
  // Si le cae encima: lo que ladea al otro (rad) por cada cm/s del golpe, y
  // cuántas veces más si está plantado.
  vuelca: 0.003,
  clavado: 2,
  // Parte del giro que pierde el otro con el golpe; también crece.
  quita: 0.25,
  // El giro que gana quien atina, en partes de un buen jalón y sin pasar de ahí.
  gana: 0.2,
  // De aquí no pasa lo que se ladea (rad).
  cae: 1.2,
};
// Contestarla con la suya: «¡Chócala!».
export const CHOCA = {
  // Si la marca cae a menos de esto de él (cm), va contra él.
  cerca: 6,
  // Hasta cuánto después de la hora de caer la espera (s).
  tarde: 0.15,
  // A qué rapidez sale botado quien venía cayendo (cm/s), de lado y para arriba.
  bota: 95,
  sube: 130,
  // Y por cuánto tiempo no se marca nadie con los rebotes (s).
  respiro: 0.3,
};

/**
 * @typedef {object} Pica
 * @property {number} x  dónde va a caer (cm)
 * @property {number} z
 * @property {number} empieza
 * @property {number} sale  cuándo salta
 * @property {number} cae   cuándo llega
 * @property {number} ang   la inclinación que traía (rad)
 *
 * @typedef {object} Choca  espera a quien le va a caer, para botarlo
 * @property {number} de     de quién
 * @property {number} hasta  hasta cuándo vale
 * @property {Pick<Trompo, "pos" | "vel" | "eje" | "L">} venia  cómo estaba justo
 *   antes del golpe
 */

/** Quién le está por caer encima: el que llega primero, o null.
 * @type {(r: Ronda, i: number) => number | null} */
export function amenazado(r, i) {
  const { pos } = r.lados[i].trompo;
  const caeEn = (/** @type {number} */ j) => r.lados[j].pica?.cae ?? Infinity;
  const van = otros(r, i).filter((j) => {
    const p = r.lados[j].pica;
    return !!p && Math.hypot(pos.x - p.x, pos.z - p.z) < CHOCA.cerca;
  });
  return van.sort((a, b) => caeEn(a) - caeEn(b))[0] ?? null;
}
/** Contesta con su picada la que le va a caer. → false si no hay, o no puede.
 * @type {(r: Ronda, i: number) => boolean} */
export function contrapica(r, i) {
  const l = r.lados[i];
  const de = amenazado(r, i);
  if (de === null || l.fuera || l.pico || l.embiste || l.pica) return false;
  if (!l.trompo.dentro || detenido(l.trompo)) return false;
  const { cae } = /** @type {Pica} */ (r.lados[de].pica);
  l.pico = true;
  l.choca = { de, hasta: cae + CHOCA.tarde, venia: { ...l.trompo } };
  return true;
}
/** Si con ese golpe se están chocando las picadas: no marca a nadie.
 * @type {(r: Ronda, a: number, b: number) => boolean} */
export const chocan = ({ lados }, a, b) =>
  lados[a].choca?.de === b || lados[b].choca?.de === a;
/** Antes de la física: recuerda cómo está, y si ya se le pasó, lo suelta.
 * @type {(r: Ronda, i: number) => void} */
export function esperaChoque(r, i) {
  const l = r.lados[i];
  if (!l.choca) return;
  const { pos, vel, eje, L } = l.trompo;
  l.choca.venia = { pos, vel: { ...vel }, eje, L };
  if (r.mundo.t > l.choca.hasta) l.choca = null;
}

/** Empieza una picada hacia (x, z); si le va a caer una, la contesta. → false si no
 * puede.
 * @type {(r: Ronda, i: number, x: number, z: number) => boolean} */
export function pica(r, i, x, z) {
  const l = r.lados[i];
  const t = l.trompo;
  if (contrapica(r, i)) return true;
  if (l.fuera || l.pico || l.embiste || !t.dentro || detenido(t)) return false;
  if (enElAire(t, r.mundo.relieve)) return false;
  if (inclina(t) > PICADA.tope) return false;
  const empieza = r.mundo.t;
  const sale = empieza + PICADA.aviso;
  l.pico = true;
  l.pica = { x, z, empieza, sale, cae: sale + PICADA.vuela, ang: inclina(t) };
  return true;
}

/** Un paso de la picada del lado i, después de la física.
 * → lo que acaba de pasar y, si le cayó a alguien, a quién; o null. «choca»: el
 * otro le contestó con la suya.
 * @typedef {{ como: "avisa" | "sale" | "falla" }
 *   | { como: "acierta" | "choca", a: number }} Pico
 * @type {(r: Ronda, i: number) => Pico | null} */
export function siguePicada(r, i) {
  const l = r.lados[i];
  const p = l.pica;
  if (!p) return null;
  const { trompo: t } = l;
  const ahora = r.mundo.t;
  noEndereza(t, p.ang);
  if (ahora < p.sale) {
    const queda = 1 - PICADA.frena * DT;
    t.vel.x *= queda;
    t.vel.z *= queda;
    const empieza = Math.round((ahora - p.empieza) / DT) === 1;
    return empieza ? { como: "avisa" } : null;
  }
  if (ahora - p.sale < DT) {
    const s = PICADA.vuela;
    const y = alturaPiso(p.x, p.z, r.mundo.relieve) + t.forma.cm;
    t.vel = vec(
      (p.x - t.pos.x) / s,
      (y - t.pos.y) / s + (G * s) / 2,
      (p.z - t.pos.z) / s,
    );
    return { como: "sale" };
  }
  // Rozarse al despegar es un choque cualquiera: solo cuenta lo que pasa al caer.
  if (ahora < p.cae - PICADA.vuela / 2) return null;
  const toque = tocado(r, i);
  if (toque && r.lados[toque.lado].choca?.de === i) {
    bota(r, i, toque.lado);
    return { como: "choca", a: toque.lado };
  }
  if (toque) encaja(r, toque.lado, toque.fuerza);
  else if (enElAire(t, r.mundo.relieve)) return null;
  else ponGiro(t, giro(t) * (1 - PICADA.falla));
  if (toque) premia(r, i);
  l.pica = null;
  return toque ? { como: "acierta", a: toque.lado } : { como: "falla" };
}
/** Atinarle le da giro y le regresa su picada. @type {(r: Ronda, i: number) => void} */
function premia(r, i) {
  const l = r.lados[i];
  const t = l.trompo;
  const trae = Math.abs(giro(t));
  const lleno = giroNominal(t);
  const va = Math.max(trae, Math.min(lleno, trae + PICADA.gana * lleno));
  ponGiro(t, Math.sign(giro(t)) * va);
  l.pico = false;
}
/** El otro le contestó: a ese no le pasa nada y él sale botado, como quien topa con
 * pared. @type {(r: Ronda, i: number, a: number) => void} */
function bota(r, i, a) {
  const [l, o] = [r.lados[i], r.lados[a]];
  const [t, u] = [l.trompo, o.trompo];
  Object.assign(u, o.choca?.venia);
  const [x, z] = [t.pos.x - u.pos.x, t.pos.z - u.pos.z];
  const k = CHOCA.bota / (Math.hypot(x, z) || 1);
  t.vel = vec(x * k, CHOCA.sube, z * k);
  topa(t);
  l.pica = o.choca = null;
  l.respiro = o.respiro = r.mundo.t + CHOCA.respiro;
  premia(r, a);
}
/** Le cayó encima: lo ladea según el golpe, y más si no podía ceder.
 * @type {(r: Ronda, i: number, golpe: number) => void} */
function encaja(r, i, golpe) {
  const l = r.lados[i];
  const t = l.trompo;
  const veces = plantado(l) ? PICADA.clavado : 1;
  ponGiro(t, giro(t) * (1 - PICADA.quita * veces));
  const ang = (PICADA.vuelca * veces * golpe) / t.forma.masa;
  ladea(t, haciaAfuera(t), Math.min(ang, Math.max(0, PICADA.cae - inclina(t))));
  // Aunque siga plantado, de esto no se repone.
  l.ladeo = inclina(t);
}
