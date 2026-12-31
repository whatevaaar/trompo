// La carpintería: se juega sobre la rodaja de un tronco, en el piso de duela
// del taller donde se tornean los trompos.
import { lista } from "../base/num.js";
import { azar, rango, una } from "../base/rng.js";
import { CIELO, MADERA, TINTA, TINTAS, aguada } from "../piezas/tintas.js";
import {
  bote,
  brocha,
  BURRO,
  CEPILLO,
  CLAVO,
  CRUDO,
  LAPIZ,
  MARTILLO,
  PLEGABLE,
  RIZO,
  RIZO_LARGO,
  SERRUCHO,
  TABLAS,
} from "./herramienta.js";
import { polar, VUELTA } from "./lienzo.js";
import { aro, filo, orillas, pulso } from "./orillas.js";
import { mancha, trazo } from "./plumilla.js";
import { taller } from "./taller.js";
import { LOSETA } from "./terreno.js";
/** @import { Azar } from "../base/rng.js" */
/** @import { Acabado } from "./escenarios.js" */
/** @import { G, P } from "./lienzo.js" */
/** @import { Suelo } from "./terreno.js" */

const DUELA = {
  cuantas: 5,
  tonos: [
    MADERA.parda,
    MADERA.oscura,
    MADERA.tostada,
    MADERA.oscura,
    MADERA.parda,
  ],
  vetas: { n: 15, largo: [9, 30], w: [0.12, 0.42], onda: 0.35, pasos: 7 },
  veta: [MADERA.honda, MADERA.honda, MADERA.media],
  junta: 0.42,
  corte: [9, 41, 22, 50, 31],
  clavo: { q: 0.42, orilla: 1.7 },
  aserrin: {
    n: 90,
    tam: [0.12, 0.5],
    color: MADERA.clara,
  },
};
/** @type {Suelo["loseta"]} */
function* duela(g, r) {
  const { cuantas, tonos, vetas, veta, junta, corte, clavo, aserrin } = DUELA;
  const ancho = LOSETA / cuantas;
  for (let i = 0; i < cuantas; i++) {
    const x = i * ancho;
    g.save();
    g.beginPath();
    g.rect(x, 0, ancho, LOSETA);
    g.clip();
    g.fillStyle = tonos[i];
    g.fillRect(x, 0, ancho, LOSETA);
    for (let k = 0; k < vetas.n; k++) {
      const [vx, vy] = [x + r() * ancho, r() * LOSETA];
      const [largo, f] = [rango(r, vetas.largo), r() * VUELTA];
      const w = rango(r, vetas.w);
      const color = una(r, veta);
      // La que se sale por abajo entra por arriba.
      for (const corre of [0, -LOSETA])
        trazo(
          g,
          lista(
            vetas.pasos,
            (j) =>
              /** @type {P} */ ([
                vx + Math.sin(f + j) * vetas.onda,
                vy + corre + (j * largo) / (vetas.pasos - 1),
              ]),
          ),
          w,
          color,
        );
    }
    g.fillStyle = TINTA;
    g.fillRect(x, corte[i], ancho, junta);
    for (const [dx, dy] of [
      [clavo.orilla, -clavo.orilla],
      [ancho - clavo.orilla, -clavo.orilla],
      [clavo.orilla, clavo.orilla],
      [ancho - clavo.orilla, clavo.orilla],
    ]) {
      g.beginPath();
      g.arc(x + dx, corte[i] + dy, clavo.q, 0, VUELTA);
      g.fill();
    }
    g.fillRect(x - junta / 2, 0, junta, LOSETA);
    g.fillRect(x + ancho - junta / 2, 0, junta, LOSETA);
    g.restore();
    yield;
  }
  for (let i = 0; i < aserrin.n; i++)
    mancha(
      g,
      r,
      rango(r, [1, LOSETA - 1]),
      rango(r, [1, LOSETA - 1]),
      rango(r, aserrin.tam),
      aserrin.color,
    );
}

const TRONCO = {
  corteza: {
    tonos: [MADERA.vieja, MADERA.quemada, MADERA.honda],
    n: 260,
    q: [
      [32, 34],
      [34, 36.4],
    ],
    w: [0.3, 0.8],
  },
  albura: MADERA.media,
  cara: MADERA.palida,
  anillos: { n: 21, desde: 1.4, hasta: 28.4, w: [0.14, 0.36], tiembla: 0.2 },
  tonos: [MADERA.media, MADERA.clara, MADERA.media],
  // El corazón no queda al centro, y los anillos se van emparejando.
  corazon: [-3.2, 2.4],
  manchas: {
    n: 22,
    q: 22,
    tam: [1.2, 3.8],
    color: MADERA.crema,
  },
  // Ángulo, de dónde a dónde y grueso.
  rajas: [
    [0.5, 11, 27.6, 0.8],
    [2.35, 15, 27.6, 0.6],
    [3.9, 9, 27.6, 0.9],
    [5.2, 17, 27.6, 0.55],
  ],
  raja: { pasos: 7, color: MADERA.honda },
  quiebra: 0.035,
  filo: { corteza: 0.5, albura: 0.34 },
};
// La raya roja va sobre la orilla del círculo (`PISO.circulo`, 24).
const o = orillas({
  albura: [32.2, 0.5],
  corteza: [36.6, 1.1],
  cara: [29.6, 0.35],
  gis: [24.7, 0.12],
  dentro: [23.9, 0.12],
});
// Cada cuántos anillos o azulejos se suelta la pantalla.
const RESPIRA = 5;
/** Las marcas del compás. Cada seis va una larga. */
const TRAZADO = {
  marcas: 24,
  cada: 6,
  marca: [25, 26.6],
  larga: 28,
  centro: 1.8,
  grueso: 0.32,
};
const REGADO = {
  montones: { n: 90, q: [35.5, 45], tam: [0.7, 2.6] },
  tonos: [MADERA.palida, MADERA.clara, MADERA.crema],
  pelos: { n: 210, q: [35, 48], largo: [0.5, 1.7], w: 0.24 },
};
/** @type {(g: G, r: Azar) => void} */
function aserrin(g, r) {
  const { montones, tonos, pelos } = REGADO;
  for (let i = 0; i < montones.n; i++) {
    const [x, y] = polar(rango(r, montones.q), r() * VUELTA);
    mancha(g, r, x, y, rango(r, montones.tam), una(r, tonos));
  }
  for (let i = 0; i < pelos.n; i++) {
    const [x, y] = polar(rango(r, pelos.q), r() * VUELTA);
    const [dx, dy] = polar(rango(r, pelos.largo), r() * VUELTA);
    /** @type {P[]} */
    const pts = [
      [x, y],
      [x + dx / 2 + pelos.w, y + dy / 2],
      [x + dx, y + dy],
    ];
    trazo(g, pts, pelos.w, i % 2 ? tonos[1] : MADERA.honda);
  }
}
/** @type {Suelo["circulo"]} */
function* rodaja(g, r) {
  const { corteza, albura, cara, anillos, tonos, corazon } = TRONCO;
  const { manchas, rajas, raja, quiebra } = TRONCO;
  aserrin(g, r);
  yield;
  aro(g, o.corteza, null, corteza.tonos[0]);
  for (let i = 0; i < corteza.n; i++) {
    const a = r() * VUELTA;
    const [q0, q1] = corteza.q.map((q) => rango(r, q));
    trazo(
      g,
      [polar(q0, a), polar((q0 + q1) / 2, a + quiebra), polar(q1, a)],
      rango(r, corteza.w),
      corteza.tonos[1 + (i % 2)],
    );
  }
  aro(g, o.albura, null, albura);
  aro(g, o.cara, null, cara);
  yield;
  for (let i = 0; i < manchas.n; i++) {
    const [x, y] = polar(Math.sqrt(r()) * manchas.q, r() * VUELTA);
    mancha(g, r, x, y, rango(r, manchas.tam), manchas.color);
  }
  for (let i = 0; i < anillos.n; i++) {
    const k = i / (anillos.n - 1);
    const q = anillos.desde + (anillos.hasta - anillos.desde) * k;
    const w = rango(r, anillos.w);
    const tiembla = anillos.tiembla + k / 2;
    g.save();
    g.translate(corazon[0] * (1 - k), corazon[1] * (1 - k));
    aro(
      g,
      pulso([q + w, tiembla], 1 + k),
      pulso([q, tiembla], 1 + k),
      tonos[i % tonos.length],
    );
    g.restore();
    if (i % RESPIRA === 0) yield;
  }
  for (const [a, desde, hasta, w] of rajas) {
    const n = raja.pasos;
    const pts = lista(n, (i) =>
      polar(
        desde + ((hasta - desde) * i) / (n - 1),
        a + (i % 2 ? quiebra : -quiebra) * (1 - i / n),
      ),
    );
    trazo(g, pts, w, raja.color);
  }
  yield;
  filo(g, r, o.corteza, TRONCO.filo.corteza);
  filo(g, r, o.albura, TRONCO.filo.albura);
  yield;
  aro(g, o.gis, o.dentro, TINTAS.rojo);
  const { marcas, cada, marca, larga, centro, grueso } = TRAZADO;
  for (let i = 0; i < marcas; i++) {
    const a = (i * VUELTA) / marcas;
    const hasta = i % cada ? marca[1] : larga;
    trazo(
      g,
      [polar(marca[0], a), polar((marca[0] + hasta) / 2, a), polar(hasta, a)],
      grueso,
      TINTAS.rojo,
      1,
    );
  }
  for (const a of [0, Math.PI / 2]) {
    const [x, y] = polar(centro, a);
    trazo(
      g,
      [
        [-x, -y],
        [0, 0],
        [x, y],
      ],
      grueso,
      TINTAS.rojo,
      1,
    );
  }
}

const TABLONES = {
  cuantos: 9,
  junta: { w: 7, pasos: 9, tiembla: [-3, 3] },
  vetas: { n: 90, largo: [40, 190], w: [2, 5], panza: 4 },
  veta: { color: MADERA.vieja, cubre: 38 },
};
/** La barda de la portada, sobre tablas.
 * @type {NonNullable<Acabado["barda"]["encima"]>} */
function tablones(g, w, h) {
  const { cuantos, junta, vetas } = TABLONES;
  const veta = aguada(TABLONES.veta.color, TABLONES.veta.cubre);
  const r = azar(cuantos);
  const paso = w / cuantos;
  for (let i = 1; i < cuantos; i++) {
    const x = i * paso;
    const pts = lista(
      junta.pasos,
      (k) =>
        /** @type {P} */ ([
          x + rango(r, junta.tiembla),
          (k * h) / (junta.pasos - 1),
        ]),
    );
    trazo(g, pts, junta.w, TINTA, 1);
  }
  for (let i = 0; i < vetas.n; i++) {
    const [x, y] = [r() * w, r() * h];
    const largo = rango(r, vetas.largo);
    /** @type {P[]} */
    const pts = [
      [x, y],
      [x + vetas.panza, y + largo / 2],
      [x, y + largo],
    ];
    trazo(g, pts, rango(r, vetas.w), veta);
  }
}

/** @type {Acabado} */
export const CARPINTERIA = {
  suelo: { repite: 7, loseta: duela, circulo: rodaja },
  borde: [MADERA.honda, MADERA.clara, MADERA.parda, MADERA.palida],
  surco: MADERA.oscura,
  barda: {
    rayos: CIELO.carpinteria.rayos,
    pelado: [MADERA.tostada, MADERA.parda],
    ladrillo: false,
    encima: tablones,
  },
  telon: taller,
  alcance: 60,
  mesa: [
    { que: SERRUCHO, en: [-30, -44, 0.4], gira: [-0.42, 0.18, 0] },
    { que: CEPILLO, en: [17, -43], gira: [0, -0.42, 0], escala: 1.05 },
    { que: LAPIZ, en: [-15, 42], gira: [0, 0.5, 0] },
    { que: PLEGABLE, en: [9, 44], gira: [0, 0.25, 0] },
    { que: MARTILLO, en: [45, -14], gira: [0, -1.1, 0] },
    { que: bote(TINTAS.rojo), en: [38, -53] },
    { que: brocha(TINTAS.rojo), en: [37, -53.4], gira: [-0.1, 0, 0.3] },
    { que: bote(TINTAS.azul), en: [48, -46] },
    { que: bote(TINTAS.oro), en: [-46, -46] },
    { que: BURRO, en: [-76, -34], gira: [0, 0.35, 0] },
    { que: BURRO, en: [80, -38], gira: [0, -0.3, 0] },
    {
      que: TABLAS,
      lugares: [
        [-19, -51, 0.12],
        [70, 4, 1.1],
      ],
    },
    {
      que: CRUDO,
      lugares: [
        [-1.5, -46.5, 0.3],
        [5, -50, 1],
        [-9, -42.5, 2],
        [-58, 2],
        [-64, 9, 2],
        [-55, 12, 1],
      ],
    },
    {
      que: RIZO,
      lugares: [
        [29, -38, 0.5],
        [7.6, -41, 2.2],
        [-24, 37, 0.8],
      ],
    },
    {
      que: RIZO_LARGO,
      lugares: [
        [33, -44, -0.5],
        [25, 37, 1.4],
        [-43, 6, 0.4],
      ],
    },
    {
      que: CLAVO,
      lugares: [
        [-39, -30, 0.7],
        [-35, 31, 2],
        [36, 30, 0.2],
      ],
    },
  ],
  portada: [
    { que: bote(TINTAS.rojo), en: [-6.6, -5.4], escala: 0.82 },
    { que: brocha(TINTAS.rojo), en: [-7.2, -5.6, 1], gira: [0, 0, 0.24] },
    { que: LAPIZ, en: [5.6, 3.2], gira: [0, -0.35, 0], escala: 0.5 },
    { que: RIZO, en: [7.4, -3.4], gira: [0, 0.6, 0], escala: 0.8 },
    { que: RIZO_LARGO, en: [-5.6, 2.8], gira: [0, -0.5, 0], escala: 0.62 },
    { que: CLAVO, en: [-3.4, 5.4], gira: [0, 0.5, 0], escala: 0.6 },
  ],
};
