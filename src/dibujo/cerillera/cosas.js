// Con qué se arma el menú: objetos de piezas sueltas y caras pintadas. Todo se mide en
// cm, también lo que se pinta.
import * as THREE from "three";
import { papel } from "../../piezas/tintas.js";
import { bultos } from "../bulto.js";
import { lienzo, textura } from "../lienzo.js";
import { deCorrido } from "../pintura.js";
import { entinta, UMBRAL } from "../tinta.js";
/** @import { Pieza } from "../bulto.js" */
/** @import { G } from "../lienzo.js" */

/** Un objeto con su origen en el suyo; `grueso`, el de su contorno.
 * @type {(que: Pieza[], grueso?: number) => THREE.Group} */
export function cosa(que, grueso) {
  const g = new THREE.Group();
  const [cuerpo, filo] = deCorrido(bultos([{ que }]));
  if (grueso && filo.material instanceof THREE.ShaderMaterial)
    filo.material.uniforms.grueso.value = grueso;
  return g.add(cuerpo, filo);
}

/** @typedef {(g: G, w: number, h: number) => void} Dibuja */
/** @typedef {{ malla: THREE.Mesh, pinta: (d: Dibuja) => void }} Cara */
// Lo menos opaco que cuenta: las esquinas redondas se recortan.
const RECORTE = 0.4;
/** Una cara pintada. `plana`: sin luz, para que lo escrito conserve su color, y
 * con sus esquinas recortadas; `maciza`, sin recortar nada.
 * @type {(w: number, h: number, dibuja: Dibuja | null, o?: { px?: number, plana?: boolean, maciza?: boolean }) => Cara} */
export function cara(
  w,
  h,
  dibuja,
  { px = 64, plana = false, maciza = false } = {},
) {
  const g = lienzo(Math.round(w * px), Math.round(h * px));
  g.scale(px, px);
  dibuja?.(g, w, h);
  const map = textura(g);
  const material = plana
    ? new THREE.MeshBasicMaterial({
        map,
        toneMapped: false,
        transparent: !maciza,
        alphaTest: maciza ? 0 : RECORTE,
      })
    : entinta(new THREE.MeshLambertMaterial({ map }), UMBRAL.mate);
  return {
    malla: new THREE.Mesh(new THREE.PlaneGeometry(w, h), material),
    pinta(d) {
      g.clearRect(0, 0, w, h);
      d(g, w, h);
      map.needsUpdate = true;
    },
  };
}

/** El color del cartón de lo que se arma aquí. */
export const CARTON = papel.sombra;
