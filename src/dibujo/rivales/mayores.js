import {
  azul,
  rojo,
  rosa,
  papel,
  MADERA,
  nopal,
  oro,
  PLATA,
} from "../../piezas/tintas.js";
import { AGUJA, CHISPA, SENO } from "./caras-mayores.js";
import { negro, lados, juguete, lentes } from "./detalles.js";
/** @import { Ficha } from "./busto.js" */
const lectura = { alto: 0.401, ancho: 0.115 },
  cuadrados = { alto: 0.692, ancho: 0.287 },
  inicio = Math.PI / 4;
const blanco = papel.base;
/** @type {Ficha} */
export const chispa = {
  nombre: "Chispa",
  mana: "chispa",
  entrada: "corre",
  agarres: ["puño", "suelta"],
  rasgos: CHISPA,
  camisa: azul.base,
  fondo: [oro.luz, rosa.luz],
  escala: [0.88, 0.96, 0.87],
  cabeza: [1.11, 1, 1.1],
  actitud: [0.02, -0.31, 0.13],
  gesto: {
    dentro: [0.42, 1.24],
    arriba: [0.39, -0.14],
    abre: [0.17, 0.58],
    pulso: 7,
    orgullo: 0.17,
  },
  pelo: [
    { color: negro, en: [0, 1.42, -0.23], bola: [1.08, 0.51, 0.81] },
    { color: negro, en: [1.34, 1.22, -0.58], bola: [0.7, 0.61, 0.6] },
    { color: negro, en: [1.82, 0.99, -0.59], bola: [0.51, 0.49, 0.45] },
    { color: rojo.base, palo: [1.139, 1.145, 0.28, 24], en: [0, 1.34, 0] },
    {
      color: rojo.base,
      bola: [1.064, 0.092, 0.707],
      en: [0, 1.29, 0.956],
      gira: [0.1, 0, 0],
    },
  ],
  ropa: [
    {
      color: blanco,
      en: [0, -0.94, 0.73],
      caja: [1.86, 1.62, 0.19],
      radio: 0.09,
    },
  ],
  frente: [
    {
      color: MADERA.media,
      en: [1.23, -0.98, 1.66],
      caja: [1.1, 1.38, 0.89],
      radio: 0.152,
      gira: [0, 0, -0.24],
    },
    {
      color: oro.luz,
      en: [1.41, -0.336, 1.69],
      palo: [0.49, 0.49, 0.27],
      gira: [0, 0, -0.24],
    },
  ],
};
/** @type {Ficha} */
export const aguja = {
  nombre: "Doña Aguja",
  mana: "aguja",
  entrada: "mide",
  agarres: ["pinza", "pinza"],
  rasgos: AGUJA,
  camisa: rosa.base,
  fondo: [papel.luz, azul.luz],
  escala: [0.88, 0.91, 0.86],
  cabeza: [1.03, 1.047, 1.04],
  actitud: [0.063, -0.23, -0.107],
  gesto: {
    dentro: [0.63, 0.57],
    arriba: [0.125, 0.067],
    abre: [0.19, 0.28],
    pulso: 1.7,
    orgullo: 0.096,
  },
  pelo: [
    { color: negro, en: [0, 1.39, -0.13], bola: [1.1, 0.436, 0.91] },
    { color: negro, en: [-0.31, 1.865, -0.34], bola: [0.66, 0.58, 0.56] },
    {
      color: oro.base,
      en: [-0.33, 1.82, -0.31],
      palo: [0.049, 0.046, 2.34],
      gira: [0, 0, 1.19],
    },
    ...lentes(lectura.alto, lectura.ancho),
  ],
  izquierda: [
    {
      color: PLATA,
      palo: [0.019, 0.029, 0.66],
      en: [0, 0.34, 0.72],
      gira: [0, 0, 0.21],
    },
  ],
  ropa: [],
  frente: [],
};
/** @type {Ficha} */
export const seno = {
  nombre: "La Seño",
  mana: "seno",
  entrada: "domina",
  agarres: ["suelta", "palma"],
  rasgos: SENO,
  camisa: azul.sombra,
  fondo: [papel.luz, nopal.luz],
  escala: [0.97, 0.93, 0.96],
  cabeza: [1.09, 1.061, 1.09],
  actitud: [-0.18, 0.19, -0.15],
  gesto: {
    dentro: [1.18, 0.13],
    arriba: [0.048, 0.054],
    abre: [0.24, 0.054],
    pulso: 1.25,
    orgullo: 0.3,
  },
  pelo: [
    { color: PLATA, en: [0, 1.33, -0.28], bola: [1.29, 0.69, 0.92] },
    ...lentes(cuadrados.alto, cuadrados.ancho),
  ],
  derecha: juguete(azul.base),
  ropa: [
    {
      color: blanco,
      en: [0, 0, 0.81],
      recorte: [
        [-0.684, 0.32],
        [0, -0.84],
        [0.684, 0.32],
      ],
      grueso: 0.072,
    },
    { color: oro.base, en: [0.9, -0.246, 0.81], bola: [0.205, 0.205, 0.074] },
  ],
  frente: [],
};
const corte = {
  alto: 1.33,
  ancho: 1.25,
  rizos: 10,
  pendiente: 1.081,
  cinta: 0.81,
  cuadro: 0.39,
};
for (let i = 0; i <= corte.rizos; i++) {
  const a = -inicio + (i * Math.PI * 3) / (2 * corte.rizos);
  const rizo = {
    color: PLATA,
    en: [
      Math.cos(a) * corte.ancho,
      corte.cinta + Math.sin(a) * corte.alto,
      0.016,
    ],
    bola: [0.39, 0.45, 0.569],
  };
  seno.pelo.push(rizo);
}
for (const s of lados) {
  const aro = {
    color: oro.base,
    en: [s * corte.pendiente, 0.145, 0.286],
    dona: [0.195, 0.056],
  };
  chispa.pelo.push(aro);
  seno.pelo.push({ ...aro, bola: [0.179, 0.19, 0.13], dona: undefined });
  const cinta = {
    color: oro.base,
    en: [s * corte.cinta, -0.534, 0.815],
    caja: [0.199, 1.82, 0.05],
  };
  aguja.ropa.push(cinta);
  const raya = {
    color: azul.base,
    en: [s * corte.cuadro, -0.9, 0.845],
    caja: [0.23, 1.5, 0.03],
    sinFilo: true,
  };
  chispa.ropa.push(raya);
}

// Marcas de la cinta, amarre de estraza y pespuntes del mandil.
const costura = { paso: 0.164, desde: 0.234, cuantas: 10, ancho: 0.376 };
for (let i = 0; i < costura.cuantas; i++) {
  const marca = {
    color: negro,
    caja: [0.102, 0.027, 0.014],
    en: [corte.cinta, costura.desde - i * costura.paso, 0.85],
    sinFilo: true,
  };
  aguja.ropa.push(marca);
}
chispa.frente.push(
  {
    color: blanco,
    caja: [1.13, 0.052, 0.924],
    en: [1.23, -0.91, 1.66],
    gira: [0, 0, -0.24],
    sinFilo: true,
  },
  {
    color: blanco,
    caja: [0.048, 1.39, 0.926],
    en: [1.21, -0.98, 1.66],
    gira: [0, 0, -0.24],
    sinFilo: true,
  },
);
for (const s of lados) {
  const trazo = {
    color: azul.base,
    caja: [1.78, 0.168, 0.02],
    en: [0, s * costura.ancho - corte.cinta, 0.863],
    sinFilo: true,
  };

  chispa.ropa.push(trazo);
}
