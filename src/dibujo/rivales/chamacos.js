import {
  azul,
  nopal,
  oro as amarillo,
  papel,
  PLATA,
  rojo,
  TINTA,
  TINTAS,
  turquesa,
} from "../../piezas/tintas.js";
import { CHICHARO, CUETE, PALOMA } from "./caras-chamacos.js";
import { negro, lados, juguete } from "./detalles.js";
/** @import { Ficha } from "./busto.js" */
const { oro, papel: blanco } = TINTAS;
const cuello = {
  color: blanco,
  en: [0, 0.02, 0.799],
  recorte: [
    [-0.68, 0.34],
    [0, -0.46],
    [0.68, 0.34],
  ],
  grueso: 0.04,
};
const fleco = {
  color: negro,
  en: [0, 1.37, -0.01],
  bola: [1.148, 0.607, 0.996],
};
const nino = {
  escala: [0.78, 0.85, 0.82],
  cabeza: [1.35, 1.18, 1.27],
};
/** @type {Ficha} */
export const chicharo = {
  ...nino,
  nombre: "Chícharo",
  mana: "chicharo",
  entrada: "enredo",
  agarres: ["puño", "pinza"],
  piola: true,
  rasgos: CHICHARO,
  camisa: nopal.base,
  fondo: [amarillo.luz, amarillo.base],
  actitud: [0.14, -0.11, -0.13],
  gesto: {
    dentro: [0.34, 0.27],
    arriba: [0.04, 0.15],
    abre: [0.21, 0.11],
    pulso: 4,
    orgullo: 0.13,
  },
  pelo: [
    fleco,
    {
      color: negro,
      en: [0, 1.4, 0.82],
      recorte: [
        [-1, 0],
        [-0.83, -0.45],
        [-0.58, -0.23],
        [-0.42, -0.39],
        [-0.14, -0.24],
        [0.09, -0.47],
        [0.33, -0.22],
        [0.74, -0.41],
        [0.99, 0],
        [0, 0.42],
      ],
      grueso: 0.21,
    },
    {
      color: negro,
      en: [0.16, 1.99, 0],
      bola: [0.078, 0.32, 0.07],
      gira: [0, 0, -0.66],
    },
  ],
  ropa: [
    cuello,
    {
      color: nopal.sombra,
      en: [0, -1.23, 0.75],
      caja: [2.76, 0.16, 0.06],
      sinFilo: true,
    },
  ],
  derecha: juguete(azul.base, true),
  izquierda: [{ color: blanco, dona: [0.35, 0.046], en: [0, -0.15, 0.62] }],
  frente: [],
};
/** @type {Ficha} */
export const paloma = {
  ...nino,
  nombre: "Paloma",
  mana: "paloma",
  entrada: "asoma",
  agarres: ["suelta", "suelta"],
  rasgos: PALOMA,
  camisa: blanco,
  fondo: [turquesa.luz, turquesa.base],
  actitud: [0.18, -0.24, 0.19],
  gesto: {
    dentro: [0.345, 0.392],
    apoyo: [1.38, -1.38],
    arriba: [-0.085, -0.094],
    abre: [0.19, 0.16],
    pulso: 3,
    orgullo: 0.26,
  },
  pelo: [fleco],
  ropa: [
    cuello,
    {
      color: oro,
      bola: [0.094, 0.094, 0.042],
      en: [0.73, -0.36, 0.9],
      sinFilo: true,
    },
    {
      color: oro,
      bola: [0.094, 0.094, 0.042],
      en: [-0.73, -0.36, 0.9],
      sinFilo: true,
    },
    { color: azul.base, en: [0, -0.98, 0.76], caja: [2.38, 1.49, 0.16] },
  ],
  frente: [
    { color: rojo.luz, caja: [4.32, 0.137, 0.65], en: [0, -1.023, 1.99] },
    {
      color: azul.sombra,
      bola: [0.22, 0.285, 0.087],
      en: [1.677, -0.56, 2.328],
      gira: [0, 0, 0.46],
      sinFilo: true,
    },
    { color: rojo.sombra, caja: [4.36, 0.98, 0.61], en: [0, -1.49, 1.99] },
    {
      color: PLATA,
      bola: [0.336, 0.465, 0.313],
      en: [1.56, -0.47, 2.08],
      gira: [0, 0, -0.29],
    },
    { color: azul.luz, bola: [0.249, 0.239, 0.22], en: [1.38, -0.082, 2.07] },
    {
      color: oro,
      palo: [0.018, 0.092, 0.25],
      en: [1.107, -0.09, 2.075],
      gira: [0, 0, 1.57],
    },
    {
      color: TINTA,
      bola: [0.041, 0.043, 0.035],
      en: [1.28, -0.053, 2.27],
      sinFilo: true,
    },
  ],
};
const trenza = { inicio: 1.11, paso: 0.14, baja: 0.16, nudo: 1.19, vueltas: 4 };
for (const s of lados) {
  for (let j = 0; j < trenza.vueltas; j++) {
    const parte = {
      color: negro,
      bola: [0.19, 0.23, 0.212],
      en: [s * (trenza.inicio + j * trenza.paso), 1 - j * trenza.baja, 0],
    };
    paloma.pelo.push(parte);
  }
  const lazo = {
    color: rojo.base,
    bola: [0.162, 0.162, 0.164],
    en: [s * trenza.nudo, 1.12, 0.2],
  };
  paloma.pelo.push(lazo);
}
/** @type {Ficha} */
export const cuete = {
  nombre: "El Cuete",
  mana: "cuete",
  entrada: "presume",
  agarres: ["suelta", "puño"],
  rasgos: CUETE,
  camisa: nopal.base,
  fondo: [papel.luz, rojo.luz],
  escala: [0.85, 0.91, 0.91],
  cabeza: [0.99, 1.05, 1],
  actitud: [-0.18, 0.27, 0.082],
  gesto: {
    dentro: [1.18, 0.049],
    arriba: [-0.01, 0.78],
    abre: [0.38, 0.26],
    pulso: 5,
    orgullo: 0.34,
  },
  pelo: [
    { color: negro, en: [0, 1.36, 0], bola: [1.1, 0.37, 0.87] },
    {
      color: negro,
      en: [0, 1.37, 0.41],
      recorte: [
        [-1, -0.32],
        [-1, 0.21],
        [-0.6, 0.42],
        [0.79, 1.05],
        [1.21, 0.91],
        [0.86, 0.23],
        [-0.08, -0.074],
      ],
      grueso: 0.93,
    },
    {
      color: azul.sombra,
      recorte: [
        [-0.64, 0.22],
        [0.66, 0.82],
        [0.19, 0.48],
      ],
      grueso: 0.03,
      en: [0, 1.37, 0.9],
      sinFilo: true,
    },
  ],
  ropa: [
    cuello,
    {
      color: nopal.luz,
      en: [0, -0.88, 0.76],
      caja: [0.77, 0.77, 0.065],
      gira: [0, 0, 0.785],
    },
  ],
  derecha: [
    {
      color: papel.base,
      dona: [0.29, 0.055],
      en: [0, 0, 0.54],
      gira: [0, 1.57, 0],
    },
  ],
  frente: [],
};

// Doble vivo del suéter y rombos de la playera llanera.
const uniforme = { costado: 0.79, ancho: 0.29 };
for (const s of lados) {
  const vivo = {
    color: blanco,
    caja: [0.064, 0.89, 0.056],
    en: [s * uniforme.ancho, -uniforme.ancho, 0.79],
    gira: [0, 0, -s * uniforme.costado],
    sinFilo: true,
  };

  chicharo.ropa.push(vivo);
  const rombo = {
    color: nopal.luz,
    caja: [0.444, 0.444, 0.053],
    en: [s * uniforme.costado, -0.84, 0.765],
    gira: [0, 0, uniforme.costado],
    sinFilo: true,
  };
  cuete.ropa.push(rombo);
}
