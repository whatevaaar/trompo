// De qué está hecho cada sonido (ADR 0023): capas de tono o de ruido que
// nacen, se mueven y se apagan. La madera suena a varias notas que no son
// armónicas entre sí; el barro y la cuerda, a ruido con color.

/**
 * @typedef {object} Capa  con `q` es ruido alrededor de `hz`; sin ella, tono
 * @property {number} hz
 * @property {number} [a]      a qué nota llega
 * @property {number} [en]     y en cuánto (s); si no, en lo que dura el sonido
 * @property {number} [q]
 * @property {number} decae    en cuánto baja a un tercio (s)
 * @property {number} nivel
 * @property {number} [ataque]  cuánto tarda en entrar (s)
 * @property {number[]} [veces]  a qué horas suena (s); si no, al empezar
 *
 * Lo que se repite se escribe corto: `madera` y `tac`, nota, decaimiento o
 * nivel; `teclas` de marimba, nota, hora, nivel y decaimiento.
 * @typedef {Capa | { madera: number[], veces?: number[] }
 *   | { tac: number[], veces?: number[] } | { teclas: number[][] }} Parte
 *
 * @typedef {object} Receta
 * @property {number} dura   s
 * @property {number} [varias]  cuántas versiones se hacen, para no repetir
 * @property {Parte[]} capas
 */

/** Una tecla, si no dice otra cosa. */
export const SUENA = { nivel: 1, decae: 0.26 };
/** Cada diente de la matraca, cada vez más seguido. */
const DIENTES = [
  0, 0.017, 0.034, 0.05, 0.066, 0.081, 0.095, 0.108, 0.12, 0.131, 0.141, 0.15,
  0.158, 0.166,
];
const CRUJE = [0, 0.019, 0.031, 0.056, 0.067, 0.092];
const ASTILLA = [0.05, 0.075, 0.12, 0.138, 0.19, 0.24, 0.31];
/** Notas (Hz). */
const N = {
  sol3: 196,
  la3: 220,
  do4: 261.6,
  mib4: 311.1,
  mi4: 329.6,
  fas4: 370,
  sol4: 392,
  la4: 440,
  do5: 523.3,
  mi5: 659.3,
  sol5: 784,
  do6: 1046.5,
};
// Dos teclas picadas, cada vez más fuerte.
const PICA = { veces: 10, desde: 1.17, cada: 0.055, nivel: [0.45, 0.04] };
const REDOBLE = Array.from({ length: PICA.veces }, (_, i) => [
  i % 2 ? N.sol5 : N.mi5,
  PICA.desde + i * PICA.cada,
  PICA.nivel[0] + PICA.nivel[1] * i,
  SUENA.decae / 2,
]);
/** Un cohete lejano: truena y se desmorona. @type {Capa[]} */
const COHETE = [
  { hz: 420, a: 230, en: 0.2, q: 0.9, decae: 0.1, nivel: 1 },
  { hz: 2600, q: 1.5, decae: 0.16, nivel: 0.35, ataque: 0.03 },
];

const TRUENAN = [1.05, 1.77, 2.05];

// La caja del remate tarda 0.2 s en caer (`CAIDA`, en src/dibujo/remate.js).
const PEGA = { madera: [262, 0.05, 0.9], veces: [0.2] };
/** @type {Capa} */
const PRENDE = {
  hz: 2400,
  a: 5200,
  en: 0.1,
  q: 0.7,
  decae: 0.07,
  nivel: 0.8,
  veces: [0.25],
};
/** @type {Capa} */
const APAGA = {
  hz: 3000,
  a: 700,
  en: 0.2,
  q: 0.9,
  decae: 0.09,
  nivel: 0.5,
  veces: [0.25],
};

/** @satisfies {Record<string, Receta>} */
export const RECETAS = {
  // --- Golpes ---
  choque: {
    dura: 0.32,
    varias: 4,
    capas: [{ madera: [330, 0.062, 1] }, { tac: [2600, 0.55] }],
  },
  // La panza hueca, solo en los golpes fuertes.
  retumbo: {
    dura: 0.5,
    varias: 2,
    capas: [
      { madera: [222, 0.13, 1] },
      { hz: 300, a: 215, en: 0.06, decae: 0.09, nivel: 0.8 },
    ],
  },
  // La punta de fierro: un pinchazo agudo encima de la madera.
  clavo: {
    dura: 0.16,
    varias: 3,
    capas: [
      { hz: 1870, decae: 0.03, nivel: 0.8 },
      { hz: 3120, decae: 0.022, nivel: 0.6 },
      { tac: [4200, 0.5] },
    ],
  },
  // Contra la guarnición: seco, sin nota, y le cae tierra.
  bordazo: {
    dura: 0.34,
    varias: 3,
    capas: [
      { hz: 296, decae: 0.036, nivel: 1 },
      { hz: 505, decae: 0.024, nivel: 0.6 },
      { hz: 620, q: 0.7, decae: 0.03, nivel: 1.3 },
      { hz: 3400, q: 0.6, decae: 0.075, nivel: 0.3, ataque: 0.012 },
    ],
  },
  raja: {
    dura: 0.3,
    varias: 3,
    capas: [
      { tac: [3000, 1], veces: CRUJE },
      { hz: 1150, q: 5, decae: 0.018, nivel: 1.6, veces: CRUJE },
      { hz: 520, a: 340, en: 0.12, decae: 0.05, nivel: 0.7 },
    ],
  },
  rompe: {
    dura: 0.75,
    varias: 2,
    capas: [
      { hz: 1500, a: 500, en: 0.1, q: 0.6, decae: 0.055, nivel: 2.2 },
      { madera: [225, 0.12, 1] },
      { tac: [3400, 0.9], veces: ASTILLA },
      { madera: [620, 0.03, 0.4], veces: ASTILLA },
    ],
  },
  // --- La cuerda ---
  jalonCorto: {
    dura: 0.24,
    capas: [
      { hz: 700, a: 1100, en: 0.12, q: 2, decae: 0.07, nivel: 1, ataque: 0.03 },
    ],
  },
  jalonBueno: {
    dura: 0.36,
    capas: [
      {
        hz: 600,
        a: 2400,
        en: 0.17,
        q: 2.2,
        decae: 0.1,
        nivel: 1,
        ataque: 0.05,
      },
      { tac: [2800, 1.4], veces: [0.17] },
      { madera: [480, 0.04, 0.5], veces: [0.17] },
    ],
  },
  // Con madre: el zumbido de la cuerda, el latigazo y el trompo que bufa.
  jalonMadre: {
    dura: 0.62,
    capas: [
      { hz: 420, a: 4200, en: 0.19, q: 2, decae: 0.12, nivel: 1, ataque: 0.05 },
      { hz: 3600, q: 0.5, decae: 0.022, nivel: 2.4, veces: [0.19, 0.225] },
      { madera: [300, 0.09, 0.8], veces: [0.19] },
      { hz: 260, a: 430, en: 0.4, decae: 0.16, nivel: 0.5, veces: [0.2] },
      { hz: 520, a: 865, en: 0.4, decae: 0.13, nivel: 0.35, veces: [0.2] },
    ],
  },
  // --- La embestida: una matraca que se apura, y sale ---
  matraca: {
    dura: 0.24,
    capas: [
      // El cuerpo, parejo: se oye desde el primer instante.
      { hz: 760, a: 1150, en: 0.17, q: 2.5, decae: 0.3, nivel: 1.5 },
      { tac: [2300, 1], veces: DIENTES },
      { hz: 940, a: 1180, en: 0.17, decae: 0.018, nivel: 1, veces: DIENTES },
      { hz: 1610, decae: 0.014, nivel: 0.8, veces: DIENTES },
    ],
  },
  sale: {
    dura: 0.3,
    capas: [
      {
        hz: 1700,
        a: 420,
        en: 0.2,
        q: 1.3,
        decae: 0.07,
        nivel: 1,
        ataque: 0.01,
      },
    ],
  },
  derrape: {
    dura: 0.34,
    capas: [{ hz: 900, a: 520, q: 0.9, decae: 0.1, nivel: 1, ataque: 0.04 }],
  },
  // --- Plantarse, y toparse con un plantado ---
  planta: {
    dura: 0.26,
    varias: 2,
    capas: [
      { hz: 380, a: 236, en: 0.05, decae: 0.055, nivel: 1 },
      { hz: 590, decae: 0.02, nivel: 0.5 },
      { hz: 1300, q: 0.8, decae: 0.035, nivel: 0.7 },
    ],
  },
  nones: {
    dura: 0.6,
    capas: [
      { madera: [440, 0.12, 1] },
      { hz: 880, a: 360, en: 0.34, decae: 0.15, nivel: 0.55, veces: [0.05] },
      { tac: [2400, 1] },
    ],
  },
  // --- La picada: chifla, cae silbando y se clava ---
  chifla: {
    dura: 0.32,
    capas: [
      { hz: 620, a: 1480, en: 0.3, decae: 0.6, nivel: 1, ataque: 0.012 },
      { hz: 1240, a: 2960, en: 0.3, decae: 0.4, nivel: 0.2, ataque: 0.012 },
      { hz: 1500, q: 1.5, decae: 0.3, nivel: 0.2, ataque: 0.03 },
    ],
  },
  vuela: {
    dura: 0.44,
    capas: [
      { hz: 1560, a: 560, en: 0.42, decae: 0.9, nivel: 1, ataque: 0.01 },
      { hz: 3120, a: 1120, en: 0.42, decae: 0.5, nivel: 0.15, ataque: 0.01 },
    ],
  },
  picado: {
    dura: 0.6,
    varias: 2,
    capas: [
      { madera: [232, 0.14, 1.1] },
      { hz: 2050, decae: 0.04, nivel: 0.6 },
      { hz: 1400, a: 500, en: 0.09, q: 0.6, decae: 0.045, nivel: 1.8 },
      { tac: [3200, 0.8], veces: [0.045, 0.08] },
    ],
  },
  entierra: {
    dura: 0.3,
    varias: 3,
    capas: [
      { hz: 330, a: 225, en: 0.05, decae: 0.045, nivel: 1 },
      { hz: 760, q: 0.7, decae: 0.055, nivel: 1.2 },
    ],
  },
  // --- El menú: el raspón y la llama que agarra ---
  prende: {
    dura: 0.7,
    capas: [
      { hz: 3400, a: 2200, en: 0.12, q: 0.8, decae: 0.05, nivel: 0.8 },
      { ...PRENDE, veces: [0.09] },
      { hz: 900, q: 0.6, decae: 0.2, nivel: 0.5, ataque: 0.05, veces: [0.12] },
    ],
  },
  // --- El final ---
  // El que pierde se va de lado: rueda, y da dos golpecitos de panza.
  tumba: {
    dura: 0.5,
    capas: [
      { madera: [290, 0.06, 1] },
      { madera: [345, 0.045, 0.55], veces: [0.13] },
      { madera: [372, 0.035, 0.32], veces: [0.22] },
      { hz: 900, q: 0.7, decae: 0.05, nivel: 0.5 },
    ],
  },
  // Se va para abajo: puro aire que se aleja, sin silbido ni nota.
  vacio: {
    dura: 0.72,
    capas: [
      { hz: 2400, a: 620, en: 0.6, q: 0.8, decae: 0.3, nivel: 1, ataque: 0.05 },
      { tac: [2100, 0.5], veces: [0.02, 0.06, 0.11] },
    ],
  },
  // Y allá abajo, chiquito y con eco, le pega a un techo de lámina.
  azota: {
    dura: 0.85,
    varias: 2,
    capas: [
      { madera: [270, 0.07, 1] },
      { hz: 612, decae: 0.1, nivel: 0.5 },
      { hz: 947, decae: 0.085, nivel: 0.42 },
      { hz: 1486, decae: 0.06, nivel: 0.3 },
      { hz: 1500, a: 600, en: 0.1, q: 0.6, decae: 0.06, nivel: 1.1 },
      { madera: [330, 0.05, 0.45], veces: [0.19] },
      { madera: [372, 0.04, 0.25], veces: [0.3, 0.37] },
      { hz: 780, decae: 0.05, nivel: 0.14, veces: [0.19, 0.3] },
    ],
  },
  // Pega la caja, se prende el cerillo y tres teclas para arriba.
  gana: {
    dura: 1.42,
    capas: [
      PEGA,
      PRENDE,
      {
        teclas: [
          [N.sol4, 0.29],
          [N.do5, 0.38],
          [N.mi5, 0.47],
          [N.sol5, 0.59, 1, 0.3],
          [N.do5, 0.59, 0.7, 0.3],
          [N.do4, 0.59, 0.8, 0.34],
        ],
      },
    ],
  },
  ganaTodo: {
    dura: 2.67,
    capas: [
      PEGA,
      PRENDE,
      {
        teclas: [
          [N.sol4, 0.27],
          [N.sol4, 0.37, 0.7],
          [N.do5, 0.47],
          [N.mi5, 0.63],
          [N.do5, 0.75, 0.8],
          [N.mi5, 0.87],
          [N.sol5, 1.03, 1, 0.3],
          [N.do4, 1.03, 0.8, 0.34],
          [N.do6, 1.75, 1, 0.34],
          [N.sol5, 1.75, 0.8, 0.34],
          [N.mi5, 1.75, 0.8, 0.34],
          [N.do4, 1.75, 1, 0.4],
        ],
      },
      ...COHETE.map((c) => ({ ...c, veces: TRUENAN })),
      { teclas: REDOBLE },
    ],
  },
  // El cerillo que no prende y dos teclas para abajo, con la última desafinada.
  pierde: {
    dura: 1.22,
    capas: [
      PEGA,
      APAGA,
      {
        teclas: [
          [N.sol4, 0.35],
          [N.fas4, 0.49],
        ],
      },
      { hz: N.fas4, a: N.la3, en: 0.6, decae: 0.24, nivel: 1, veces: [0.63] },
      {
        hz: 2 * N.fas4,
        a: 2 * N.la3,
        en: 0.6,
        decae: 0.14,
        nivel: 0.3,
        veces: [0.63],
      },
    ],
  },
  pierdeTodo: {
    dura: 1.87,
    capas: [
      PEGA,
      APAGA,
      {
        teclas: [
          [N.do5, 0.33],
          [N.la4, 0.51],
          [N.sol4, 0.69],
          [N.mib4, 0.93, 1, 0.3],
          [N.do4, 1.21, 1, 0.36],
          [N.sol3, 1.21, 0.6, 0.36],
        ],
      },
      { madera: [300, 0.05, 0.6], veces: [1.57] },
    ],
  },
};
/** @typedef {keyof typeof RECETAS} Sonido */
export const SONIDOS = /** @type {Sonido[]} */ (Object.keys(RECETAS));
