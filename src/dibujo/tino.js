// Qué hay de la caja de Tesoros bajo un pixel, y al revés: dónde se ve cada
// lugar (ADR 0021).
import * as THREE from "three";
import { centro, lugarDe, MEDIO } from "./estuche.js";
/** @import { Pieza } from "./ejemplar.js" */
/** @import { Estuche } from "./estuche.js" */
/** @import { tapa as tapaDe } from "./tapa.js" */

const NUNCA = -1;

/**
 * @param {THREE.PerspectiveCamera} cam
 * @param {Estuche} caja
 * @param {ReturnType<typeof tapaDe>} tapa
 * @param {(Pieza | null)[]} piezas  las de ahora; quien las trae las cambia
 */
export function tino(cam, caja, tapa, piezas) {
  const rayo = new THREE.Raycaster();
  const plano = new THREE.Plane(new THREE.Vector3(0, 1, 0));
  const aqui = new THREE.Vector3();
  const local = new THREE.Vector3();
  const { grupo } = caja;
  const desde = new THREE.Ray();
  const alReves = new THREE.Matrix4();

  /** @type {(x: number, y: number) => THREE.Ray} */
  function mira(x, y) {
    rayo.setFromCamera(
      new THREE.Vector2((2 * x) / innerWidth - 1, 1 - (2 * y) / innerHeight),
      cam,
    );
    return rayo.ray;
  }
  /** Qué punto de la caja está bajo un pixel, a esa altura (cm de la caja).
   * @type {(x: number, y: number, alto: number) => THREE.Vector3} */
  function enCaja(x, y, alto) {
    plano.constant = -alto;
    grupo.updateWorldMatrix(true, false);
    desde.copy(mira(x, y));
    desde.applyMatrix4(alReves.copy(grupo.matrixWorld).invert());
    desde.intersectPlane(plano, aqui);
    return aqui;
  }
  /** El lugar bajo ese pixel, aunque la tapa lo cubra.
   * @type {(x: number, y: number) => number} */
  function lugar(x, y) {
    const { x: a, z } = enCaja(x, y, MEDIO.y - 1);
    return lugarDe(a, z);
  }
  /** A qué distancia tapa la tapa: abierta, no le estorba a nadie.
   * @type {(r: THREE.Ray) => number} */
  function cubre(r) {
    const en = tapa.abierta() ? null : caja.tocaTapa(r);
    return en ? caja.enTapa(en, tapa.cuanto()).distanceTo(r.origin) : Infinity;
  }
  /** @type {(p: Pieza) => THREE.Vector3} */
  const donde = (p) => grupo.localToWorld(local.copy(p.raiz.position));
  /** Mientras la caja se abre o se cierra no hay lugares.
   * @type {(x: number, y: number) => number} */
  const lugarEn = (x, y) => (tapa.abierta() ? lugar(x, y) : NUNCA);
  return {
    mira,
    enCaja,
    lugarEn,
    /** El lugar del trompo que se ve ahí, aunque la caja siga abriéndose, él
     * venga en camino o se asome sobre otro lugar. Si no hay, el lugar.
     * @type {(x: number, y: number) => number} */
    trompoEn(x, y) {
      const i = lugar(x, y);
      const r = mira(x, y);
      const hasta = cubre(r);
      const seVe = piezas.filter(
        (p) => p?.como === "reposo" && donde(p).distanceTo(r.origin) < hasta,
      );
      const p =
        seVe.find((p) => p?.lugar === i) ??
        seVe.find(
          (p) =>
            p && r.distanceToPoint(donde(p)) < p.forma.radio * grupo.scale.x,
        );
      return p?.lugar ?? lugarEn(x, y);
    },
    /** Si ese pixel cae en ese trompo. @type {(p: Pieza, x: number, y: number) => boolean} */
    sobre: (p, x, y) =>
      mira(x, y).distanceToPoint(donde(p)) < (p.forma.alto / 2) * grupo.scale.x,
    /** Si ahí no hay ni caja ni tapa, solo tierra. @type {(x: number, y: number) => boolean} */
    afuera(x, y) {
      const r = mira(x, y);
      return !caja.toca(r) && !caja.tocaTapa(r);
    },
    /** Dónde se ve un lugar (px). @type {(i: number) => { x: number, y: number, w: number, h: number }} */
    marco(i) {
      const c = centro(i);
      const [a, b] = [-1, 1].map((s) => {
        local.set(c.x + s * MEDIO.x, MEDIO.y, c.z + s * MEDIO.z);
        grupo.localToWorld(local).project(cam);
        return [
          ((local.x + 1) / 2) * innerWidth,
          ((1 - local.y) / 2) * innerHeight,
        ];
      });
      return { x: a[0], y: a[1], w: b[0] - a[0], h: b[1] - a[1] };
    },
  };
}
