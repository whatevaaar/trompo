// Cómo se daña cada material de las familias (ADR 0030 y 0040): de qué está hecho por
// dentro y qué le pasa marcado, rajado y roto. Son datos: los golpes son los mismos
// de todos (`filo.js`), y bajan con el arte de su familia.
import {
  ATOMICOS as A,
  MADERA,
  MERCED as M,
  papel,
  PLATA,
  tinta,
} from "../../piezas/tintas.js";
/** @import { Dano } from "../heridas.js" */

/** Madera cruda: afuera ya se ve madera, así que adentro va más clara, con la veta
 * marcada y la orilla quemada de sol. Se astilla a lo largo.
 * @type {Dano} */
export const MERCED = {
  adentro: {
    cara: MADERA.crema,
    pelada: M.miel,
    veta: M.veta,
    fondo: MADERA.quemada,
    pela: 0.07,
    filo: 0.05,
    fibra: 1,
  },
  cuerpo: [
    {
      golpes: [
        {
          pega: [0, -0.1, 0.89, 0.7, 0.13],
          filo: [0.12, 0.15],
        },
      ],
      rajas: [
        { w: 0.13, hondo: 0.16, de: 0.55, a: 0.9, clara: true },
        { w: 0.12, hondo: 0.14, de: 0.7, a: 0.96, clara: true },
      ],
    },
    {
      golpes: [
        {
          pega: [0, -0.14, 0.93, 0.9, 0.36],
          filo: [0.2, 0.17],
        },
        {
          pega: [1, 0.14, 0.9, 0.75, 0.14],
          filo: [0.14, 0.15],
        },
      ],
      rajas: [
        { w: 0.17, hondo: 0.6, de: 0.1, a: 0.98 },
        { w: 0.12, hondo: 0.16, de: 0.5, a: 0.9, clara: true },
      ],
    },
    {
      golpes: [
        {
          pega: [0, -0.14, 0.93, 0.74, 0.78],
          filo: [0.25, 0.18],
        },
        {
          pega: [1, 0.14, 0.93, 0.85, 0.42],
          filo: [0.22, 0.17],
        },
        {
          pega: [0, 0.1, 0.34, -0.5, 0.3],
          filo: [0.18, 0.17],
        },
      ],
      rajas: [
        { w: 0.34, hondo: 1.2, de: 0.04, a: 0.99 },
        { w: 0.18, hondo: 0.7, de: 0.2, a: 0.98 },
      ],
    },
  ],
  cabeza: [
    {
      golpes: [
        {
          pega: [0, 0.4, 1, 0.3, 0.17],
          filo: [0.1, 0.15],
        },
      ],
    },
    {
      golpes: [
        {
          pega: [0, 0.34, 1, 0.35, 0.32],
          filo: [0.14, 0.17],
        },
        {
          pega: [1, -0.6, 1, 0.3, 0.13],
          filo: [0.1, 0.15],
        },
      ],
      rajas: [{ w: 0.16, hondo: 0.45 }, null],
    },
    {
      golpes: [
        {
          pega: [0, 0.1, 1, 0.45, 0.78],
          filo: [0.2, 0.18],
        },
        {
          pega: [1, -0.9, 1, 0.4, 0.2],
          filo: [0.12, 0.15],
        },
      ],
      rajas: [null, { w: 0.19, hondo: 0.5 }],
    },
  ],
};

/** Lámina: no se raja. Se sume, se le dobla la orilla y se despinta hasta el metal;
 * rota se agujera y el borde queda levantado. @type {Dano} */
export const RING = {
  adentro: {
    cara: PLATA,
    pelada: papel.luz,
    veta: tinta.luz,
    fondo: tinta.sombra,
    pela: 0.05,
    filo: 0.03,
    fibra: 0,
  },
  cuerpo: [
    {
      golpes: [
        {
          como: "abolla",
          pega: [0, -0.3, 0.88, 0.62, 0.44],
          bola: 0.95,
          tapa: 0.33,
          filo: [0.08, 0.5],
        },
        {
          como: "abolla",
          pega: [1, 0.3, 0.9, 0.7, 0.3],
          bola: 0.8,
          tapa: 0.22,
          filo: [0.05, 0.5],
        },
        // El otro lado también tiene frente: ahí va otro nombre.
        {
          como: "abolla",
          pega: [1, -0.35, 0.9, 0.7, 0.3],
          bola: 0.8,
          tapa: 0.22,
          filo: [0.05, 0.5],
        },
      ],
    },
    {
      golpes: [
        {
          como: "abolla",
          pega: [0, -0.14, 0.87, 0.5, 0.95],
          bola: 1.25,
          tapa: 0.74,
          filo: [0.16, 0.45],
          labio: [0.3, 0.07],
        },
        {
          como: "abolla",
          pega: [1, 0.14, 0.9, 0.7, 0.5],
          bola: 0.9,
          tapa: 0.38,
          filo: [0.12, 0.5],
          labio: [0.25, 0.05],
        },
        {
          como: "abolla",
          pega: [1, -0.2, 0.36, -0.5, 0.2],
          bola: 0.8,
          tapa: 0.14,
        },
      ],
    },
    {
      golpes: [
        {
          como: "abolla",
          pega: [0, -0.1, 0.89, 0.6, 1.15],
          bola: 1.3,
          tapa: 0.18,
          oscura: 0.5,
          filo: [0.3, 0.3],
          labio: [0.34, 0.2],
        },
        {
          como: "abolla",
          pega: [1, 0.14, 0.9, 0.7, 0.55],
          bola: 1,
          tapa: 0.36,
          filo: [0.18, 0.4],
          labio: [0.3, 0.1],
        },
        {
          como: "abolla",
          pega: [0, 0.15, 0.34, -0.5, 0.34],
          bola: 0.9,
          tapa: 0.24,
        },
      ],
    },
  ],
  cabeza: [
    {
      golpes: [
        {
          como: "abolla",
          pega: [0, 0.4, 1, 0.15, 0.2],
          bola: 0.6,
          tapa: 0.18,
        },
      ],
    },
    {
      golpes: [
        {
          como: "pliega",
          pega: [0, 0.3, 1, 1, 0.42],
          gira: 1.15,
          tapa: 0.06,
          filo: [0.06, 0.5],
        },
        {
          como: "abolla",
          pega: [1, -0.5, 1, 0.15, 0.18],
          bola: 0.6,
          tapa: 0.16,
        },
      ],
    },
    {
      golpes: [
        {
          como: "pliega",
          pega: [0, 0.1, 1, 1, 0.72],
          gira: 2,
          tapa: 0.09,
          filo: [0.12, 0.35],
        },
        {
          pega: [1, -0.3, 1, 0.25, 0.34],
          oscura: 0.06,
          filo: [0.2, 0.18],
        },
      ],
    },
  ],
};

// Los picos de lo estrellado: líneas rectas que salen del golpe, unas más largas que
// otras, con tramos que las cruzan. Cada gajo agarra otra luz. En el hoyo se asoma
// la canica. Sin sangría: viaja tal cual.
const ESTRELLA = `
float r = length(vgolpe.xy);
if (!herido && vgolpe.z > .4 && r < 1.) {
float b = atan(vgolpe.y, vgolpe.x) * 1.432, i = floor(b + .5);
vec2 j = fract(sin(mod(vec2(i, floor(b)), 9.) * vec2(12.9, 78.2) + 4.) * 43.7);
float ray = r * abs(sin((b - i - (j.x - .5) * .5) / 1.432)) + step(.55 + .45 * j.x, r);
float cruza = abs(r * cos((b - floor(b) - .5) / 1.432) - .3 - .25 * j.y) + step(j.y, .35);
float d = min(ray, cruza) * vgolpe.z;
diffuseColor.rgb = d < .022 ? fondo : d < .07 ? pelada : diffuseColor.rgb * (.8 + .4 * j.y);
}
if (vHerida.y > 1.5) diffuseColor.rgb = mix(nucleo, lumbre, step(.35, sin(vEn.y * 9. + vEn.x * 5. - vEn.z * 5.)));
`;
/** Plástico: se estrella en líneas rectas con orilla blanca, y roto le falta un
 * pedazo por donde se asoma el invento. @type {Dano} */
export const ATOMICOS = {
  adentro: {
    cara: papel.luz,
    pelada: papel.luz,
    veta: papel.luz,
    fondo: A.noche,
    pela: 0.07,
    filo: 0.035,
    fibra: 0,
    mas: {
      clave: "estrella",
      trae: "golpe",
      tintas: { nucleo: A.nucleo, lumbre: A.lumbre },
      pinta: ESTRELLA,
    },
  },
  cuerpo: [
    {
      golpes: [
        {
          como: "abolla",
          pega: [0, -0.1, 0.87, 0.55, 0.14],
          bola: 1.6,
          tapa: 9,
        },
      ],
      estrella: { lado: 0, corre: -0.1, t: 0.87, radio: 1.1 },
    },
    {
      golpes: [
        {
          como: "abolla",
          pega: [0, -0.1, 0.86, 0.5, 0.46],
          bola: 1.9,
          tapa: 9,
        },
      ],
      estrella: { lado: 0, corre: -0.1, t: 0.86, radio: 2.4 },
    },
    {
      golpes: [
        {
          como: "perfora",
          pega: [0, -0.1, 0.86, 0.5, 1.1],
          bola: 1.15,
          lados: 6,
          nucleo: 0.72,
        },
        {
          como: "perfora",
          pega: [1, 0.15, 0.9, 0.7, 0.6],
          bola: 0.62,
          lados: 5,
        },
      ],
      estrella: { lado: 0, corre: -0.1, t: 0.86, radio: 2.9 },
    },
  ],
  cabeza: [
    {
      golpes: [{ pega: [0, 0.3, 1, 0.3, 0.1] }],
      estrella: { lado: 0, corre: 0.3, t: 0.95, radio: 1 },
    },
    {
      golpes: [
        { pega: [0, 0.3, 1, 0.4, 0.26] },
        { pega: [0, -0.5, 1, 0.4, 0.1] },
      ],
      estrella: { lado: 0, corre: 0.3, t: 0.8, radio: 1.8 },
    },
    {
      golpes: [
        { pega: [0, 0.5, 1, 0.35, 0.66] },
        { pega: [0, -0.45, 1, 0.35, 0.5] },
        { pega: [1, -0.4, 1, 0.35, 0.16] },
      ],
      estrella: { lado: 0, corre: 0, t: 0.45, radio: 2.2 },
    },
  ],
};
