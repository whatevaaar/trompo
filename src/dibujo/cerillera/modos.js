// Cómo se juega la reta (ADR 0034): dos cartones colgados de la solapa, de a
// mentís y de a devis. Solo salen desde que ganaste tu primera pieza.
import * as THREE from "three";
import { OFICIOS } from "../../piezas/tintas.js";
import { cara, carton, CARTON, en, escribe, PALOMA, traza } from "./cosas.js";
import { resorte } from "./resorte.js";
/** @import { Casilla } from "./casilla.js" */
/** @import { Devis } from "../../piezas/trofeos.js" */
/** @import { Dibuja } from "./cosas.js" */

const { fondo, texto, puesto } = OFICIOS;
const CARTA = {
  mide: [6.75, 2.3],
  x: [-3.42, 3.42],
  px: 76,
  carton: { radio: 0.16, raya: 0.14 },
  titulo: { px: 1.05, y: 0.33 },
  pie: { px: 0.82, y: 0.74 },
  orilla: 0.5,
  // La palomita, a la izquierda del título.
  paloma: { k: 1.5, aparta: 0.6, raya: 0.14 },
};
const BRINCO = { v: 7, jala: 210, frena: 12, cae: 0.2 };
/** Cuánto cuelgan (cm): con esto se acomoda la cámara. */
export const CUELGAN = CARTA.mide[1];

/** @typedef {{ id: string, dice: string, pie: string }} Modo */
/** @type {(m: Modo, si: boolean, puede: boolean) => Dibuja} */
const pinta =
  ({ dice, pie }, si, puede) =>
  (g, w, h) => {
    const { titulo, pie: p, orilla, paloma } = CARTA;
    const papel = si ? puesto : fondo;
    carton(g, w, h, puede ? papel : CARTON.crudo, CARTA.carton);
    const ancho = w - orilla;
    const x = w / 2 + (si ? paloma.aparta : 0);
    const y = h * titulo.y;
    const libre = ancho - 2 * paloma.aparta;
    const o = { px: titulo.px, ancho: libre, color: texto };
    const largo = escribe(g, dice, x, y, o);
    escribe(g, pie, w / 2, h * p.y, { px: p.px, ancho, color: texto });
    if (!si) return;
    en(g, x - largo / 2 - paloma.aparta, y, paloma.k, paloma.k, () =>
      traza(g, [[PALOMA, null, texto, paloma.raya]]),
    );
  };

/** @param {boolean} calma */
export function modos(calma) {
  const grupo = new THREE.Group();
  const cartas = ["mentis", "devis"].map((id, i) => {
    const [w, h] = CARTA.mide;
    const c = cara(w, h, null, { px: CARTA.px, plana: true });
    c.malla.position.y = -h / 2;
    // La grava sube hacia quien mira y se la comería.
    /** @type {THREE.Material} */ (c.malla.material).depthTest = false;
    c.malla.renderOrder = 1;
    const suya = new THREE.Group().add(c.malla);
    suya.position.x = CARTA.x[i];
    grupo.add(suya);
    return {
      id,
      cara: c,
      grupo: suya,
      escrito: "",
      brinco: resorte(0, BRINCO.jala, BRINCO.frena, calma),
    };
  });
  /** @type {Casilla[]} */
  const casillas = cartas.map(({ id, grupo: suya, brinco }) => ({
    clave: `va:${id}`,
    grupo: suya,
    blanco: {
      de: suya,
      caja: [-CARTA.mide[0] / 2, -CARTA.mide[1], 0, CARTA.mide[0] / 2, 0, 0],
    },
    brinca() {
      if (!calma) brinco.v = BRINCO.v;
    },
    // Lo pinta `pon`, que sabe también si se puede.
    marca() {},
    avanza(dt) {
      brinco.avanza(dt);
      suya.rotation.x = brinco.x * BRINCO.cae;
    },
  }));
  return {
    grupo,
    casillas,
    /** @type {(va: string, d: Devis) => void} */
    pon(va, { hay, falta, dano }) {
      for (const c of cartas) {
        c.grupo.visible = hay;
        const devis = c.id === "devis";
        const m = {
          id: c.id,
          dice: devis ? "De a devis" : "De a mentís",
          pie: devis
            ? falta || "apuestas una pieza"
            : dano
              ? "todo entra sano"
              : "nada se pierde",
        };
        const puede = !devis || !falta;
        const clave = JSON.stringify([m, va === c.id, puede]);
        if (clave === c.escrito || !hay) continue;
        c.escrito = clave;
        c.cara.pinta(pinta(m, va === c.id, puede));
      }
    },
  };
}
