// El cajón mientras se escoge con qué pagar (ADR 0032): arriba, la que se va a
// reparar y lo que cuesta; abajo, las que sirven.
import * as THREE from "three";
import { OFICIOS } from "../../piezas/tintas.js";
import { divisiones, VE } from "./casilla.js";
import { cara, carton, CARTON, en, escribe, PALOMA, traza } from "./cosas.js";
import { hilera } from "./hilera.js";
import { icono } from "./solapa.js";
import { trofeo } from "./trofeo.js";
/** @import { Banca } from "../../piezas/trofeos.js" */
/** @import { Dibuja } from "./cosas.js" */
/** @import { Trofeo } from "./trofeo.js" */

const { fondo, texto, puesto } = OFICIOS;
const REJA = [[13.2, 0.2, 0, -1.3]];
const PIEZA = { en: [-4.75, -3.05], mide: [3.3, 3.2], k: 1.08 };
const CUENTA = {
  mide: [8.9, 3.5],
  en: [1.95, 2, -3.1],
  px: 72,
  titulo: { y: 0.2, px: 0.98, orilla: 0.8 },
  iconos: { y: 0.66, w: 1.6, h: 1.5, junto: 2.1 },
  paloma: { k: 2.3, raya: 0.13, x: 0.1 },
};
const SIRVEN = {
  x: -6.65,
  ancho: 13.3,
  z: 2,
  hondo: 5,
  paso: 4.3,
  junta: 3.85,
  mide: [4.1, 4.6],
  k: 1.35,
};
/** @type {Record<string, string[]>} */
const DICE = {
  punta: ["una punta", "puntas"],
  cuerpo: ["un cuerpo", "cuerpos"],
  cabeza: ["una cabeza", "cabezas"],
};
/** Cuántas piden, y las que ya pusiste. @type {(b: Banca) => Dibuja} */
const cuenta =
  ({ pieza: { lugar }, piden, van }) =>
  (g, w, h) => {
    const { titulo, iconos, paloma } = CUENTA;
    const [una, varias] = DICE[lugar];
    carton(g, w, h, fondo);
    escribe(
      g,
      `Escoge ${piden > 1 ? `${piden} ${varias}` : una}`,
      w / 2,
      h * titulo.y,
      { px: titulo.px, ancho: w - titulo.orilla, color: texto },
    );
    for (let i = 0; i < piden; i++) {
      const x = w / 2 + (i - (piden - 1) / 2) * iconos.junto;
      const ya = i < van.length;
      if (ya) {
        g.fillStyle = puesto;
        const lado = iconos.junto - paloma.x * 2;
        g.fillRect(x - lado / 2, h * iconos.y - lado / 2, lado, lado);
      }
      icono(g, lugar, x, h * iconos.y, [iconos.w, iconos.h], ya);
      if (ya)
        en(g, x, h * iconos.y, paloma.k, paloma.k, () =>
          traza(g, [[PALOMA, null, texto, paloma.raya]]),
        );
    }
  };

/** @param {number} piso @param {boolean} calma */
export function pago(piso, calma) {
  const grupo = new THREE.Group();
  const dice = cara(CUENTA.mide[0], CUENTA.mide[1], null, {
    px: CUENTA.px,
    plana: true,
  });
  dice.malla.rotation.x = VE;
  dice.malla.position.set(CUENTA.en[0], CUENTA.en[1], CUENTA.en[2]);
  const { k, mide } = SIRVEN;
  const suya = hilera(
    SIRVEN,
    [],
    (e) =>
      trofeo(e, { clave: `paga:${e.id}`, en: [0, SIRVEN.z], mide, k }, calma),
    calma,
  );
  grupo.add(divisiones(REJA, CARTON.crudo, piso), dice.malla, suya.grupo);
  /** @type {Trofeo | null} */
  let pieza = null;
  let [escrita, escrito] = ["", ""];
  return {
    grupo,
    hilera: suya,
    /** @type {(b: Banca) => void} */
    pon(b) {
      suya.pon(b.sirven);
      const cual = JSON.stringify(b.pieza);
      const clave = JSON.stringify([cual, b.piden, b.van]);
      if (clave !== escrito) dice.pinta(cuenta(b));
      escrito = clave;
      if (cual === escrita) return;
      escrita = cual;
      pieza?.libera();
      pieza = trofeo(b.pieza, { clave: "paga", ...PIEZA }, calma);
      grupo.add(pieza.grupo);
    },
    /** Lo suelta: ya nadie lo ve. */
    quita() {
      suya.pon([]);
      pieza?.libera();
      pieza = null;
      escrita = "";
    },
    /** @type {(dt: number, seg: number) => boolean} */
    avanza(dt, seg) {
      pieza?.avanza(dt, seg);
      return suya.avanza(dt, seg);
    },
    pinta: () => !!pieza?.pinta() || suya.pinta(),
  };
}
