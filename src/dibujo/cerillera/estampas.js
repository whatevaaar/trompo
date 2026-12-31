// La estampa de cada lugar, como etiqueta de cerillos: se escoge por el dibujo.
// Son trazos de SVG: se ven igual en cualquier pantalla y casi no pesan.
import {
  BARRO,
  MADERA,
  ARENA,
  TINTA,
  TINTAS,
  cuarto,
  medio,
  azul,
  nopal,
  papel,
  rojo,
  rosa,
} from "../../piezas/tintas.js";
/** @import { Escenario } from "../../piezas/escenarios.js" */

const SVG = "http://www.w3.org/2000/svg";

/** Un trazo: su camino, su color y el grueso de su tinta (0, sin ella).
 * @typedef {[string, string, number?]} Trazo */
const CENTRO = [36, 42];
/** Un círculo acostado: ancho y alto. @type {(radios: number[], en?: number[]) => string} */
const ovalo = ([rx, ry], [x, y] = CENTRO) => {
  const arco = `A${rx} ${ry} 0 1 1`;
  return `M${x - rx} ${y} ${arco} ${x + rx} ${y} ${arco} ${x - rx} ${y}Z`;
};
const RADIOS = [
  [33, 11.5],
  [25, 8.4],
  [21, 6.6],
];
const [FUERA, BORDE, DENTRO] = RADIOS.map((r) => ovalo(r));
// La losa de la azotea va más arriba, para que se le vea lo hondo.
const LOSA = {
  en: [36, 22],
  radios: [
    [17, 7.4],
    [15, 6.3],
    [11, 4.4],
  ],
};
const [FILO, GRAVA, PISO] = LOSA.radios.map((r) => ovalo(r, LOSA.en));

/** `ruedo`: su círculo con bordo; la azotea no tiene, y dibuja su losa.
 * @type {Record<Escenario, { fondo: string, trazos: Trazo[], ruedo?: { aro: string, bordo: string[], piso: string } }>} */
const ESTAMPAS = {
  patio: {
    fondo: ARENA.suelo,
    trazos: [
      ["M0 0H72V20H0Z", TINTAS.oro, 0],
      ["M0 16H72V28H0Z", medio(rojo.sombra, rojo.base), 0],
      ["M0 16H72 M0 28H72", "none"],
      ["M28 28V3H44V28Z", TINTAS.papel],
      ["M31 28V6H41V28Z", TINTAS.azul],
      ["M36 28V6 M31 16H41", "none", 1],
      ["M7 12 L18 10 L20 28 L9 30Z", TINTAS.rojo],
      ["M9.6 18 L16.8 16.7 L17.8 25.6 L10.7 26.9Z", TINTAS.oro],
      [
        "M46 -2 Q46 7 52 7 Q51 14 57 14 Q58 23 63 21 Q68 20 67 13 Q74 12 74 -2Z",
        rosa.base,
      ],
      [
        "M53 2h.1 M60 4h.1 M67 3h.1 M57 9h.1 M63 11h.1 M69 8h.1 M62 17h.1",
        "none",
        2.4,
      ],
    ],
    ruedo: {
      aro: TINTAS.rojo,
      bordo: [TINTAS.oro, TINTAS.papel],
      piso: ARENA.ruedo,
    },
  },
  carpinteria: {
    fondo: MADERA.oscura,
    trazos: [
      ["M0 0H72V26H0Z", MADERA.honda, 0],
      ["M14 0V26 M29 0V26 M44 0V26 M59 0V26 M0 26H72", "none"],
      ["M10 52 L20 26 M62 52 L52 26", "none", 1],
      [
        "M22 21 L62 11 L62 16.6 L58 16.6 L57 18.6 L53 18 L52 20 L48 19.4 L47 21.4 L43 20.8 L42 22.8 L38 22.2 L37 24.2 L33 23.6 L32 25.6 L24 26Z",
        cuarto(papel.luz, azul.luz),
      ],
      ["M25 16 L12 15 Q7 18 9 27 L15 29 L18 25.6 L25 27Z", TINTAS.rojo],
      ["M13.6 19.4 L19.6 19.6 L19 23 L13.6 23.4Z", MADERA.honda],
    ],
    ruedo: {
      aro: MADERA.vieja,
      bordo: [MADERA.clara, MADERA.parda],
      piso: MADERA.palida,
    },
  },
  cancha: {
    fondo: cuarto(nopal.base, nopal.luz),
    trazos: [
      ["M0 0H72V26H0Z", TINTAS.rojo, 0],
      ["M0 21H72V26H0Z", nopal.base, 0],
      ["M0 26H72", "none"],
      [
        "M17 28V9 M23 28V9 M29 28V9 M35 28V9 M41 28V9 M47 28V9 M53 28V9 M59 28V9 M12 13H62 M12 18H62 M12 23H62",
        "none",
        0.9,
      ],
      ["M9 30V5H63V30H60V8H12V30Z", TINTAS.papel],
      ["M52 26 A7 7 0 1 1 66 26 A7 7 0 1 1 52 26Z", TINTAS.papel],
      ["M59 22.6 L62.2 25 L61 28.8 H57 L55.8 25Z", TINTA, 0],
      [
        "M59 22.6V19 M62.2 25 L66 24 M61 28.8 L63 32 M57 28.8 L55 32 M55.8 25 L52 24",
        "none",
        1,
      ],
    ],
    ruedo: {
      aro: medio(azul.sombra, azul.base),
      bordo: [TINTAS.rojo, TINTAS.papel],
      piso: nopal.luz,
    },
  },
  azotea: {
    fondo: azul.sombra,
    trazos: [
      ["M0 0H72V16H0Z", MADERA.clara, 0],
      ["M42 7 A6 6 0 1 1 54 7 A6 6 0 1 1 42 7Z", TINTAS.papel],
      ["M10 16 L29 2 L37 2 L58 16Z", medio(azul.base, azul.luz)],
      [
        "M23.6 6 L29 2 L37 2 L43 6 L38.6 8 L34.6 5.4 L29.4 8.4Z",
        TINTAS.papel,
        1,
      ],
      // Las casas de abajo: quedan lejos.
      ["M0 16H14V20H58V14H72V52H0Z", azul.base],
      ["M3 26H9 M3 34H9 M3 42H9 M63 26H69 M63 34H69 M63 42H69", "none", 3],
      ["M23 26V54H49V26Z", TINTAS.papel],
      ["M28 35.5H33V42H28Z M39 35.5H44V42H39Z", TINTAS.azul, 1],
      ["M19 22V25 A17 7.4 0 0 0 53 25V22Z", BARRO.hondo],
      [FILO, TINTAS.oro],
      [GRAVA, BARRO.vivo, 1],
      [PISO, BARRO.rosado, 1],
    ],
  },
};

/** @type {(nombre: string, pone: Record<string, string | number>) => SVGElement} */
function nodo(nombre, pone) {
  const e = document.createElementNS(SVG, nombre);
  for (const [k, v] of Object.entries(pone)) e.setAttribute(k, String(v));
  return e;
}
const TRAZO = { grueso: 1.6, tacos: "4.6 4.6", bordo: 3.4, orilla: 5.6 };
/** @type {(id: Escenario) => SVGElement} */
function estampa(id) {
  const { fondo, trazos, ruedo } = ESTAMPAS[id];
  const svg = nodo("svg", {
    viewBox: "0 0 72 52",
    preserveAspectRatio: "xMidYMid slice",
    "aria-hidden": "true",
    "stroke-linejoin": "round",
    "stroke-linecap": "butt",
  });
  /** @type {(d: string, fill: string, stroke: string, w: number, mas?: Record<string, string>) => void} */
  const pon = (d, fill, stroke, w, mas) =>
    svg.append(nodo("path", { d, fill, stroke, "stroke-width": w, ...mas }));
  pon("M0 0H72V52H0Z", fondo, "none", 0);
  for (const [d, fill, w = TRAZO.grueso] of trazos)
    pon(d, fill, w ? TINTA : "none", w);
  if (!ruedo) return svg;
  const { aro, bordo, piso } = ruedo;
  pon(FUERA, aro, TINTA, TRAZO.grueso);
  // El bordo: un color parejo y, encima, los tacos del otro.
  pon(BORDE, piso, TINTA, TRAZO.orilla);
  pon(BORDE, "none", bordo[1], TRAZO.bordo);
  pon(BORDE, "none", bordo[0], TRAZO.bordo, {
    "stroke-dasharray": TRAZO.tacos,
  });
  pon(DENTRO, "none", TINTAS.papel, 1);
  return svg;
}

const IMAGEN = { width: 576, height: 416 };
/** @type {Map<Escenario, HTMLImageElement>} */
const imagenes = new Map();
/** Las estampas como imagen, para pegarlas en lo que se pinta. Primero hay que
 * cargarlas. @type {(id: Escenario) => HTMLImageElement} */
export const imagenDe = (id) =>
  /** @type {HTMLImageElement} */ (imagenes.get(id));
/** @type {() => Promise<void>} */
export async function cargaEstampas() {
  const ids = /** @type {Escenario[]} */ (Object.keys(ESTAMPAS));
  await Promise.all(
    ids.map(async (id) => {
      const svg = estampa(id);
      for (const [k, v] of Object.entries(IMAGEN)) svg.setAttribute(k, `${v}`);
      const im = new Image();
      const escrito = new XMLSerializer().serializeToString(svg);
      im.src = `data:image/svg+xml,${encodeURIComponent(escrito)}`;
      await im.decode();
      imagenes.set(id, im);
    }),
  );
}
