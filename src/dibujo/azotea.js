// La azotea: tabique, un círculo de azulejo, la ropa tendida, el tinaco y la
// ciudad con sus volcanes al fondo.
import { lista } from "../base/num.js";
import { azar, rango, una } from "../base/rng.js";
import { BARRO, CIELO, MADERA, TINTA, TINTAS, rojo } from "../piezas/tintas.js";
import { TONO } from "./bulto.js";
import { disco, polar, VUELTA } from "./lienzo.js";
import { ciudad } from "./ciudad.js";
import { arco, aro, filo, orillas } from "./orillas.js";
import { grieta, mancha, trazo } from "./plumilla.js";
import { en, sello, TINTERO } from "./telon.js";
import {
  cubeta,
  GERANIO,
  NOPAL,
  PAPALOTE,
  pinza,
  ROPA,
  TINACO,
  VARILLAS,
} from "./tendido.js";
import { LOSETA } from "./terreno.js";
/** @import { Azar } from "../base/rng.js" */
/** @import { Acabado } from "./escenarios.js" */
/** @import { G, P } from "./lienzo.js" */
/** @import { Suelo } from "./terreno.js" */

const TABIQUE = {
  largo: 11,
  alto: 5.5,
  junta: 0.55,
  mezcla: BARRO.junta,
  tonos: [BARRO.base, BARRO.hondo, BARRO.vivo, BARRO.hondo, BARRO.base],
  luz: BARRO.claro,
  chueco: [-0.12, 0.12],
  brillo: { en: 0.5, largo: 0.62, w: 0.34 },
  picado: { n: 6, tam: [0.1, 0.4], hasta: 0.4 },
};
/** @type {Suelo["loseta"]} */
function* tabiques(g, r) {
  const { largo, alto, junta, mezcla, tonos, luz, picado } = TABIQUE;
  const { brillo } = TABIQUE;
  g.fillStyle = mezcla;
  g.fillRect(0, 0, LOSETA, LOSETA);
  for (let f = 0; f * alto < LOSETA; f++) {
    yield;
    for (let c = 0; c * largo < LOSETA; c++) {
      const color = una(r, tonos);
      const y = f * alto + junta / 2;
      const [w, h] = [largo - junta, alto - junta];
      const x = (c + (f % 2) / 2) * largo + junta / 2;
      const chueco = rango(r, TABIQUE.chueco);
      // El que se sale por un lado entra por el otro.
      for (const corre of [0, -LOSETA]) {
        if (x + corre + w < 0) continue;
        const d = `M${x + corre} ${y + chueco} h${w} v${h} h${-w}Z`;
        sello(g, d, color, TINTERO.hilo);
        g.fillStyle = luz;
        const { en: dentro, largo: parte } = brillo;
        g.fillRect(x + corre + dentro, y + dentro, w * parte, brillo.w);
      }
      for (let k = 0; k < picado.n; k++)
        disco(
          g,
          x + r() * w * picado.hasta,
          y + r() * h,
          rango(r, picado.tam),
          rojo.sombra,
        );
    }
  }
}

// Radio (cm) y cuánto tiembla la mano. La raya de cal va sobre la orilla del
// círculo.
const ORILLA = {
  fuera: [39.6, 0.1],
  filete: [38.4, 0.08],
  filete2: [30.6, 0.08],
  dentro: [29.4, 0.08],
  cal: [25, 0.2],
  cal2: [23.7, 0.22],
};
const o = orillas(ORILLA);
const AZULEJO = {
  cuantos: 24,
  // Su lado (cm), visto desde su centro.
  lado: 8.4,
  q: 34.5,
  flor: { petalos: 8, q: [0.7, 1.5, 2.5], w: 1.5, punta: 0.2 },
  botones: [1, 0.45],
  esquinas: [
    [-3.2, -2.9],
    [3.2, -2.9],
    [-3, 2.9],
    [3, 2.9],
  ],
  gotas: [0.95, 0.42],
  junta: 0.34,
  // Cada cuántos se suelta la pantalla.
  respira: 4,
};
/** Un azulejo de talavera, visto desde su centro.
 * @type {(g: G, claro: boolean) => void} */
function talavera(g, claro) {
  const [tinta, fondo] = claro
    ? [TINTAS.azul, TINTAS.papel]
    : [TINTAS.papel, TINTAS.azul];
  const { flor, botones, esquinas, gotas } = AZULEJO;
  for (let i = 0; i < flor.petalos; i++) {
    const a = (i * VUELTA) / flor.petalos;
    const petalo = flor.q.map((q) => polar(q, a));
    trazo(g, petalo, flor.w, tinta, flor.punta);
  }
  disco(g, 0, 0, botones[0], TINTAS.oro);
  disco(g, 0, 0, botones[1], fondo);
  for (const [x, y] of esquinas) {
    disco(g, x, y, gotas[0], tinta);
    disco(g, x, y, gotas[1], TINTAS.oro);
  }
}

const LOSA = {
  color: BARRO.rosado,
  cuadro: { lado: 7.6, veces: 9, chueco: 0.15 },
  junta: { w: 0.3, color: BARRO.junta },
  manchas: {
    n: 24,
    q: 20,
    tam: [1.4, 4],
    tonos: [BARRO.rosa, BARRO.palido],
  },
  grietas: [
    [16, 0.8, 9],
    [18, 2.9, 8],
    [12, 5, 8],
  ],
  grieta: { gira: 2.5, w: 0.24, color: BARRO.base },
  // Hasta dónde se pinta la losa (cm).
  recorte: 29.3,
  cal: {
    n: 80,
    q: [24, 24.8],
    d: 0.04,
    w: 0.16,
    color: MADERA.palida,
  },
};
/** @type {Suelo["circulo"]} */
function* patiecito(g, r) {
  const { cuantos, q, junta, respira } = AZULEJO;
  const [fuera] = ORILLA.filete;
  const [dentro] = ORILLA.filete2;
  aro(g, o.fuera, null, TINTAS.oro);
  aro(g, o.filete, null, TINTAS.papel);
  const paso = VUELTA / cuantos;
  for (let i = 0; i < cuantos; i++) {
    const a = i * paso;
    if (i % 2) {
      g.beginPath();
      g.arc(0, 0, fuera, a - paso / 2, a + paso / 2);
      g.arc(0, 0, dentro, a + paso / 2, a - paso / 2, true);
      g.closePath();
      g.fillStyle = TINTAS.azul;
      g.fill();
    }
    g.save();
    g.rotate(a);
    g.translate(q, 0);
    g.rotate(Math.PI / 2);
    talavera(g, !(i % 2));
    g.restore();
    const b = a + paso / 2;
    const raya = [dentro, q, fuera].map((d) => polar(d, b));
    trazo(g, raya, junta, TINTA, 1);
    if (i % respira === 0) yield;
  }
  aro(g, o.filete2, null, TINTAS.oro);
  aro(g, o.dentro, null, LOSA.color);
  for (const cual of [o.fuera, o.filete, o.filete2, o.dentro])
    filo(g, r, cual, TINTERO.fino);
  yield;
  losa(g, r);
}
/** Donde se pelea: losa rosa, lavada por el sol. @type {(g: G, r: Azar) => void} */
function losa(g, r) {
  const { cuadro, junta, manchas, grietas, grieta: raja, cal } = LOSA;
  g.save();
  g.beginPath();
  g.arc(0, 0, LOSA.recorte, 0, VUELTA);
  g.clip();
  for (let i = 0; i < manchas.n; i++) {
    const [x, y] = polar(Math.sqrt(r()) * manchas.q, r() * VUELTA);
    mancha(g, r, x, y, rango(r, manchas.tam), manchas.tonos[i % 2]);
  }
  for (let i = 0; i < cuadro.veces; i++) {
    const c = (i - (cuadro.veces - 1) / 2) * cuadro.lado;
    /** @type {P[]} */
    const pts = [
      [c, -LOSA.recorte],
      [c + cuadro.chueco, 0],
      [c, LOSA.recorte],
    ];
    trazo(g, pts, junta.w, junta.color, 1);
    /** @type {P[]} */
    const otros = pts.map(([x, y]) => [y, x]);
    trazo(g, otros, junta.w, junta.color, 1);
  }
  for (const [d, a, largo] of grietas) {
    const [x, y] = polar(d, a);
    grieta(g, r, { x, y, a: a + raja.gira, w: raja.w, largo }, raja.color, 1);
  }
  aro(g, o.cal, o.cal2, TINTAS.papel);
  for (const cual of [o.cal, o.cal2]) filo(g, r, cual, TINTERO.hilo);
  for (let i = 0; i < cal.n; i++)
    arco(g, rango(r, cal.q), r() * VUELTA, cal.d, cal.w, cal.color);
  g.restore();
}

const PRETIL = { largo: 350, alto: 7 };
/** El pretil: encalado, con su remate de tabique. */
const PARAPETO = [
  {
    caja: [PRETIL.largo, PRETIL.alto, 3],
    en: [0, PRETIL.alto / 2, 0],
    color: TINTAS.papel,
  },
  {
    caja: [PRETIL.largo, 2.6, 3.3],
    en: [0, 1.3, 0],
    color: TINTAS.azul,
  },
  {
    caja: [PRETIL.largo, 1.1, 4.4],
    en: [0, PRETIL.alto, 0],
    color: TONO.barro,
  },
];

const CENEFA = { alto: 0.115, w: 9, pasos: 9, tiembla: [-2, 2] };
/** Abajo, la barda de la portada lleva su zoclo de azulejo.
 * @type {NonNullable<Acabado["barda"]["encima"]>} */
function zoclo(g, w, h) {
  const alto = h * CENEFA.alto;
  const r = azar(CENEFA.w);
  g.fillStyle = TINTAS.papel;
  g.fillRect(0, h - alto, w, alto);
  const n = Math.round(w / alto);
  const paso = w / n;
  for (let i = 0; i < n; i++) {
    if (i % 2) {
      g.fillStyle = TINTAS.azul;
      g.fillRect(i * paso, h - alto, paso, alto);
    }
    en(g, (i + 1 / 2) * paso, h - alto / 2, paso / AZULEJO.lado, () =>
      talavera(g, !(i % 2)),
    );
    g.fillStyle = TINTA;
    g.fillRect(i * paso, h - alto, CENEFA.w / 2, alto);
  }
  trazo(
    g,
    lista(CENEFA.pasos, (i) => [
      (i * w) / (CENEFA.pasos - 1),
      h - alto + rango(r, CENEFA.tiembla),
    ]),
    CENEFA.w,
    TINTA,
    1,
  );
}

/** @type {Acabado} */
export const AZOTEA = {
  suelo: { repite: 7, loseta: tabiques, circulo: patiecito },
  borde: [TONO.barro, TINTAS.papel],
  surco: BARRO.base,
  barda: {
    rayos: CIELO.azotea.rayos,
    pelado: [BARRO.claro, BARRO.vivo],
    ladrillo: true,
    encima: zoclo,
  },
  telon: ciudad,
  alcance: 60,
  mesa: [
    { que: PARAPETO, en: [0, -59] },
    { que: ROPA, en: [3, -50], gira: [0, 0.05, 0] },
    { que: TINACO, en: [-62, -44], escala: 1.15 },
    { que: TINACO, en: [96, -46], escala: 1.15 },
    { que: NOPAL, en: [25, -43], gira: [0, 0.2, 0] },
    { que: GERANIO, en: [33, -40] },
    { que: cubeta(TINTAS.oro), en: [-27, -42], gira: [0, 0.5, 0] },
    { que: PAPALOTE, en: [54, -44, 1.6], gira: [-0.5, -0.3, 0.3] },
    { que: VARILLAS, en: [70, -40], gira: [0, 0.3, 0] },
    { que: VARILLAS, en: [-92, -30], gira: [0, 0.7, 0] },
    { que: NOPAL, en: [-56, 4], gira: [0, 0.6, 0] },
    { que: GERANIO, en: [-60, 14] },
    { que: GERANIO, en: [60, -4] },
    { que: cubeta(TINTAS.oro), en: [62, 12], gira: [0, -0.6, 0] },
    { que: pinza(TONO.palo), en: [-16, -40.5], gira: [0, 0.4, 0] },
    { que: pinza(TINTAS.rojo), en: [-8, -42], gira: [0, -0.8, 0] },
    { que: pinza(TONO.palo), en: [11, -41], gira: [0, 0.9, 0] },
    { que: pinza(TONO.palo), en: [15, 43], gira: [0, -0.5, 0] },
    { que: pinza(TINTAS.oro), en: [-16, 42], gira: [0, 0.8, 0] },
    { que: pinza(TINTAS.rojo), en: [-22, 38], gira: [0, 0.1, 0] },
    { que: pinza(TONO.palo), en: [43, 10], gira: [0, 1.3, 0] },
  ],
  portada: [
    { que: NOPAL, en: [-5.8, -5.6], gira: [0, 0.2, 0], escala: 0.52 },
    { que: GERANIO, en: [9.2, -6], escala: 0.62 },
    { que: pinza(TINTAS.rojo), en: [6, 2.8], gira: [0, 0.6, 0], escala: 0.6 },
    { que: pinza(TONO.palo), en: [-5, 3.8], gira: [0, -0.5, 0], escala: 0.6 },
  ],
};
