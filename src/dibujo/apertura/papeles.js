// Lo pintado de la apertura (ADR 0044): el cartón, la etiqueta que escribió tu abuelo, los
// timbres, el periódico y la cajita. En cm, y con el azar fijo, para que salga siempre igual.
import { lista } from "../../base/num.js";
import { azar, rango } from "../../base/rng.js";
import {
  MADERA,
  TINTA,
  TINTAS,
  aguada,
  azul,
  cuarto,
  nopal,
  oro,
  papel,
  rojo,
  tinta,
} from "../../piezas/tintas.js";
import { FUENTES, rotula } from "../letras.js";
import { disco, rayos } from "../lienzo.js";
import { mancha, raya, trazo } from "../plumilla.js";
import { en, puntos, sello } from "../telon.js";
/** @import { G, P } from "../lienzo.js" */
/** @import { Dibuja } from "../cerillera/cosas.js" */

const MANO = '"Cedarville Cursive", "Oleo Script Swash Caps", cursive';
/** La letra de tu abuelo. @type {(cm: number) => string} */
const suLetra = (cm) => `${cm}px ${MANO}`;

const CARTON = {
  color: MADERA.media,
  onda: { paso: 0.34, w: 0.07, color: aguada(MADERA.oscura, 32) },
  manchas: { n: 5, q: [0.5, 1.6], color: aguada(MADERA.tostada, 45) },
  rayas: { n: 16, largo: [0.8, 3], w: 0.07 },
  orilla: { paso: 0.42, alto: 2.4, color: aguada(MADERA.oscura, 70) },
};
/** Cartón corrugado, maltratado por el viaje. @type {(semilla: number) => Dibuja} */
export const carton = (semilla) => (g, w, h) => {
  const r = azar(semilla);
  const { onda, manchas, rayas, orilla } = CARTON;
  g.fillStyle = CARTON.color;
  g.fillRect(0, 0, w, h);
  for (let i = 0; i < manchas.n; i++)
    mancha(g, r, r() * w, r() * h, rango(r, manchas.q), manchas.color);
  for (let x = 0; x < w; x += onda.paso)
    raya(g, x, 0, Math.PI / 2, h, onda.w, onda.color);
  puntos(g, [0, h, w, orilla.alto], orilla.paso, orilla.color);
  for (let i = 0; i < rayas.n; i++)
    raya(g, r() * w, r() * h, r() * 1, rango(r, rayas.largo), rayas.w);
};

const TIMBRE = { w: 2.3, h: 2.8, diente: 0.14, paso: 0.36, orilla: 0.24 };
/** Un timbre de correo, con su orilla picada.
 * @type {(g: G, donde: number[], fondo: string, dentro: (g: G, w: number, h: number) => void) => void} */
function timbre(g, [x, y, a], fondo, dentro) {
  const { w, h, diente, paso, orilla } = TIMBRE;
  g.save();
  g.translate(x, y);
  g.rotate(a);
  g.fillStyle = TINTA;
  g.fillRect(-diente, -diente, w + 2 * diente, h + 2 * diente);
  g.fillStyle = papel.luz;
  g.fillRect(0, 0, w, h);
  for (let i = 0; i * paso <= w; i++)
    for (const q of [0, h]) disco(g, i * paso, q, diente, papel.luz);
  for (let i = 0; i * paso <= h; i++)
    for (const q of [0, w]) disco(g, q, i * paso, diente, papel.luz);
  const [b, c] = [w - 2 * orilla, h - 2 * orilla];
  g.beginPath();
  g.rect(orilla, orilla, b, c);
  g.clip();
  g.translate(w / 2, h / 2);
  rayos(g, h, fondo, cuarto(fondo, TINTA), 9 + 1);
  dentro(g, b, c);
  g.restore();
}
const TROMPITO =
  "M-.24 -.8H.24V-.6Q.86 -.5 .8 0 .7 .46 .16 .74L0 1 -.16 .74Q-.7 .46 -.8 0 -.86 -.5 -.24 -.6Z";
const TIMBRES = {
  en: [
    [9.7, 0.5, 0.05],
    [9.5, 3.7, -0.07],
  ],
  linea: 0.12,
};
/** Lo que tiznó el del correo. */
const SELLADO = {
  en: [8.7, 3.4],
  radios: [1.5, 1.1],
  w: 0.13,
  ondas: [0, 0.5, 1],
  color: aguada(TINTA, 82),
};
/** @type {(g: G) => void} */
function sellado(g) {
  const { en: donde, radios, w, ondas, color } = SELLADO;
  const [x, y] = donde;
  g.strokeStyle = color;
  g.lineWidth = w;
  for (const q of radios) {
    g.beginPath();
    g.arc(x, y, q, 0, 2 * Math.PI);
    g.stroke();
  }
  for (const corre of ondas) {
    /** @type {P[]} */
    const pts = lista(12, (i) => [
      x + 1 + i * 0.3,
      y - 0.5 + corre + Math.sin(i * 1.5) * 0.13,
    ]);
    trazo(g, pts, 2 * w, color, 1);
  }
}
const ETIQUETA = {
  en: [0.45, 1.25],
  mide: [8.1, 5.9],
  gira: -0.035,
  linea: 0.16,
  lineas: [
    { y: 1.2, px: 1.05, dice: "De: tu abuelo", suya: true },
    { y: 2.65, px: 1.12, dice: "Para: mi nieto", suya: false },
    { y: 3.95, px: 0.86, dice: "Calle Norte 12, int. 4", suya: false },
    { y: 5.1, px: 0.86, dice: "Lejos de la cuadra", suya: false },
  ],
  margen: 0.5,
  raya: 0.05,
};
/** El frente del paquete: a quién, de quién y por dónde vino. @type {Dibuja} */
export const frente = (g, w, h) => {
  carton(4)(g, w, h);
  const { en: donde, mide, gira, linea, lineas, margen } = ETIQUETA;
  const [a, b] = mide;
  g.save();
  g.translate(donde[0], donde[1]);
  g.rotate(gira);
  g.fillStyle = aguada(tinta.sombra, 55);
  g.fillRect(0.2, 0.24, a, b);
  g.fillStyle = papel.luz;
  g.fillRect(0, 0, a, b);
  puntos(g, [0, b, a, 1.4], 0.36, aguada(papel.sombra, 90));
  g.strokeStyle = TINTA;
  g.lineWidth = linea;
  g.strokeRect(0, 0, a, b);
  g.fillStyle = TINTA;
  g.textBaseline = "alphabetic";
  g.textAlign = "left";
  for (const { y, px, dice, suya } of lineas) {
    g.font = suya ? suLetra(px) : FUENTES.manuscrita(px);
    g.fillText(dice, margen, y, a - 2 * margen);
    raya(g, margen, y + 0.24, 0, a - 2 * margen, ETIQUETA.raya);
  }
  g.restore();
  const { linea: fina } = TIMBRES;
  timbre(g, TIMBRES.en[0], rojo.base, (q) =>
    sello(q, TROMPITO, TINTAS.oro, fina),
  );
  timbre(g, TIMBRES.en[1], nopal.base, (q) => {
    disco(q, 0, 0, 0.78, TINTA);
    disco(q, 0, 0, 0.66, TINTAS.papel);
    disco(q, 0, 0, 0.36, rojo.base);
  });
  sellado(g);
};

/** La carta doblada, como viene en la caja. @type {Dibuja} */
export const doblada = (g, w, h) => {
  g.fillStyle = papel.luz;
  g.fillRect(0, 0, w, h);
  for (let y = 0.7; y < h; y += 0.55)
    raya(g, 0, y, 0, w, 0.05, aguada(azul.luz, 90));
  puntos(g, [0, h, w, 1.2], 0.3, aguada(papel.sombra, 90));
  raya(g, 0, h / 2, 0, w, 0.16, MADERA.media);
  g.fillStyle = TINTA;
  g.font = suLetra(1.05);
  g.textAlign = "center";
  g.fillText("Para mi nieto", w / 2, h * 0.42, w - 1);
  g.strokeStyle = TINTA;
  g.lineWidth = 0.2;
  g.strokeRect(0, 0, w, h);
};

const DIARIO = {
  renglon: 0.3,
  columnas: 4,
  w: 0.1,
  titulos: [
    { x: 0.28, y: 0.1, dice: "LA CUADRA" },
    { x: 0.72, y: 0.47, dice: "GANÓ EL ZURDO" },
    { x: 0.3, y: 0.83, dice: "¡SE ARMÓ LA RETA!" },
  ],
};
/** El periódico en que lo envolvió: noticias de la cuadra. @type {Dibuja} */
export const diario = (g, w, h) => {
  const r = azar(7);
  g.fillStyle = cuarto(papel.base, papel.sombra);
  g.fillRect(0, 0, w, h);
  const { renglon, columnas, titulos } = DIARIO;
  const c = w / columnas;
  for (let k = 0; k < columnas; k++)
    for (let y = renglon; y < h; y += renglon)
      raya(
        g,
        k * c + 0.2,
        y,
        0,
        (c - 0.4) * rango(r, [0.7, 1]),
        DIARIO.w,
        aguada(tinta.luz, 80),
      );
  for (const { x, y, dice } of titulos) {
    g.fillStyle = papel.base;
    g.fillRect(x * w - c, y * h - 0.9, 2 * c, 1.8);
    g.fillStyle = TINTA;
    g.font = FUENTES.bloque(1.1);
    g.textAlign = "center";
    g.textBaseline = "middle";
    g.fillText(dice, x * w, y * h, 2 * c - 0.4);
  }
};

/** La tapa de la cajita de cerillos. @type {Dibuja} */
export const cajetilla = (g, w, h) => {
  g.save();
  g.translate(w / 2, h * 0.44);
  rayos(g, w, TINTAS.oro, rojo.base, 24);
  disco(g, 0, 0, h * 0.34, TINTA);
  disco(g, 0, 0, h * 0.31, TINTAS.papel);
  g.scale(h * 0.24, h * 0.24);
  sello(g, TROMPITO, TINTAS.azul, 0.14);
  g.restore();
  g.fillStyle = azul.sombra;
  g.fillRect(0, h * 0.72, w, h * 0.28);
  rotula(g, "La cuadra", w / 2, h * 0.86, {
    letra: "bloque",
    px: 1,
    ancho: w * 0.84,
    cara: TINTAS.papel,
    grueso: 0.1,
    fondo: 0.1,
  });
  g.strokeStyle = TINTAS.papel;
  g.lineWidth = 0.14;
  g.strokeRect(0.24, 0.24, w - 0.48, h - 0.48);
};
/** Con qué se raspa. @type {Dibuja} */
export const lija = (g, w, h) => {
  g.fillStyle = rojo.sombra;
  g.fillRect(0, 0, w, h);
  for (let y = 0; y < h; y += 0.26)
    for (let x = 0; x < w; x += 0.26)
      disco(g, x + (y % 0.52 ? 0.13 : 0), y, 0.07, TINTA);
};
/** El anuncio de la tienda. @type {Dibuja} */
export const letrero = (g, w, h) => {
  g.fillStyle = TINTAS.oro;
  g.fillRect(0, 0, w, h);
  en(g, 0, 0, 1, () => {
    g.strokeStyle = TINTA;
    g.lineWidth = 0.5;
    g.strokeRect(0, 0, w, h);
  });
  rotula(g, "Tiendita", w / 2, h * 0.52, {
    letra: "bloque",
    px: 2.8,
    ancho: w * 0.86,
    cara: TINTAS.papel,
    grueso: 0.32,
    fondo: 0.3,
  });
};
/** La guía: rayas de mecate torcido. @type {Dibuja} */
export const mecate = (g, w, h) => {
  g.fillStyle = oro.base;
  g.fillRect(0, 0, w, h);
  g.fillStyle = papel.luz;
  g.beginPath();
  for (const [x, y] of [
    [0, 0],
    [w / 2, 0],
    [w, h],
    [w / 2, h],
  ])
    g.lineTo(x, y);
  g.fill();
  g.strokeStyle = MADERA.oscura;
  g.lineWidth = w * 0.1;
  g.beginPath();
  for (const x of [0, w / 2, -w / 2, w]) {
    g.moveTo(x, 0);
    g.lineTo(x + w / 2, h);
  }
  g.stroke();
};
