// Los de la Merced: madera cruda que se ve, y encima lo que pintó el rotulista.
// La guía: docs/estetica/familias/merced.md.
import { MERCED as DE_MERCED } from "./danos.js";
import { lista } from "../../base/num.js";
import { rango } from "../../base/rng.js";
import {
  ALTURA,
  MERCED as M,
  TINTA,
  papel,
  rojo,
} from "../../piezas/tintas.js";
import { disco, VUELTA } from "../lienzo.js";
import { TEX } from "../pintura.js";
import { trazo } from "../plumilla.js";
import { YUNQUE } from "./yunque.js";
import { arcoDePluma, cerdas, en, recorte } from "./trazos.js";
/** @import { Azar } from "../../base/rng.js" */
/** @import { G, P } from "../lienzo.js" */
/** @import { Dibujo, Tonos } from "./pintor.js" */
/** @import { Taller } from "./arte.js" */

// La veta: trazos largos que se mecen, más juntos hacia la orilla de la tabla.
const VETA = { pasos: 10, mece: 9, riza: 0.9, pasa: 60 };
/** De un lado al otro, a lo largo de x.
 * @type {(g: G, r: Azar, en: { y: number[], x: number[], n: number, w: number[] }, colores: string[]) => void} */
export function veta(g, r, { y, x, n, w }, colores) {
  for (let i = 0; i < n; i++) {
    const alto = y[0] + ((y[1] - y[0]) * (i + r())) / n;
    const f = r() * VUELTA;
    const desde = rango(r, [x[0] - VETA.pasa, (x[0] + x[1]) / 2]);
    const hasta = rango(r, [(x[0] + x[1]) / 2, x[1] + VETA.pasa]);
    /** @type {P[]} */
    const pts = lista(VETA.pasos, (k) => [
      desde + ((hasta - desde) * k) / (VETA.pasos - 1),
      alto + Math.sin(f + k * VETA.riza) * VETA.mece,
    ]);
    trazo(g, pts, rango(r, w), colores[i % colores.length]);
  }
}
// Alrededor de un nudo: a cuántas veces su tamaño, y de qué grueso.
const ANILLOS = [
  [2, 5],
  [1.5, 7],
  [1, 9],
];
/** Un nudo de la tabla. @type {(g: G, x: number, y: number, q: number, c: Tonos) => void} */
function nudo(g, x, y, q, c) {
  g.strokeStyle = c.miel;
  for (const [k, w] of ANILLOS) {
    g.lineWidth = w;
    g.beginPath();
    g.ellipse(x, y, q * k * 2, q * k, 0, 0, VUELTA);
    g.stroke();
  }
  g.fillStyle = c.veta;
  g.beginPath();
  g.ellipse(x, y, q, q / 2, 0, 0, VUELTA);
  g.fill();
}

// La Báscula, desde arriba: la pintura verde deja un abanico de madera, con sus
// marcas y su aguja.
const ABANICO =
  "M-620 -34C-620 300 -400 620 0 620C400 620 620 300 620 -46C300 -30 152 -52 0 -40C-150 -28 -300 -46 -620 -34Z";
const CARATULA = {
  veta: { y: [-60, 500], x: [-500, 500], n: 18, w: [5, 15] },
  nudo: [-208, 176, 21],
  marcas: [-68, -34, 0, 34, 68],
  marca: "M-17 292L17 292L27 412L-27 412Z",
  aguja: { a: 17, d: "M-17 -92L17 -92L24 0L9 372L0 392L-9 372L-24 0Z" },
  pivote: [
    [74, "tinta"],
    [60, "papel"],
    [30, "rojo"],
  ],
  // El filete del rotulista, sobre lo verde.
  filetes: [
    { q: 402, de: [1.09, 1.91], w: 20 },
    { q: 352, de: [1.17, 1.83], w: 11 },
    { q: 176, de: [1.16, 1.84], w: 15 },
  ],
  levanta: { x: 424, y: -40, a: 1.66, alto: 78, largo: 150 },
  barniz: { q: 424, de: [0.66, 0.86], w: 17 },
};
/** @type {Dibujo["planta"]} */
function caratula(g, c, r) {
  veta(g, r, CARATULA.veta, [c.miel, c.claro, c.miel, c.veta]);
  const [x, y, q] = CARATULA.nudo;
  nudo(g, x, y, q, c);
  const verde = new Path2D(ABANICO);
  g.lineWidth = 20;
  g.strokeStyle = c.tinta;
  g.stroke(verde);
  verde.rect(-TEX.alto, -TEX.alto, 2 * TEX.alto, 2 * TEX.alto);
  g.fillStyle = c.verde;
  g.fill(verde, "evenodd");
  const { levanta: l, barniz } = CARATULA;
  en(g, l.x, l.y, l.a, () => cerdas(g, r, l.alto, l.largo, c.verde));
  for (const { q: radio, de, w } of CARATULA.filetes)
    arcoDePluma(g, radio, de[0] * Math.PI, de[1] * Math.PI, w, c.papel);
  const giro = Math.PI / 180;
  for (const a of CARATULA.marcas)
    en(g, 0, 0, a * giro, () => recorte(g, CARATULA.marca, c.tinta, c.tinta));
  arcoDePluma(
    g,
    barniz.q,
    barniz.de[0] * Math.PI,
    barniz.de[1] * Math.PI,
    barniz.w,
    c.papel,
  );
  const { a, d } = CARATULA.aguja;
  en(g, 0, 0, a * giro, () => recorte(g, d, c.rojo, c.tinta, { corre: 9 }));
  for (const [radio, tono] of CARATULA.pivote)
    disco(g, 0, 0, Number(radio), c[tono]);
}

// De frente: el nombre va en un brochazo verde, y en cada costado cuelga un
// platillo de peltre.
const BROCHAZO =
  "M-322 -74C-236 -102 -96 -88 30 -96C160 -104 250 -92 326 -80L312 -58L338 -40L318 -12L334 12L316 40L328 70L306 90C190 102 60 92 -60 98C-180 104 -260 96 -324 90L-310 62L-336 40L-318 10L-334 -18L-314 -44Z";
const PLATILLO = {
  cuerdas: "M-118 92L0 -170L118 92M0 -170L0 84",
  plato:
    "M-146 78C-60 92 60 92 146 78C138 142 78 172 0 172C-78 172 -138 142 -146 78Z",
  borde: "M-152 66C-60 84 60 84 152 66L154 92C60 110 -60 110 -154 92Z",
  // Lo que pesa: un kilo de fierro, de un lado; del otro, jitomates.
  pesa: "M-54 74L-68 -12C-66 -26 -30 -30 -22 -32C-36 -60 -20 -78 0 -78C20 -78 36 -60 22 -32C30 -30 66 -26 68 -12L54 74Z",
  jitomates: [
    [-62, 30, 44],
    [62, 28, 46],
    [2, 2, 54],
  ],
  hoja: "M0 -14L10 -40L16 -16L40 -18L20 0L30 20L2 8L-24 20L-16 0L-36 -16L-12 -16Z",
};
const LADO = {
  veta: { y: [0, 2048], x: [-60, 800], n: 64, w: [5, 15] },
  nombre: 282,
  costados: [0, 1024, 2048],
  platillo: 276,
  kilo: { px: 58, y: 34 },
  nudo: [690, 452, 17],
  // Dos franjas verdes, desiguales: dónde, de qué alto y por dónde se levantó la
  // brocha antes de cerrar la vuelta.
  franjas: [
    { y: 532, alto: 84, corte: 1290, abre: 190 },
    { y: 664, alto: 44, corte: 330, abre: 130 },
  ],
  tinta: 9,
  // El filete que separa la tapa del costado.
  hombro: [
    [138, 34, "tinta"],
    [138, 25, "verde"],
  ],
  barniz: { x: -296, y: -66, largo: 150, w: 13 },
};
/** @type {(g: G, c: Tonos, conPesa: boolean) => void} */
function platillo(g, c, conPesa) {
  const q = PLATILLO;
  g.strokeStyle = c.tinta;
  g.lineWidth = 13;
  g.stroke(new Path2D(q.cuerdas));
  if (conPesa) {
    recorte(g, q.pesa, c.fierro, c.tinta);
    g.fillStyle = c.papel;
    g.textAlign = "center";
    g.textBaseline = "middle";
    g.font = `400 ${LADO.kilo.px}px "Alfa Slab One", serif`;
    g.fillText("1", 0, LADO.kilo.y);
  } else
    for (const [x, y, radio] of q.jitomates)
      en(g, x, y, 0, () => {
        disco(g, 0, 0, radio + LADO.tinta, c.tinta);
        disco(g, 0, 0, radio, c.rojo);
        en(g, 0, -radio / 2, 0, () =>
          recorte(g, q.hoja, c.verde, c.tinta, { grueso: 5 }),
        );
      });
  recorte(g, q.plato, c.papel, c.tinta);
  recorte(g, q.borde, c.verde, c.tinta);
}
/** @type {Dibujo["lado"]} */
function costado(g, c, r) {
  g.fillStyle = c.palo;
  g.fillRect(0, 0, TEX.ancho, TEX.alto);
  // La veta corre a lo alto: la tabla se torneó parada.
  g.save();
  g.transform(0, 1, 1, 0, 0, 0);
  veta(g, r, LADO.veta, [c.miel, c.claro, c.miel, c.veta]);
  g.restore();
  const [nx, ny, nq] = LADO.nudo;
  nudo(g, nx, ny, nq, c);
  for (const { y, alto, corte, abre } of LADO.franjas) {
    for (const [x, ancho] of [
      [0, corte],
      [corte + abre, TEX.ancho],
    ]) {
      g.fillStyle = c.tinta;
      g.fillRect(x, y - LADO.tinta, ancho, alto + 2 * LADO.tinta);
      g.fillStyle = c.verde;
      g.fillRect(x, y, ancho, alto);
    }
    en(g, corte, y + alto / 2, 0, () => cerdas(g, r, alto, abre, c.verde));
  }
  for (const [y, h, tono] of LADO.hombro) {
    g.fillStyle = c[tono];
    g.fillRect(0, Number(y), TEX.ancho, Number(h));
  }
  for (const [i, x] of LADO.costados.entries())
    en(g, x, LADO.platillo, 0, () => platillo(g, c, i === 1));
  for (const x of [1, 2 + 1]) {
    en(g, (x * TEX.ancho) / (2 + 2), LADO.nombre, 0, () => {
      recorte(g, BROCHAZO, c.verde, c.tinta);
      const { x: bx, y: by, largo, w } = LADO.barniz;
      trazo(
        g,
        [
          [bx, by],
          [bx + largo / 2, by - w / 2],
          [bx + largo, by],
        ],
        w,
        c.papel,
      );
    });
  }
}

/** @type {Dibujo} */
const BASCULA = {
  tonos: {
    fondo: M.palo,
    palo: M.palo,
    claro: M.claro,
    miel: M.miel,
    veta: M.veta,
    verde: M.verde,
    fierro: M.hondo,
    rojo: rojo.base,
    papel: papel.base,
    cara: papel.base,
    tinta: TINTA,
  },
  altura: {
    fondo: ALTURA.fondo,
    palo: ALTURA.fondo,
    claro: ALTURA.plano,
    miel: ALTURA.hondo,
    veta: ALTURA.hondo,
    verde: ALTURA.tinta,
    fierro: ALTURA.filo,
    rojo: ALTURA.cara,
    papel: ALTURA.filo,
    cara: ALTURA.cara,
    tinta: ALTURA.tinta,
  },
  lado: costado,
  planta: caratula,
  aros: [
    [490, "verde"],
    [462, "palo"],
    [270, "miel"],
    [236, "palo"],
    [74, "rojo"],
  ],
};
/** Madera con una mano de barniz: brilla poco. @type {Taller} */
export const MERCED = {
  material: {
    roughness: 0.48,
    metalness: 0,
    envMapIntensity: 1.1,
    bumpScale: 4,
  },
  dano: DE_MERCED,
  dibujos: { bascula: BASCULA, yunque: YUNQUE },
};
