// Lo que se hace después de lanzar (ADR 0008):
//   giro → estabilidad (estabilizar) → empujón (respingo).
// «A la mano» recoge el trompo una vez y lo suelta en otro lado.
import { cruz, gira, mas, por, unidad, vec, ARRIBA } from "../base/vec.js";
import { giro, inclina, ponGiro } from "../fisica/cuerpo.js";
import { DT, alturaPiso, detenido } from "../fisica/mundo.js";
import { giroDeSalida } from "./lanzar.js";
/** @import { Vec } from "../base/vec.js" */
/** @import { Trompo } from "../fisica/cuerpo.js" */
/** @import { Golpe } from "../fisica/mundo.js" */
/** @import { Lado, Ronda } from "./ronda.js" */

export const ESTABILIZA = {
  // Parte del giro que cuesta cada segundo.
  cuesta: 0.16,
  // rad/s con que se endereza a giro completo; baja con el giro al cuadrado.
  endereza: 0.42,
};
export const RESPINGO = {
  // Cuánto dura la ventana (s): solo empuja si hay contacto ahí.
  ventana: 0.14,
  // Lo que avienta al otro (cm/s), y lo que inclina al que lo hace (rad).
  empuja: 85,
  acierta: 0.06,
  falla: 0.3,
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

/** Gira el eje y su momento juntos. @type {(t: Trompo, k: Vec, ang: number) => void} */
function ladea(t, k, ang) {
  t.eje = unidad(gira(t.eje, k, ang));
  t.L = gira(t.L, k, ang);
}
/** El eje de giro que lo inclina más. @type {(t: Trompo) => Vec} */
const haciaAfuera = (t) => unidad(cruz(ARRIBA, t.eje), vec(1, 0, 0));

/** Un paso de estabilizador apretado. @type {(l: Lado) => void} */
export function estabiliza(l) {
  const t = l.trompo;
  const vigor = Math.min(1, Math.abs(giro(t)) / giroDeSalida(t, 1));
  const responde = RESPONDE.get(l.armado.punta) ?? 1;
  const gana = ESTABILIZA.endereza * responde * vigor * vigor * DT;
  ladea(t, haciaAfuera(t), -Math.min(gana, inclina(t)));
  ponGiro(t, giro(t) * (1 - ESTABILIZA.cuesta * DT));
}

/** Abre la ventana del respingo. → false si ya se usó.
 * @type {(r: Ronda, i: number) => boolean} */
export function respinga(r, i) {
  const l = r.lados[i];
  if (!l.puede.respingo || !l.trompo.dentro || detenido(l.trompo)) return false;
  l.puede.respingo = false;
  l.ventana = r.mundo.t + RESPINGO.ventana;
  return true;
}
/** Si hubo contacto en la ventana, avienta; si se cerró, se paga.
 * → "acierta", "falla" o null.
 * @type {(r: Ronda, i: number) => "acierta" | "falla" | null} */
export function resuelveRespingo(r, i) {
  const l = r.lados[i];
  if (!l.ventana) return null;
  const g = r.mundo.golpes.find((g) => g.a === i || g.b === i);
  if (g) {
    avienta(r, i, g);
    ladea(l.trompo, haciaAfuera(l.trompo), RESPINGO.acierta);
  } else if (r.mundo.t < l.ventana) return null;
  else ladea(l.trompo, haciaAfuera(l.trompo), RESPINGO.falla);
  l.ventana = 0;
  return g ? "acierta" : "falla";
}
/** @type {(r: Ronda, i: number, g: Golpe) => void} */
function avienta(r, i, g) {
  const a = r.lados[i].trompo;
  const b = r.lados[1 - i].trompo;
  const n = por(g.n, g.a === i ? 1 : -1);
  const J = RESPINGO.empuja * Math.min(a.forma.masa, b.forma.masa);
  a.vel = mas(a.vel, n, J / a.forma.masa);
  b.vel = mas(b.vel, n, -J / b.forma.masa);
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
