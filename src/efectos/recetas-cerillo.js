// El cerillo del menú: truena, agarra y sopla (ADR 0025). El raspado, que sigue
// al dedo, es de `raspon.js`.
/** @import { Capa, Receta } from "./recetas.js" */

/** @type {Capa} */
export const PRENDE = {
  hz: 2400,
  a: 5200,
  en: 0.1,
  q: 0.7,
  decae: 0.07,
  nivel: 0.8,
  veces: [0.25],
};

export const CERILLO = /** @satisfies {Record<string, Receta>} */ ({
  chispa: {
    dura: 0.16,
    varias: 3,
    capas: [
      { hz: 5200, a: 2600, en: 0.05, q: 0.8, decae: 0.016, nivel: 1 },
      { tac: [3600, 0.5], veces: [0.012, 0.034] },
      { madera: [620, 0.022, 0.3] },
    ],
  },
  prende: {
    dura: 0.95,
    capas: [
      PRENDE,
      { tac: [5200, 0.7], veces: [0, 0.018, 0.041, 0.07, 0.12] },
      // El «fsss»: entra de golpe y se va bajando.
      {
        hz: 4600,
        a: 1500,
        en: 0.5,
        q: 0.5,
        decae: 0.17,
        nivel: 1,
        ataque: 0.03,
      },
      // Y el aire que jala la flama.
      {
        hz: 420,
        a: 230,
        en: 0.4,
        q: 0.6,
        decae: 0.16,
        nivel: 1.2,
        ataque: 0.06,
      },
    ],
  },
});
