// Juega rondas completas con manos simuladas, sin dibujar.
import { azar } from "../src/base/rng.js";
import { DT } from "../src/fisica/mundo.js";
import { MANOS, PIENSA, piensa, tiroDe } from "../src/partida/manos.js";
import {
  SEGUIDO,
  avanza,
  rondaDe,
  tira,
  turnos,
} from "../src/partida/ronda.js";

// Cuánto espera el que sigue antes de lanzar, y el tope de una ronda (s).
const ESPERA = [0.8, 2];
const TOPE = 120;
// Dos golpes a menos de esto (s) son el mismo encuentro.
const JUNTOS = 0.3;
const CADA = Math.round(PIENSA / DT);

// En qué orden piensan. Quien va después ve 0.1 s antes lo que avisa el de antes:
// con más de dos se turnan. Con dos no, porque movería las cifras de los duelos
// (HANDOFF, pendientes).
const piensan = (vez, n) => turnos(n > 2 ? vez % n : 0, n);

/** Una ronda de dos. a, b: { armado, mano, zurdo }. abre: 0 o 1. */
export const juega = (a, b, como) => juegan([a, b], como);

/** Una ronda de los que sean. abre: cuál; los demás siguen en orden. Un lado
 * puede traer su propio `tiro` y `piensa`, con la forma de los de manos.js. */
export function juegan(
  quien,
  { semilla, abre = 0, piezas, relieve, marcador, mira, pasa } = {},
) {
  const rand = azar(semilla);
  const manos = quien.map((q) =>
    typeof q.mano === "string" ? MANOS[q.mano] : q.mano,
  );
  const r = rondaDe(
    quien.map((q) => q.armado),
    piezas,
    relieve,
    marcador,
  );
  const cuenta = { golpes: 0, picotazos: 0, encuentros: 0, sucesos: [] };
  // Cuándo fue el último golpe y cuándo quedaron todos en la mesa (s).
  let ultimo = -Infinity;
  let juntos = 0;
  const tiro = (i) => {
    const t = (quien[i].tiro ?? tiroDe)(r, i, manos[i], rand);
    const { zurdo } = quien[i];
    tira(r, i, zurdo === undefined ? t : { ...t, mano: zurdo ? -1 : 1 });
  };
  const faltan = turnos(abre, quien.length);
  const pausa = ([de, a]) => de + rand() * (a - de);
  tiro(faltan.shift());
  let espera = pausa(ESPERA);
  for (let n = 1; r.gana === null && r.mundo.t < TOPE; n++) {
    avanza(r, (s) => {
      pasa?.(r, s);
      if (s.que === "golpe") {
        cuenta.golpes++;
        if (r.mundo.t - ultimo > JUNTOS) cuenta.encuentros++;
        ultimo = r.mundo.t;
        if (s.golpe.conA === "punta" || s.golpe.conB === "punta")
          cuenta.picotazos = Math.max(cuenta.picotazos, s.golpe.fuerza);
      } else cuenta.sucesos.push(s);
    });
    if (faltan.length && r.mundo.t >= espera) {
      tiro(faltan.shift());
      juntos = r.mundo.t;
      if (faltan.length) espera = juntos + pausa(SEGUIDO);
    }
    if (n % CADA === 0)
      for (const i of piensan(n / CADA, quien.length)) {
        const { lanzado, fuera } = r.lados[i];
        if (lanzado && !fuera)
          (quien[i].piensa ?? piensa)(r, i, manos[i], rand);
      }
    mira?.(r);
  }
  const { t } = r.mundo;
  // Lo que dura con todos en la mesa y lo que pasa al final sin que se toquen.
  const tiempos = { dura: t - juntos, cola: t - Math.max(ultimo, juntos) };
  return { ronda: r, gana: r.gana, motivo: r.motivo, t, ...tiempos, ...cuenta };
}

// Parte de rondas que gana `a`, alternando quién abre.
export function duelo(a, b, n, semilla) {
  const out = { gana: 0, rotura: 0, t: 0, n };
  for (let k = 0; k < n; k++) {
    const j = juega(a, b, { semilla: semilla + k, abre: k % 2 });
    out.gana += Number(j.gana === 0) / n;
    out.rotura += Number(j.motivo === "rotura") / n;
    out.t += j.t / n;
  }
  return out;
}
