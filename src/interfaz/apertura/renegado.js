// El Renegado, recién salido de la caja (ADR 0044): se le quita el polvo con el dedo y
// luego se le da la vuelta para hallarle los golpes. No dice de quién son.
import { lista } from "../../base/num.js";
import { GOLPES } from "../../piezas/renegado.js";
import { nodo } from "../pagina.js";
import { arrastra } from "./arrastra.js";

/** Cada foto (px) y en cuántas se le da la vuelta. */
export const FOTO = { lado: 420, vueltas: 36 };
const POLVO = {
  // El trapo (partes de la foto), y cuánto hay que limpiar para que lo demás se vaya.
  trapo: 0.11,
  basta: 0.72,
  cuadros: 18,
  motas: 260,
  mota: [1, 5],
};
const GIRA = {
  // Lo que hay que arrastrar para una vuelta, en partes del ancho.
  ancho: 1.1,
  // Qué tan de frente cuenta como verlo (partes de vuelta). El nombre de atrás queda en
  // la foto cero.
  cerca: 0.04,
  frente: 0.75,
};
/** Cómo vienen los puntos de una foto. */
const RGBA = { pasos: 4, opaco: 3 };
/** @typedef {keyof typeof GOLPES} Golpe */
const CUALES = /** @type {Golpe[]} */ (Object.keys(GOLPES));
/** De 0 a 1. @type {(k: number) => number} */
const vuelta = (k) => ((k % 1) + 1) % 1;
/** El golpe que queda de frente con esa vuelta, si hay.
 * @type {(k: number) => Golpe | undefined} */
export const deFrente = (k) =>
  CUALES.find((g) => {
    const d = vuelta(k - GIRA.frente - GOLPES[g]);
    return Math.min(d, 1 - d) < GIRA.cerca;
  });

/** El lienzo donde se ve una foto de la vuelta. */
function visor() {
  const lienzo = nodo("canvas", "");
  lienzo.width = lienzo.height = FOTO.lado;
  return { lienzo, g: lienzo.getContext("2d") };
}

/**
 * @param {object} on
 * @param {HTMLCanvasElement} on.fotos  todas, en cuadrícula
 * @param {() => void} on.limpio
 * @param {(g: Golpe, cuantos: number) => void} on.halla  uno que no había visto
 * @param {() => void} on.frota
 */
export function enLaMano({ fotos, limpio, halla, frota }) {
  const { lado, vueltas } = FOTO;
  const [abajo, arriba] = [visor(), visor()];
  arriba.lienzo.className = "polvo";
  const caja = nodo("div", "en-la-mano", abajo.lienzo, arriba.lienzo);
  caja.tabIndex = 0;
  caja.role = "button";
  caja.ariaLabel = "Límpialo";
  const columnas = Math.ceil(Math.sqrt(vueltas));
  let [k, desde] = [0, 0];
  let sucio = true;
  /** @type {Set<Golpe>} */
  const vistos = new Set();

  /** @type {(g: CanvasRenderingContext2D | null, n: number) => void} */
  function pon(g, n) {
    g?.clearRect(0, 0, lado, lado);
    // Cada foto sale del tamaño que cupo.
    const w = fotos.width / columnas;
    const h = fotos.height / Math.ceil(vueltas / columnas);
    const [x, y] = [(n % columnas) * w, Math.floor(n / columnas) * h];
    g?.drawImage(fotos, x, y, w, h, 0, 0, lado, lado);
  }
  function empolva() {
    const { g } = arriba;
    if (!g) return;
    pon(g, 0);
    const estilo = getComputedStyle(caja);
    g.globalCompositeOperation = "source-atop";
    g.fillStyle = estilo.getPropertyValue("--polvo");
    g.fillRect(0, 0, lado, lado);
    g.fillStyle = estilo.getPropertyValue("--mota");
    for (let i = 0; i < POLVO.motas; i++) {
      const [min, max] = POLVO.mota;
      g.beginPath();
      const r = min + Math.random() ** 2 * (max - min);
      g.arc(Math.random() * lado, Math.random() * lado, r, 0, Math.PI * 2);
      g.fill();
    }
    g.globalCompositeOperation = "destination-out";
  }
  /** Los lugares con polvo, en una cuadrícula. @type {Set<number>} */
  let faltan = new Set();
  let eran = 1;
  function cuenta() {
    const { cuadros } = POLVO;
    const paso = lado / cuadros;
    const d = arriba.g?.getImageData(0, 0, lado, lado).data;
    const hay = lista(cuadros * cuadros, (i) => i).filter((i) => {
      const x = Math.floor(((i % cuadros) + 1 / 2) * paso);
      const y = Math.floor((Math.floor(i / cuadros) + 1 / 2) * paso);
      return d?.[(y * lado + x) * RGBA.pasos + RGBA.opaco];
    });
    faltan = new Set(hay);
    eran = Math.max(1, hay.length);
  }
  /** @type {(x: number, y: number) => void} */
  function limpia(x, y) {
    const r = lado * POLVO.trapo;
    const { g } = arriba;
    g?.beginPath();
    g?.arc(x, y, r, 0, Math.PI * 2);
    g?.fill();
    const { cuadros } = POLVO;
    const paso = lado / cuadros;
    for (const i of faltan) {
      const dx = ((i % cuadros) + 1 / 2) * paso - x;
      const dy = (Math.floor(i / cuadros) + 1 / 2) * paso - y;
      if (Math.hypot(dx, dy) < r) faltan.delete(i);
    }
    if (1 - faltan.size / eran > POLVO.basta) acaba();
  }
  function acaba() {
    if (!sucio) return;
    sucio = false;
    caja.classList.add("limpio");
    caja.ariaLabel = "Dale vuelta";
    limpio();
  }
  function gira(/** @type {number} */ va) {
    k = vuelta(va);
    pon(abajo.g, Math.round(k * vueltas) % vueltas);
    const g = deFrente(k);
    caja.classList.toggle("golpe", !!g);
    if (!g || vistos.has(g)) return;
    vistos.add(g);
    halla(g, vistos.size);
  }
  /** @type {{ x: number, y: number } | null} */
  let antes = null;
  /** Si este dedo bajó ya limpio: el que acaba de limpiar no lo gira. */
  let puede = false;
  arrastra(caja, {
    mueve({ dx, x, y }) {
      const b = caja.getBoundingClientRect();
      if (!sucio) {
        if (puede || dx === 0) {
          puede = true;
          gira(desde - dx / (b.width * GIRA.ancho));
        }
        return;
      }
      const px = ((x - b.left) / b.width) * lado;
      const py = ((y - b.top) / b.height) * lado;
      // Entre un punto y otro también pasó el trapo.
      const de = antes ?? { x: px, y: py };
      const n = Math.ceil(
        Math.hypot(px - de.x, py - de.y) / (lado * POLVO.trapo) + 1,
      );
      for (let i = 1; i <= n && sucio; i++)
        limpia(de.x + ((px - de.x) * i) / n, de.y + ((py - de.y) * i) / n);
      antes = { x: px, y: py };
      frota();
    },
    suelta() {
      antes = null;
      puede = false;
      desde = k;
    },
    teclado() {
      if (sucio) return acaba();
      const sigue = CUALES.find((g) => !vistos.has(g)) ?? CUALES[0];
      gira(GIRA.frente + GOLPES[sigue]);
      desde = k;
    },
  });
  return {
    caja,
    /** Ya salieron sus fotos. */
    llega() {
      pon(abajo.g, 0);
      empolva();
      cuenta();
      caja.classList.add("llego");
    },
  };
}
