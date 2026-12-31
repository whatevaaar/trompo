import {
  TINTA,
  TINTAS,
  azul,
  rojo,
  medio,
  cuarto,
  MADERA,
  papel,
  tinta,
} from "../../piezas/tintas.js";
/** @import {Ficha} from "./busto.js" */
/** @import {Escenario} from "../../piezas/escenarios.js" */
const gris = medio(papel.luz, tinta.luz);
const piel = medio(MADERA.honda, cuarto(papel.sombra, rojo.sombra));
const { oro, papel: blanco } = TINTAS;
/** @type {Ficha} */
export const clavo = {
  nombre: "Don Clavo",
  piel,
  camisa: rojo.base,
  escala: [1, 1, 1],
  cabeza: [1, 1, 1],
  actitud: [-0.09, -0.17, 0.04],
  pelo: [
    { color: gris, en: [0, 1.44, -0.19], bola: [1.06, 0.39, 0.76] },
    {
      color: oro,
      caja: [0.13, 1.45, 0.13],
      en: [1.25, 0.82, 0.16],
      gira: [-1.02, 0, -0.66],
    },
    { color: rojo.base, bola: [0.096, 0.1, 0.1], en: [1.69, 1.13, -0.33] },
  ],
  ropa: [
    {
      color: azul.sombra,
      en: [0, -0.97, 0.72],
      caja: [2.12, 1.93, 0.24],
      radio: 0.13,
    },
  ],
  frente: [
    {
      color: rojo.base,
      en: [0, -1.97, 1.48],
      caja: [3.62, 1.82, 0.32],
      radio: 0.155,
    },
    {
      color: rojo.sombra,
      en: [0, -2.1, 1.65],
      caja: [3.21, 1.6, 0.085],
      radio: 0.04,
      sinFilo: true,
    },
  ],
};
const peine = {
  paso: 0.31,
  inicio: -0.65,
  alto: 1.51,
  onda: 0.14,
  mechones: 5,
};
for (let i = 0; i < peine.mechones; i++)
  clavo.pelo.push({
    color: gris,
    en: [
      peine.inicio + i * peine.paso,
      peine.alto + peine.onda * Math.sin(i),
      0.31,
    ],
    bola: [0.265, 0.25, 0.54],
    gira: [0, 0, -0.78],
    sinFilo: true,
  });
const patron = {
  tirante: 0.93,
  angulo: 0.15,
  solapa: 0.08,
  punta: 0.58,
  ala: 0.76,
  pico: 0.32,
  boton: 0.9,
  manga: 1.44,
  perno: 1.56,
};
for (const s of [-1, 1]) {
  const patilla = { color: gris, en: [s, 0.99, 0], bola: [0.19, 0.51, 0.63] };
  clavo.pelo.push(patilla);
  const tirante = {
    color: azul.sombra,
    en: [s * patron.tirante, 0.01, 0.63],
    caja: [0.37, 1.05, 0.31],
    gira: [0, 0, -s * patron.angulo],
  };
  const cuello = {
    color: blanco,
    en: [0, 0, 0.82],
    recorte: [
      [s * patron.solapa, 0.18],
      [s * patron.punta, 0.52],
      [s * patron.ala, 0.04],
      [s * patron.pico, -0.17],
    ],
    grueso: 0.04,
  };
  const boton = {
    color: oro,
    en: [s * patron.boton, 0.016, 0.822],
    bola: [0.09, 0.09, 0.047],
    sinFilo: true,
  };
  const raya = {
    color: blanco,
    en: [s * patron.manga, 0.11, 1.01],
    caja: [0.104, 0.59, 0.018],
    sinFilo: true,
  };
  const borde = {
    color: TINTA,
    en: [s * patron.manga, 0.04, 1.02],
    caja: [0.74, 0.061, 0.018],
    sinFilo: true,
  };
  clavo.ropa.push(tirante, cuello, boton, raya, borde);
  const perno = {
    color: gris,
    en: [s * patron.perno, -1.32, 1.66],
    bola: [0.084, 0.084, 0.038],
    sinFilo: true,
  };
  clavo.frente.push(perno);
}
/** @type {(lugar:Escenario)=>Ficha|null} */
export const vecino = (lugar) => (lugar === "carpinteria" ? clavo : null);
