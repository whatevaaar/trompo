// El golpe de luz de cuando prende: puntos de imprenta que suman luz sobre la
// caja y el trompo. No es una lámpara de verdad: esa obligaría a recompilar
// todos los materiales a media raspada.
import * as THREE from "three";
import { mezcla } from "../../base/num.js";
import { aguada, medio, oro, papel } from "../../piezas/tintas.js";
import { disco, lienzo, textura } from "../lienzo.js";

const LUZ = {
  px: 256,
  // Desde el centro: hasta dónde llega lo macizo, y lo que cubre (de 100).
  macizo: [
    [0, 80],
    [0.16, 52],
    [0.5, 20],
    [1, 0],
  ],
  puntos: { n: 15, desde: 0.2, cubre: 24, r: 0.6 },
};
const DURA = {
  // Con el fogonazo y ya de flama: lo que mide (cm) y lo que alumbra.
  tam: [17, 38],
  queda: 0.42,
  baja: 9,
  parpadea: [37, 0.12],
};

function mapa() {
  const { px, macizo, puntos } = LUZ;
  const g = lienzo(px);
  const r = px / 2;
  const luz = g.createRadialGradient(r, r, 0, r, r, r);
  const tono = medio(oro.base, oro.luz);
  for (const [en, cubre] of macizo) luz.addColorStop(en, aguada(tono, cubre));
  g.fillStyle = luz;
  g.fillRect(0, 0, px, px);
  const { n, desde, cubre, r: gordo } = puntos;
  const paso = r / n;
  const color = aguada(papel.luz, cubre);
  for (let y = -n; y <= n; y++)
    for (let x = -n; x <= n; x++) {
      const [a, b] = [x + (y % 2) / 2, y];
      const lejos = Math.hypot(a, b) / n;
      if (lejos > desde && lejos < 1)
        disco(g, r + a * paso, r + b * paso, paso * gordo * (1 - lejos), color);
    }
  return textura(g);
}
export function fogonazo() {
  const malla = new THREE.Mesh(
    new THREE.PlaneGeometry(1, 1),
    new THREE.MeshBasicMaterial({
      map: mapa(),
      toneMapped: false,
      transparent: true,
      depthTest: false,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    }),
  );
  malla.renderOrder = 4;
  malla.visible = false;
  return {
    malla,
    /** `t`: hace cuánto prendió (s). @type {(t: number, ganas: number) => void} */
    pon(t, ganas) {
      malla.visible = t > 0;
      const { tam, queda, baja, parpadea } = DURA;
      const golpe = Math.exp(-t * baja);
      malla.scale.setScalar(mezcla(tam[0], tam[1], ganas));
      malla.material.opacity =
        mezcla(queda, 1, golpe) + Math.sin(t * parpadea[0]) * parpadea[1];
    },
    apaga() {
      malla.visible = false;
    },
  };
}
