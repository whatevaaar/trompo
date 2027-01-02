// Las estampas de los vecinos, pegadas dentro de la tapa (ADR 0042): las que ya dieron,
// normales o doradas, chuecas como las pega uno; de las que faltan, su lugar.
import { lista } from "../base/num.js";
import { azar, rango } from "../base/rng.js";
import { TINTA, aguada, papel } from "../piezas/tintas.js";
import { DATO } from "./letras.js";
/** @import { G } from "./lienzo.js" */

/** @typedef {{ vecino: string, nombre: string, es: "normal" | "dorada" | null }} Pegada
 *   `es`: nada, todavía no la da */
// En la tapa (px): cuántas por renglón, a qué altura va cada uno y lo que miden.
const TAPA = {
  renglones: [4, 3],
  y: [566, 765],
  paso: 186,
  mide: [156, 187],
  chueca: 0.09,
};
const SOMBRA = { corre: [7, 9], cubre: 50 };
const LUGAR = {
  orilla: 11,
  cubre: 62,
  w: 7,
  raya: [17, 12],
  px: 41,
  radio: 6,
};
/** El tamaño de su lienzo (px). */
export const TIMBRE = TAPA.mide;

/** Dónde va cada una, y qué tan chueca. @type {(cuantas: number) => { x: number, y: number, a: number }[]} */
function lugares(cuantas) {
  const r = azar(cuantas);
  const { renglones, y, paso, chueca } = TAPA;
  return renglones.flatMap((n, k) =>
    lista(n, (i) => ({
      x: (i - (n - 1) / 2) * paso,
      y: y[k],
      a: rango(r, [-chueca, chueca]),
    })),
  );
}
/** El lugar de la que falta: a dónde se va a pegar. @type {(g: G, nombre: string) => void} */
function falta(g, nombre) {
  const { orilla, cubre, w: raya, radio, px } = LUGAR;
  const [w, h] = TAPA.mide.map((v) => v - 2 * orilla);
  g.beginPath();
  g.roundRect(-w / 2, -h / 2, w, h, radio);
  g.fillStyle = aguada(TINTA, cubre);
  g.fill();
  g.setLineDash(LUGAR.raya);
  g.strokeStyle = papel.luz;
  g.lineWidth = raya;
  g.stroke();
  g.setLineDash([]);
  g.font = DATO(px);
  g.textAlign = "center";
  g.textBaseline = "middle";
  const partes = nombre.split(" ");
  g.fillStyle = papel.luz;
  partes.forEach((t, i) =>
    g.fillText(t, 0, (i - (partes.length - 1) / 2) * px, w - orilla),
  );
}
/** Las pega. `timbre`: su lienzo, si ya salió. `ancho`: el de la tapa (px).
 * @type {(g: G, ancho: number, suyas: readonly Pegada[], timbre: (vecino: string) => HTMLCanvasElement | undefined) => void} */
export function pega(g, ancho, suyas, timbre) {
  const [w, h] = TAPA.mide;
  lugares(suyas.length).forEach(({ x, y, a }, i) => {
    const suya = suyas[i];
    if (!suya) return;
    g.save();
    g.translate(ancho / 2 + x, y);
    g.rotate(a);
    const lienzo = suya.es ? timbre(suya.vecino) : undefined;
    if (lienzo) {
      const [dx, dy] = SOMBRA.corre;
      g.fillStyle = aguada(TINTA, SOMBRA.cubre);
      g.fillRect(-w / 2 + dx, -h / 2 + dy, w, h);
      g.drawImage(lienzo, -w / 2, -h / 2, w, h);
    } else falta(g, suya.nombre);
    g.restore();
  });
}
