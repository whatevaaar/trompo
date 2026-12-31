// La losa de la azotea, donde se pelea sin bordo (ADR 0026): al centro, losa
// rosa; hacia la orilla, grava suelta; y el filo, amarillo de banqueta.
import { rango } from "../base/rng.js";
import { BARRANCO } from "../fisica/relieve.js";
import {
  BARRO,
  MADERA,
  TINTA,
  TINTAS,
  aguada,
  azul,
  medio,
  oro,
  papel,
  tinta,
} from "../piezas/tintas.js";
import { disco, polar, VUELTA } from "./lienzo.js";
import { aro, filo, orillas } from "./orillas.js";
import { grieta, mancha, piedrita, trazo } from "./plumilla.js";
import { en, puntos, sello, TINTERO } from "./telon.js";
import { AZULEJO, talavera } from "./talavera.js";
import { LOSETA } from "./terreno.js";
/** @import { Azar } from "../base/rng.js" */
/** @import { G, P } from "./lienzo.js" */
/** @import { Suelo } from "./terreno.js" */
/** @import { Vacio } from "./vacio.js" */

const R = /** @type {{ radio: number }} */ (BARRANCO.filo).radio;
const SUELTO = /** @type {{ desde: number }} */ (BARRANCO.franja).desde;
// Radio (cm) y cuánto tiembla la mano. La grava empieza justo donde frena.
const ORILLA = {
  fuera: [R + 1, 0],
  filo: [R - 1, 0.08],
  grava: [SUELTO, 0.3],
};
const o = orillas(ORILLA);
const LOSA = {
  color: BARRO.rosado,
  cuadro: { lado: 7.6, veces: 7, chueco: 0.15 },
  junta: { w: 0.3, color: BARRO.junta },
  manchas: { n: 16, q: 15, tam: [1.4, 3.6], tonos: [BARRO.rosa, BARRO.palido] },
  grietas: [
    [10, 0.8, 7],
    [12, 3.4, 6],
  ],
  grieta: { gira: 2.5, w: 0.24, color: BARRO.base },
};
const GRAVA = {
  color: BARRO.vivo,
  // Manchas de abajo y, encima, las piedritas.
  manchas: { n: 40, tam: [0.8, 2], color: BARRO.base },
  piedras: {
    n: 340,
    tam: [0.16, 0.5],
    aire: 0.6,
    tonos: [papel.sombra, MADERA.palida, BARRO.claro, BARRO.hondo],
  },
  // Las que ya se corrieron hacia adentro.
  sueltas: { n: 26, hasta: 2.4, tam: [0.14, 0.3] },
  respira: 60,
};
/** Amarillo de banqueta, con lo que ya se despintó. */
const FILO = { color: TINTAS.oro, gasta: { n: 34, tam: [0.15, 0.5] } };

/** @type {Suelo["circulo"]} */
export function* techo(g, r) {
  aro(g, o.fuera, null, FILO.color);
  const { gasta } = FILO;
  for (let i = 0; i < gasta.n; i++) {
    const [x, y] = polar(rango(r, [ORILLA.filo[0], R]), r() * VUELTA);
    mancha(g, r, x, y, rango(r, gasta.tam), oro.sombra);
  }
  aro(g, o.filo, null, GRAVA.color);
  yield;
  yield* grava(g, r);
  aro(g, o.grava, null, LOSA.color);
  yield;
  losa(g, r);
  filo(g, r, o.grava, TINTERO.fino);
  const { sueltas, piedras } = GRAVA;
  for (let i = 0; i < sueltas.n; i++) {
    const q = SUELTO - r() * r() * sueltas.hasta;
    const [x, y] = polar(q, r() * VUELTA);
    piedrita(g, r, x, y, rango(r, sueltas.tam), piedras.tonos[i % 2]);
  }
  filo(g, r, o.filo, TINTERO.fino);
}
/** @type {Suelo["circulo"]} */
function* grava(g, r) {
  const { manchas, piedras, respira } = GRAVA;
  const { aire, tonos } = piedras;
  const entre = [SUELTO, ORILLA.filo[0] - aire];
  for (let i = 0; i < manchas.n; i++) {
    const [x, y] = polar(rango(r, entre), r() * VUELTA);
    mancha(g, r, x, y, rango(r, manchas.tam), manchas.color);
  }
  for (let i = 0; i < piedras.n; i++) {
    const [x, y] = polar(rango(r, entre), r() * VUELTA);
    piedrita(g, r, x, y, rango(r, piedras.tam), tonos[i % tonos.length]);
    if (i % respira === 0) yield;
  }
}
/** Donde se pelea: losa rosa, lavada por el sol. @type {(g: G, r: Azar) => void} */
function losa(g, r) {
  const { cuadro, junta, manchas, grietas, grieta: raja } = LOSA;
  g.save();
  g.beginPath();
  g.arc(0, 0, SUELTO, 0, VUELTA);
  g.clip();
  for (let i = 0; i < manchas.n; i++) {
    const [x, y] = polar(Math.sqrt(r()) * manchas.q, r() * VUELTA);
    mancha(g, r, x, y, rango(r, manchas.tam), manchas.tonos[i % 2]);
  }
  for (let i = 0; i < cuadro.veces; i++) {
    const c = (i - (cuadro.veces - 1) / 2) * cuadro.lado;
    /** @type {P[]} */
    const pts = [
      [c, -SUELTO],
      [c + cuadro.chueco, 0],
      [c, SUELTO],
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
  g.restore();
}

const MURO = {
  color: papel.base,
  // De abajo hasta aquí (cm) lo va tapando la sombra.
  sombra: { alto: 74, paso: 2.6, color: azul.sombra, piso: 16 },
  alero: { alto: 3.2, color: tinta.luz, cubre: 70 },
  pisos: [10, 30, 50, 70],
  // En partes del ancho.
  lados: [0.25, 0.75],
  ventana: { w: 8, h: 11, marco: 1, luz: 3.4 },
  // Cada cuántas hay una con luz.
  prende: 3,
  repisa: { w: 11, h: 1.3 },
  raya: { cada: 20, desde: 24.5, h: 1.2 },
};
/** La fachada: arriba le pega el sol y abajo ya es de noche.
 * @type {Vacio["muro"]["pinta"]} */
function fachada(g, w, h) {
  const { sombra, alero, pisos, lados, ventana: v, repisa, raya } = MURO;
  g.fillStyle = MURO.color;
  g.fillRect(0, 0, w, h);
  for (let y = raya.desde; y < h; y += raya.cada)
    sello(g, `M-1 ${y} H${w + 1} v${raya.h} H-1Z`, TINTAS.rojo, TINTERO.hilo);
  for (const y of pisos)
    lados.forEach((k, i) =>
      en(g, w * k, y, 1, () => {
        const [a, b] = [v.w / 2, v.h];
        const hoja = (y + i) % MURO.prende ? TINTAS.azul : TINTAS.oro;
        const { marco } = v;
        const fuera = `M${-a - marco} ${-marco} H${a + marco} V${b} H${-a - marco}Z`;
        sello(g, fuera, TINTAS.papel, TINTERO.medio);
        sello(g, `M${-a} 0 H${a} V${b} H${-a}Z`, TINTA, 0);
        const vidrio = `M${-a} 0 H-.4 V${v.luz} H${-a}Z M.4 0 H${a} V${v.luz} H.4Z`;
        sello(g, vidrio, hoja, 0);
        const abajo = `M${-repisa.w / 2} ${b} h${repisa.w} v${repisa.h} h${-repisa.w}Z`;
        sello(g, abajo, TINTAS.rojo, TINTERO.fino);
      }),
    );
  g.fillStyle = sombra.color;
  g.fillRect(0, h - sombra.piso, w, sombra.piso);
  const caja = [0, h - sombra.piso, w, sombra.alto - sombra.piso];
  puntos(g, caja, sombra.paso, sombra.color);
  g.fillStyle = aguada(alero.color, alero.cubre);
  g.fillRect(0, 0, w, alero.alto);
}
const CANTO = { junta: 0.3, tinta: 0.34 };
/** El grueso de la losa: una hilera de azulejo.
 * @type {Vacio["canto"]["pinta"]} */
function azulejos(g, w, h) {
  const lado = w / 2;
  for (const i of [0, 1]) {
    g.fillStyle = i ? TINTAS.azul : TINTAS.papel;
    g.fillRect(i * lado, 0, lado, h);
    en(g, (i + 1 / 2) * lado, h / 2, h / AZULEJO.lado, () => talavera(g, !i));
    g.fillStyle = TINTA;
    g.fillRect(i * lado, 0, CANTO.junta, h);
  }
  g.fillRect(0, 0, w, CANTO.tinta);
  g.fillRect(0, h - CANTO.tinta, w, CANTO.tinta);
}
/** @type {Vacio} */
export const LADOS = {
  canto: { cm: [6, 3], px: [256, 128], pinta: azulejos },
  muro: { cm: [33, 95], px: [512, 1474], pinta: fachada },
};

// Una manzana vista desde arriba, en cm: calles que se cruzan y, adentro, los
// techos y patios. Todo en sombra: allá abajo ya no pega el sol.
const MANZANA = {
  calle: medio(tinta.luz, azul.sombra),
  banqueta: { en: 13, color: medio(azul.luz, tinta.luz), w: 1.4 },
  raya: { cada: 5, largo: 2.6, w: 0.6, color: azul.luz },
  // x, y, ancho, alto y color de cada techo.
  techos: [
    [15, 15, 18, 15, azul.base],
    [35, 15, 17, 22, medio(azul.base, azul.luz)],
    [15, 32, 11, 20, medio(azul.base, tinta.luz)],
    [28, 39, 24, 13, medio(tinta.luz, azul.luz)],
  ],
  azoteas: 0.9,
  arbol: { en: [30, 34.5], q: 2.6, color: medio(TINTAS.azul, tinta.base) },
  // Los vochos: x, y y hacia dónde van.
  vochos: [
    [4, 22, 0],
    [9, 41, 0],
    [27, 9, 1],
    [46, 4, 1],
  ],
  vocho: { w: 3.2, largo: 5.6, colores: [TINTAS.oro, TINTAS.papel] },
};
/** @type {Suelo["loseta"]} */
export function* manzana(g) {
  const lado = LOSETA;
  const { calle, banqueta: b, raya, techos, arbol, vochos, vocho } = MANZANA;
  g.fillStyle = calle;
  g.fillRect(0, 0, lado, lado);
  g.fillStyle = raya.color;
  for (let k = b.en + 1; k < lado; k += raya.cada) {
    g.fillRect(b.en / 2, k, raya.w, raya.largo);
    g.fillRect(k, b.en / 2, raya.largo, raya.w);
  }
  const fuera = lado - b.en;
  sello(g, `M${b.en} ${b.en} h${fuera} v${fuera} h${-fuera}Z`, b.color);
  yield;
  for (const [x, y, w, h, color] of techos) {
    const caja = `M${x} ${y} h${w} v${h} h${-w}Z`;
    sello(g, caja, /** @type {string} */ (color));
    const m = MANZANA.azoteas;
    const [ax, ay] = [Number(x) + m, Number(y) + m];
    const [aw, ah] = [Number(w) - 2 * m, Number(h) - 2 * m];
    sello(g, `M${ax} ${ay} h${aw} v${ah} h${-aw}Z`, null, TINTERO.hilo);
  }
  disco(g, arbol.en[0], arbol.en[1], arbol.q, TINTA);
  disco(g, arbol.en[0], arbol.en[1], arbol.q - TINTERO.medio, arbol.color);
  vochos.forEach(([x, y, gira], i) => {
    g.save();
    g.translate(x, y);
    if (gira) g.rotate(Math.PI / 2);
    const { w, largo, colores } = vocho;
    g.beginPath();
    g.roundRect(-w / 2, -largo / 2, w, largo, w / 2);
    g.fillStyle = colores[i % 2];
    g.fill();
    g.lineWidth = TINTERO.medio;
    g.strokeStyle = TINTA;
    g.stroke();
    g.fillStyle = TINTA;
    g.fillRect(-w / 2 + 1, -1, w - 2, 1);
    g.restore();
  });
}
