// Lo pintado de la caja de los tesoros: la veta de la tabla, el paño y la
// estampa de la tapa.
import { lista } from "../base/num.js";
import { azar, rango, una } from "../base/rng.js";
import {
  MADERA,
  TINTA,
  TINTAS,
  aguada,
  cuarto,
  medio,
  azul,
  rojo,
  tinta,
} from "../piezas/tintas.js";
import { adorna } from "./adornos.js";
import { rotula } from "./letras.js";
import { disco, lienzo, rayos, VUELTA } from "./lienzo.js";
import { pega } from "./pegadas.js";
import { mancha, raya, trazo } from "./plumilla.js";
/** @import { G, P } from "./lienzo.js" */
/** @import { Pegada } from "./pegadas.js" */

/** La veta clarita, cuánto cubre (%). */
const VETA = 56;
const TABLA = {
  px: 1024,
  color: MADERA.media,
  bandas: {
    n: 26,
    alto: [10, 60],
    colores: [MADERA.clara, MADERA.tostada, MADERA.media],
  },
  vetas: { n: 120, largo: [140, 620], w: [2, 6], onda: 5, pasos: 8, riza: 0.7 },
  tonos: [
    aguada(MADERA.oscura, VETA),
    MADERA.oscura,
    MADERA.honda,
    MADERA.palida,
  ],
  nudos: {
    n: 5,
    r: [10, 20],
    anillos: 4,
    abre: 11,
    chato: 0.42,
    largo: 1.6,
    orilla: 80,
  },
};
/** @type {() => G} */
export function tabla() {
  const { px, bandas, vetas, nudos, tonos } = TABLA;
  const g = lienzo(px);
  const r = azar(px + 1);
  g.fillStyle = TABLA.color;
  g.fillRect(0, 0, px, px);
  for (let i = 0; i < bandas.n; i++) {
    g.fillStyle = una(r, bandas.colores);
    g.fillRect(0, r() * px, px, rango(r, bandas.alto));
  }
  for (let i = 0; i < vetas.n; i++) {
    const [x, y] = [r() * px, r() * px];
    const largo = rango(r, vetas.largo);
    const f = r() * VUELTA;
    const pts = lista(
      vetas.pasos,
      (k) =>
        /** @type {P} */ ([
          x + (largo * k) / (vetas.pasos - 1),
          y + Math.sin(f + k * vetas.riza) * vetas.onda,
        ]),
    );
    const w = rango(r, vetas.w);
    const color = una(r, tonos);
    // La que se sale por un lado entra por el otro.
    for (const corre of [0, -px])
      trazo(
        g,
        pts.map(([a, b]) => [a + corre, b]),
        w,
        color,
      );
  }
  const dentro = [nudos.orilla, px - nudos.orilla];
  for (let i = 0; i < nudos.n; i++) {
    const [x, y] = [rango(r, dentro), rango(r, dentro)];
    const q = rango(r, nudos.r);
    g.strokeStyle = tonos[2];
    for (let k = nudos.anillos; k >= 0; k--) {
      g.lineWidth = 3;
      g.beginPath();
      const a = q + k * nudos.abre;
      g.ellipse(x, y, a * nudos.largo, a * nudos.chato, 0, 0, VUELTA);
      if (!k) g.fillStyle = tonos[2];
      if (!k) g.fill();
      g.stroke();
    }
  }
  return g;
}

const FIELTRO = {
  px: 512,
  manchas: { n: 26, tam: [16, 60] },
  pelos: { n: 900, largo: 7, w: 1.6 },
  tonos: [
    rojo.base,
    medio(rojo.base, rojo.luz),
    cuarto(rojo.sombra, rojo.base),
  ],
};
/** @type {(color: string) => G} */
export function fieltro(color) {
  const { px, manchas, pelos, tonos } = FIELTRO;
  const g = lienzo(px);
  const r = azar(px);
  g.fillStyle = color;
  g.fillRect(0, 0, px, px);
  for (let i = 0; i < manchas.n; i++)
    mancha(g, r, r() * px, r() * px, rango(r, manchas.tam), tonos[i % 2]);
  for (let i = 0; i < pelos.n; i++) {
    const [x, y, a] = [r() * px, r() * px, r() * VUELTA];
    g.strokeStyle = una(r, tonos);
    g.lineWidth = pelos.w;
    g.beginPath();
    g.moveTo(x, y);
    g.lineTo(x + Math.cos(a) * pelos.largo, y + Math.sin(a) * pelos.largo);
    g.stroke();
  }
  return g;
}

const ESTAMPA = {
  px: [896, 1168],
  rayos: { n: 28, claro: TINTAS.oro, oscuro: rojo.base, centro: 0.7 },
  // El título va junto a la bisagra: acostado es lo único que se alcanza a ver.
  titulo: { px: 168, ancho: 720, grueso: 15, fondo: 20, y: 0.845 },
  marco: [
    { orilla: 0, w: 44, color: TINTA },
    { orilla: 26, w: 22, color: TINTAS.papel },
    { orilla: 48, w: 8, color: TINTA },
  ],
};
/** La estampa de adentro de la tapa, con las de los vecinos pegadas; en el mismo
 * lienzo, para volver a pintarla cuando llega otra.
 * @type {(suyas?: readonly Pegada[], timbre?: (vecino: string) => HTMLCanvasElement | undefined, g?: G) => G} */
export function estampa(
  suyas = [],
  timbre = () => undefined,
  g = lienzo(ESTAMPA.px[0], ESTAMPA.px[1]),
) {
  const [w, h] = ESTAMPA.px;
  const { n, claro, oscuro, centro } = ESTAMPA.rayos;
  g.save();
  g.translate(w / 2, h * centro);
  rayos(g, h, claro, oscuro, n);
  g.restore();
  pega(g, w, suyas, timbre);
  for (const { orilla, w: grueso, color } of ESTAMPA.marco) {
    g.strokeStyle = color;
    g.lineWidth = grueso;
    g.strokeRect(orilla, orilla, w - 2 * orilla, h - 2 * orilla);
  }
  const { y: alto, ...letra } = ESTAMPA.titulo;
  rotula(g, "Tesoros", w / 2, h * alto, {
    ...letra,
    letra: "bloque",
    cara: TINTAS.papel,
  });
  return g;
}

const SELLO = {
  px: [896, 1168],
  fondo: azul.sombra,
  brochazos: {
    n: 60,
    w: [10, 34],
    tonos: [
      medio(azul.sombra, azul.base),
      cuarto(azul.sombra, tinta.sombra),
      cuarto(azul.base, azul.sombra),
    ],
  },
  filete: [
    { orilla: 40, w: 10, color: TINTAS.oro },
    { orilla: 58, w: 5, color: TINTAS.papel },
  ],
  // El disco: su centro, sus rayos y los puntos que lo van llenando.
  sol: { y: 0.39, r: 300, filo: 16, n: 26, oscuro: rojo.base },
  trompo: { alto: 1.32, tinta: 20 },
  titulo: { px: 190, ancho: 760, grueso: 17, fondo: 22, y: 0.775 },
  estrellas: { y: 0.905, x: [0.27, 0.5, 0.73] },
  // Lo gastado: por las orillas y por donde la agarran se ve el palo.
  palo: [MADERA.media, MADERA.tostada],
  orillas: { n: 90, tam: [6, 26], mete: 26 },
  raspones: { n: 34, largo: [30, 190], w: [3, 9], gira: 0.5 },
  uso: { n: 46, tam: [5, 24], ancho: 190, alto: 46 },
};
/** La silueta de un trompo parado, en partes de su alto. @type {P[]} */
const SILUETA = [
  [-0.17, -0.53],
  [0, -0.53],
  [0.17, -0.53],
  [0.17, -0.44],
  [0.1, -0.39],
  [0.3, -0.33],
  [0.42, -0.14],
  [0.38, 0.06],
  [0.2, 0.24],
  [0.08, 0.34],
  [0.05, 0.52],
  [0, 0.54],
  [-0.05, 0.52],
  [-0.08, 0.34],
  [-0.2, 0.24],
  [-0.38, 0.06],
  [-0.42, -0.14],
  [-0.3, -0.33],
  [-0.1, -0.39],
  [-0.17, -0.44],
];
/** Una figura cerrada sin picos: las curvas pasan a la mitad de cada lado.
 * @type {(g: G, pts: P[]) => void} */
function curva(g, pts) {
  g.beginPath();
  for (const [i, [x, y]] of pts.entries()) {
    const [a, b] = pts[(i + 1) % pts.length];
    g.quadraticCurveTo(x, y, (x + a) / 2, (y + b) / 2);
  }
  g.closePath();
}
/** Sus bandas: desde dónde y de qué alto, en partes del suyo.
 * @type {[number, number, string][]} */
const BANDAS = [
  [-0.6, 0.2, TINTAS.rojo],
  [-0.41, 0.025, TINTA],
  [-0.2, 0.035, TINTA],
  [-0.165, 0.09, TINTAS.rojo],
  [-0.075, 0.03, TINTA],
  [0.12, 0.03, TINTA],
  [0.15, 0.35, TINTAS.oro],
  [0.24, 0.02, TINTA],
  [0.32, 0.02, TINTA],
  [0.4, 0.2, TINTA],
];
/** El trompo del sello: papel con su banda roja y la panza en sombra.
 * @type {(g: G, alto: number) => void} */
function trompoDelSello(g, alto) {
  const pts = SILUETA.map(([x, y]) => /** @type {P} */ ([x * alto, y * alto]));
  g.save();
  g.lineJoin = "round";
  g.strokeStyle = g.fillStyle = TINTA;
  g.lineWidth = 2 * SELLO.trompo.tinta;
  curva(g, [...pts.slice(1), pts[0]]);
  g.stroke();
  g.fillStyle = TINTAS.papel;
  g.fill();
  g.clip();
  for (const [y, h, color] of BANDAS) {
    g.fillStyle = color;
    g.fillRect(-alto / 2, y * alto, alto, h * alto);
  }
  g.restore();
}
/** @type {(g: G) => void} */
function gasta(g) {
  const [w, h] = SELLO.px;
  const { palo, orillas, raspones, uso } = SELLO;
  const r = azar(h);
  for (let i = 0; i < orillas.n; i++) {
    const [lado, mete] = [r(), r() ** 2 * orillas.mete];
    const [x, y] =
      i % 2
        ? [lado * w, i % (2 + 2) > 1 ? mete : h - mete]
        : [i % (2 + 2) > 1 ? mete : w - mete, lado * h];
    mancha(g, r, x, y, rango(r, orillas.tam), una(r, palo));
  }
  for (let i = 0; i < raspones.n; i++)
    raya(
      g,
      r() * w,
      r() * h,
      rango(r, [-raspones.gira, raspones.gira]) + (i % 2 ? Math.PI / 2 : 0),
      rango(r, raspones.largo),
      rango(r, raspones.w),
      una(r, palo),
    );
  // De aquí la jalan siempre: la orilla del frente, en medio.
  for (let i = 0; i < uso.n; i++)
    mancha(
      g,
      r,
      w / 2 + rango(r, [-uso.ancho, uso.ancho]) * r(),
      h - r() * uso.alto,
      rango(r, uso.tam),
      una(r, palo),
    );
}
/** La tapa por fuera: el sello del juego sobre pintura azul ya gastada.
 * @type {() => G} */
export function sello() {
  const [w, h] = SELLO.px;
  const g = lienzo(w, h);
  const r = azar(w);
  const { brochazos: b, sol, estrellas } = SELLO;
  g.fillStyle = SELLO.fondo;
  g.fillRect(0, 0, w, h);
  for (let i = 0; i < b.n; i++) {
    const y = r() * h;
    trazo(
      g,
      [
        [-w * r(), y],
        [w / 2, y + b.w[0] * r()],
        [w * (1 + r()), y],
      ],
      rango(r, b.w),
      una(r, b.tonos),
    );
  }
  for (const { orilla: o, w: grueso, color } of SELLO.filete) {
    g.strokeStyle = color;
    g.lineWidth = grueso;
    g.strokeRect(o, o, w - 2 * o, h - 2 * o);
  }
  g.save();
  g.translate(w / 2, h * sol.y);
  disco(g, 0, 0, sol.r + 2 * sol.filo, TINTA);
  disco(g, 0, 0, sol.r + sol.filo, TINTAS.papel);
  g.save();
  g.beginPath();
  g.arc(0, 0, sol.r, 0, VUELTA);
  g.clip();
  rayos(g, sol.r, TINTAS.oro, sol.oscuro, sol.n);
  g.restore();
  g.rotate(-1 / (2 + 2 + 2));
  trompoDelSello(g, sol.r * SELLO.trompo.alto * (1 + 1 / 2));
  g.restore();
  const tono = { filo: TINTAS.oro, base: TINTAS.rojo, tinta: TINTA };
  for (const x of estrellas.x)
    adorna(g, "estrella", w * x, h * estrellas.y, tono);
  const { y: alto, ...letra } = SELLO.titulo;
  rotula(g, "Trompo", w / 2, h * alto, {
    ...letra,
    letra: "bloque",
    cara: TINTAS.papel,
  });
  gasta(g);
  return g;
}
