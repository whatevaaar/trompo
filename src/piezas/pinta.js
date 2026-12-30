// La pinta: cómo se ve un trompo (ADR 0010). Sale de su semilla y nunca toca
// la física: dos trompos con las mismas piezas juegan igual y se ven distintos.
import { azar } from "../base/rng.js";

/** @typedef {"gajos" | "espiral" | "lunares" | "picos" | "liso"} Dibujo */
/**
 * @typedef {object} Pinta
 * @property {number} semilla
 * @property {string} madera
 * @property {string[]} tintas   tres colores: dibujo, franja y cabeza
 * @property {Dibujo} dibujo
 * @property {number} veces      cuántas veces se repite alrededor
 * @property {{ v: number, ancho: number, tinta: number }[]} franjas  v: 0 punta, 1 hombro
 */

const MADERAS = ["#d9a866", "#b97a43", "#8a5530", "#e8cb98", "#5f3a26"];
const PALETAS = [
  ["#d62828", "#f7b801", "#1d3557"],
  ["#0b6e4f", "#f4f1de", "#c1121f"],
  ["#e85d9e", "#3a0ca3", "#ffd60a"],
  ["#00798c", "#edae49", "#d1495b"],
  ["#f3722c", "#277da1", "#f9f7e8"],
  ["#6a4c93", "#8ac926", "#ffca3a"],
  ["#111111", "#f2f2f2", "#e63946"],
  ["#2ec4b6", "#ff9f1c", "#5a189a"],
];
/** @type {Dibujo[]} */
const DIBUJOS = ["gajos", "espiral", "lunares", "picos", "liso"];
const RANGO = { veces: [3, 9], franjas: [1, 4], ancho: [0.025, 0.09] };

/** @type {(semilla: number) => Pinta} */
export function pinta(semilla) {
  const r = azar(semilla);
  /** @type {<T>(l: T[]) => T} */
  const una = (l) => l[Math.floor(r() * l.length)];
  /** @type {(par: number[]) => number} */
  const de = ([a, b]) => a + (b - a) * r();
  return {
    semilla,
    madera: una(MADERAS),
    tintas: [...una(PALETAS)],
    dibujo: una(DIBUJOS),
    veces: Math.round(de(RANGO.veces)),
    franjas: Array.from({ length: Math.round(de(RANGO.franjas)) }, () => ({
      v: r(),
      ancho: de(RANGO.ancho),
      tinta: Math.floor(r() * 2) + 1,
    })),
  };
}
