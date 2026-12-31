// Las caras de los mayores: Doña Aguja, Don Clavo, Chispa y La Seño.
import { PLATA } from "../../piezas/tintas.js";
import { cara, FRENTE, juego } from "./muecas.js";
/** @import { Rasgos } from "./muecas.js" */

/** Midiéndote: una ceja arriba, y te ve por encima de los lentes.
 * @type {Rasgos} */
export const AGUJA = {
  piel: "miel",
  ceja: 9,
  arrugas: "M-17 -62L-13 -46M-78 -4L-88 -9M-78 4L-89 5M78 -4L88 -9M78 4L89 5",
  muecas: juego(
    cara(
      {
        abre: 0.72,
        pupila: 11,
        mira: [0.1, 0.18],
        tapa: 0.42,
        ceja: { sube: -5, enojo: 0.1, arco: 0.4 },
      },
      { boca: "apretada" },
      { abre: 0.86, tapa: 0.24, ceja: { sube: 15, enojo: 0.12, arco: 2 } },
    ),
    { reojo: [-0.5, 0.3] },
    {
      trama: cara(
        {
          abre: 0.6,
          pupila: 11,
          mira: [0, 0.1],
          tapa: 0.36,
          sube: 0.26,
          ceja: { sube: -8, enojo: 0.26, arco: 0.4 },
        },
        { boca: "apretada", ancha: 0.8 },
      ),
      golpe: cara(
        {
          abre: 1,
          pupila: 8,
          mira: FRENTE,
          ceja: { sube: 13, enojo: -0.08, arco: 1.8 },
        },
        { boca: "asoma", ancha: 0.72 },
      ),
      apuro: cara(
        {
          abre: 0.94,
          pupila: 9,
          mira: [0, 0.4],
          ceja: { sube: 9, enojo: -0.34 },
        },
        { boca: "nervios", suda: true },
      ),
      gana: cara(
        {
          abre: 0,
          curva: -0.8,
          pupila: 0,
          mira: FRENTE,
          ceja: { sube: 13, enojo: 0, arco: 2 },
        },
        { boca: "serena", ancha: 1.06 },
      ),
      pierde: cara(
        {
          abre: 0.66,
          pupila: 11,
          mira: [-0.55, 0.1],
          tapa: 0.4,
          ceja: { sube: 4, enojo: -0.1, arco: 0.5 },
        },
        { boca: "terca", ancha: 0.8 },
        { ceja: { sube: 9, enojo: -0.16 } },
      ),
    },
  ),
};

/** Terco: las cejas encima de los ojos, y de ahí no se mueve.
 * @type {Rasgos} */
export const CLAVO = {
  piel: "durazno",
  ceja: 22,
  canas: PLATA,
  bigote:
    "M0 25C10 20 28 23 40 38C46 45 54 45 58 42C54 58 32 60 14 47C8 44 4 43 0 43C-4 43 -8 44 -14 47C-32 60 -54 58 -58 42C-54 45 -46 45 -40 38C-28 23 -10 20 0 25Z",
  muecas: juego(
    cara(
      {
        abre: 0.7,
        pupila: 11,
        mira: [0, 0.16],
        tapa: 0.36,
        ceja: { sube: -13, enojo: 0.12, arco: 0.2 },
      },
      { boca: "terca", ancha: 0.72 },
    ),
    { reojo: [0.46, 0.2] },
    {
      trama: cara(
        {
          abre: 0.56,
          pupila: 11,
          mira: [0, 0.1],
          tapa: 0.3,
          sube: 0.2,
          ceja: { sube: -16, enojo: 0.36, arco: 0.2 },
        },
        { boca: "terca", ancha: 0.72 },
      ),
      golpe: cara(
        {
          abre: 0.96,
          pupila: 7,
          mira: FRENTE,
          ceja: { sube: 4, enojo: 0.2, arco: 0.4 },
        },
        { boca: "grito", ancha: 0.62 },
      ),
      apuro: cara(
        {
          abre: 0.9,
          pupila: 9,
          mira: [0, 0.36],
          ceja: { sube: 5, enojo: -0.3, arco: 0.6 },
        },
        { boca: "trabada", ancha: 0.66, suda: true },
      ),
      gana: cara(
        {
          abre: 0.62,
          pupila: 11,
          mira: FRENTE,
          tapa: 0.3,
          sube: 0.34,
          ceja: { sube: -2, enojo: 0.04, arco: 1 },
        },
        { boca: "risa", ancha: 0.66 },
        { ceja: { sube: 10, enojo: 0.02, arco: 1.4 } },
      ),
      pierde: cara(
        {
          abre: 0.62,
          pupila: 11,
          mira: [0.6, 0.36],
          tapa: 0.5,
          ceja: { sube: -12, enojo: -0.12, arco: 0.2 },
        },
        { boca: "terca", ancha: 0.8 },
      ),
    },
  ),
};

/** Burlona: media sonrisa, un ojo a medias y siempre de lado.
 * @type {Rasgos} */
export const CHISPA = {
  piel: "cobre",
  ceja: 11,
  muecas: juego(
    cara(
      {
        abre: 0.9,
        pupila: 12,
        mira: [0.42, 0.04],
        tapa: 0.5,
        cae: -3,
        ceja: { sube: -3, enojo: 0.06, arco: 0.8 },
      },
      { boca: "ladina", corre: 4 },
      {
        tapa: 0.26,
        ceja: { sube: 14, enojo: -0.12, arco: 1.9 },
      },
    ),
    { reojo: [-0.4, 0.08] },
    {
      trama: cara(
        {
          abre: 0.74,
          pupila: 12,
          mira: [0, 0.04],
          tapa: 0.34,
          sube: 0.24,
          ceja: { sube: -4, enojo: 0.3 },
        },
        { boca: "ladina", ancha: 1.1 },
      ),
      golpe: cara(
        {
          abre: 1.02,
          pupila: 8,
          mira: FRENTE,
          ceja: { sube: 12, enojo: -0.12, arco: 1.5 },
        },
        { boca: "grito", ancha: 0.76 },
      ),
      apuro: cara(
        {
          abre: 1,
          pupila: 9,
          mira: [0, 0.36],
          ceja: { sube: 9, enojo: -0.36 },
        },
        { boca: "trabada", ancha: 0.86, suda: true },
      ),
      gana: cara(
        {
          abre: 0,
          curva: 1,
          pupila: 0,
          mira: FRENTE,
          ceja: { sube: 10, enojo: 0, arco: 1.8 },
        },
        { boca: "risa", ancha: 1.12 },
      ),
      pierde: cara(
        {
          abre: 0.86,
          pupila: 12,
          mira: [0.3, -0.66],
          tapa: 0.2,
          ceja: { sube: 2, enojo: 0.02, arco: 0.6 },
        },
        { boca: "ni_modo", volteada: true },
      ),
    },
  ),
};

/** Tranquila y segura: ya te vio jugar de chiquito.
 * @type {Rasgos} */
export const SENO = {
  piel: "cacao",
  ceja: 10,
  arrugas: "M-41 41Q-47 50 -43 60M41 41Q47 50 43 60",
  muecas: juego(
    cara(
      {
        abre: 0.8,
        pupila: 12,
        mira: [0, 0.14],
        tapa: 0.4,
        cae: -4,
        ceja: { sube: 5, enojo: -0.08, arco: 1.7 },
      },
      { boca: "serena", ancha: 1.05 },
    ),
    { reojo: [0.42, 0.26] },
    {
      trama: cara(
        {
          abre: 0.7,
          pupila: 12,
          mira: FRENTE,
          tapa: 0.36,
          sube: 0.12,
          ceja: { sube: -1, enojo: 0.12, arco: 1.2 },
        },
        { boca: "serena", ancha: 0.8 },
        { ceja: { sube: 10, enojo: 0, arco: 1.8 } },
      ),
      golpe: cara(
        {
          abre: 0.94,
          pupila: 9,
          mira: FRENTE,
          ceja: { sube: 11, enojo: -0.12, arco: 1.7 },
        },
        { boca: "asoma", ancha: 0.86 },
      ),
      apuro: cara(
        {
          abre: 0.84,
          pupila: 11,
          mira: [0, 0.4],
          tapa: 0.14,
          ceja: { sube: 6, enojo: -0.32 },
        },
        { boca: "ni_modo", suda: true },
      ),
      gana: cara(
        {
          abre: 0,
          curva: 0.8,
          pupila: 0,
          mira: FRENTE,
          ceja: { sube: 8, enojo: -0.08, arco: 1.8 },
        },
        { boca: "serena", ancha: 1.4 },
      ),
      pierde: cara(
        {
          abre: 0.84,
          pupila: 12,
          mira: FRENTE,
          tapa: 0.2,
          ceja: { sube: 11, enojo: -0.2, arco: 1.6 },
        },
        { boca: "ni_modo", ancha: 1.1 },
      ),
    },
  ),
};
