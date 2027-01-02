// Las muestras de la mesa de pintura (ADR 0042): cada opción dibujada con lo mismo que
// pinta al trompo y con sus colores, en un lienzo de la página.
import { MADERA, TINTA, TINTAS } from "../piezas/tintas.js";
import { adorna, dibujaCono } from "./adornos.js";
import { rotula } from "./letras.js";
import { trazo } from "./plumilla.js";
/** @import { Adorno, Cono, Letra, Pinta } from "../piezas/pinta.js" */
/** @import { Campo } from "../piezas/pintado.js" */
/** @import { G } from "./lienzo.js" */

// Todo en un cuadro de 200.
const LADO = 200;
const NITIDEZ = 2;
const LETRA = {
  px: 150,
  ancho: 176,
  grueso: 8,
  fondo: 9,
  cuantas: 2,
  caben: 1.6,
};
const ADORNO = 0.82;
const CONO = { ancho: 560, alto: 300, mide: 176, punta: 24, filo: 9 };
const VETA = { n: 5, w: 6, onda: 7, orilla: 14, tabla: [180, 124] };

/** Cada campo que no es color, alrededor del origen.
 * @type {Partial<Record<Campo, (g: G, id: string, p: Pinta) => void>>} */
const DIBUJA = {
  letra(g, id, { nombre, colores }) {
    // En un cuadrito, las primeras; en uno largo, el nombre completo.
    const { width, height } = g.canvas;
    const largo = width / height;
    const cabe = largo > LETRA.caben;
    const suyo = cabe ? nombre : [...nombre].slice(0, LETRA.cuantas).join("");
    rotula(g, suyo, 0, 0, {
      ...LETRA,
      ancho: LETRA.ancho * Math.max(1, largo),
      letra: /** @type {Letra} */ (id),
      cara: TINTAS[colores.cara],
    });
  },
  adorno(g, id, { colores }) {
    g.scale(ADORNO, ADORNO);
    adorna(g, /** @type {Adorno} */ (id), 0, 0, {
      base: TINTAS[colores.base],
      filo: TINTAS[colores.filo],
      tinta: TINTA,
    });
  },
  cono(g, id, { colores, madera }) {
    const { mide, punta, ancho, alto, filo } = CONO;
    const [x, y] = [mide / 2, (mide * alto) / ancho];
    g.beginPath();
    g.moveTo(-x, -y);
    g.quadraticCurveTo(-x / 2, 0, -punta, y);
    g.lineTo(punta, y);
    g.quadraticCurveTo(x / 2, 0, x, -y);
    g.closePath();
    g.save();
    g.clip();
    g.fillStyle = madera;
    g.fillRect(-x, -y, 2 * x, 2 * y);
    g.translate(-ancho / 2, -y);
    g.fillStyle = TINTAS[colores.base];
    dibujaCono(g, /** @type {Cono} */ (id), ancho, 2 * y);
    g.restore();
    g.strokeStyle = TINTA;
    g.lineWidth = filo;
    g.stroke();
  },
  madera(g, id) {
    const [w, h] = VETA.tabla;
    const tabla = new Path2D();
    tabla.roundRect(-w / 2, -h / 2, w, h, VETA.orilla);
    g.fillStyle = MADERA[/** @type {keyof typeof MADERA} */ (id)];
    g.fill(tabla);
    g.save();
    g.clip(tabla);
    for (let i = 0; i < VETA.n; i++) {
      const y = ((i + 1 / 2) / VETA.n - 1 / 2) * h;
      const sube = VETA.onda * (i % 2 ? 2 : 1);
      trazo(
        g,
        [
          [-w / 2, y],
          [-w / (2 + 2), y + sube],
          [0, y],
          [w / (2 + 2), y - sube],
          [w / 2, y],
        ],
        VETA.w,
        MADERA.oscura,
      );
    }
    g.restore();
    g.strokeStyle = TINTA;
    g.lineWidth = CONO.filo;
    g.stroke(tabla);
  },
};
/** @type {(lienzo: HTMLCanvasElement, campo: Campo, id: string, p: Pinta) => void} */
export function muestra(lienzo, campo, id, p) {
  const { clientWidth: w, clientHeight: h } = lienzo;
  const g = lienzo.getContext("2d");
  if (!g || !w || !h) return;
  const nitidez = Math.min(NITIDEZ, devicePixelRatio);
  [lienzo.width, lienzo.height] = [w * nitidez, h * nitidez];
  g.lineJoin = g.lineCap = "round";
  g.translate(lienzo.width / 2, lienzo.height / 2);
  const k = Math.min(lienzo.width, lienzo.height) / LADO;
  g.scale(k, k);
  DIBUJA[campo]?.(g, id, p);
}
