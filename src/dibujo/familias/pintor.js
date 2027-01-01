// Pinta un modelo de familia en su lienzo (ADR 0040): el lado, el nombre y la
// planta. Cada modelo trae sus dos dibujos; aquí está lo que es igual en todos,
// y el giro.
import { entre } from "../../base/num.js";
import { azar } from "../../base/rng.js";
import { lienzo, VUELTA } from "../lienzo.js";
import { FUENTES, rotula } from "../letras.js";
import { girando, seca, TEX } from "../pintura.js";
import { arco, en } from "./trazos.js";
import { ATLAS, PLANTA } from "./molde.js";
/** @import { MeshStandardMaterialParameters } from "three" */
/** @import { Azar } from "../../base/rng.js" */
/** @import { Pinta } from "../../piezas/pinta.js" */
/** @import { G } from "../lienzo.js" */

/** Los colores con nombre de un modelo; en relieve, sus alturas.
 * @typedef {Record<string, string>} Tonos */
/**
 * @typedef {object} Dibujo
 * @property {Tonos} tonos   `fondo`, `cara` y `tinta` no faltan: lo que queda
 *   detrás de la planta, la letra y su contorno
 * @property {Tonos} altura  los mismos nombres, en grises: lo claro sale
 * @property {(g: G, c: Tonos, r: Azar) => void} lado  en las medidas de `TEX`; el
 *   nombre va a un cuarto y a tres cuartos, y solo de `HOMBRO` para abajo se ve
 * @property {(g: G, c: Tonos, r: Azar) => void} planta  alrededor del eje, con
 *   `PLANTA.radio` de radio y el frente hacia abajo
 * @property {[number, string][]} aros  qué se ve al girar rápido, de afuera hacia
 *   adentro: hasta qué radio (px) y de qué tono
 */
/** El material: lo que cambia de una madera a una lámina o a un plástico.
 * @typedef {Pick<MeshStandardMaterialParameters, "roughness" | "metalness" | "envMapIntensity" | "bumpScale">} Material */

// Uno por cada lado, donde los llevan todos: así ninguna grieta los toca (ADR
// 0030) y el menú siempre encuentra uno de frente.
const NOMBRE = {
  x: [TEX.ancho / (2 + 2), TEX.ancho - TEX.ancho / (2 + 2)],
  y: 280,
  px: 196,
  ancho: 590,
  grueso: 10,
  fondo: 14,
  // Uno largo se angosta para caber; se le devuelve algo de lo alto, hasta tanto.
  estira: { desde: 0.8, tope: 1.6 },
};
/** Cuánto se estira a lo alto ese nombre. @type {(g: G, p: Pinta) => number} */
function estira(g, { nombre, letra }) {
  g.font = FUENTES[letra](NOMBRE.px);
  const t = letra === "bloque" ? nombre.toUpperCase() : nombre;
  const cabe = NOMBRE.ancho / (g.measureText(t).width || 1);
  const { desde, tope } = NOMBRE.estira;
  return entre(desde / cabe, 1, tope);
}
// El relieve y el barrido van a la mitad: uno son bultos y el otro va corrido.
const MENOS = 1 / 2;
// El rastro de la planta al girar: copias, cuánto se atrasa cada una (rad) y
// cuánto pesa la primera.
const RASTRO = { copias: 30, atrasa: 0.033, pesa: 0.3, cae: 2 };

/** Se detiene entre capa y capa, como la de siempre (pintura.js).
 * @type {(d: Dibujo, p: Pinta, c: Tonos, parte: number) => Generator<void, G>} */
function* pinta(d, p, c, parte) {
  const g = lienzo(ATLAS.ancho * parte, ATLAS.alto * parte);
  g.scale(parte, parte);
  g.save();
  g.beginPath();
  g.rect(0, 0, TEX.ancho, TEX.alto);
  g.clip();
  d.lado(g, c, azar(p.semilla));
  seca(g);
  yield;
  const alto = estira(g, p);
  for (const x of NOMBRE.x) {
    en(g, x, NOMBRE.y, 0, () => {
      g.scale(1, alto);
      rotula(g, p.nombre, 0, 0, {
        ...NOMBRE,
        letra: p.letra,
        cara: c.cara,
        tinta: c.tinta,
      });
    });
    seca(g);
    yield;
  }
  g.restore();
  enPlanta(g, () => {
    g.fillStyle = c.fondo;
    g.fillRect(-PLANTA.lado, -PLANTA.lado, 2 * PLANTA.lado, 2 * PLANTA.lado);
    d.planta(g, c, azar(p.semilla));
  });
  seca(g);
  return g;
}
/** Dibuja en la planta, sin salirse. @type {(g: G, pinta: () => void) => void} */
function enPlanta(g, dibuja) {
  g.save();
  g.beginPath();
  g.rect(0, TEX.alto, PLANTA.lado, PLANTA.lado);
  g.clip();
  g.translate(PLANTA.lado / 2, TEX.alto + PLANTA.lado / 2);
  dibuja();
  g.restore();
}

/** Girando: el lado, como el de siempre; la planta, en aros con el rastro de su
 * dibujo. `g` trae la pintura quieta, completa.
 * @type {(d: Dibujo, g: G, semilla: number) => G} */
function barre(d, g, semilla) {
  const o = lienzo(ATLAS.ancho * MENOS, ATLAS.alto * MENOS);
  o.scale(MENOS, MENOS);
  o.drawImage(girando(g, semilla).canvas, 0, 0);
  const { lado, radio } = PLANTA;
  const { copias, atrasa, pesa, cae } = RASTRO;
  enPlanta(o, () => {
    o.fillStyle = d.tonos[d.aros[0][1]];
    o.fillRect(-lado, -lado, 2 * lado, 2 * lado);
    for (const [q, tono] of d.aros) arco(o, q / 2, 0, VUELTA, q, d.tonos[tono]);
    o.beginPath();
    o.arc(0, 0, radio, 0, VUELTA);
    o.clip();
    for (let k = copias; k >= 0; k--) {
      o.save();
      o.rotate(k * atrasa);
      o.globalAlpha = pesa * (1 - k / (copias + 1)) ** cae;
      const medio = lado / 2;
      o.drawImage(
        g.canvas,
        0,
        TEX.alto,
        lado,
        lado,
        -medio,
        -medio,
        lado,
        lado,
      );
      o.restore();
    }
    // Los filos de tinta se quedan: sin ellos, los aros se ven lavados.
    for (const [q] of d.aros.slice(1))
      arco(o, q, 0, VUELTA, FILO, d.tonos.tinta);
  });
  return o;
}
const FILO = 9;

/** Lo que pide el modelo (modelo.js) para pintar un trompo.
 * @typedef {object} Pintor
 * @property {(p: Pinta, parte?: number) => Generator<void, G>} quieta
 * @property {(p: Pinta) => Generator<void, G>} relieve
 * @property {(g: G, semilla: number) => G} gira */
/** @type {(d: Dibujo) => Pintor} */
export const pintor = (d) => ({
  quieta: (p, parte = 1) => pinta(d, p, d.tonos, parte),
  relieve: (p) => pinta(d, p, d.altura, MENOS),
  gira: (g, semilla) => barre(d, g, semilla),
});
