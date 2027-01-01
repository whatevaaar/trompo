// Cómo suena un cerillo en la lija (ADR 0025): granitos de ruido, más y más
// claros según qué tan rápido va, con el cartón de la caja retumbando abajo. Con
// calor, truena. Puras cuentas, como `tierra.js`.
import { mezcla, rampa } from "../base/num.js";
import { rango } from "../base/rng.js";
/** @import { Azar } from "../base/rng.js" */
/** @import { Sonidito } from "./grano.js" */

const LIJA = {
  // Debajo de esto (cm/s) no se oye; hasta esto cambia.
  rapidez: [1.5, 60],
  // Granos por segundo, qué tan fuertes y de qué color (Hz).
  granos: [38, 270],
  nivel: [0.75, 1.3],
  color: [
    [1300, 3200],
    [2300, 6400],
  ],
  q: 0.75,
  dura: [0.0022, 0.0055],
  // A jalones: cada tanto (cm) se atora y se calla casi todo.
  jalon: { cm: 0.55, hondo: 0.72 },
  varia: [0.35, 1],
  paso: [0.5, 1.5],
};
const CARTON = {
  // Un toque de la caja cada tantos cm.
  cada: [0.7, 1.5],
  nivel: [0.05, 0.17],
  tono: [1.15, 1.6],
  seco: 0.5,
};
const TRUENA = {
  // Con el calor: chasquidos por segundo, y el soplido que ya quiere.
  veces: 60,
  hz: [5200, 9000],
  dura: 0.0012,
  nivel: [0.5, 1.5],
  sopla: { desde: 0.45, hz: [2600, 4200], dura: 0.016, nivel: 0.34, veces: 70 },
};
/** Granos por segundo a esa rapidez. @type {(v: number) => number} */
export const granosDeLija = (v) =>
  v < LIJA.rapidez[0]
    ? 0
    : mezcla(
        LIJA.granos[0],
        LIJA.granos[1],
        rampa(v, LIJA.rapidez[0], LIJA.rapidez[1]),
      );

/** Se le dice cómo va y da lo que cae en ese rato (s), con su hora.
 * @type {(rand: Azar) => (rapidez: number, calor: number, desde: number, hasta: number) => Sonidito[]} */
export function raspon(rand) {
  let [lleva, sigue] = [0, 0];
  return (rapidez, calor, desde, hasta) => {
    const cuantos = granosDeLija(rapidez);
    if (!cuantos) return [];
    const k = rampa(rapidez, LIJA.rapidez[0], LIJA.rapidez[1]);
    const nivel = mezcla(LIJA.nivel[0], LIJA.nivel[1], k);
    const [grave, clara] = LIJA.color;
    /** @type {Sonidito[]} */
    const out = [];
    /** @type {(veces: number, haz: (en: number) => void) => void} */
    const riega = (veces, haz) => {
      if (veces <= 0) return;
      for (let en = desde; ;) {
        en += rango(rand, LIJA.paso) / veces;
        if (en >= hasta) return;
        haz(en);
      }
    };
    const { cm, hondo } = LIJA.jalon;
    riega(cuantos, (en) => {
      const va = ((lleva + (en - desde) * rapidez) / cm) % 1;
      out.push({
        en,
        // Se suelta de golpe y se va apagando hasta que se atora.
        nivel: nivel * (1 - hondo * va) * rango(rand, LIJA.varia),
        hz: mezcla(rango(rand, grave), rango(rand, clara), k),
        q: LIJA.q,
        dura: rango(rand, LIJA.dura),
      });
    });
    const corre = (hasta - desde) * rapidez;
    for (; sigue < lleva + corre; sigue += rango(rand, CARTON.cada))
      out.push({
        en: desde + Math.max(0, sigue - lleva) / rapidez,
        nivel: mezcla(CARTON.nivel[0], CARTON.nivel[1], k),
        tono: rango(rand, CARTON.tono),
        seco: CARTON.seco,
      });
    lleva += corre;
    riega(calor * k * TRUENA.veces, (en) =>
      out.push({
        en,
        nivel: nivel * rango(rand, TRUENA.nivel),
        hz: rango(rand, TRUENA.hz),
        q: 1,
        dura: TRUENA.dura,
      }),
    );
    const s = TRUENA.sopla;
    const quiere = rampa(calor, s.desde, 1);
    riega(quiere * s.veces, (en) =>
      out.push({
        en,
        nivel: s.nivel * quiere,
        hz: rango(rand, s.hz),
        q: LIJA.q,
        dura: s.dura,
      }),
    );
    return out;
  };
}
