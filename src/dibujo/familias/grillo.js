// El Grillo, el trompo de Chícharo (ADR 0047): un juguete de plástico verde con cara
// de grillo, ojos saltones y las patas dobladas, listo para brincar.
import {
  ALTURA,
  GRILLO as V,
  TINTA,
  oro,
  papel,
  rojo,
} from "../../piezas/tintas.js";
import { disco, VUELTA } from "../lienzo.js";
import { TEX } from "../pintura.js";
import { arco, en, espejo, recorte } from "./trazos.js";
/** @import { G } from "../lienzo.js" */
/** @import { Dibujo, Tonos } from "./pintor.js" */

const OJO = [
  [74, "tinta"],
  [63, "papel"],
];
const PUPILA = { x: -10, y: 8, q: 34, brillo: [-22, -6, 11] };
/** @type {(g: G, x: number, y: number, k: number, c: Tonos) => void} */
const ojo = (g, x, y, k, c) =>
  en(g, x, y, 0, () => {
    g.scale(k, k);
    for (const [q, tono] of OJO) disco(g, 0, 0, Number(q), c[tono]);
    disco(g, PUPILA.x, PUPILA.y, PUPILA.q, c.tinta);
    const [bx, by, q] = PUPILA.brillo;
    disco(g, bx, by, q, c.papel);
  });

const LADO = {
  // La panza, en gajos que se van haciendo angostos hacia la punta.
  gajos: [
    [452, "brote"],
    [524, "hondo"],
    [540, "brote"],
    [604, "hondo"],
    [618, "brote"],
    [680, "hondo"],
  ],
  cuello: [
    [132, 20, "tinta"],
    [138, 9, "oro"],
  ],
  cinto: [
    [424, 34, "tinta"],
    [431, 20, "oro"],
  ],
  // La hoja donde va el nombre.
  hoja: {
    y: 282,
    d: "M-372 6C-320 -84 -180 -112 0 -106C180 -112 320 -84 372 6C320 88 180 112 0 106C-180 112 -320 88 -372 6Z",
    filo: "M-338 2C-286 -66 -170 -90 0 -86C90 -88 170 -82 232 -66C160 -72 80 -74 0 -72C-160 -74 -270 -54 -338 2Z",
  },
  // La cara, entre nombre y nombre.
  cara: {
    y: 276,
    ojos: 62,
    alto: -38,
    boca: "M-70 52C-40 78 40 78 70 52C60 106 -60 106 -70 52Z",
    lengua: "M-34 80C-16 68 16 68 34 80C20 94 -20 94 -34 80Z",
    chapas: [96, 44, 20],
  },
  // Una pata doblada a cada lado de la cara.
  pata: "M128 120L176 -62L196 -96L214 -62L184 62L232 126L214 140L160 74L146 128Z",
};
/** @type {Dibujo["lado"]} */
function costado(g, c) {
  const { ancho, alto } = TEX;
  g.fillStyle = c.verde;
  g.fillRect(0, 0, ancho, alto);
  for (const [y, tono] of LADO.gajos) {
    g.fillStyle = c[tono];
    g.fillRect(0, Number(y), ancho, alto);
  }
  const { hoja, cara } = LADO;
  for (const x of [0, ancho / 2, ancho])
    en(g, x, cara.y, 0, () => {
      espejo(g, () => recorte(g, LADO.pata, c.hondo, c.tinta));
      const [cx, cy, q] = cara.chapas;
      for (const lado of [-1, 1]) {
        disco(g, cx * lado, cy, q, c.rojo);
        ojo(g, cara.ojos * lado, cara.alto, 1, c);
      }
      recorte(g, cara.boca, c.tinta, c.tinta, { grueso: 6 });
      recorte(g, cara.lengua, c.rojo, c.rojo, { grueso: 1 });
    });
  for (const x of [1, 2 + 1])
    en(g, (x * ancho) / (2 + 2), hoja.y, 0, () => {
      recorte(g, hoja.d, c.hondo, c.tinta, { grueso: 10 });
      recorte(g, hoja.filo, c.brote, c.brote, { grueso: 1 });
    });
  for (const [y, h, tono] of [...LADO.cuello, ...LADO.cinto]) {
    g.fillStyle = c[tono];
    g.fillRect(0, Number(y), ancho, Number(h));
  }
}

// Desde arriba: el grillo completo, con los ojos al frente, las alas cerradas y las
// patas de atrás abiertas.
const LOMO = {
  pata: "M120 -40L330 -250L372 -232L404 -60L440 -30L424 2L372 -20L330 -170L160 20Z",
  patita: "M130 90L300 130L390 250L362 274L274 176L120 150Z",
  antena: "M46 250C90 330 190 380 300 372L306 396C180 412 70 350 20 262Z",
  ala: "M0 -404C130 -330 200 -150 168 60C140 130 60 150 0 140Z",
  nervio:
    "M28 -310C100 -220 126 -100 116 40L100 42C106 -90 84 -200 28 -286ZM26 -200C64 -130 76 -50 70 50L56 52C58 -44 50 -110 26 -170Z",
  cabeza:
    "M-176 96C-120 60 120 60 176 96C206 190 130 292 0 296C-130 292 -206 190 -176 96Z",
  ojos: { x: 130, y: 214, k: 1.02 },
  orilla: { q: 470, w: 42 },
};
/** @type {Dibujo["planta"]} */
function lomo(g, c) {
  disco(g, 0, 0, TEX.alto, c.brote);
  const { orilla, ojos } = LOMO;
  arco(g, orilla.q, 0, VUELTA, orilla.w, c.oro);
  arco(g, orilla.q - orilla.w / 2, 0, VUELTA, OREJA, c.tinta);
  espejo(g, () => {
    recorte(g, LOMO.antena, c.tinta, c.tinta, { grueso: 2 });
    recorte(g, LOMO.pata, c.hondo, c.tinta, { grueso: 10 });
    recorte(g, LOMO.patita, c.hondo, c.tinta, { grueso: 10 });
  });
  espejo(g, () => {
    recorte(g, LOMO.ala, c.verde, c.tinta, { grueso: 10 });
    recorte(g, LOMO.nervio, c.hondo, c.hondo, { grueso: 1 });
  });
  recorte(g, LOMO.cabeza, c.verde, c.tinta, { grueso: 11 });
  for (const lado of [-1, 1]) ojo(g, ojos.x * lado, ojos.y, ojos.k, c);
}
const OREJA = 11;

/** @type {Dibujo} */
export const GRILLO = {
  tonos: {
    fondo: V.verde,
    verde: V.verde,
    hondo: V.hondo,
    brote: V.brote,
    oro: oro.base,
    rojo: rojo.luz,
    papel: papel.luz,
    cara: papel.base,
    tinta: TINTA,
  },
  altura: {
    fondo: ALTURA.plano,
    verde: ALTURA.plano,
    hondo: ALTURA.tinta,
    brote: ALTURA.fondo,
    oro: ALTURA.filo,
    rojo: ALTURA.filo,
    papel: ALTURA.cara,
    cara: ALTURA.cara,
    tinta: ALTURA.tinta,
  },
  lado: costado,
  planta: lomo,
  aros: [
    [490, "oro"],
    [449, "brote"],
    [330, "hondo"],
    [240, "verde"],
    [120, "hondo"],
  ],
};
