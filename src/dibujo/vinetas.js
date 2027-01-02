// Los dibujos planos de la pelea: polvo en cuatro cuadros, estallidos con su
// voz y la marca de dónde vas a tirar.
import { lista } from "../base/num.js";
import { azar, rango } from "../base/rng.js";
import { MADERA, TINTA, TINTAS, papel } from "../piezas/tintas.js";
import { rotula } from "./letras.js";
import { disco, lienzo, polar, textura, traza, VUELTA } from "./lienzo.js";
import { trazo } from "./plumilla.js";
/** @import { CanvasTexture } from "three" */
/** @import { P } from "./lienzo.js" */

const NUBE = {
  px: 256,
  centro: [128, 170],
  // Tamaño en cada cuadro: sale, crece, se abre y se deshace.
  cuadros: [0.62, 0.95, 1, 0.8],
  bolas: [
    [0, -20, 50],
    [-44, -6, 36],
    [44, -6, 38],
    [-22, -52, 36],
    [24, -58, 32],
    [-74, 8, 20],
    [74, 8, 21],
  ],
  huecos: [
    [0, -2, 30],
    [-36, 8, 22],
    [40, 6, 24],
    [12, -48, 18],
  ],
  // Cuánto se abren los huecos en cada cuadro.
  abre: [0, 0, 0.75, 1.9],
  varia: [0.9, 1.1],
  tinta: { color: MADERA.vieja, w: 6 },
  color: MADERA.media,
  luz: { color: MADERA.palida, w: -6, corre: [-5, -7] },
};
/** @type {(k: number, cuadro: number) => CanvasTexture} */
function nube(k, cuadro) {
  const g = lienzo(NUBE.px);
  const r = azar(cuadro);
  const { tinta, luz, abre, huecos } = NUBE;
  g.translate(NUBE.centro[0], NUBE.centro[1]);
  const bolas = NUBE.bolas.map(([x, y, q]) => [
    x * k,
    y * k,
    q * k * rango(r, NUBE.varia),
  ]);
  /** @type {(color: string, w: number) => void} */
  const todas = (color, w) => {
    for (const [x, y, q] of bolas) disco(g, x, y, Math.max(0, q + w), color);
  };
  todas(tinta.color, tinta.w);
  todas(NUBE.color, 0);
  g.save();
  g.translate(luz.corre[0], luz.corre[1]);
  todas(luz.color, luz.w);
  g.restore();
  g.globalCompositeOperation = "destination-out";
  for (const [x, y, q] of huecos) disco(g, x, y, q * abre[cuadro], TINTA);
  return textura(g);
}
export const nubes = () => NUBE.cuadros.map((k, i) => nube(k, i));

const VOCES = ["¡Zas!", "¡Toma!", "¡Cuas!"];
// Las dos grandes jugadas tienen la suya, y otro color.
const JUGADAS = {
  rebota: { voz: "¡Nones!", color: TINTAS.azul },
  pica: { voz: "¡Picado!", color: TINTAS.rojo },
  // Alguien se asomó al barranco.
  asoma: {
    voz: "¡Aguas!",
    color: TINTAS.oro,
    papel: TINTAS.azul,
    cara: papel.luz,
  },
};
const ESTALLIDO = {
  px: [640, 512],
  picos: 26,
  radio: [300, 236],
  hondo: 0.62,
  largo: [0.86, 1.02],
  dentro: 0.76,
  tinta: 18,
  ladea: -0.1,
  papel: papel.luz,
  voz: { px: 150, ancho: 385, grueso: 12, fondo: 9 },
};
/** @type {(texto: string, i: number, tintas?: { color?: string, papel?: string, cara?: string }) => CanvasTexture} */
function estallido(texto, i, tintas = {}) {
  const { color = TINTAS.oro, cara = TINTAS.rojo } = tintas;
  const [w, h] = ESTALLIDO.px;
  const g = lienzo(w, h);
  const r = azar(i);
  g.translate(w / 2, h / 2);
  const { picos, hondo, largo, dentro, radio } = ESTALLIDO;
  /** @type {P[]} */
  const pts = lista(picos, (k) => {
    const [x, y] = polar(k % 2 ? hondo : rango(r, largo), (k * VUELTA) / picos);
    return [x * radio[0], y * radio[1]];
  });
  g.strokeStyle = TINTA;
  g.lineWidth = ESTALLIDO.tinta;
  traza(g, pts);
  g.stroke();
  g.fillStyle = color;
  g.fill();
  traza(
    g,
    pts.map(([x, y]) => [x * dentro, y * dentro]),
  );
  g.fillStyle = tintas.papel ?? ESTALLIDO.papel;
  g.fill();
  g.rotate(ESTALLIDO.ladea);
  const letra = /** @type {const} */ ("bloque");
  rotula(g, texto, 0, 0, { ...ESTALLIDO.voz, letra, cara });
  return textura(g);
}
export const estallidos = () => VOCES.map((v, i) => estallido(v, i));
/** @typedef {keyof typeof JUGADAS} Jugada */
export const jugadas = () => ({
  rebota: estallido(JUGADAS.rebota.voz, 0, JUGADAS.rebota),
  pica: estallido(JUGADAS.pica.voz, 1, JUGADAS.pica),
  asoma: estallido(JUGADAS.asoma.voz, 2, JUGADAS.asoma),
});

const DIANA = {
  px: 256,
  radio: 92,
  tramos: 4,
  llena: 0.72,
  pasos: 12,
  w: [50, 24],
  cruz: 26,
};
/** Aro partido y cruz: papel con orilla de tinta. @type {() => CanvasTexture} */
export function diana() {
  const g = lienzo(DIANA.px);
  g.translate(DIANA.px / 2, DIANA.px / 2);
  const { radio, tramos, llena, pasos, cruz } = DIANA;
  const paso = VUELTA / tramos;
  DIANA.w.forEach((w, i) => {
    const color = i ? TINTAS.papel : TINTA;
    for (let k = 0; k < tramos; k++) {
      const pts = lista(pasos + 1, (j) =>
        polar(radio, (k + (llena * j) / pasos) * paso),
      );
      trazo(g, pts, w, color, 1 / 2);
    }
    for (const s of [cruz, -cruz])
      trazo(
        g,
        [
          [-cruz, -s],
          [0, 0],
          [cruz, s],
        ],
        w,
        color,
        1 / 2,
      );
  });
  return textura(g);
}

const TACHE = {
  px: 256,
  // De afuera hacia adentro.
  discos: [
    [106, TINTA],
    [96, TINTAS.papel],
    [80, TINTAS.rojo],
  ],
  brazo: 42,
  w: 28,
};
/** Donde no hay que caer: disco rojo con tache. @type {() => CanvasTexture} */
export function tache() {
  const g = lienzo(TACHE.px);
  g.translate(TACHE.px / 2, TACHE.px / 2);
  for (const [q, color] of TACHE.discos)
    disco(g, 0, 0, Number(q), String(color));
  const { brazo: b, w } = TACHE;
  for (const s of [b, -b])
    trazo(
      g,
      [
        [-b, -s],
        [0, 0],
        [b, s],
      ],
      w,
      TINTAS.papel,
      1,
    );
  return textura(g);
}

const VUELTAS = {
  px: 256,
  cuantas: 2,
  radio: 96,
  // Lo que abarca cada flecha (partes de su media vuelta) y en cuántos tramos.
  llena: 0.62,
  pasos: 14,
  // La tinta y, encima, el papel: lo grueso del trazo y lo que mide la punta.
  tintas: [
    { w: 40, punta: 34 },
    { w: 20, punta: 21 },
  ],
  // La punta es un triángulo: lo que se corre la tinta para verse pareja.
  atras: 0.1,
};
/** Dos flechas que se persiguen, hacia la derecha: el frente va a la derecha.
 * @type {() => CanvasTexture} */
export function vueltas() {
  const g = lienzo(VUELTAS.px);
  g.translate(VUELTAS.px / 2, VUELTAS.px / 2);
  const { cuantas, radio, llena, pasos, tintas, atras } = VUELTAS;
  const media = VUELTA / cuantas;
  tintas.forEach(({ w, punta }, i) => {
    const color = i ? TINTAS.papel : TINTA;
    for (let k = 0; k < cuantas; k++) {
      const acaba = (k - llena) * media;
      const arco = lista(pasos + 1, (j) =>
        polar(radio, (k - (llena * j) / pasos) * media),
      );
      trazo(g, arco, w, color, 1 / 2);
      /** @type {P[]} */
      const flecha = [
        polar(radio, acaba - punta / radio - (i ? 0 : atras)),
        polar(radio + punta, acaba + atras),
        polar(radio - punta, acaba + atras),
      ];
      g.fillStyle = color;
      traza(g, flecha);
      g.fill();
    }
  });
  return textura(g);
}

const ESTACAS = {
  px: 256,
  cuantas: 10,
  // De dónde a dónde va cada una y cuánto se tuerce.
  desde: 58,
  hasta: [98, 116],
  tuerce: 0.1,
  w: [40, 22],
};
/** Lo que clava a un trompo: rayas cortas hacia afuera, en tinta y oro.
 * @type {() => CanvasTexture} */
export function estacas() {
  const g = lienzo(ESTACAS.px);
  g.translate(ESTACAS.px / 2, ESTACAS.px / 2);
  const { cuantas, desde, hasta, tuerce } = ESTACAS;
  ESTACAS.w.forEach((w, i) => {
    const r = azar(1);
    for (let k = 0; k < cuantas; k++) {
      const a = (k * VUELTA) / cuantas;
      const pts = [polar(desde, a), polar(rango(r, hasta), a + tuerce)];
      trazo(g, pts, w, i ? TINTAS.oro : TINTA, 1 / 2);
    }
  });
  return textura(g);
}
