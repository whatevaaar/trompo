// La estampa de cada lugar, como etiqueta de cerillos: se escoge por el dibujo.
// Son trazos de SVG: se ven igual en cualquier pantalla y casi no pesan.
import { TINTA, TINTAS } from "../../piezas/tintas.js";
/** @import { Escenario } from "../../piezas/escenarios.js" */

const SVG = "http://www.w3.org/2000/svg";
const { rojo, oro, azul, papel } = TINTAS;

/** Un trazo: su camino, su color y el grueso de su tinta (0, sin ella).
 * @typedef {[string, string, number?]} Trazo */
const CENTRO = [36, 42];
/** Un círculo acostado: ancho y alto. @type {(radios: number[]) => string} */
const ovalo = ([rx, ry]) => {
  const [x, y] = CENTRO;
  const arco = `A${rx} ${ry} 0 1 1`;
  return `M${x - rx} ${y} ${arco} ${x + rx} ${y} ${arco} ${x - rx} ${y}Z`;
};
const RADIOS = [
  [33, 11.5],
  [25, 8.4],
  [21, 6.6],
];
const [FUERA, BORDE, DENTRO] = RADIOS.map(ovalo);

/** @type {Record<Escenario, { fondo: string, trazos: Trazo[], aro: string, bordo: string[], piso: string }>} */
const ESTAMPAS = {
  patio: {
    fondo: "#ac6a3a",
    trazos: [
      ["M0 0H72V20H0Z", oro, 0],
      ["M0 16H72V28H0Z", "#a9222b", 0],
      ["M0 16H72 M0 28H72", "none"],
      ["M28 28V3H44V28Z", papel],
      ["M31 28V6H41V28Z", azul],
      ["M36 28V6 M31 16H41", "none", 1],
      ["M7 12 L18 10 L20 28 L9 30Z", rojo],
      ["M9.6 18 L16.8 16.7 L17.8 25.6 L10.7 26.9Z", oro],
      [
        "M46 -2 Q46 7 52 7 Q51 14 57 14 Q58 23 63 21 Q68 20 67 13 Q74 12 74 -2Z",
        "#d6337f",
      ],
      [
        "M53 2h.1 M60 4h.1 M67 3h.1 M57 9h.1 M63 11h.1 M69 8h.1 M62 17h.1",
        "none",
        2.4,
      ],
    ],
    aro: rojo,
    bordo: [oro, papel],
    piso: "#edbd82",
  },
  carpinteria: {
    fondo: "#a05c28",
    trazos: [
      ["M0 0H72V26H0Z", "#7b401b", 0],
      ["M14 0V26 M29 0V26 M44 0V26 M59 0V26 M0 26H72", "none"],
      ["M10 52 L20 26 M62 52 L52 26", "none", 1],
      [
        "M22 21 L62 11 L62 16.6 L58 16.6 L57 18.6 L53 18 L52 20 L48 19.4 L47 21.4 L43 20.8 L42 22.8 L38 22.2 L37 24.2 L33 23.6 L32 25.6 L24 26Z",
        "#dbe4ec",
      ],
      ["M25 16 L12 15 Q7 18 9 27 L15 29 L18 25.6 L25 27Z", rojo],
      ["M13.6 19.4 L19.6 19.6 L19 23 L13.6 23.4Z", "#7b401b"],
    ],
    aro: "#6b3518",
    bordo: ["#e9b566", "#b56a30"],
    piso: "#f3cd8b",
  },
  cancha: {
    fondo: "#3f9273",
    trazos: [
      ["M0 0H72V26H0Z", rojo, 0],
      ["M0 21H72V26H0Z", "#2f7b60", 0],
      ["M0 26H72", "none"],
      [
        "M17 28V9 M23 28V9 M29 28V9 M35 28V9 M41 28V9 M47 28V9 M53 28V9 M59 28V9 M12 13H62 M12 18H62 M12 23H62",
        "none",
        0.9,
      ],
      ["M9 30V5H63V30H60V8H12V30Z", papel],
      ["M52 26 A7 7 0 1 1 66 26 A7 7 0 1 1 52 26Z", papel],
      ["M59 22.6 L62.2 25 L61 28.8 H57 L55.8 25Z", TINTA, 0],
      [
        "M59 22.6V19 M62.2 25 L66 24 M61 28.8 L63 32 M57 28.8 L55 32 M55.8 25 L52 24",
        "none",
        1,
      ],
    ],
    aro: "#2b57a8",
    bordo: [rojo, papel],
    piso: "#93cda4",
  },
  azotea: {
    fondo: "#b5432c",
    trazos: [
      ["M0 0H72V26H0Z", "#f7b066", 0],
      ["M37 14 A9 9 0 1 1 55 14 A9 9 0 1 1 37 14Z", papel],
      ["M20 26 L36 11 L42 11 L60 26Z", "#7f86b8"],
      [
        "M31.6 15 L36 11 L42 11 L46 14.6 L42.6 16.6 L39.6 14.4 L36 17Z",
        papel,
        1,
      ],
      ["M0 23H72V28H0Z", papel],
      ["M5 27V11 L8 7.6H15 L18 11V27Z", azul],
      ["M5 15H18 M5 19H18 M5 23H18", "none", 1],
      ["M22 9 Q46 14 72 7", "none"],
      [
        "M46 11.6 H49 L51 12.8 L53 11 H56 L60 14.4 L57.6 17 L56 16 V24 H47 V16 L45 17.4 L42.6 15Z",
        rojo,
      ],
      ["M62 9.8 L71 8.6 L71.4 20 L62.6 21Z", oro],
    ],
    aro: azul,
    bordo: ["#c4552f", papel],
    piso: "#f2b59a",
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
  const { fondo, trazos, aro, bordo, piso } = ESTAMPAS[id];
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
  pon(FUERA, aro, TINTA, TRAZO.grueso);
  // El bordo: un color parejo y, encima, los tacos del otro.
  pon(BORDE, piso, TINTA, TRAZO.orilla);
  pon(BORDE, "none", bordo[1], TRAZO.bordo);
  pon(BORDE, "none", bordo[0], TRAZO.bordo, {
    "stroke-dasharray": TRAZO.tacos,
  });
  pon(DENTRO, "none", papel, 1);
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
