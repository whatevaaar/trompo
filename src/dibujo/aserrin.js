// Un montón de aserrín visto de cerca: su falda clara, el contorno de tinta, más
// grueso del lado de la sombra, y virutas.
import { lista } from "../base/num.js";
import { rango, una } from "../base/rng.js";
import { MADERA, TINTA, TINTAS } from "../piezas/tintas.js";
import { disco, polar, VUELTA } from "./lienzo.js";
import { aro, pulso } from "./orillas.js";
import { mancha, trazo } from "./plumilla.js";
/** @import { Azar } from "../base/rng.js" */
/** @import { G } from "./lienzo.js" */
/** @import { Orilla } from "./orillas.js" */
/** @import { PintaMonton } from "./montones.js" */

// Hacia dónde cae la sombra con el sol de la tarde (rad, en el lienzo).
const SOMBRA = -0.62;
// Todo en partes de su radio.
const FALDA = {
  q: [1.08, 0.05],
  color: MADERA.crema,
  manchas: { n: 26, q: [0.95, 1.22], tam: [0.05, 0.13] },
};
const CUERPO = { q: [0.9, 0.035], color: MADERA.crema };
const LOMO = { q: [0.4, 0.05], corre: 0.13, color: TINTAS.papel };
// La sombra que echa: puntos de tinta que se achican al alejarse.
const PUNTOS = { paso: 0.085, hasta: 1.3, tam: 0.036, abre: 1.25 };
const CONTORNO = { tramos: 15, paso: 9, encima: 0.5, w: [0.03, 0.095] };
// Rayas que siguen la ladera, del lado de la sombra: a qué altura y qué tan largas.
const LADERA = {
  rayas: [
    [0.72, 0.5, 0.95],
    [0.6, -0.5, 0.75],
    [0.47, 0.15, 0.9],
  ],
  w: 0.05,
  pasos: 9,
  color: MADERA.oscura,
};
const PELOS = {
  n: 46,
  q: 0.84,
  largo: [0.05, 0.13],
  w: 0.022,
  tonos: [MADERA.parda, MADERA.media, MADERA.oscura],
};
const VIRUTAS = {
  n: 3,
  q: [0.9, 1.05],
  radio: [0.13, 0.17],
  vueltas: 1.4,
  pasos: 16,
  w: [0.62, 0.3],
};

/** De 1, a plena sombra, a 0, de cara al sol. @type {(a: number) => number} */
const umbrio = (a) => (1 + Math.cos(a - SOMBRA)) / 2;

/** @type {(g: G, orilla: Orilla, R: number) => void} */
function sombra(g, orilla, R) {
  const { paso, hasta, tam, abre } = PUNTOS;
  const n = Math.ceil(hasta / paso);
  for (let i = -n; i <= n; i++)
    for (let j = -n; j <= n; j++) {
      // A 45 grados, como toda sombra.
      const [x, y] = [
        (i + j) * paso * Math.SQRT1_2,
        (i - j) * paso * Math.SQRT1_2,
      ];
      const [q, a] = [Math.hypot(x, y), Math.atan2(y, x)];
      const dentro = orilla(a) / R;
      const lejos = dentro + (hasta - dentro) * umbrio(a) ** abre;
      if (q < dentro || q > lejos) continue;
      const k = 1 - (q - dentro) / (hasta - dentro);
      disco(g, x * R, y * R, tam * R * k, TINTA);
    }
}
/** @type {(g: G, r: Azar, orilla: Orilla, R: number) => void} */
function contorno(g, r, orilla, R) {
  const { tramos, paso, encima, w } = CONTORNO;
  const largo = VUELTA / tramos;
  for (let i = 0; i < tramos; i++) {
    const a = (i + r() * encima) * largo;
    const pts = lista(paso, (k) => {
      const t = a + (largo * (1 + encima) * k) / (paso - 1);
      return polar(orilla(t), t);
    });
    trazo(g, pts, R * (w[0] + (w[1] - w[0]) * umbrio(a + largo / 2)), TINTA);
  }
}
/** @type {(g: G, r: Azar, R: number) => void} */
function virutas(g, r, R) {
  const { n, q, radio, vueltas, pasos, w } = VIRUTAS;
  for (let i = 0; i < n; i++) {
    const [x, y] = polar(rango(r, q) * R, ((i + r()) * VUELTA) / n);
    const [giro, tam] = [r() * VUELTA, rango(r, radio) * R];
    const pts = lista(pasos, (k) => {
      const t = k / (pasos - 1);
      const [dx, dy] = polar(tam * (1 - t / 2), giro + t * vueltas * VUELTA);
      return /** @type {[number, number]} */ ([x + dx, y + dy]);
    });
    trazo(g, pts, tam * w[0], TINTA, 1);
    trazo(g, pts, tam * w[1], MADERA.clara, 1);
  }
}
/** @type {PintaMonton} */
export function aserrin(g, r, R) {
  /** @type {(de: { q: number[] }) => Orilla} */
  const orilla = ({ q }) =>
    pulso(
      q.map((v) => v * R),
      r() * VUELTA,
    );
  const { manchas } = FALDA;
  for (let i = 0; i < manchas.n; i++) {
    const [x, y] = polar(rango(r, manchas.q) * R, r() * VUELTA);
    mancha(g, r, x, y, rango(r, manchas.tam) * R, FALDA.color);
  }
  aro(g, orilla(FALDA), null, FALDA.color);
  const suya = orilla(CUERPO);
  sombra(g, suya, R);
  aro(g, suya, null, CUERPO.color);
  const [lx, ly] = polar(-LOMO.corre * R, SOMBRA);
  g.save();
  g.translate(lx, ly);
  aro(g, orilla(LOMO), null, LOMO.color);
  g.restore();
  for (let i = 0; i < PELOS.n; i++) {
    const [x, y] = polar(Math.sqrt(r()) * PELOS.q * R, r() * VUELTA);
    const [dx, dy] = polar(rango(r, PELOS.largo) * R, r() * VUELTA);
    const medio = /** @type {const} */ ([x + dx / 2, y + dy / 2 + PELOS.w * R]);
    trazo(
      g,
      [[x, y], [...medio], [x + dx, y + dy]],
      PELOS.w * R,
      una(r, PELOS.tonos),
    );
  }
  for (const [q, corre, abre] of LADERA.rayas) {
    const pts = lista(LADERA.pasos, (k) =>
      polar(q * R, SOMBRA + corre + abre * (k / (LADERA.pasos - 1) - 1 / 2)),
    );
    trazo(g, pts, LADERA.w * R, LADERA.color);
  }
  contorno(g, r, suya, R);
  virutas(g, r, R);
}
