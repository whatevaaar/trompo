// La funda de la caja de cerillos: corre a la derecha y deja ver tu trompo en
// piezas. Arriba lleva la estampa del lugar y de frente, la lija.
/** @import * as THREE from "three" */
import { azar, rango } from "../../base/rng.js";
import { OFICIOS, rojo } from "../../piezas/tintas.js";
import { disco } from "../lienzo.js";
import { cara, CARTON, cosa } from "./cosas.js";
import { imagenDe } from "./estampas.js";
/** @import { Escenario } from "../../piezas/escenarios.js" */
/** @import { Dibuja } from "./cosas.js" */

const { fondo, texto, juega, peligro } = OFICIOS;

/** Por fuera, y lo grueso del cartón (cm). */
export const FUNDA = { w: 14.6, h: 6.9, d: 11, g: 0.35 };
const { w: W, h: H, d: D, g: R } = FUNDA;
const PEGA = { orilla: 0.1, encima: 0.03 };
// Lo impreso va sin luz ni trama: así se lee en cualquier aparato.
const PLANA = { px: 60, plana: true, maciza: true };
const MARCO = { tinta: 0.5, papel: 0.35 };
/** @type {(lugar: Escenario) => Dibuja} */
const etiqueta = (lugar) => (g, w, h) => {
  const im = imagenDe(lugar);
  const alto = (w * im.height) / im.width;
  g.drawImage(im, 0, (h - alto) / 2, w, alto);
  for (const [orilla, color] of /** @type {[number, string][]} */ ([
    [MARCO.tinta, fondo],
    [0, texto],
  ])) {
    g.strokeStyle = color;
    g.lineWidth = MARCO.papel + orilla;
    g.strokeRect(orilla, orilla, w - 2 * orilla, h - 2 * orilla);
  }
};
// El grano: cuántos por cm², su tamaño y cuáles brillan.
const LIJA = { granos: 26, radio: [0.025, 0.075], brilla: 0.16, semilla: 12 };
/** @type {Dibuja} */
function lija(g, w, h) {
  const r = azar(LIJA.semilla);
  g.fillStyle = juega;
  g.fillRect(0, 0, w, h);
  for (let i = 0; i < LIJA.granos * w * h; i++) {
    const [x, y, radio] = [r() * w, r() * h, rango(r, LIJA.radio)];
    disco(g, x, y, radio, r() < LIJA.brilla ? rojo.luz : peligro);
  }
}

/** @type {(lugar: Escenario) => { grupo: THREE.Group, pinta: (lugar: Escenario) => void }} */
export function funda(lugar) {
  const color = CARTON.caja;
  const grupo = cosa([
    { caja: [W, R, D], en: [0, R / 2, 0], color },
    { caja: [W, R, D], en: [0, H - R / 2, 0], color },
    { caja: [W, H, R], en: [0, H / 2, (D - R) / 2], color },
    { caja: [W, H, R], en: [0, H / 2, (R - D) / 2], color },
  ]);
  const { orilla, encima } = PEGA;
  const arriba = cara(W - orilla, D - orilla, etiqueta(lugar), PLANA);
  arriba.malla.rotation.x = -Math.PI / 2;
  arriba.malla.position.y = H + encima;
  const frente = cara(W - orilla, H - orilla, lija, PLANA).malla;
  frente.position.set(0, H / 2, D / 2 + encima);
  grupo.add(arriba.malla, frente);
  return { grupo, pinta: (otro) => arriba.pinta(etiqueta(otro)) };
}
