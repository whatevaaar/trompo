// Lo impreso en la caja del remate (ADR 0023) y lo que le sale a sus cerillos:
// la llama y el humo, a tinta.
import { azar, rango } from "../base/rng.js";
import { TINTA, TINTAS } from "../piezas/tintas.js";
import { FUENTES, rotula } from "./letras.js";
import { disco, lienzo, rayos } from "./lienzo.js";
import { trazo } from "./plumilla.js";
/** @import { G, P } from "./lienzo.js" */

/**
 * @typedef {object} Dice
 * @property {boolean} gano   si ganaste tú
 * @property {boolean} todo   si se acabó la partida
 * @property {string[]} titulo  uno o dos renglones
 * @property {string | string[]} pie  qué pasó; en la bolita, hasta tres renglones
 */
export const ETIQUETA = {
  px: [832, 602],
  // El centro del sol, en partes del alto, y su tamaño (px).
  sol: { y: 0.43, tinta: 226, papel: 212, paso: 20, borde: 0.6 },
  rayos: 15,
  marco: { orilla: 17, w: 13, hilo: 5, aparta: 17 },
  titulo: { px: 146, ancho: 720, grueso: 15, fondo: 11, entre: 158 },
  pie: { alto: 116, px: 60, ancho: 740 },
  // La faja con más renglones, y lo que se achica el título para que quepan.
  pies: [
    { alto: 116, px: 60, k: 1 },
    { alto: 184, px: 64, k: 0.92 },
    { alto: 262, px: 66, k: 0.74 },
  ],
};
const TINTES = {
  gano: { claro: TINTAS.oro, oscuro: TINTAS.rojo, cara: TINTAS.papel },
  // Apagado, los mismos papeles sin el fuego.
  perdio: { claro: TINTAS.papel, oscuro: TINTAS.azul, cara: TINTAS.papel },
};
const GASTE = {
  n: 46,
  largo: [6, 34],
  w: [1, 3],
  color: `${TINTAS.papel}bf`,
};

/** @type {(g: G, color: string) => void} */
function sol(g, color) {
  const { tinta, papel, paso, borde } = ETIQUETA.sol;
  disco(g, 0, 0, tinta, TINTA);
  disco(g, 0, 0, papel, TINTAS.papel);
  const n = Math.ceil(papel / paso);
  for (let y = -n; y <= n; y++)
    for (let x = -n; x <= n; x++) {
      const lejos = (Math.hypot(x, y) * paso) / papel;
      if (lejos < borde || lejos > 1) continue;
      disco(g, x * paso, y * paso, (lejos - borde) * paso, color);
    }
}
/** @type {(g: G, d: Dice) => void} */
export function etiqueta(g, { gano, titulo, pie }) {
  const [w, h] = ETIQUETA.px;
  const { claro, oscuro, cara } = gano ? TINTES.gano : TINTES.perdio;
  const { marco, titulo: t } = ETIQUETA;
  const pies = [pie].flat();
  const { k, ...grande } = ETIQUETA.pies[pies.length - 1];
  const p = { ...ETIQUETA.pie, ...grande };
  // El centro de lo que queda arriba de la faja.
  const medio =
    pies.length > 1 ? (h - p.alto) / 2 + marco.hilo : h * ETIQUETA.sol.y;
  g.save();
  g.translate(w / 2, medio);
  rayos(g, w, claro, oscuro, ETIQUETA.rayos);
  sol(g, oscuro);
  g.restore();
  // La faja de abajo, de papel: qué pasó.
  g.fillStyle = TINTA;
  g.fillRect(0, h - p.alto - marco.hilo, w, p.alto + marco.hilo);
  g.fillStyle = TINTAS.papel;
  g.fillRect(0, h - p.alto, w, p.alto);
  g.fillStyle = TINTA;
  g.font = FUENTES.bloque(p.px);
  g.textAlign = "center";
  g.textBaseline = "middle";
  const yPie = h - (p.alto + marco.orilla) / 2;
  pies.forEach((renglon, i) =>
    g.fillText(
      renglon,
      w / 2,
      yPie + (i - (pies.length - 1) / 2) * p.px,
      p.ancho,
    ),
  );
  const letra = /** @type {const} */ ("bloque");
  const [px, entre] = [t.px * k, t.entre * k];
  const y0 = medio - ((titulo.length - 1) * entre) / 2;
  titulo.forEach((r, i) =>
    rotula(g, r, w / 2, y0 + i * entre, { ...t, px, letra, cara }),
  );
  // El marco, de papel con su hilo de tinta.
  const { orilla, w: grueso, hilo, aparta } = marco;
  g.strokeStyle = TINTAS.papel;
  g.lineWidth = 2 * orilla;
  g.strokeRect(0, 0, w, h);
  g.strokeStyle = TINTA;
  g.lineWidth = hilo;
  g.strokeRect(aparta, aparta, w - 2 * aparta, h - 2 * aparta);
  gasta(g, grueso);
}
/** Las orillas ya vienen raspadas, de andar en la bolsa.
 * @type {(g: G, orilla: number) => void} */
function gasta(g, orilla) {
  const [w, h] = ETIQUETA.px;
  const r = azar(orilla);
  for (let i = 0; i < GASTE.n; i++) {
    const [x, y] = r() < 1 / 2 ? [r() * w, orilla] : [orilla, r() * h];
    const lejos = r() < 1 / 2;
    const largo = rango(r, GASTE.largo);
    /** @type {P} */
    const a = [lejos ? w - x : x, lejos ? h - y : y];
    /** @type {P} */
    const b = [a[0] + largo, a[1] + (r() - 1 / 2) * largo];
    const medio = /** @type {P} */ ([(a[0] + b[0]) / 2, (a[1] + b[1]) / 2 + 2]);
    trazo(g, [a, medio, b], rango(r, GASTE.w), GASTE.color);
  }
}

const LLAMA = {
  px: [192, 256],
  // Hacia dónde se le va la punta en cada cuadro.
  puntas: [-20, 14, 32],
  tinta: 15,
  capas: [
    { k: 1, color: TINTAS.rojo },
    { k: 0.74, color: TINTAS.oro },
    { k: 0.42, color: TINTAS.papel },
  ],
};
/** Una llama de caricatura, con la base en la cabeza del cerillo.
 * @type {(corre: number) => Path2D} */
const flama = (corre) =>
  new Path2D(
    `M0 0C-62 -8 -76 -62 -50 -104C-42 -84 -32 -78 -24 -84C-34 -128 -14 -170 ${corre} -214` +
      `C${corre} -168 34 -150 40 -112C48 -118 52 -128 50 -142C82 -96 72 -10 0 0Z`,
  );
/** @type {() => G[]} */
export const llamas = () =>
  LLAMA.puntas.map((corre) => {
    const [w, h] = LLAMA.px;
    const g = lienzo(w, h);
    g.translate(w / 2, h - LLAMA.tinta);
    const p = flama(corre);
    g.strokeStyle = TINTA;
    g.lineWidth = LLAMA.tinta;
    g.stroke(p);
    for (const { k, color } of LLAMA.capas) {
      g.save();
      g.scale(k, k);
      g.fillStyle = color;
      g.fill(p);
      g.restore();
    }
    return g;
  });
const HUMO = {
  px: [128, 320],
  w: [38, 20],
  pasos: 26,
  // Cuánto se menea y cuántas vueltas da; arriba se abre.
  menea: 34,
  vueltas: 1.6,
};
/** El hilito de humo de un cerillo que se apagó. @type {() => G} */
export function humo() {
  const [w, h] = HUMO.px;
  const g = lienzo(w, h);
  const { pasos, menea, vueltas } = HUMO;
  /** @type {P[]} */
  const pts = Array.from({ length: pasos + 1 }, (_, i) => {
    const k = i / pasos;
    const x = Math.sin(k * vueltas * 2 * Math.PI) * menea * Math.sqrt(k);
    return [w / 2 + x, h * (1 - k)];
  });
  HUMO.w.forEach((grueso, i) =>
    trazo(g, pts, grueso, i ? TINTAS.papel : TINTA),
  );
  return g;
}
