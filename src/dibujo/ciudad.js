// El fondo de la azotea: el sol de la tarde, los volcanes y la ciudad.
import { rango, una } from "../base/rng.js";
import {
  BARRO,
  CIELO,
  TINTA,
  TINTAS,
  cuarto,
  medio,
  azul,
  papel,
  rojo,
} from "../piezas/tintas.js";
import { disco, VUELTA } from "./lienzo.js";
import { en, puntos, sello, TELON, TINTERO } from "./telon.js";
/** @import { Azar } from "../base/rng.js" */
/** @import { G } from "./lienzo.js" */
/** @import { PintaTelon } from "./telon.js" */

/** Hasta dónde sube cada franja del cielo (cm). */
const FRANJAS = [48, 38, 30, 23];
const BRUMA = { y: -23, alto: 14, paso: 1.7 };
const SOL = { x: 21, y: -24, radio: 10.1, borde: 0.5, puntos: 1.5 };
const VOLCANES = {
  y: -7,
  // Dónde y a qué escala; volteado, el Izta queda del otro lado.
  lugares: [
    [-22, 1],
    [140, -0.9],
    [-150, 0.8],
  ],
  color: medio(azul.base, azul.luz),
  cuerpo:
    "M-60 0 L-18 -20 Q-12 -23 -7 -19 L-3 -20.4 L4 -15 L24 -4 L40 -9 L52 -15 L60 -13 L72 -15.6 L84 -9 L112 0Z",
  nieve:
    "M-18 -20 Q-12 -23 -7 -19 L-3 -20.4 L4 -15 L-1 -13.6 L-4 -15.6 L-8 -12.6 L-12 -15.4 L-17 -12.8 L-20.6 -14.6 L-22 -18Z M52 -15 L60 -13 L72 -15.6 L77 -12.6 L70 -12.4 L64 -10.8 L57 -12 L49 -11.6Z",
  fumarola:
    "M-13 -22 Q-16 -27 -11 -28 Q-12 -33 -5 -32 Q-1 -37 5 -33 Q13 -36 14 -31 Q20 -30 16 -27 Q8 -26 3 -27 Q-4 -24 -8 -22Z",
  faldas: "M-12 -11 L-30 -2 M-4 -11 L-10 -2 M2 -11 L14 -3",
};
const CASAS = {
  // Primero las de atrás: su escala y cuánto asoman de más (cm).
  filas: [
    { k: 0.8, alza: 9 },
    { k: 1.1, alza: 2 },
  ],
  ancho: [8, 15],
  alto: [6, 15],
  entre: [-0.6, 1.4],
  colores: [
    cuarto(rojo.luz, papel.base),
    TINTAS.oro,
    TINTAS.papel,
    medio(azul.base, azul.luz),
    BARRO.claro,
    BARRO.rosado,
  ],
  // El remate se sale tantito a cada lado (cm).
  remate: 0.4,
  // En partes del ancho: dónde van las ventanas y qué tan anchas son; lo demás,
  // en cm.
  ventana: { x: [0.18, 0.62], ancho: 0.2, y: [1.8, 6.2], alto: 2.6, piso: 1.6 },
  arriba: [0.25, 0.7],
  tinaco: "M-1.5 0 V-2.8 L-.7 -3.6 H.7 L1.5 -2.8 V0Z",
  antena: "M0 0 V-5.4 M-2 -4.8 H2 M-1.4 -3.6 H1.4",
};
const IGLESIA = {
  y: -7,
  lugares: [-9, 96, -104],
  cuerpo:
    "M-12 0 V-13 H-10.6 V-17 L-9 -20 L-7.4 -17 V-13 H-6 V-11 H-4.6 Q-4.6 -17.4 0 -18.4 Q4.6 -17.4 4.6 -11 H6 V-13 H7.4 V-17 L9 -20 L10.6 -17 V-13 H12 V0Z",
  cupula: "M-4.6 -11 Q-4.6 -17.4 0 -18.4 Q4.6 -17.4 4.6 -11Z",
  cruz: "M0 -18.4 V-21.4 M-1 -20.4 H1",
};

/** Una casa con sus ventanas y, arriba, un tinaco o una antena.
 * @type {(g: G, r: Azar, x: number, w: number, h: number, color: string) => void} */
function casa(g, r, x, w, h, color) {
  const { remate, ventana: v, arriba, tinaco, antena } = CASAS;
  sello(g, `M${x} 0 V${-h} H${x + w} V0Z`, color, TINTERO.fino);
  const techo = `M${x - remate} ${-h} H${x + w + remate} v-1 H${x - remate}Z`;
  sello(g, techo, TINTAS.papel, TINTERO.fino);
  g.fillStyle = TINTA;
  for (const vx of v.x)
    for (const vy of v.y)
      if (h - vy > v.piso) g.fillRect(x + w * vx, vy - h, w * v.ancho, v.alto);
  const lleva = r() < 1 / 2;
  en(g, x + w * rango(r, arriba), -h - 1, 1, () =>
    sello(g, lleva ? tinaco : antena, lleva ? TINTAS.azul : null, TINTERO.fino),
  );
}
/** El sol, con sus puntos de imprenta. @type {(g: G) => void} */
function sol(g) {
  const { x, y, radio, borde } = SOL;
  disco(g, x, y, radio + borde, TINTA);
  disco(g, x, y, radio, TINTAS.papel);
  g.save();
  g.beginPath();
  g.arc(x, y, radio, 0, VUELTA);
  g.clip();
  const caja = [x - radio, y + radio, 2 * radio, radio];
  puntos(g, caja, SOL.puntos, TINTAS.oro);
  g.restore();
}
/** @type {PintaTelon} */
export function* ciudad(g, r) {
  const { ancho } = TELON;
  const lado = ancho / 2;
  const { franjas, bruma } = CIELO.azotea.mesa;
  for (const [i, alto] of FRANJAS.entries()) {
    g.fillStyle = franjas[i];
    g.fillRect(-lado, -alto, ancho, alto);
  }
  puntos(g, [-lado, BRUMA.y, ancho, BRUMA.alto], BRUMA.paso, bruma);
  sol(g);
  yield;
  for (const [x, k] of VOLCANES.lugares)
    en(g, x, VOLCANES.y, k, () => {
      sello(g, VOLCANES.fumarola, TINTAS.papel, TINTERO.fino);
      sello(g, VOLCANES.cuerpo, VOLCANES.color);
      sello(g, VOLCANES.nieve, TINTAS.papel, TINTERO.fino);
      sello(g, VOLCANES.faldas, null);
    });
  yield;
  for (const [i, { k, alza }] of CASAS.filas.entries()) {
    let x = -lado;
    while (x < lado) {
      const w = rango(r, CASAS.ancho) * k;
      const h = rango(r, CASAS.alto) * k + alza;
      casa(g, r, x, w, h, una(r, CASAS.colores));
      x += w + rango(r, CASAS.entre);
    }
    yield;
    // Las iglesias van entre las dos filas.
    if (i) continue;
    for (const donde of IGLESIA.lugares)
      en(g, donde, IGLESIA.y, 1, () => {
        sello(g, IGLESIA.cuerpo, BARRO.rosado);
        sello(g, IGLESIA.cupula, TINTAS.azul, TINTERO.fino);
        sello(g, IGLESIA.cruz, null, TINTERO.fino);
      });
  }
}
