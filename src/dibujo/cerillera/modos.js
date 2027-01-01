// Cómo se juega la reta (ADR 0034 y 0036): tres cartones colgados de la solapa, de
// a mentís, de a devis y la bolita. Salen desde que ganaste tu primera pieza.
import * as THREE from "three";
import { OFICIOS } from "../../piezas/tintas.js";
import { cara, carton, CARTON, en, escribe, PALOMA, traza } from "./cosas.js";
import { disco } from "../lienzo.js";
import { resorte } from "./resorte.js";
/** @import { Casilla } from "./casilla.js" */
/** @import { Bolita, Devis } from "../../piezas/trofeos.js" */
/** @import { Dibuja } from "./cosas.js" */

const { fondo, texto, puesto } = OFICIOS;
const CARTA = {
  mide: [4.52, 3.3],
  // De centro a centro, con los que haya.
  paso: 4.64,
  px: 84,
  carton: { radio: 0.16, raya: 0.14 },
  titulo: { px: 1.02, y: 0.24 },
  // Lo de abajo, en dos renglones.
  pie: { px: 0.86, y: [0.56, 0.82] },
  orilla: 0.42,
  // La palomita, en la esquina de abajo.
  sello: { en: [0.1, 0.06], radio: [0.52, 0.41], k: 0.95, raya: 0.14 },
};
const BRINCO = { v: 7, jala: 210, frena: 12, cae: 0.2 };
/** Cuánto cuelgan (cm): con esto se acomoda la cámara. */
export const CUELGAN = CARTA.mide[1];

/** @typedef {{ id: string, dice: string, pie: string[], puede: boolean }} Modo */
/** @type {(m: Modo, si: boolean) => Dibuja} */
const pinta =
  ({ dice, pie, puede }, si) =>
  (g, w, h) => {
    const { titulo, pie: p, orilla, sello } = CARTA;
    const papel = si ? puesto : fondo;
    carton(g, w, h, puede ? papel : CARTON.crudo, CARTA.carton);
    const ancho = w - orilla;
    escribe(g, dice, w / 2, h * titulo.y, {
      px: titulo.px,
      ancho,
      color: texto,
    });
    pie.forEach((renglon, i) =>
      escribe(g, renglon, w / 2, h * p.y[i], {
        px: p.px,
        ancho: w - (si && i ? 2 * sello.radio[0] + 1 : orilla),
        color: texto,
      }),
    );
    if (!si) return;
    const [fuera, dentro] = sello.radio;
    const [x, y] = [w - fuera - sello.en[0], h - fuera - sello.en[1]];
    disco(g, x, y, fuera, texto);
    disco(g, x, y, dentro, puesto);
    en(g, x, y, sello.k, sello.k, () =>
      traza(g, [[PALOMA, null, texto, sello.raya]]),
    );
  };
/** Por qué no se puede, en los dos renglones del cartón. */
const CORTO = {
  "Ponte una pieza ganada": ["ponte una", "pieza ganada"],
  "Gana una de a mentís": ["gana una", "de a mentís"],
  "Primero haz lugar en tu caja": ["primero haz", "lugar en tu caja"],
  "Aquí solo de a dos": ["aquí solo", "de a dos"],
};
/** @type {(falta: string) => string[]} */
const enDos = (falta) =>
  /** @type {Record<string, string[]>} */ (CORTO)[falta] ?? [falta];

/** @param {boolean} calma */
export function modos(calma) {
  const grupo = new THREE.Group();
  const cartas = ["mentis", "devis", "bolita"].map((id) => {
    const [w, h] = CARTA.mide;
    const c = cara(w, h, null, { px: CARTA.px, plana: true });
    c.malla.position.y = -h / 2;
    // La grava sube hacia quien mira y se la comería.
    /** @type {THREE.Material} */ (c.malla.material).depthTest = false;
    c.malla.renderOrder = 1;
    const suya = new THREE.Group().add(c.malla);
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
    /** @type {(va: string, d: Devis, b: Bolita) => void} */
    pon(va, { hay, falta, dano, espera }, b) {
      /** @type {Record<string, Modo & { hay: boolean }>} */
      const modo = {
        mentis: {
          id: "mentis",
          hay: b.hay,
          dice: "De a mentís",
          pie: dano ? ["todo entra", "sano"] : ["nada", "se pierde"],
          puede: true,
        },
        devis: {
          id: "devis",
          hay,
          dice: "De a devis",
          pie: falta ? enDos(falta) : ["apuestas", "una pieza"],
          puede: !falta,
        },
        bolita: {
          id: "bolita",
          hay: b.hay,
          dice: "La bolita",
          pie: b.falta ? enDos(b.falta) : ["tú contra", "dos"],
          puede: !b.falta && !espera,
        },
      };
      const van = cartas.filter((c) => modo[c.id].hay);
      for (const c of cartas) c.grupo.visible = van.includes(c);
      van.forEach((c, i) => {
        c.grupo.position.x = (i - (van.length - 1) / 2) * CARTA.paso;
        const m = modo[c.id];
        const clave = JSON.stringify([m, va === c.id]);
        if (clave === c.escrito) return;
        c.escrito = clave;
        c.cara.pinta(pinta(m, va === c.id));
      });
    },
  };
}
