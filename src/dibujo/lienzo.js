// Lienzos y texturas: lo que se dibuja a mano antes de pegarse en 3D.
import * as THREE from "three";

/** @typedef {CanvasRenderingContext2D} G */
/** @typedef {[number, number]} P */

// Muestras a lo hondo: más que esto no se nota con el semitono encima.
const NITIDEZ = 4;
export const VUELTA = 2 * Math.PI;

/** @type {(ancho: number, alto?: number) => G} */
export function lienzo(ancho, alto = ancho) {
  const c = document.createElement("canvas");
  c.width = ancho;
  c.height = alto;
  const g = c.getContext("2d", { willReadFrequently: true });
  if (!g) throw new Error("Sin canvas 2D");
  g.lineJoin = g.lineCap = "round";
  return g;
}
/** Una textura de alturas o de datos: sin espacio de color.
 * @type {(g: G, repite?: number) => THREE.CanvasTexture} */
export function relieve(g, repite = 1) {
  const t = new THREE.CanvasTexture(g.canvas);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(repite, repite);
  return t;
}
/** @type {(g: G, repite?: number) => THREE.CanvasTexture} */
export function textura(g, repite = 1) {
  const t = relieve(g, repite);
  t.anisotropy = NITIDEZ;
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}
/** Un círculo relleno. @type {(g: G, x: number, y: number, r: number, color: string) => void} */
export function disco(g, x, y, r, color) {
  g.fillStyle = color;
  g.beginPath();
  g.arc(x, y, r, 0, VUELTA);
  g.fill();
}
/** Una figura cerrada de puntos. @type {(g: G, pts: P[]) => void} */
export function traza(g, pts) {
  g.beginPath();
  for (const [x, y] of pts) g.lineTo(x, y);
  g.closePath();
}
/** Punto a un radio y un ángulo. @type {(q: number, a: number) => P} */
export const polar = (q, a) => [q * Math.cos(a), q * Math.sin(a)];
/** Rayos como los de la caja, alrededor del origen.
 * @type {(g: G, largo: number, claro: string, oscuro: string, n: number) => void} */
export function rayos(g, largo, claro, oscuro, n) {
  g.fillStyle = oscuro;
  g.fillRect(-largo, -largo, 2 * largo, 2 * largo);
  g.fillStyle = claro;
  for (let i = 0; i < n; i++) {
    g.beginPath();
    g.moveTo(0, 0);
    g.arc(0, 0, 2 * largo, (i * VUELTA) / n, ((i + 1 / 2) * VUELTA) / n);
    g.fill();
  }
}
