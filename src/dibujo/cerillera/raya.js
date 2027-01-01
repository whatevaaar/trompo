// Lo que el cerillo deja marcado en la lija: tres surcos parejos con la orilla
// mordida, claros si pasó despacio y quemados si iba con ganas.
import * as THREE from "three";
import { entre, lista } from "../../base/num.js";
import { rango } from "../../base/rng.js";
import { medio, papel, rojo, tinta } from "../../piezas/tintas.js";
import { reguero } from "./reguero.js";

const RAYA = {
  n: 260,
  // Los surcos: su centro y su ancho, en partes de lo ancho de la raya.
  surcos: [
    [-0.34, 0.2],
    [0.02, 0.34],
    [0.38, 0.14],
  ],
  // El tramo más corto que se marca (cm) y lo que se enciman.
  tramo: 0.16,
  encima: 1.3,
  ancho: [0.75, 1.3],
  tiembla: [-0.05, 0.05],
  z: 0.03,
  // Se conserva todo este rato (s).
  dura: 40,
};
const CLARA = new THREE.Color(medio(papel.sombra, rojo.luz));
const QUEMADA = new THREE.Color(tinta.sombra);

// Un tramo son dos triángulos: qué tan adelante y en cuál orilla va cada punta.
const ESQUINAS = [
  [-0.5, 0],
  [0.5, 0],
  [0.5, 1],
  [-0.5, 0],
  [0.5, 1],
  [-0.5, 1],
];
function peine() {
  /** @type {number[]} */
  const pts = [];
  for (const [y, w] of RAYA.surcos) {
    const [a, b] = [y - w / 2, y + w / 2];
    for (const [x, q] of ESQUINAS) pts.push(x, q ? b : a, 0);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute(
    "position",
    new THREE.Float32BufferAttribute(pts, ESQUINAS.length / 2),
  );
  return g;
}

/** @param {() => number} rand */
export function raya(rand) {
  const { grupo, copia } = reguero(peine(), RAYA.n, {
    orilla: 0,
    orden: 1,
    encima: false,
  });
  const nace = lista(RAYA.n, () => -Infinity);
  const color = new THREE.Color();
  /** @type {{ x: number, y: number } | null} */
  let antes = null;
  let [sigue, viejo, reloj] = [0, 0, 0];
  return {
    grupo,
    /** Lo levantaron: la que siga no se junta con esta. */
    corta() {
      antes = null;
    },
    /** La cabeza pasa por ahí. `calor`: qué tan quemada queda.
     * @type {(x: number, y: number, calor: number) => void} */
    pasa(x, y, calor) {
      antes ??= { x, y };
      const [dx, dy] = [x - antes.x, y - antes.y];
      const d = Math.hypot(dx, dy);
      if (d < RAYA.tramo) return;
      const i = sigue++ % RAYA.n;
      nace[i] = reloj;
      copia(i, {
        x: (x + antes.x) / 2,
        y: (y + antes.y) / 2 + rango(rand, RAYA.tiembla),
        z: RAYA.z,
        gira: Math.atan2(dy, dx),
        largo: d * RAYA.encima,
        ancho: rango(rand, RAYA.ancho),
        color: color.lerpColors(CLARA, QUEMADA, entre(calor, 0, 1)),
      });
      antes = { x, y };
    },
    /** Las más viejas se van borrando. @type {(dt: number) => void} */
    avanza(dt) {
      reloj += dt;
      viejo = Math.max(viejo, sigue - RAYA.n);
      if (viejo >= sigue || reloj - nace[viejo % RAYA.n] < RAYA.dura) return;
      copia(viejo++ % RAYA.n);
    },
  };
}
