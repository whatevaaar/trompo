// La picada (ADR 0018): una vez por ronda, el trompo salta y cae de punta donde
// se pidió. El golpe es de la física; se ve venir y el otro puede quitarse.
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
import { plantado } from "./plantarse.js";
import { tocado } from "./rival.js";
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
  falla: 0.2,
  // Si le cae encima: lo que ladea al otro (rad) por cada cm/s del golpe, y
  // cuántas veces más si está plantado.
  vuelca: 0.003,
  clavado: 2,
  // Parte del giro que pierde el otro con el golpe; también crece.
  quita: 0.25,
  // De aquí no pasa lo que se ladea (rad).
  cae: 1.2,
};

/**
 * @typedef {object} Pica
 * @property {number} x  dónde va a caer (cm)
 * @property {number} z
 * @property {number} empieza
 * @property {number} sale  cuándo salta
 * @property {number} cae   cuándo llega
 * @property {number} ang   la inclinación que traía (rad)
 */

/** Empieza una picada hacia (x, z). → false si no puede.
 * @type {(r: Ronda, i: number, x: number, z: number) => boolean} */
export function pica(r, i, x, z) {
  const l = r.lados[i];
  const t = l.trompo;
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
 * → lo que acaba de pasar y, si le cayó a alguien, a quién; o null.
 * @typedef {{ como: "avisa" | "sale" | "falla" } | { como: "acierta", a: number }} Pico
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
  if (toque) encaja(r, toque.lado, toque.fuerza);
  else if (enElAire(t, r.mundo.relieve)) return null;
  else ponGiro(t, giro(t) * (1 - PICADA.falla));
  l.pica = null;
  return toque ? { como: "acierta", a: toque.lado } : { como: "falla" };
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
