// La estampa del rival: un timbre de papel, con su orilla picada, su filo de
// tinta y, en grande, una faja con el nombre.
import { papel, rojo, TINTA } from "../../piezas/tintas.js";
import { rotula } from "../letras.js";
/** @import { G } from "../lienzo.js" */

/** Todo en partes del ancho del timbre. */
const TIMBRE = {
  // Lo que se le deja alrededor, para el contorno y la sombra.
  aire: 0.045,
  sombra: 0.03,
  // Dientes por lado, y qué tan hondo muerde cada hoyito.
  dientes: { ancho: 9, alto: 11, hoyo: 0.27 },
  orilla: 0.07,
  tinta: 0.014,
  hilo: 0.016,
  faja: 0.2,
};
const NOMBRE = {
  px: 0.135,
  baja: 0.106,
  ancho: 0.7,
  grueso: 0.014,
  fondo: 0.012,
};

/** La orilla picada: cada diente muerde medio círculo.
 * @type {(x: number, y: number, w: number, h: number) => Path2D} */
function picada(x, y, w, h) {
  const { ancho, alto, hoyo } = TIMBRE.dientes;
  const p = new Path2D();
  /** @type {[number, number, number, number, number][]} */
  const lados = [
    [x, y, w, 0, ancho],
    [x + w, y, 0, h, alto],
    [x + w, y + h, -w, 0, ancho],
    [x, y + h, 0, -h, alto],
  ];
  p.moveTo(x, y);
  for (const [ax, ay, dx, dy, n] of lados) {
    const paso = Math.hypot(dx, dy) / n;
    const a = Math.atan2(dy, dx);
    for (let i = 0; i < n; i++) {
      const k = (i + 1 / 2) / n;
      const r = paso * hoyo;
      p.arc(ax + dx * k, ay + dy * k, r, a + Math.PI, a, true);
    }
    p.lineTo(ax + dx, ay + dy);
  }
  p.closePath();
  return p;
}
/** @typedef {{ x: number, y: number, w: number, h: number, faja: number }} Hueco
 *   dónde va el retrato, y lo que mide la faja del nombre */
/** Borra y dibuja el papel, de ese color. `k`: 1, ya chico y sin nombre.
 * @type {(g: G, k: number, hoja?: string) => Hueco} */
export function marco(g, k, hoja = papel.base) {
  const { width: w, height: h } = g.canvas;
  const { aire, sombra, orilla, tinta, faja } = TIMBRE;
  g.clearRect(0, 0, w, h);
  const [x, y] = [w * aire, w * aire];
  const [ancho, alto] = [w - 2 * x, h - 2 * y - w * sombra];
  const papelito = picada(x, y, ancho, alto);
  g.fillStyle = g.strokeStyle = TINTA;
  g.lineWidth = 2 * w * tinta;
  g.save();
  g.translate(0, w * sombra);
  g.fill(papelito);
  g.stroke(papelito);
  g.restore();
  g.stroke(papelito);
  g.fillStyle = hoja;
  g.fill(papelito);
  const o = w * orilla;
  const suya = w * faja * (1 - k);
  return {
    x: x + o,
    y: y + o,
    w: ancho - 2 * o,
    h: alto - 2 * o - suya,
    faja: suya,
  };
}
/** El filo del retrato y, si todavía hay faja, el nombre.
 * @type {(g: G, nombre: string, hueco: Hueco) => void} */
export function rotulo(g, nombre, { x, y, w, h, faja }) {
  const lado = g.canvas.width;
  g.strokeStyle = TINTA;
  g.lineWidth = lado * TIMBRE.hilo;
  g.strokeRect(x, y, w, h);
  if (faja < lado * TIMBRE.tinta) return;
  g.fillStyle = rojo.base;
  g.fillRect(x, y + h, w, faja);
  g.strokeRect(x, y + h, w, faja);
  g.save();
  g.beginPath();
  g.rect(x, y + h, w, faja);
  g.clip();
  const { px, baja, ancho, grueso, fondo } = NOMBRE;
  rotula(g, nombre, x + w / 2, y + h + lado * baja, {
    letra: "bloque",
    px: lado * px,
    ancho: lado * ancho,
    cara: papel.luz,
    grueso: lado * grueso,
    fondo: lado * fondo,
  });
  g.restore();
}
