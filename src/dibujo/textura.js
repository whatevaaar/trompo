// La pintura de un trompo: el dibujo quieto y sus anillos al girar.
import * as THREE from "three";
/** @import { Pinta } from "../piezas/pinta.js" */

const TEX = { ancho: 512, alto: 256 };
// Entre qué alturas va el dibujo (0 punta, 1 hombro) y el radio de un lunar.
const DIBUJO = { desde: 0.3, hasta: 0.86, lunar: 0.1 };
const RGBA = 4;

/** @type {(ancho?: number) => CanvasRenderingContext2D} */
function lienzo(ancho = TEX.ancho) {
  const c = document.createElement("canvas");
  c.width = ancho;
  c.height = TEX.alto;
  const g = c.getContext("2d", { willReadFrequently: true });
  if (!g) throw new Error("Sin canvas 2D");
  return g;
}

/** @type {(g: CanvasRenderingContext2D, p: Pinta, x: number, w: number) => void} */
function figura(g, p, x, w) {
  const y0 = TEX.alto * (1 - DIBUJO.hasta);
  const y1 = TEX.alto * (1 - DIBUJO.desde);
  const corre = p.dibujo === "espiral" ? w : 0;
  g.beginPath();
  if (p.dibujo === "lunares")
    g.arc(x + w / 2, (y0 + y1) / 2, TEX.alto * DIBUJO.lunar, 0, 2 * Math.PI);
  else if (p.dibujo === "picos") {
    g.moveTo(x, y1);
    g.lineTo(x + w / 2, y0);
    g.lineTo(x + w, y1);
  } else if (p.dibujo !== "liso") {
    g.moveTo(x, y1);
    g.lineTo(x + w / 2, y1);
    g.lineTo(x + w / 2 + corre, y0);
    g.lineTo(x + corre, y0);
  }
  g.fill();
}

/** @type {(p: Pinta) => CanvasRenderingContext2D} */
export function dibuja(p) {
  const g = lienzo();
  g.fillStyle = p.madera;
  g.fillRect(0, 0, TEX.ancho, TEX.alto);
  g.fillStyle = p.tintas[0];
  const w = TEX.ancho / p.veces;
  for (let i = -1; i <= p.veces; i++) figura(g, p, i * w, w);
  for (const f of p.franjas) {
    g.fillStyle = p.tintas[f.tinta];
    g.fillRect(0, TEX.alto * (1 - f.v), TEX.ancho, TEX.alto * f.ancho);
  }
  return g;
}

/** El promedio de cada renglón: lo que el ojo ve cuando gira.
 * @type {(g: CanvasRenderingContext2D) => CanvasRenderingContext2D} */
export function funde(g) {
  const out = lienzo(1);
  const { data } = g.getImageData(0, 0, TEX.ancho, TEX.alto);
  const renglon = TEX.ancho * RGBA;
  for (let y = 0; y < TEX.alto; y++) {
    const s = [0, 0, 0];
    for (let i = y * renglon; i < (y + 1) * renglon; i += RGBA)
      for (const k of [0, 1, 2]) s[k] += data[i + k];
    out.fillStyle = `rgb(${s.map((v) => v / TEX.ancho).join(" ")})`;
    out.fillRect(0, y, 1, 1);
  }
  return out;
}

/** @type {(g: CanvasRenderingContext2D) => THREE.CanvasTexture} */
export function textura(g) {
  const t = new THREE.CanvasTexture(g.canvas);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = THREE.RepeatWrapping;
  return t;
}
