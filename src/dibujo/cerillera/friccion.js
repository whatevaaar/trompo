// Cómo raspa un cerillo: se atora en el grano, se suelta de golpe y se vuelve a
// atorar; con lo que corre y qué tan rápido, se calienta hasta prender. Puras
// cuentas, en cm y segundos: aquí no se dibuja nada.
import { entre, mezcla, rampa } from "../../base/num.js";
import { rango } from "../../base/rng.js";
/** @import { Azar } from "../../base/rng.js" */

export const GRANO = {
  // Lo que el dedo se adelanta antes de que se suelte: cada vez, distinto.
  atora: [0.22, 0.75],
  // Suelto corre así de rápido (cm/s), o tantas veces lo que le falta (1/s).
  salta: 85,
  sigue: 42,
  // Cuando le falta esto, ya se volvió a atorar.
  llega: 0.05,
  // Lo más que se queda atrás.
  lejos: 2.3,
  paso: 0.004,
  // Qué tan pronto se nota que cambió de rapidez (s).
  nota: 0.045,
};
export const CALOR = {
  // De paseo y con ganas (cm/s), y lo que calienta cada cm.
  rapidez: [7, 42],
  gana: [0.02, 0.145],
  curva: 1.15,
  // Lo que se enfría cada segundo: en la lija y en el aire.
  enfria: [0.25, 0.7],
  // Cada intento que no prendió deja la cabeza más lista.
  animo: { sube: 0.9, tope: 4 },
  // Desde aquí cuenta como intento, y desde aquí humea.
  intento: 0.08,
  humo: 0.16,
};
const GANAS = [18, 75];
const CHISPAS = {
  desde: 5,
  // Cuántas por cm y qué tan rápido salen (cm/s): de paseo y a todo.
  cuantas: [0.5, 3.6],
  vuela: [9, 42],
};
/** Qué tan aprisa va, de 0 a 1. @type {(v: number) => number} */
export const prisa = (v) => rampa(v, CALOR.rapidez[0], CALOR.rapidez[1]);
/** Lo que calienta un cm a esa rapidez. @type {(v: number) => number} */
export const calienta = (v) =>
  mezcla(CALOR.gana[0], CALOR.gana[1], prisa(v) ** CALOR.curva);
/** Las ganas con que prendió, de 0 a 1. @type {(v: number) => number} */
export const ganas = (v) => rampa(v, GANAS[0], GANAS[1]);
/** Cuántas chispas saca cada cm, y con qué vuelo.
 * @type {(v: number) => { cuantas: number, vuela: number }} */
export function chispea(v) {
  const k = ganas(v);
  const { desde, cuantas, vuela } = CHISPAS;
  return {
    cuantas: v < desde ? 0 : mezcla(cuantas[0], cuantas[1], k),
    vuela: mezcla(vuela[0], vuela[1], k),
  };
}

/**
 * @typedef {object} Paso  lo que pasó en un cuadro
 * @property {number} corrio   lo que raspó (cm), hacia la derecha
 * @property {number} saltos   cuántas veces se soltó
 * @property {boolean} prendio  si fue en este
 */
/** `calma`: no se atora; sigue al dedo parejo.
 * @param {Azar} rand
 * @param {boolean} calma */
export function friccion(rand, calma) {
  let [x, dedo, rapidez, calor, tope] = [0, 0, 0, 0, 0];
  let animo = 1;
  let pegado = true;
  let prendido = false;
  let aguanta = 0;
  const atora = () => {
    pegado = true;
    aguanta = calma ? 0 : rango(rand, GRANO.atora);
  };
  atora();

  /** Un pasito. → lo que se corrió. @type {(h: number) => number} */
  function resbala(h) {
    const falta = dedo - x;
    if (pegado && Math.abs(falta) <= aguanta) return 0;
    pegado = false;
    const v = Math.max(GRANO.salta, Math.abs(falta) * GRANO.sigue);
    const d = Math.sign(falta) * Math.min(Math.abs(falta), v * h);
    x += d;
    x = entre(x, dedo - GRANO.lejos, dedo + GRANO.lejos);
    if (Math.abs(dedo - x) < GRANO.llega) atora();
    return d;
  }
  return {
    x: () => x,
    /** Lo que el dedo le lleva de ventaja (cm). */
    atras: () => dedo - x,
    rapidez: () => rapidez,
    calor: () => calor,
    /** Las ganas que le echaron, de 0 a 1. */
    ganas: () => ganas(tope),
    /** Lo ponen ahí, sin raspar. @type {(en: number) => void} */
    apoya(en) {
      x = dedo = en;
      rapidez = tope = 0;
      atora();
    },
    /** @type {(en: number) => void} */
    lleva(en) {
      dedo = en;
    },
    /** `raspa`: si está contra la lija. @type {(dt: number, raspa: boolean) => Paso} */
    avanza(dt, raspa) {
      let [corrio, saltos, prendio] = [0, 0, false];
      calor *= Math.exp(-CALOR.enfria[raspa ? 0 : 1] * dt);
      if (!raspa) {
        rapidez = 0;
        return { corrio, saltos, prendio };
      }
      const n = Math.max(1, Math.ceil(dt / GRANO.paso));
      const h = dt / n;
      // El dedo llega de a cuadros: aquí se reparte.
      for (let i = 0; i < n && h > 0; i++) {
        const antes = pegado;
        const d = resbala(h);
        if (antes && d) saltos++;
        corrio += d;
        rapidez +=
          (Math.abs(d) / h - rapidez) * (1 - Math.exp(-h / GRANO.nota));
        tope = Math.max(tope, rapidez);
        calor += Math.abs(d) * calienta(rapidez) * animo;
      }
      if (calor >= 1 && !prendido) prendio = prendido = true;
      calor = Math.min(1, calor);
      return { corrio, saltos, prendio };
    },
    /** Lo despegan. Si ya iba caliente, a la otra es más fácil. */
    levanta() {
      const { sube, tope: lomas } = CALOR.animo;
      if (!prendido && calor > CALOR.intento)
        animo = Math.min(lomas, animo + sube);
    },
    /** Prende aunque le falte: cuando se raspa solo. */
    fuerza() {
      calor = 1;
      prendido = true;
    },
    /** Uno nuevo. */
    apaga() {
      calor = rapidez = tope = 0;
      animo = 1;
      prendido = false;
    },
  };
}
