// La seña de cuál es el tuyo cuando hay tres (ADR 0036): una flechita de papel con
// tu color, que flota encima de tu trompo.
import * as THREE from "three";
import { TINTA, TINTAS, papel } from "../piezas/tintas.js";
import { lienzo, textura, traza } from "./lienzo.js";
/** @import { Tinta } from "../piezas/pinta.js" */
/** @import { Trompo } from "../fisica/cuerpo.js" */
/** @import { P } from "./lienzo.js" */

const FLECHA = {
  px: 128,
  // La punta va abajo.
  puntas: /** @type {P[]} */ ([
    [26, 34],
    [64, 48],
    [102, 34],
    [64, 102],
  ]),
  // De afuera hacia adentro: la tinta, el papel y su color.
  w: [36, 18],
  // Cuánto mide, cuánto va arriba de la cabeza y cuánto flota (cm).
  cm: 3.5,
  alza: 2.3,
  flota: [0.28, 4.5],
};

/** @param {THREE.Object3D} escena @param {boolean} calma */
export function tuyo(escena, calma) {
  const g = lienzo(FLECHA.px);
  const mapa = textura(g);
  const s = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: mapa,
      transparent: true,
      depthTest: false,
      depthWrite: false,
      toneMapped: false,
    }),
  );
  s.scale.setScalar(FLECHA.cm);
  s.renderOrder = 1;
  s.visible = false;
  escena.add(s);
  /** @type {Tinta | null} */
  let color = null;
  return {
    /** La pone sobre ese trompo; sin él, se quita.
     * @type {(t: Trompo | null, base: Tinta, seg: number) => void} */
    pon(t, base, seg) {
      s.visible = !!t;
      if (!t) return;
      if (base !== color) {
        color = base;
        pinta(g, base);
        mapa.needsUpdate = true;
      }
      const { pos, forma } = t;
      const [cuanto, ritmo] = FLECHA.flota;
      const sube = calma ? 0 : cuanto * Math.sin(seg * ritmo);
      const alto = forma.alto - forma.cm + FLECHA.alza + sube;
      s.position.set(pos.x, pos.y + alto, pos.z);
    },
  };
}
/** @type {(g: import("./lienzo.js").G, base: Tinta) => void} */
function pinta(g, base) {
  g.clearRect(0, 0, FLECHA.px, FLECHA.px);
  g.lineJoin = "round";
  traza(g, FLECHA.puntas);
  for (const [i, color] of [TINTA, papel.luz].entries()) {
    g.strokeStyle = color;
    g.lineWidth = FLECHA.w[i];
    g.stroke();
  }
  g.fillStyle = TINTAS[base];
  g.fill();
}
