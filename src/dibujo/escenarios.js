// Motivos en centímetros. Se estampan una vez al crear el suelo.
import { TINTA, TINTAS } from "../piezas/tintas.js";
import { VUELTA } from "./lienzo.js";
import { mancha } from "./plumilla.js";
/** @import { G } from "./lienzo.js" */
/** @import { Azar } from "../base/rng.js" */
const { oro, papel, rojo, azul } = TINTAS;
const GUIA = 26,
  CAL = 0.45,
  RESORTE = 0.45,
  TRIPLE = 24,
  TAPA = { valle: 1.8, anillo: 1.4 };
const TRAZO = 0.15;
/** @type {(g:G, d:string, color:string, w?:number)=>void} */
function sello(g, d, color, w = TRAZO) {
  const p = new Path2D(d);
  g.fillStyle = color;
  g.fill(p);
  g.strokeStyle = TINTA;
  g.lineWidth = w;
  g.stroke(p);
}
/** @type {(g:G, x:number,y:number,q:number,color:string,w:number)=>void} */
function aro(g, x, y, q, color, w) {
  g.beginPath();
  g.arc(x, y, q, 0, VUELTA);
  g.strokeStyle = color;
  g.lineWidth = w;
  g.stroke();
}
/** @type {(g:G,r:Azar)=>void} */
function madera(g, r) {
  const veta = { lado: 52, paso: 0.68, onda: 1.4, ancho: 0.12 };
  for (let y = -veta.lado; y < veta.lado; y += veta.paso) {
    const a = y + r() * veta.onda;
    g.beginPath();
    g.moveTo(-veta.lado, a);
    g.bezierCurveTo(
      -veta.lado / 2,
      a + veta.onda,
      veta.lado / 2,
      y - veta.onda,
      veta.lado,
      a,
    );
    g.strokeStyle = "#9b4c2444";
    g.lineWidth = veta.ancho * r();
    g.stroke();
  }
  const marcas = 24;
  aro(g, 0, 0, GUIA, "#874824", TRAZO);
  g.save();
  for (let i = 0; i < marcas; i++) {
    g.rotate(VUELTA / marcas);
    g.fillStyle = TINTA;
    g.fillRect(GUIA - 1, 0, 2, TRAZO);
  }
  g.restore();
  const virutas = [
    [-15, -39],
    [14, 32],
    [-10, 35],
    [18, -38],
  ];
  for (const [x, y] of virutas) {
    g.save();
    g.translate(x, y);
    g.rotate(r() * VUELTA);
    sello(
      g,
      "M-4 0 Q-3 -4 0 -2 C4 1 2 3 0 2 Q-2 1 0 0 Q-1 2 1 1 Q0 -2 -4 0",
      oro,
    );
    g.restore();
  }
  sello(g, "M-23 23 L-13 34 L-14 35 L-24 24 L-25 21 Z", papel);
  sello(g, "M-23 23 L-13 34 L-14 35 L-24 24 Z", "#218562");
}
/** @type {(g:G)=>void} */
function cancha(g) {
  const lineas = [
    [-37, -47],
    [37, 47],
  ];
  for (const [x, y] of lineas) aro(g, x, y, TRIPLE, papel, 1);
  /** @type {[number, number, string][] } */
  const tapas = [
    [-16, -39, rojo],
    [17, 31, azul],
    [-12, 34, oro],
  ];
  const dientes = 40;
  for (const [x, y, c] of tapas) {
    g.save();
    g.translate(x, y);
    g.beginPath();
    for (let i = 0; i < dientes; i++) {
      const a = (i * VUELTA) / dientes;
      const q = i % 2 ? TAPA.valle : 2;
      g.lineTo(q * Math.cos(a), q * Math.sin(a));
    }
    g.closePath();
    g.fillStyle = c;
    g.fill();
    g.strokeStyle = TINTA;
    g.lineWidth = TRAZO;
    g.stroke();
    aro(g, 0, 0, TAPA.anillo, papel, TRAZO);
    sello(g, "M-1 0 Q0 -1.8 1 0 Q0 1.8 -1 0", papel);
    g.restore();
  }
  hoja(g);
}
/** @type {(g:G)=>void} */
function hoja(g) {
  sello(g, "M10 -40 Q15 -44 18 -37 Q13 -36 10 -40", oro);
  sello(g, "M11 -40 L19 -36 L15 -38", TINTA);
}
/** @type {(g:G)=>void} */
function azotea(g) {
  aro(g, 0, 0, GUIA, papel, CAL);
  g.save();
  g.globalAlpha = 0.32;
  sello(
    g,
    "M-25 -41 Q0 -37 35 -42 L35 -41 Q0 -36 -25 -40Z M-13 -39 l-1 6 8 1 1 -7Z M2 -39 l-1 3 3 1 -1 4 6 1 1 -5 3 1 1 -5Z",
    TINTA,
  );
  g.restore();
  const pinzas = [
    [-16, 31],
    [-11, 34],
    [19, -36],
  ];
  for (const [x, y] of pinzas) {
    g.save();
    g.translate(x, y);
    g.rotate(-(Math.PI / 4));
    sello(g, "M-4 -0.7 H4 L3 0 4 0.7 H-4 L-1 0Z", "#f8bf68");
    aro(g, 0, 0, RESORTE, TINTA, TRAZO);
    g.restore();
  }
}
/** @typedef {{base:string,borde:string[],pinta:(g:G,r:Azar)=>void}} Acabado */
/** @type {Map<string,Acabado>} */
const lugares = new Map([
  [
    "carpinteria",
    { base: "#edb766", borde: ["#cd813c", "#ffca70"], pinta: madera },
  ],
  ["cancha", { base: "#74aa8b", borde: [oro, "#ffd564"], pinta: cancha }],
  ["azotea", { base: "#c67365", borde: [papel, "#eda37b"], pinta: azotea }],
]);
/** @type {(id:string|null)=>Acabado|undefined} */
export const escenario = (id) => lugares.get(id ?? "");
/** @type {(g:G,r:Azar,lugar:Acabado,radio:number)=>void} */
export function acabado(g, r, lugar, radio) {
  lugar.pinta(g, r);
  const desgasteBorde = { n: 320, dentro: 30, ancho: 16, tam: 0.85 };
  for (let i = 0; i < desgasteBorde.n; i++) {
    const a = VUELTA * r();
    const q = desgasteBorde.dentro + r() * desgasteBorde.ancho;
    mancha(
      g,
      r,
      q * Math.cos(a),
      q * Math.sin(a),
      r() * desgasteBorde.tam,
      "#ffebba66",
    );
  }
  const desgaste = { n: 2600, tam: 0.28 };
  for (let i = 0; i < desgaste.n; i++) {
    const x = (2 * r() - 1) * radio,
      y = (2 * r() - 1) * radio;
    mancha(g, r, x, y, r() * desgaste.tam, i % 2 ? "#fff1cc55" : "#562a2426");
  }
}
