// Las caras de los más chicos: Chícharo, Paloma y El Cuete.
import { cara, FRENTE, juego } from "./muecas.js";
/** @import { Rasgos } from "./muecas.js" */

/** Curioso y nervioso: todo ojos, y la boca que no se está quieta.
 * @type {Rasgos} */
export const CHICHARO = {
  piel: "canela",
  ceja: 11,
  cachetes: true,
  muecas: juego(
    cara(
      {
        abre: 1.12,
        pupila: 13,
        mira: [0.34, -0.2],
        ceja: { sube: 9, enojo: -0.32, arco: 1.4 },
      },
      { boca: "nervios", ancha: 0.9 },
    ),
    { reojo: [-0.44, 0.12] },
    {
      trama: cara(
        {
          abre: 0.9,
          pupila: 13,
          mira: [-0.1, 0.24],
          tapa: 0.2,
          ceja: { sube: 0, enojo: 0.24 },
        },
        { boca: "asoma", ancha: 0.9 },
      ),
      golpe: cara(
        {
          abre: 1.2,
          pupila: 6,
          mira: FRENTE,
          ceja: { sube: 14, enojo: -0.42, arco: 1.4 },
        },
        { boca: "grito", ancha: 0.86 },
      ),
      apuro: cara(
        {
          abre: 1.16,
          pupila: 8,
          mira: [0, 0.34],
          ceja: { sube: 13, enojo: -0.5 },
        },
        { boca: "trabada", ancha: 0.84, suda: true },
      ),
      gana: cara(
        {
          abre: 0,
          curva: 1,
          pupila: 0,
          mira: FRENTE,
          ceja: { sube: 12, enojo: -0.1, arco: 1.8 },
        },
        { boca: "risa" },
      ),
      pierde: cara(
        {
          abre: 1.05,
          pupila: 15,
          mira: [0, 0.3],
          sube: 0.16,
          ceja: { sube: 5, enojo: -0.55 },
        },
        { boca: "puchero" },
      ),
    },
  ),
};

/** Distraída y tramposa: chifla y ve para otro lado, como si nada.
 * @type {Rasgos} */
export const PALOMA = {
  piel: "nuez",
  ceja: 9,
  cachetes: true,
  muecas: juego(
    cara(
      {
        abre: 1,
        pupila: 13,
        mira: [-0.5, -0.5],
        ceja: { sube: 13, enojo: -0.06, arco: 2 },
      },
      { boca: "chifla", corre: 5, ancha: 1.05 },
    ),
    { reojo: [0.62, 0.3] },
    {
      trama: cara(
        {
          abre: 0.8,
          pupila: 13,
          mira: [0.5, 0.1],
          tapa: 0.4,
          ceja: { sube: 1, enojo: 0.2 },
        },
        { boca: "ladina", ancha: 1.05 },
      ),
      golpe: cara(
        {
          abre: 1.12,
          pupila: 8,
          mira: FRENTE,
          ceja: { sube: 14, enojo: -0.3, arco: 1.4 },
        },
        { boca: "grito", ancha: 0.8 },
      ),
      apuro: cara(
        {
          abre: 1.06,
          pupila: 9,
          mira: [0, 0.4],
          ceja: { sube: 11, enojo: -0.46 },
        },
        { boca: "nervios", suda: true },
      ),
      gana: cara(
        {
          abre: 0.96,
          pupila: 13,
          mira: FRENTE,
          sube: 0.2,
          ceja: { sube: 13, enojo: 0, arco: 1.8 },
        },
        { boca: "chimuela", ancha: 1.12 },
        { abre: 0, curva: 1, ceja: { sube: 2, enojo: 0.12 } },
      ),
      pierde: cara(
        {
          abre: 0.86,
          pupila: 13,
          mira: [-0.6, 0.3],
          tapa: 0.36,
          ceja: { sube: -4, enojo: 0.24, arco: 0.4 },
        },
        { boca: "puchero", ancha: 1.05 },
      ),
    },
  ),
};

/** Acelerado: ojos pelones, pupila de alfiler y los dientes trabados.
 * @type {Rasgos} */
export const CUETE = {
  piel: "trigo",
  ceja: 14,
  muecas: juego(
    cara(
      {
        abre: 1.06,
        pupila: 7,
        mira: [0.04, 0],
        ceja: { sube: 6, enojo: 0.3, arco: 0.6 },
      },
      { boca: "trabada", ancha: 1.02 },
    ),
    { reojo: [0.5, -0.1] },
    {
      trama: cara(
        {
          abre: 0.84,
          pupila: 7,
          mira: [0, 0.06],
          tapa: 0.2,
          cae: 5,
          ceja: { sube: -5, enojo: 0.46, arco: 0.3 },
        },
        { boca: "ladina", ancha: 1.14 },
      ),
      golpe: cara(
        {
          abre: 1.2,
          pupila: 5,
          mira: FRENTE,
          ceja: { sube: 16, enojo: -0.2 },
        },
        { boca: "grito" },
      ),
      apuro: cara(
        {
          abre: 1.14,
          pupila: 6,
          mira: [0, 0.4],
          ceja: { sube: 13, enojo: -0.4 },
        },
        { boca: "nervios", ancha: 1.2, suda: true },
      ),
      gana: cara(
        {
          abre: 1.1,
          pupila: 8,
          mira: FRENTE,
          sube: 0.2,
          ceja: { sube: 13, enojo: 0.16, arco: 1.2 },
        },
        { boca: "risa", ancha: 1.24 },
      ),
      pierde: cara(
        {
          abre: 1.08,
          pupila: 6,
          mira: [0, 0.5],
          ceja: { sube: 9, enojo: -0.44 },
        },
        { boca: "puchero", ancha: 1.1 },
      ),
    },
  ),
};
