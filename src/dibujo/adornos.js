// Lo que va entre un nombre y el otro, y el dibujo del cono.
import { lista } from "../base/num.js";
import { TINTAS } from "../piezas/tintas.js";
import { disco, polar, traza, VUELTA } from "./lienzo.js";
/** @import { Adorno, Cono } from "../piezas/pinta.js" */
/** @import { G, P } from "./lienzo.js" */

/** @typedef {{ filo: string, base: string, tinta: string }} Tono */

const TINTADO = { corre: 9, grueso: 12 };
const ESTRELLA = { picos: 10, largo: 84, corto: 36 };
const SOL = { picos: 32, largo: 88, corto: 62, centro: 40 };
const FLOR = { petalos: 6, lejos: 46, petalo: 34, centro: 24 };
const OJO = { ancho: 112, alto: 116, iris: 42, pupila: 20 };
/** @type {P[]} */
const RAYO = [
  [-10, -100],
  [50, -100],
  [14, -24],
  [58, -24],
  [-30, 102],
  [-6, 8],
  [-52, 8],
];
// La voluta del filete: puntos de sus dos curvas, desde el adorno.
const VOLUTA = {
  lejos: 112,
  baja: 4,
  grueso: 9,
  ida: [40, -40, 96, -20, 78, 8],
  vuelta: [64, 24, 44, 10, 56, -4],
};

/** Mancha con sombra corrida y contorno de tinta.
 * @type {(g: G, figura: () => void, color: string, tinta: string) => void} */
function tintado(g, figura, color, tinta) {
  g.fillStyle = g.strokeStyle = tinta;
  g.lineWidth = TINTADO.grueso;
  g.save();
  g.translate(TINTADO.corre, TINTADO.corre);
  figura();
  g.stroke();
  g.fill();
  g.restore();
  figura();
  g.stroke();
  g.fillStyle = color;
  g.fill();
}
/** @type {(o: { picos: number, largo: number, corto: number }) => P[]} */
const picuda = ({ picos, largo, corto }) =>
  lista(picos, (i) =>
    polar(i % 2 ? corto : largo, (i * VUELTA) / picos - Math.PI / 2),
  );
function petalos(/** @type {G} */ g) {
  g.beginPath();
  for (let i = 0; i < FLOR.petalos; i++) {
    const [x, y] = polar(FLOR.lejos, (i * VUELTA) / FLOR.petalos);
    g.moveTo(x + FLOR.petalo, y);
    g.arc(x, y, FLOR.petalo, 0, VUELTA);
  }
}
function parpado(/** @type {G} */ g) {
  g.beginPath();
  g.moveTo(-OJO.ancho, 0);
  g.quadraticCurveTo(0, -OJO.alto, OJO.ancho, 0);
  g.quadraticCurveTo(0, OJO.alto, -OJO.ancho, 0);
}
/** Se dibujan alrededor del origen. @type {Record<Adorno, (g: G, c: Tono) => void>} */
const ADORNOS = {
  estrella: (g, c) =>
    tintado(g, () => traza(g, picuda(ESTRELLA)), c.filo, c.tinta),
  sol(g, c) {
    tintado(g, () => traza(g, picuda(SOL)), c.filo, c.tinta);
    disco(g, 0, 0, SOL.centro, c.base);
  },
  flor(g, c) {
    tintado(g, () => petalos(g), c.filo, c.tinta);
    disco(g, 0, 0, FLOR.lejos, c.filo);
    disco(g, 0, 0, FLOR.centro, c.base);
  },
  ojo(g, c) {
    tintado(g, () => parpado(g), TINTAS.papel, c.tinta);
    disco(g, 0, 0, OJO.iris, c.filo);
    disco(g, 0, 0, OJO.pupila, c.tinta);
  },
  rayo: (g, c) => tintado(g, () => traza(g, RAYO), c.filo, c.tinta),
};
/** El adorno con sus dos volutas. @type {(g: G, cual: Adorno, x: number, y: number, c: Tono) => void} */
export function adorna(g, cual, x, y, c) {
  g.save();
  g.translate(x, y);
  g.strokeStyle = c.filo;
  g.lineWidth = VOLUTA.grueso;
  for (const m of [-1, 1]) {
    g.save();
    g.translate(VOLUTA.lejos * m, VOLUTA.baja);
    g.scale(m, 1);
    g.beginPath();
    g.moveTo(0, 0);
    for (const [a, b, d, e, h, i] of [VOLUTA.ida, VOLUTA.vuelta])
      g.bezierCurveTo(a, b, d, e, h, i);
    g.stroke();
    g.restore();
  }
  ADORNOS[cual](g, c);
  g.restore();
}

const VECES = { gajos: 8, picos: 12, aros: 4, espiral: 10 };
// Cuántos lugares se tuerce la espiral y qué parte del paso llena un aro.
const TUERCE = 3;
const ARO = 0.45;
/** El dibujo del cono, de arriba (0) a la punta (alto), a lo ancho del lienzo.
 * @type {(g: G, cual: Cono, ancho: number, alto: number) => void} */
export function dibujaCono(g, cual, ancho, alto) {
  const n = VECES[cual];
  if (cual === "aros") {
    const paso = alto / n;
    for (let i = 0; i < n; i++)
      g.fillRect(0, (i + 1 / 2) * paso, ancho, paso * ARO);
    return;
  }
  const w = ancho / n;
  const corre = cual === "espiral" ? TUERCE * w : 0;
  for (let i = cual === "espiral" ? -TUERCE : 0; i < n; i++) {
    const x = i * w;
    const lleno = cual === "picos" ? w : w / 2;
    const arriba = cual === "picos" ? w / 2 : 0;
    traza(g, [
      [x, alto],
      [x + lleno, alto],
      [x + lleno - (cual === "picos" ? arriba : 0) + corre, 0],
      [x + arriba + corre, 0],
    ]);
    g.fill();
  }
}
