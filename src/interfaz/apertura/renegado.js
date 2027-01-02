// El Renegado, recién salido de la caja (ADR 0044): se le quita el polvo con el dedo y
// luego se le da la vuelta para hallarle los golpes. No dice de quién son.
import { GOLPES } from "../../piezas/renegado.js";
import { nodo } from "../pagina.js";
import { arrastra } from "./arrastra.js";

const POLVO = {
  // Cuánto hay que limpiar para que lo demás se vaya, y cada cuánto pasa el trapo, en
  // partes de la pantalla.
  basta: 0.72,
  paso: 0.04,
};
const GIRA = {
  // Lo que hay que arrastrar para una vuelta, en partes del ancho.
  ancho: 1.1,
  // Qué tan de frente cuenta como verlo (partes de vuelta). El nombre de atrás queda en
  // la vuelta cero.
  cerca: 0.04,
  frente: 0.75,
};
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

/**
 * @param {object} on
 * @param {(x: number, y: number) => number} on.frota  en partes de la pantalla → qué
 *   parte ya está limpia
 * @param {(k: number) => void} on.gira  a qué parte de la vuelta
 * @param {() => void} on.limpio
 * @param {(g: Golpe, cuantos: number) => void} on.halla  uno que no había visto
 */
export function enLaMano({ frota, gira, limpio, halla }) {
  const caja = nodo("div", "en-la-mano");
  caja.tabIndex = 0;
  caja.role = "button";
  caja.ariaLabel = "Límpialo";
  let [k, desde] = [0, 0];
  let sucio = true;
  /** @type {Set<Golpe>} */
  const vistos = new Set();

  function acaba() {
    if (!sucio) return;
    sucio = false;
    caja.classList.add("limpio");
    caja.ariaLabel = "Dale vuelta";
    limpio();
  }
  /** @type {(va: number) => void} */
  function ponla(va) {
    k = va;
    gira(k);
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
      if (!sucio) {
        if (!puede && dx) return;
        puede = true;
        return ponla(desde - dx / (innerWidth * GIRA.ancho));
      }
      const p = { x: x / innerWidth, y: y / innerHeight };
      // Entre un punto y otro también pasó el trapo.
      const de = antes ?? p;
      const n = Math.ceil(Math.hypot(p.x - de.x, p.y - de.y) / POLVO.paso + 1);
      let va = 0;
      for (let i = 1; i <= n; i++)
        va = frota(
          de.x + ((p.x - de.x) * i) / n,
          de.y + ((p.y - de.y) * i) / n,
        );
      antes = p;
      if (va > POLVO.basta) acaba();
    },
    suelta() {
      antes = null;
      puede = false;
      desde = k;
    },
    teclado() {
      if (sucio) return acaba();
      const sigue = CUALES.find((g) => !vistos.has(g)) ?? CUALES[0];
      ponla(GIRA.frente + GOLPES[sigue]);
      desde = k;
    },
  });
  return caja;
}
