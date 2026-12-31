// El final de la ronda (ADR 0023): ya se decidió quién ganó y aquí nada cambia
// eso. Solo mueve a los trompos despacio mientras el que perdió se cae, y dice
// a qué hora va cada cosa.
import { entre, rampa } from "../base/num.js";
import {
  giro,
  haciaAfuera,
  inclina,
  ladea,
  ponGiro,
} from "../fisica/cuerpo.js";
import { DT, paso } from "../fisica/mundo.js";
/** @import { Ronda } from "./ronda.js" */

export const FINAL = {
  // Cuánto dura la cámara lenta (s) y qué tan despacio va.
  lento: 0.75,
  corre: 0.38,
  // Cuánto se queda el ganador solo antes del remate (s).
  calla: 0.3,
  // Lo que se queda el remate antes de otra ronda (s).
  queda: 1.85,
  // Antes de esto (s) un toque todavía es de la pelea.
  atiende: 0.35,
  // Acabada la partida, el ganador zumba este rato (s) y se va apagando.
  solo: 3.2,
  apaga: 1.6,
};
const CAE = {
  // El que perdió se frena (1/s) y se va de lado (rad/s) hasta acostarse.
  frena: 9,
  ladea: 5,
  acostado: 1.35,
  // Los dos se quedan en su lugar (1/s), y el que ganó se endereza (rad/s).
  clava: [120, 60],
  derecho: 0.5,
};
const REMATE = FINAL.lento + FINAL.calla;

/**
 * @typedef {object} Final
 * @property {number} t      lo que lleva (s)
 * @property {number} sobra  lo que falta por simular (s)
 *
 * @typedef {"tumba" | "remate" | "sigue"} Hora
 */
/** Lo que cada quien traía a medias, se acaba con la ronda.
 * @type {(r: Ronda) => Final} */
export function final(r) {
  for (const l of r.lados) {
    l.aprieta = false;
    l.embiste = l.pica = null;
    l.planta = 0;
    l.trompo.ancla = 1;
  }
  return { t: 0, sobra: 0 };
}

/** Un paso después de acabar: el ganador sigue y el otro se cae.
 * @type {(r: Ronda) => void} */
function cae(r) {
  if (r.gana === null) return;
  const [gano, t] = [r.gana, 1 - r.gana].map((i) => r.lados[i].trompo);
  ladea(gano, haciaAfuera(gano), -Math.min(inclina(gano), CAE.derecho * DT));
  [gano, t].forEach(({ vel }, i) => {
    vel.x *= 1 - CAE.clava[i] * DT;
    vel.z *= 1 - CAE.clava[i] * DT;
  });
  ponGiro(t, giro(t) * (1 - CAE.frena * DT));
  if (inclina(t) < CAE.acostado) ladea(t, haciaAfuera(t), CAE.ladea * DT);
  paso(r.mundo);
}

/** Avanza el final. `partida`: si con esta se acabó todo, ya no sigue otra.
 * → lo que acaba de tocar.
 * @type {(r: Ronda, f: Final, dt: number, partida: boolean) => Hora | null} */
export function sigueFinal(r, f, dt, partida) {
  const antes = f.t;
  f.t += dt;
  f.sobra += dt * (f.t < FINAL.lento ? FINAL.corre : 1);
  const mueve = f.t < REMATE + FINAL.solo + FINAL.apaga;
  for (; mueve && f.sobra >= DT; f.sobra -= DT) cae(r);
  /** @type {(s: number) => boolean} */
  const cruza = (s) => antes < s && f.t >= s;
  if (cruza(FINAL.lento)) return "tumba";
  if (cruza(REMATE)) return "remate";
  if (cruza(REMATE + FINAL.queda) && !partida) return "sigue";
  return null;
}
/** Un toque se adelanta: al remate o, si ya salió, a la otra ronda.
 * @type {(f: Final) => void} */
export function adelanta(f) {
  if (f.t < FINAL.atiende) return;
  f.t = Math.max(f.t, f.t < REMATE ? REMATE : REMATE + FINAL.queda) - DT;
}
/** Con cuánta fuerza zumba un lado, de 0 a 1: primero se oye caer al que
 * perdió; luego, nadie; y el que ganó se queda solo.
 * @type {(r: Ronda, f: Final, lado: number) => number} */
export function zumbaEnFinal(r, f, lado) {
  if (lado !== r.gana) return entre(1 - f.t / FINAL.lento, 0, 1);
  const { lento, solo, apaga } = FINAL;
  const calla = 1 - rampa(f.t, lento / 2, lento);
  const vuelve = rampa(f.t, lento + FINAL.calla / 2, REMATE);
  const queda = 1 - rampa(f.t, REMATE + solo, REMATE + solo + apaga);
  return Math.max(calla, vuelve) * queda;
}
