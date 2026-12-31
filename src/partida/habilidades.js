// Lo que cuida al trompo después de lanzar (ADR 0008): enderezar cambia giro
// por estabilidad. El ataque es la embestida, en embestida.js.
// «A la mano» recoge el trompo una vez y lo suelta en otro lado.
import { vec } from "../base/vec.js";
import {
  giro,
  haciaAfuera,
  inclina,
  ladea,
  ponGiro,
} from "../fisica/cuerpo.js";
import { DT, alturaPiso, detenido } from "../fisica/mundo.js";
import { giroNominal } from "./lanzar.js";
/** @import { Trompo } from "../fisica/cuerpo.js" */
/** @import { Lado, Ronda } from "./ronda.js" */

export const ESTABILIZA = {
  // Parte del giro que cuesta cada segundo.
  cuesta: 0.16,
  // rad/s con que se endereza a giro completo; baja con el giro al cuadrado.
  endereza: 0.42,
};
export const MANO = {
  // Cuánto está fuera de la mesa (s) y cuánto giro conserva.
  tarda: 0.45,
  conserva: 0.9,
  // Desde dónde se suelta (cm sobre el piso).
  alto: 13,
  // Más inclinado que esto (rad) ya no se deja recoger.
  tope: 0.8,
};
// Cuánto responde cada punta al estabilizador: la que se endereza sola, menos.
const RESPONDE = new Map(Object.entries({ clavo: 1, bola: 0.7, chata: 0.6 }));

/** Un paso de estabilizador apretado. @type {(l: Lado) => void} */
export function estabiliza(l) {
  const t = l.trompo;
  const vigor = Math.min(1, Math.abs(giro(t)) / giroNominal(t));
  const responde = RESPONDE.get(l.armado.punta) ?? 1;
  const gana = ESTABILIZA.endereza * responde * vigor * vigor * DT;
  ladea(t, haciaAfuera(t), -Math.min(gana, inclina(t)));
  ponGiro(t, giro(t) * (1 - ESTABILIZA.cuesta * DT));
}

/** @type {(l: Lado) => boolean} */
export const sePuedeRecoger = (l) =>
  l.puede.mano &&
  l.trompo.dentro &&
  !detenido(l.trompo) &&
  inclina(l.trompo) < MANO.tope;

/** Recoge el trompo; caerá en (x, z). @type {(r: Ronda, i: number, x: number, z: number) => boolean} */
export function recoge(r, i, x, z) {
  const l = r.lados[i];
  if (!sePuedeRecoger(l)) return false;
  l.puede.mano = false;
  l.trompo.dentro = false;
  l.enMano = { x, z, hasta: r.mundo.t + MANO.tarda };
  return true;
}
/** Lo suelta cuando toca. @type {(r: Ronda, l: Lado) => boolean} */
export function suelta(r, l) {
  if (!l.enMano || r.mundo.t < l.enMano.hasta) return false;
  const { x, z } = l.enMano;
  const t = l.trompo;
  const w = giro(t) * MANO.conserva;
  t.pos = vec(x, alturaPiso(x, z) + t.forma.cm + MANO.alto, z);
  t.vel = vec();
  t.eje = vec(0, 1, 0);
  t.L = vec();
  ponGiro(t, w);
  t.dentro = true;
  l.enMano = null;
  return true;
}
