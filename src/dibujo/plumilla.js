// Lo que hace la mano: trazos que se adelgazan, grietas, achurado, manchas y
// piedritas. Todo recibe su azar, para que el dibujo salga siempre igual.
import { lista } from "../base/num.js";
import { rango } from "../base/rng.js";
import { MADERA, TINTA, aguada, papel } from "../piezas/tintas.js";
import { traza, VUELTA } from "./lienzo.js";
/** @import { Azar } from "../base/rng.js" */
/** @import { G, P } from "./lienzo.js" */

export const SEPIA = MADERA.quemada;
// El trazo arranca y acaba en punta; `curva` dice qué tan rápido engorda.
const PLUMA = { desde: 0.06, corre: 0.88, curva: 0.7, punta: 0.08 };
const GRIETA = {
  tramos: 7,
  quiebra: 0.55,
  rama: 0.42,
  abre: [0.6, 1.2],
  largo: 0.4,
  fina: 0.6,
  // La raya clara que le da hondura.
  luz: { color: papel.base, cubre: 55 },
  corre: 0.55,
};
const RAYA = { largo: [0.55, 1], orilla: 0.7, abre: 0.9 };
const MANCHA = { puntos: 9, radio: [0.65, 1.25] };
const PIEDRA = {
  puntos: 7,
  radio: [0.8, 1.15],
  aplasta: 0.75,
  filo: 0.3,
  sombra: {
    color: SEPIA,
    cubre: 45,
    x: 0.45,
    y: 0.4,
    rx: 1.15,
    ry: 0.8,
  },
  luz: { color: papel.luz, cubre: 70, x: -0.25, y: -0.22, rx: 0.3 },
};

/** Trazo de plumilla: grueso a la mitad y en punta en los extremos.
 * @type {(g: G, pts: P[], w: number, color?: string, punta?: number) => void} */
export function trazo(g, pts, w, color = TINTA, punta = PLUMA.punta) {
  const n = pts.length - 1;
  /** @type {P[]} */
  const ida = [];
  /** @type {P[]} */
  const vuelta = [];
  pts.forEach(([x, y], i) => {
    const [ax, ay] = pts[Math.max(0, i - 1)];
    const [bx, by] = pts[Math.min(n, i + 1)];
    const largo = Math.hypot(bx - ax, by - ay) || 1;
    const seno = Math.sin(Math.PI * (PLUMA.desde + (PLUMA.corre * i) / n));
    const medio = (w / 2 / largo) * Math.max(punta, seno ** PLUMA.curva);
    ida.push([x - (by - ay) * medio, y + (bx - ax) * medio]);
    vuelta.unshift([x + (by - ay) * medio, y - (bx - ax) * medio]);
  });
  g.fillStyle = color;
  traza(g, [...ida, ...vuelta]);
  g.fill();
}
/** Una raya recta con mano. @type {(g: G, x: number, y: number, a: number, largo: number, w: number, color?: string) => void} */
export function raya(g, x, y, a, largo, w, color) {
  const [cx, cy] = [Math.cos(a) * largo, Math.sin(a) * largo];
  const medio = /** @type {P} */ ([x + cx / 2 + w / 2, y + cy / 2 - w / 2]);
  trazo(g, [[x, y], medio, [x + cx, y + cy]], w, color);
}
/**
 * @typedef {{ x: number, y: number, a: number, largo: number, w: number }} Raja
 * @typedef {{ pts: P[], w: number, hijas: { en: number, rama: Rama }[] }} Rama
 *   `en`: de qué punto sale cada hija
 */
/** Por dónde se abre una grieta, sin dibujarla.
 * @type {(r: Azar, raja: Raja, hijas?: number) => Rama} */
export function ramifica(r, raja, hijas = 2) {
  let { x, y, a } = raja;
  const { largo, w } = raja;
  const paso = largo / GRIETA.tramos;
  /** @type {Rama} */
  const rama = { pts: [[x, y]], w, hijas: [] };
  for (let i = 0; i < GRIETA.tramos; i++) {
    a += rango(r, [-GRIETA.quiebra, GRIETA.quiebra]);
    x += Math.cos(a) * paso;
    y += Math.sin(a) * paso;
    rama.pts.push([x, y]);
    if (!hijas || r() > GRIETA.rama) continue;
    const lado = r() < 1 / 2 ? -1 : 1;
    const hija = {
      x,
      y,
      a: a + lado * rango(r, GRIETA.abre),
      largo: largo * GRIETA.largo,
      w: w * GRIETA.fina,
    };
    rama.hijas.push({ en: i + 1, rama: ramifica(r, hija, hijas - 1) });
  }
  return rama;
}
/** @type {(g: G, rama: Rama, color: string) => void} */
function pintaRama(g, { pts, w, hijas }, color) {
  for (const { rama } of hijas) pintaRama(g, rama, color);
  const corre = w * GRIETA.corre;
  const luz = pts.map(
    ([px, py]) => /** @type {P} */ ([px + corre, py + corre]),
  );
  trazo(g, luz, w * GRIETA.fina, aguada(GRIETA.luz.color, GRIETA.luz.cubre));
  trazo(g, pts, w, color);
}
/** @type {(g: G, r: Azar, raja: Raja, color?: string, hijas?: number) => void} */
export const grieta = (g, r, raja, color = SEPIA, hijas = 2) =>
  pintaRama(g, ramifica(r, raja, hijas), color);
/** Rayitas paralelas: la sombra a tinta.
 * @typedef {{ x: number, y: number, a: number, n: number, largo: number, paso: number, w: number }} Achurado
 * @type {(g: G, r: Azar, h: Achurado, color?: string) => void} */
export function achura(g, r, h, color = SEPIA) {
  for (let i = 0; i < h.n; i++) {
    const corre = (i - h.n / 2) * h.paso;
    const orilla = 1 - Math.abs(i / h.n - 1 / 2) * RAYA.orilla;
    const x = h.x + corre * Math.cos(h.a + RAYA.abre);
    const y = h.y + corre * Math.sin(h.a + RAYA.abre);
    raya(g, x, y, h.a, h.largo * rango(r, RAYA.largo) * orilla, h.w, color);
  }
}
/** Curva cerrada y suave por estos puntos. @type {(g: G, pts: P[]) => void} */
function suave(g, pts) {
  g.beginPath();
  for (let i = 0; i <= pts.length; i++) {
    const [ax, ay] = pts[i % pts.length];
    const [bx, by] = pts[(i + 1) % pts.length];
    g.quadraticCurveTo(ax, ay, (ax + bx) / 2, (ay + by) / 2);
  }
  g.closePath();
}
/** @type {(r: Azar, x: number, y: number, q: number, n: number, rango: number[], aplasta: number) => P[]} */
const vueltaDe = (r, x, y, q, n, radios, aplasta) =>
  lista(n, (i) => {
    const a = (i * VUELTA) / n;
    const k = q * rango(r, radios);
    return [x + k * Math.cos(a), y + k * aplasta * Math.sin(a)];
  });
/** Una mancha plana de color. @type {(g: G, r: Azar, x: number, y: number, q: number, color: string, aplasta?: number) => void} */
export function mancha(g, r, x, y, q, color, aplasta = 0.6) {
  suave(g, vueltaDe(r, x, y, q, MANCHA.puntos, MANCHA.radio, aplasta));
  g.fillStyle = color;
  g.fill();
}
/** @type {(g: G, r: Azar, x: number, y: number, q: number, color: string) => void} */
export function piedrita(g, r, x, y, q, color) {
  const { sombra, luz } = PIEDRA;
  g.fillStyle = aguada(sombra.color, sombra.cubre);
  g.beginPath();
  const [sx, sy] = [x + q * sombra.x, y + q * sombra.y];
  g.ellipse(sx, sy, q * sombra.rx, q * sombra.ry, 0, 0, VUELTA);
  g.fill();
  suave(g, vueltaDe(r, x, y, q, PIEDRA.puntos, PIEDRA.radio, PIEDRA.aplasta));
  g.fillStyle = color;
  g.fill();
  g.lineWidth = q * PIEDRA.filo;
  g.strokeStyle = TINTA;
  g.stroke();
  g.fillStyle = aguada(luz.color, luz.cubre);
  g.beginPath();
  const rx = q * luz.rx;
  g.ellipse(x + q * luz.x, y + q * luz.y, rx, rx / 2, -1 / 2, 0, VUELTA);
  g.fill();
}
