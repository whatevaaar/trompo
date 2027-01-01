// El final de la ronda (ADR 0023): ya se decidió quién ganó y aquí nada cambia
// eso. Solo mueve a los trompos despacio mientras el que perdió se cae, y dice
// a qué hora va cada cosa.
import { mezcla, rampa } from "../base/num.js";
import { haciaAfuera, inclina, ladea } from "../fisica/cuerpo.js";
import { DT, enElAire, paso } from "../fisica/mundo.js";
import { cayo, sigueCayendo } from "./caida.js";
import { acuesta, suelta } from "./fuera.js";
import { otros } from "./rival.js";
/** @import { Ronda } from "./ronda.js" */

export const FINAL = {
  // Cuánto dura la cámara lenta (s) y qué tan despacio va.
  lento: 0.75,
  corre: 0.38,
  // Si se cayó, empieza así de despacio y acaba así: alcanza a llegar abajo.
  vacio: [0.35, 0.95],
  // Cuánto se queda el ganador solo antes del remate (s).
  calla: 0.3,
  // Lo que se queda el remate antes de otra ronda (s).
  queda: 1.85,
  // Antes de esto (s) un toque todavía es de la pelea.
  atiende: 0.35,
  // El ganador regresa raspando así de fuerte. Acabada la partida se queda este
  // rato (s) y se va apagando.
  vuelve: 0.8,
  solo: 3.2,
  apaga: 1.6,
};
const CAE = {
  // Los dos se quedan en su lugar (1/s), y el que ganó se endereza (rad/s).
  clava: [120, 60],
  derecho: 0.5,
};
const REMATE = FINAL.lento + FINAL.calla;

/**
 * @typedef {object} Final
 * @property {number} t      lo que lleva (s)
 * @property {number} sobra  lo que falta por simular (s)
 * @property {{ x: number, z: number }[]} [quietos]  con más de dos, dónde se queda
 *   cada quien desde que cae la caja: que ninguno ruede frente a lo que dice
 *
 * @typedef {"tumba" | "remate" | "sigue"} Hora
 */
/** Lo que cada quien traía a medias, se acaba con la ronda.
 * @type {(r: Ronda) => Final} */
export function final(r) {
  r.lados.forEach(suelta);
  return { t: 0, sobra: 0 };
}

/** El último en salir: el que se ve caer. @type {(r: Ronda, gana: number) => number} */
export const ultimo = (r, gana) => r.fuera.at(-1)?.lado ?? otros(r, gana)[0];

/** Un paso después de acabar: el ganador sigue y el otro se cae. Si alguien salió
 * apenas antes, termina lo suyo.
 * @type {(r: Ronda) => void} */
function cae(r) {
  if (r.gana === null) return;
  const perdio = ultimo(r, r.gana);
  const [gano, t] = [r.gana, perdio].map((i) => r.lados[i].trompo);
  const { relieve } = r.mundo;
  for (const { lado, motivo } of r.fuera) {
    const { trompo: q } = r.lados[lado];
    if (lado === perdio || !q.dentro) continue;
    if (motivo === "caida") sigueCayendo(q, relieve);
    else acuesta(q);
  }
  const alVacio = r.motivo === "caida";
  ladea(gano, haciaAfuera(gano), -Math.min(inclina(gano), CAE.derecho * DT));
  [gano, t].forEach((q, i) => {
    // Al que va por el aire no hay de dónde agarrarlo.
    if (relieve.filo && enElAire(q, relieve)) return;
    q.vel.x *= 1 - CAE.clava[i] * DT;
    q.vel.z *= 1 - CAE.clava[i] * DT;
  });
  if (alVacio) sigueCayendo(t, relieve);
  if (cayo(gano, relieve)) sigueCayendo(gano, relieve);
  if (alVacio) return paso(r.mundo);
  acuesta(t);
  paso(r.mundo);
}

/** De su lugar ya no se mueven; caerse de lado, sí. @type {(r: Ronda, f: Final) => void} */
function clava({ lados }, { quietos = [] }) {
  quietos.forEach(({ x, z }, i) => {
    const { pos, vel } = lados[i].trompo;
    [pos.x, pos.z, vel.x, vel.z] = [x, z, 0, 0];
  });
}
/** @type {(r: Ronda, f: Final) => number} */
const despacio = ({ motivo }, { t }) =>
  motivo === "caida"
    ? mezcla(FINAL.vacio[0], FINAL.vacio[1], t / FINAL.lento)
    : FINAL.corre;

/** Avanza el final. `partida`: si con esta se acabó todo, ya no sigue otra.
 * → lo que acaba de tocar.
 * @type {(r: Ronda, f: Final, dt: number, partida: boolean) => Hora | null} */
export function sigueFinal(r, f, dt, partida) {
  const antes = f.t;
  f.t += dt;
  f.sobra += dt * (f.t < FINAL.lento ? despacio(r, f) : 1);
  if (f.t < REMATE + FINAL.solo + FINAL.apaga)
    for (; f.sobra >= DT; f.sobra -= DT) {
      cae(r);
      clava(r, f);
    }
  /** @type {(s: number) => boolean} */
  const cruza = (s) => antes < s && f.t >= s;
  if (cruza(FINAL.lento)) return "tumba";
  if (cruza(REMATE)) {
    if (r.lados.length > 2)
      f.quietos = r.lados.map(({ trompo: { pos } }) => ({
        x: pos.x,
        z: pos.z,
      }));
    return "remate";
  }
  if (cruza(REMATE + FINAL.queda) && !partida) return "sigue";
  return null;
}
/** Un toque se adelanta: al remate o, si ya salió, a la otra ronda.
 * @type {(f: Final) => void} */
export function adelanta(f) {
  if (f.t < FINAL.atiende) return;
  f.t = Math.max(f.t, f.t < REMATE ? REMATE : REMATE + FINAL.queda) - DT;
}
/** Cómo se oye un lado: el que perdió, acabándose como moneda; el que ganó calla
 * un momento y luego se queda raspando solo.
 * @type {(r: Ronda, f: Final, lado: number) => { fuerza: number, cae?: number, acabo: boolean }} */
export function suenaEnFinal(r, f, lado) {
  if (lado !== r.gana) {
    // Quien salió antes ya se había callado.
    if (r.gana !== null && lado !== ultimo(r, r.gana))
      return { fuerza: 0, acabo: true };
    // En el aire no hay contra qué sonar.
    if (r.motivo === "caida") return { fuerza: 0, acabo: true };
    return { fuerza: 0, cae: f.t, acabo: true };
  }
  const { lento, solo, apaga } = FINAL;
  const calla = 1 - rampa(f.t, lento / 2, lento);
  const vuelve = rampa(f.t, lento + FINAL.calla / 2, REMATE);
  const queda = 1 - rampa(f.t, REMATE + solo, REMATE + solo + apaga);
  const fuerza = Math.max(calla, FINAL.vuelve * vuelve) * queda;
  return { fuerza, acabo: true };
}
