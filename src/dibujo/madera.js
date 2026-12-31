// Lo pintado de la caja de los tesoros: la veta de la tabla, el paño y la
// estampa de la tapa.
import { lista } from "../base/num.js";
import { azar, rango, una } from "../base/rng.js";
import { TINTA, TINTAS } from "../piezas/tintas.js";
import { adorna } from "./adornos.js";
import { rotula } from "./letras.js";
import { lienzo, rayos, VUELTA } from "./lienzo.js";
import { mancha, trazo } from "./plumilla.js";
/** @import { G, P } from "./lienzo.js" */

const TABLA = {
  px: 1024,
  color: "#dd9a44",
  bandas: { n: 26, alto: [10, 60], colores: ["#e8ad59", "#cd8433", "#d68f3b"] },
  vetas: { n: 120, largo: [140, 620], w: [2, 6], onda: 5, pasos: 8, riza: 0.7 },
  tonos: ["#a5602190", "#a56021", "#8a4a18", "#f3c57a"],
  nudos: {
    n: 5,
    r: [10, 20],
    anillos: 4,
    abre: 11,
    chato: 0.42,
    largo: 1.6,
    orilla: 80,
  },
};
/** @type {() => G} */
export function tabla() {
  const { px, bandas, vetas, nudos, tonos } = TABLA;
  const g = lienzo(px);
  const r = azar(px + 1);
  g.fillStyle = TABLA.color;
  g.fillRect(0, 0, px, px);
  for (let i = 0; i < bandas.n; i++) {
    g.fillStyle = una(r, bandas.colores);
    g.fillRect(0, r() * px, px, rango(r, bandas.alto));
  }
  for (let i = 0; i < vetas.n; i++) {
    const [x, y] = [r() * px, r() * px];
    const largo = rango(r, vetas.largo);
    const f = r() * VUELTA;
    const pts = lista(
      vetas.pasos,
      (k) =>
        /** @type {P} */ ([
          x + (largo * k) / (vetas.pasos - 1),
          y + Math.sin(f + k * vetas.riza) * vetas.onda,
        ]),
    );
    const w = rango(r, vetas.w);
    const color = una(r, tonos);
    // La que se sale por un lado entra por el otro.
    for (const corre of [0, -px])
      trazo(
        g,
        pts.map(([a, b]) => [a + corre, b]),
        w,
        color,
      );
  }
  const dentro = [nudos.orilla, px - nudos.orilla];
  for (let i = 0; i < nudos.n; i++) {
    const [x, y] = [rango(r, dentro), rango(r, dentro)];
    const q = rango(r, nudos.r);
    g.strokeStyle = tonos[2];
    for (let k = nudos.anillos; k >= 0; k--) {
      g.lineWidth = 3;
      g.beginPath();
      const a = q + k * nudos.abre;
      g.ellipse(x, y, a * nudos.largo, a * nudos.chato, 0, 0, VUELTA);
      if (!k) g.fillStyle = tonos[2];
      if (!k) g.fill();
      g.stroke();
    }
  }
  return g;
}

const FIELTRO = {
  px: 512,
  manchas: { n: 26, tam: [16, 60] },
  pelos: { n: 900, largo: 7, w: 1.6 },
  tonos: ["#c41c2a", "#e5303a", "#a51327"],
};
/** @type {(color: string) => G} */
export function fieltro(color) {
  const { px, manchas, pelos, tonos } = FIELTRO;
  const g = lienzo(px);
  const r = azar(px);
  g.fillStyle = color;
  g.fillRect(0, 0, px, px);
  for (let i = 0; i < manchas.n; i++)
    mancha(g, r, r() * px, r() * px, rango(r, manchas.tam), tonos[i % 2]);
  for (let i = 0; i < pelos.n; i++) {
    const [x, y, a] = [r() * px, r() * px, r() * VUELTA];
    g.strokeStyle = una(r, tonos);
    g.lineWidth = pelos.w;
    g.beginPath();
    g.moveTo(x, y);
    g.lineTo(x + Math.cos(a) * pelos.largo, y + Math.sin(a) * pelos.largo);
    g.stroke();
  }
  return g;
}

const ESTAMPA = {
  px: [896, 1168],
  rayos: { n: 28, claro: TINTAS.oro, oscuro: "#d62a2c", centro: 0.7 },
  titulo: { px: 168, ancho: 720, grueso: 15, fondo: 20, y: 0.62 },
  adornos: { y: 0.84, x: [0.2, 0.5, 0.8], k: 1 },
  marco: [
    { orilla: 0, w: 44, color: TINTA },
    { orilla: 26, w: 22, color: TINTAS.papel },
    { orilla: 48, w: 8, color: TINTA },
  ],
};
/** La estampa de adentro de la tapa. @type {() => G} */
export function estampa() {
  const [w, h] = ESTAMPA.px;
  const g = lienzo(w, h);
  const { n, claro, oscuro, centro } = ESTAMPA.rayos;
  g.save();
  g.translate(w / 2, h * centro);
  rayos(g, h, claro, oscuro, n);
  g.restore();
  for (const { orilla, w: grueso, color } of ESTAMPA.marco) {
    g.strokeStyle = color;
    g.lineWidth = grueso;
    g.strokeRect(orilla, orilla, w - 2 * orilla, h - 2 * orilla);
  }
  const { y, x } = ESTAMPA.adornos;
  const tono = { filo: TINTAS.papel, base: TINTAS.rojo, tinta: TINTA };
  for (const [i, que] of /** @type {const} */ ([
    "estrella",
    "sol",
    "rayo",
  ]).entries())
    adorna(g, que, w * x[i], h * y, tono);
  const { y: alto, ...letra } = ESTAMPA.titulo;
  rotula(g, "Tesoros", w / 2, h * alto, {
    ...letra,
    letra: "bloque",
    cara: TINTAS.papel,
  });
  return g;
}
