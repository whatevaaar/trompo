// La cancha del barrio: cemento pintado, el círculo central, la portería y las
// llantas de colores.
import { lista } from "../base/num.js";
import { rango, una } from "../base/rng.js";
import {
  CIELO,
  MADERA,
  TINTA,
  TINTAS,
  cuarto,
  medio,
  azul,
  nopal,
  papel,
} from "../piezas/tintas.js";
import {
  BALON,
  CONO,
  corcholata,
  llanta,
  porteria,
  REFRESCO,
  TRIBUNA,
} from "./juguetes.js";
import { polar, VUELTA } from "./lienzo.js";
import { arco, aro, filo, orillas } from "./orillas.js";
import { grieta, mancha, trazo } from "./plumilla.js";
import { muro } from "./muro.js";
import { TINTERO } from "./telon.js";
import { LOSETA } from "./terreno.js";
/** @import { Azar } from "../base/rng.js" */
/** @import { Puesta } from "./bulto.js" */
/** @import { Acabado } from "./escenarios.js" */
/** @import { G, P } from "./lienzo.js" */
/** @import { Suelo } from "./terreno.js" */

const PINTURA = {
  verde: cuarto(nopal.base, nopal.luz),
  tonos: [
    cuarto(nopal.base, nopal.luz),
    medio(nopal.base, nopal.luz),
    cuarto(nopal.base, nopal.luz),
  ],
  cemento: MADERA.clara,
  libre: [0.11, 0.89],
  manchas: { n: 16, tam: [2.4, 6], aplasta: 0.8 },
  // Donde ya se despintó.
  gastado: { n: 9, tam: [0.5, 1.9], filo: 1.12, corre: 0.2 },
  rodillo: { n: 30, largo: [4, 9], w: [0.16, 0.4] },
  grietas: { n: 3, largo: [8, 15], w: 0.32 },
  piedras: { n: 60, tam: [0.08, 0.26] },
};
/** @type {Suelo["loseta"]} */
function* cemento(g, r) {
  const { verde, tonos, libre, manchas, gastado, rodillo } = PINTURA;
  const { grietas, piedras } = PINTURA;
  const donde = () => LOSETA * rango(r, libre);
  g.fillStyle = verde;
  g.fillRect(0, 0, LOSETA, LOSETA);
  for (let i = 0; i < manchas.n; i++)
    mancha(
      g,
      r,
      donde(),
      donde(),
      rango(r, manchas.tam),
      una(r, tonos),
      manchas.aplasta,
    );
  for (let i = 0; i < rodillo.n; i++) {
    const [x, y, largo] = [donde(), donde(), rango(r, rodillo.largo)];
    /** @type {P[]} */
    const pts = [
      [x - largo / 2, y],
      [x, y + rodillo.w[0]],
      [x + largo / 2, y],
    ];
    trazo(g, pts, rango(r, rodillo.w), tonos[i % 2]);
  }
  yield;
  for (let i = 0; i < grietas.n; i++) {
    const raja = { x: donde(), y: donde(), a: r() * VUELTA, w: grietas.w };
    grieta(
      g,
      r,
      { ...raja, largo: rango(r, grietas.largo) },
      cuarto(nopal.sombra, nopal.base),
      1,
    );
  }
  for (let i = 0; i < gastado.n; i++) {
    const [x, y, q] = [donde(), donde(), rango(r, gastado.tam)];
    const { corre, filo } = gastado;
    mancha(
      g,
      r,
      x + corre,
      y + corre,
      q * filo,
      cuarto(nopal.base, nopal.sombra),
    );
    mancha(g, r, x, y, q, PINTURA.cemento);
  }
  for (let i = 0; i < piedras.n; i++)
    mancha(
      g,
      r,
      donde(),
      donde(),
      rango(r, piedras.tam),
      i % 2 ? TINTA : nopal.luz,
    );
}

// Radio (cm) y cuánto tiembla la mano. La raya blanca de adentro va sobre la
// orilla del círculo.
const o = orillas({
  fuera: [40.4, 0.12],
  azul: [38.9, 0.12],
  cal: [25.2, 0.14],
  dentro: [23.7, 0.14],
  sombra: [22.8, 0.5],
});
const AZUL = {
  color: medio(azul.sombra, azul.base),
  tonos: [azul.base, azul.base],
  hebras: { n: 260, q: [26, 38.4], d: [0.05, 0.16], w: 0.26 },
  gastado: { n: 34, q: [30.5, 38], tam: [0.3, 1.5] },
  bajo: [
    cuarto(azul.luz, azul.base),
    cuarto(azul.luz, azul.base),
    PINTURA.cemento,
  ],
};
const DENTRO = {
  color: nopal.luz,
  sombra: cuarto(nopal.luz, nopal.base),
  manchas: {
    n: 24,
    q: 20,
    tam: [1.4, 4.4],
    tonos: [cuarto(nopal.luz, nopal.base), cuarto(nopal.luz, papel.luz)],
  },
  // Hasta dónde se pinta (cm) y cuánto se nota la raya, ya gastada.
  recorte: 23.6,
  gastada: 0.6,
  escoba: { n: 26, q: [5, 21], d: [0.1, 0.26], w: 0.14, cerdas: 4, abre: 0.5 },
  grietas: [
    [15, 0.4, 9],
    [18, 2.5, 7],
    [13, 4.3, 8],
  ],
  grieta: { gira: 2.4, w: 0.24, color: nopal.base },
  centro: 1.7,
  raya: 1.3,
};
/** Alguien dejó un gato a medias, con gis. */
const GATO = {
  en: [-32, 36],
  gira: 0.3,
  escala: 0.62,
  w: 0.5,
  d: "M-2 -6 L-2.3 6 M2 -6 L2.2 6 M-6 -2 L6 -2.3 M-6 2 L6 2.2 M-5 -5 L-3 -3 M-3 -5 L-5 -3 M-1 -1 L1 1 M1 -1 L-1 1 M5.6 -4 A1.3 1.3 0 1 1 3 -4 A1.3 1.3 0 1 1 5.6 -4 M-2.8 4 A1.3 1.3 0 1 1 -5.4 4 A1.3 1.3 0 1 1 -2.8 4",
};
/** @type {Suelo["circulo"]} */
function* central(g, r) {
  const { hebras, gastado } = AZUL;
  aro(g, o.fuera, null, TINTAS.papel);
  aro(g, o.azul, null, AZUL.color);
  for (let i = 0; i < hebras.n; i++)
    arco(
      g,
      rango(r, hebras.q),
      r() * VUELTA,
      rango(r, hebras.d),
      hebras.w,
      AZUL.tonos[i % 2],
    );
  yield;
  for (let i = 0; i < gastado.n; i++) {
    const [x, y] = polar(rango(r, gastado.q), r() * VUELTA);
    mancha(g, r, x, y, rango(r, gastado.tam), AZUL.bajo[i % AZUL.bajo.length]);
  }
  // La media cancha cruza de lado a lado.
  g.fillStyle = TINTAS.papel;
  const { raya, centro } = DENTRO;
  g.fillRect(-LOSETA, -raya / 2, 2 * LOSETA, raya);
  yield;
  aro(g, o.cal, null, TINTAS.papel);
  aro(g, o.dentro, null, DENTRO.color);
  const { manchas, escoba, grietas } = DENTRO;
  g.save();
  g.beginPath();
  g.arc(0, 0, DENTRO.recorte, 0, VUELTA);
  g.clip();
  aro(g, o.dentro, o.sombra, DENTRO.sombra);
  for (let i = 0; i < manchas.n; i++) {
    const [x, y] = polar(Math.sqrt(r()) * manchas.q, r() * VUELTA);
    mancha(g, r, x, y, rango(r, manchas.tam), manchas.tonos[i % 2]);
  }
  g.globalAlpha = DENTRO.gastada;
  g.fillStyle = TINTAS.papel;
  g.fillRect(-LOSETA, -raya / 2, 2 * LOSETA, raya);
  g.globalAlpha = 1;
  for (let i = 0; i < escoba.n; i++) {
    const [a, q] = [r() * VUELTA, rango(r, escoba.q)];
    for (let k = 0; k < escoba.cerdas; k++)
      arco(
        g,
        q + k * escoba.abre,
        a,
        rango(r, escoba.d),
        escoba.w,
        medio(nopal.base, nopal.luz),
      );
  }
  for (const [q, a, largo] of grietas) {
    const [x, y] = polar(q, a);
    const { gira, w, color } = DENTRO.grieta;
    grieta(g, r, { x, y, a: a + gira, w, largo }, color, 1);
  }
  g.beginPath();
  g.arc(0, 0, centro, 0, VUELTA);
  g.fillStyle = TINTAS.papel;
  g.fill();
  g.restore();
  yield;
  for (const cual of [o.fuera, o.azul]) filo(g, r, cual, TINTERO.hilo);
  for (const cual of [o.cal, o.dentro]) filo(g, r, cual, TINTERO.hilo);
  yield;
  g.save();
  g.translate(GATO.en[0], GATO.en[1]);
  g.rotate(GATO.gira);
  g.scale(GATO.escala, GATO.escala);
  g.lineWidth = GATO.w;
  g.strokeStyle = TINTAS.papel;
  g.stroke(new Path2D(GATO.d));
  g.restore();
}

/** Las rayas de más allá del disco: la media cancha y el área. Su centro, ancho y
 * fondo (cm). */
const RAYAS = [
  [120, 0, 142, 1.3],
  [-120, 0, 142, 1.3],
  [0, -44.6, 78, 1.1],
  [-39, -53, 1.1, 17],
  [39, -53, 1.1, 17],
];
const LLANTAS = {
  cuantas: 6,
  desde: [48, -52],
  paso: [14, 1.5],
  gira: 0.12,
  colores: [TINTAS.rojo, TINTAS.oro, TINTAS.azul],
};
/** Una fila de llantas a cada lado. @type {(lado: number) => Puesta[]} */
const fila = (lado) =>
  lista(LLANTAS.cuantas, (i) => {
    const { desde, paso, gira, colores } = LLANTAS;
    const color = colores[(i + Number(lado > 0)) % colores.length];
    return {
      que: llanta(color),
      en: [lado * (desde[0] + i * paso[0]), desde[1] + i * paso[1]],
      gira: [0, -lado * gira, 0],
    };
  });

/** @type {Acabado} */
export const CANCHA = {
  suelo: { repite: 7, loseta: cemento, circulo: central },
  borde: [TINTAS.rojo, TINTAS.papel],
  surco: nopal.base,
  barda: {
    rayos: CIELO.cancha.rayos,
    pelado: [MADERA.clara, MADERA.media],
    ladrillo: true,
  },
  telon: muro,
  alcance: 60,
  mesa: [
    ...RAYAS.map(([x, z, ancho, fondo]) => ({
      que: [{ caja: [ancho, 0.02, fondo], color: TINTAS.papel, sinFilo: true }],
      en: [x, z],
    })),
    { que: porteria(), en: [0, -49] },
    { que: BALON, en: [17, -42.5] },
    { que: CONO, en: [-24, -40], gira: [0, 0.3, 0] },
    { que: CONO, en: [42, -26], gira: [0, 0.8, 0] },
    { que: REFRESCO, en: [-14, -41.5], escala: 0.9 },
    ...fila(-1),
    ...fila(1),
    { que: TRIBUNA, en: [-84, -8], gira: [0, 1.2, 0] },
    { que: TRIBUNA, en: [88, -12], gira: [0, -1.2, 0] },
    { que: corcholata(TINTAS.rojo, TINTAS.papel), en: [-9, -39.5] },
    { que: corcholata(TINTAS.oro, TINTAS.rojo), en: [5, -40.6] },
    { que: corcholata(TINTAS.azul, TINTAS.oro), en: [34, -32] },
    { que: corcholata(TINTAS.rojo, TINTAS.oro), en: [14, 43] },
    { que: corcholata(TINTAS.azul, TINTAS.papel), en: [19, 40.5] },
    { que: corcholata(TINTAS.oro, TINTAS.azul), en: [-43, 9] },
    { que: corcholata(TINTAS.papel, TINTAS.rojo), en: [-10, 45] },
    { que: CONO, en: [-50, 22], gira: [0, 0.5, 0] },
    { que: BALON, en: [58, 14] },
  ],
  portada: [
    { que: BALON, en: [-5.8, -5.4], escala: 0.52 },
    { que: CONO, en: [9.4, -5.4], escala: 0.62 },
    {
      que: corcholata(TINTAS.rojo, TINTAS.papel),
      en: [6.2, 2.6],
      escala: 0.66,
    },
    { que: corcholata(TINTAS.azul, TINTAS.oro), en: [-4.8, 4], escala: 0.66 },
    {
      que: corcholata(TINTAS.oro, TINTAS.rojo),
      en: [-6.8, 0.6, 0.1],
      gira: [0.12, 0, 0.1],
      escala: 0.66,
    },
  ],
};
