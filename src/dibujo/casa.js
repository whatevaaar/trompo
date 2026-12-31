// El fondo del patio: la barda de la casa, de dos tonos y descarapelada, con su
// puerta, sus ventanas de herrería, la sombra de un árbol y la bugambilia.
import { lista } from "../base/num.js";
import { rango } from "../base/rng.js";
import {
  BARRO,
  CIELO,
  MADERA,
  TINTA,
  TINTAS,
  cuarto,
  medio,
  azul,
  nopal,
  oro,
  rojo,
  tinta,
} from "../piezas/tintas.js";
import { bugambilia } from "./bugambilia.js";
import { disco, lienzo, polar, traza, VUELTA } from "./lienzo.js";
import { achura, mancha, trazo } from "./plumilla.js";
import { en, puntos, sello, TELON, TINTERO } from "./telon.js";
/** @import { Azar } from "../base/rng.js" */
/** @import { G, P } from "./lienzo.js" */
/** @import { PintaTelon } from "./telon.js" */

const PARED = {
  alto: 37,
  zoclo: 13,
  arriba: TINTAS.oro,
  abajo: medio(rojo.sombra, rojo.base),
  // El sol pega arriba: hacia abajo la pintura se ensucia.
  mugre: { alto: 9, paso: 1.5, color: cuarto(oro.base, MADERA.oscura) },
  salpica: { alto: 6, paso: 1.4, color: cuarto(rojo.sombra, tinta.sombra) },
  raya: { w: 0.9, tiembla: [-0.16, 0.16], paso: 5 },
};
const ARBOL = {
  copa: nopal.base,
  copa2: cuarto(nopal.base, nopal.luz),
  brillo: 0.33,
};
/** Copas que asoman detrás: x, y y radio. */
const COPAS = [
  [-52, -44, 11],
  [-38, -46, 9],
  [-128, -45, 12],
  [70, -45, 10],
  [84, -43, 9],
  [150, -46, 13],
];
const TEJA = {
  ancho: 5,
  sale: 1.6,
  alto: 3.4,
  color: BARRO.vivo,
  luz: BARRO.claro,
  hueco: 2.6,
};
/** Por dónde se cayó la pintura: x, y y tamaño. */
const PELONES = [
  [-13, -14, 6.4],
  [17, -10, 5],
  [31, -25, 4],
  [-43, -20, 7],
  [-60, -7, 5],
  [55, -15, 7.5],
  [96, -9, 6],
  [-92, -17, 7],
  [-122, -9, 6],
  [128, -20, 7],
  [160, -10, 6],
  [-160, -16, 7],
];
const PELON = {
  puntas: 15,
  radio: [0.68, 1.2],
  ancho: 1.35,
  revoque: MADERA.palida,
  orilla: 0.9,
  ladrillo: BARRO.vivo,
  // Dónde cae su sombra, en partes del tamaño.
  cae: [0.5, 0.25],
  junta: rojo.sombra,
  hilada: 1.9,
  largo: 4.2,
  w: 0.3,
  tinta: [0.4, 0.8],
  sombra: { a: 0.7, n: 6, largo: 3, paso: 0.75, w: 0.26 },
};
const PUERTA = {
  lugares: [3, 114, -108],
  marco: "M-9.4 0 V-31 H9.4 V0Z",
  hoja: "M-7.6 0 V-29.2 H7.6 V0Z",
  hondo: cuarto(tinta.base, tinta.luz),
  tableros:
    "M-6 -2 H-1 V-12.6 H-6Z M1 -2 H6 V-12.6 H1Z M-6 -14.6 H-1 V-27.4 H-6Z M1 -14.6 H6 V-27.4 H1Z",
  mitad: "M0 0 V-29.2",
  // La herrería de los vidrios.
  reja: "M-3.5 -14.6 V-27.4 M3.5 -14.6 V-27.4 M-6 -21 H-1 M1 -21 H6 M-5.6 -17.8 A2.1 2.1 0 1 1 -1.4 -17.8 A2.1 2.1 0 1 1 -5.6 -17.8Z M1.4 -17.8 A2.1 2.1 0 1 1 5.6 -17.8 A2.1 2.1 0 1 1 1.4 -17.8Z M-5.6 -24.2 A2.1 2.1 0 1 1 -1.4 -24.2 A2.1 2.1 0 1 1 -5.6 -24.2Z M1.4 -24.2 A2.1 2.1 0 1 1 5.6 -24.2 A2.1 2.1 0 1 1 1.4 -24.2Z",
  vidrio: "M-6 -14.6 H-1 V-27.4 H-6Z M1 -14.6 H6 V-27.4 H1Z",
  chapa: [0.95, -13.4, 0.75],
  escalon: "M-11 0 V-1.7 H11 V0Z",
};
const VENTANA = {
  lugares: [-29, 72, -76, 148, -144],
  y: -15.5,
  marco: "M-8.6 1 V-15.4 H8.6 V1Z",
  hueco: "M-6.8 -.6 V-13.8 H6.8 V-.6Z",
  cortina:
    "M-6.8 -13.8 H-.4 Q-1.4 -6 -6.8 -4.2Z M6.8 -13.8 H.4 Q1.4 -6 6.8 -4.2Z",
  repisa: "M-9.8 1 H9.8 V2.8 H-9.8Z",
  // Barrotes con su voluta en medio.
  reja: "M-4.6 0 V-14.6 M-1.6 0 V-14.6 M1.6 0 V-14.6 M4.6 0 V-14.6 M-7.4 -3 H7.4 M-7.4 -11.6 H7.4",
  voluta:
    "M0 -3 Q-4.6 -5 -3 -7.6 Q-1.4 -9 -.6 -7.2 M0 -3 Q4.6 -5 3 -7.6 Q1.4 -9 .6 -7.2 M0 -11.6 Q-3.4 -10.8 -3 -9 M0 -11.6 Q3.4 -10.8 3 -9",
};
/** Los macizos de bugambilia: x, y y radio de cada bola. */
const MATAS = [
  [
    [20, -40, 5],
    [28, -38, 7],
    [38, -36, 8],
    [47, -39, 7],
    [33, -29, 5.6],
    [41, -26, 5.4],
    [37, -20, 4],
    [30, -23, 3],
    [41, -15.6, 2.6],
  ],
  [
    [-64, -40, 7],
    [-54, -38, 7],
    [-58, -30, 5.4],
    [-54, -23, 4],
    [-57, -17, 2.8],
  ],
  [
    [90, -39, 7],
    [101, -38, 7],
    [95, -30, 5.4],
    [99, -23, 3.6],
  ],
  [
    [-134, -39, 8],
    [-122, -38, 7],
    [-128, -29, 5.6],
    [-125, -21, 3.6],
  ],
];
/** La sombra del árbol que no se ve: ramas y bolas de hojas. */
const SOMBRA = {
  lugares: [-15, 60, -92, 132],
  ramas: [
    [
      [-3, 0],
      [-1, -14],
      [2, -24],
      [9, -37],
    ],
    [
      [0, -17],
      [-7, -26],
      [-12, -37],
    ],
  ],
  w: 2.6,
  copa: { n: 15, x: [-17, 15], y: [-37, -22], q: [1.8, 4.2] },
  color: MADERA.honda,
  paso: 0.95,
  punto: 0.4,
  px: 32,
};

/** La orilla de una brocha a pulso. @type {(g: G, r: Azar, y: number, color: string) => void} */
function brocha(g, r, y, color) {
  const { w, tiembla, paso } = PARED.raya;
  const n = Math.ceil(TELON.ancho / paso);
  /** @type {P[]} */
  const pts = lista(n + 1, (i) => [
    i * paso - TELON.ancho / 2,
    y + rango(r, tiembla),
  ]);
  trazo(g, pts, w, color, 1);
}
/** @type {(g: G, r: Azar, x: number, y: number, q: number) => void} */
function pelon(g, r, x, y, q) {
  const { puntas, radio, ancho, orilla, hilada, largo, w, tinta, cae } = PELON;
  /** @type {P[]} */
  const pts = lista(puntas, (i) => {
    const [dx, dy] = polar(q * rango(r, radio), (i * VUELTA) / puntas);
    return [x + dx * ancho, Math.min(y + dy, 0)];
  });
  g.save();
  traza(g, pts);
  g.fillStyle = PELON.revoque;
  g.fill();
  g.clip();
  // Adentro, el tabique; el revoque queda como una ceja alrededor.
  traza(
    g,
    pts.map(([a, b]) => [
      a + (x - a) * (orilla / q) + orilla / 2,
      b + (y - b) * (orilla / q) + orilla / 2,
    ]),
  );
  g.fillStyle = PELON.ladrillo;
  g.fill();
  g.clip();
  g.fillStyle = PELON.junta;
  const lado = 2 * q;
  for (let f = 0; f * hilada < 2 * lado; f++) {
    const fy = y - lado + f * hilada;
    g.fillRect(x - lado, fy, 2 * lado, w);
    for (let c = -1; c * largo < 2 * lado; c++)
      g.fillRect(x - lado + (c + (f % 2) / 2) * largo, fy, w, hilada);
  }
  const { sombra } = PELON;
  achura(g, r, { x: x + q * cae[0], y: y + q * cae[1], ...sombra }, TINTA);
  g.restore();
  pts.forEach((a, i) => {
    const b = pts[(i + 1) % puntas];
    trazo(
      g,
      [a, [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], b],
      rango(r, tinta),
      TINTA,
      1 / 2,
    );
  });
}
/** @type {(g: G) => void} */
function puerta(g) {
  sello(g, PUERTA.marco, TINTAS.papel);
  sello(g, PUERTA.hoja, TINTAS.azul);
  sello(g, PUERTA.tableros, azul.base, TINTERO.fino);
  sello(g, PUERTA.vidrio, PUERTA.hondo, TINTERO.fino);
  sello(g, PUERTA.reja, null, TINTERO.medio, TINTAS.papel);
  sello(g, PUERTA.mitad, null, TINTERO.grueso);
  const [x, y, q] = PUERTA.chapa;
  disco(g, x, y, q + TINTERO.hilo, TINTA);
  disco(g, x, y, q, TINTAS.oro);
  sello(g, PUERTA.escalon, MADERA.media);
}
/** @type {(g: G) => void} */
function ventana(g) {
  sello(g, VENTANA.marco, TINTAS.papel);
  sello(g, VENTANA.hueco, PUERTA.hondo);
  sello(g, VENTANA.cortina, MADERA.crema, TINTERO.fino);
  for (const d of [VENTANA.reja, VENTANA.voluta]) {
    sello(g, d, null, 2 * TINTERO.medio);
    sello(g, d, null, TINTERO.fino, TINTAS.azul);
  }
  sello(g, VENTANA.repisa, TINTAS.papel);
}
/** Los puntos de la sombra, en un pedacito que se repite: pintarlos uno por uno
 * traba la pantalla. @type {(g: G) => CanvasPattern | string} */
function trama(g) {
  const { px, paso, punto, color } = SOMBRA;
  const t = lienzo(px, 2 * px);
  const q = (punto * px) / paso;
  for (const x of [0, px])
    for (const y of [0, 2 * px]) disco(t, x, y, q, color);
  disco(t, px / 2, px, q, color);
  const repite = g.createPattern(t.canvas, "repeat");
  repite?.setTransform(new DOMMatrix().scale(paso / px));
  return repite ?? color;
}
/** Sombra de semitono: puntos parejos dentro de la figura del árbol.
 * @type {(g: G, r: Azar, x: number) => void} */
function sombra(g, r, x) {
  const { ramas, w, copa } = SOMBRA;
  g.save();
  g.translate(x, 0);
  const figura = new Path2D();
  for (let i = 0; i < copa.n; i++) {
    const [a, b] = [rango(r, copa.x), rango(r, copa.y)];
    const q = rango(r, copa.q);
    figura.moveTo(a + q, b);
    figura.ellipse(a, b, q, q / 2, r(), 0, VUELTA);
  }
  for (const [p, ...resto] of ramas) {
    const lados = [-w / 2, w / 2];
    const [izq, der] = lados.map((d) => resto.map(([a, b]) => [a + d / 2, b]));
    figura.moveTo(p[0] + lados[0], p[1]);
    for (const [a, b] of izq) figura.lineTo(a, b);
    for (const [a, b] of der.reverse()) figura.lineTo(a, b);
    figura.lineTo(p[0] + lados[1], p[1]);
    figura.closePath();
  }
  g.fillStyle = trama(g);
  g.fill(figura);
  g.restore();
}
/** @type {(g: G) => void} */
function tejas(g) {
  const { ancho, sale, alto, color, luz, hueco } = TEJA;
  const n = Math.ceil(TELON.ancho / ancho);
  for (let i = 0; i < n; i++) {
    const x = i * ancho - TELON.ancho / 2;
    const y = sale - PARED.alto;
    const d = `M${x} ${y} V${y - alto} Q${x + ancho / 2} ${y - alto - 2} ${x + ancho} ${y - alto} V${y} Q${x + ancho / 2} ${y - hueco} ${x} ${y}Z`;
    sello(g, d, i % 2 ? color : luz);
  }
}
/** @type {PintaTelon} */
export function* casa(g, r) {
  const { ancho, alto } = TELON;
  const lado = ancho / 2;
  const { brillo } = ARBOL;
  g.fillStyle = CIELO.patio.mesa;
  g.fillRect(-lado, -alto, ancho, alto);
  for (const [x, y, q] of COPAS) {
    mancha(g, r, x, y, q + TINTERO.medio, TINTA, 1);
    mancha(g, r, x, y, q, ARBOL.copa, 1);
    mancha(g, r, x - q * brillo, y - q * brillo, q / 2, ARBOL.copa2, 1);
  }
  const { zoclo, arriba, abajo, mugre, salpica } = PARED;
  g.fillStyle = arriba;
  g.fillRect(-lado, -PARED.alto, ancho, PARED.alto);
  puntos(g, [-lado, -zoclo, ancho, mugre.alto], mugre.paso, mugre.color);
  yield;
  g.fillStyle = abajo;
  g.fillRect(-lado, -zoclo, ancho, zoclo);
  puntos(g, [-lado, 0, ancho, salpica.alto], salpica.paso, salpica.color);
  brocha(g, r, -zoclo, TINTA);
  yield;
  for (const [i, [x, y, q]] of PELONES.entries()) {
    pelon(g, r, x, y, q);
    if (i % 2) yield;
  }
  yield;
  for (const x of SOMBRA.lugares) {
    sombra(g, r, x);
    yield;
  }
  for (const x of PUERTA.lugares) en(g, x, 0, 1, () => puerta(g));
  for (const x of VENTANA.lugares) en(g, x, VENTANA.y, 1, () => ventana(g));
  tejas(g);
  for (const mata of MATAS) {
    yield;
    bugambilia(g, r, mata);
  }
}
