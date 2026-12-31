// Donde se acaba el piso (ADR 0026): el grueso de la losa y la pared que baja
// hasta la calle. Su filo está justo donde la física deja caer al trompo.
import * as THREE from "three";
import { alturaFilo } from "../fisica/relieve.js";
import { VUELTA, lienzo, textura } from "./lienzo.js";
import { delinea, entinta, GRUESO, UMBRAL } from "./tinta.js";
/** @import { Relieve } from "../fisica/relieve.js" */
/** @import { G } from "./lienzo.js" */
/** @import { Pausado } from "./terreno.js" */

/**
 * @typedef {object} Cara  un pedazo que se repite alrededor
 * @property {number[]} cm  ancho y alto
 * @property {number[]} px
 * @property {(g: G, w: number, h: number) => void} pinta  en cm, desde arriba a
 *   la izquierda
 *
 * @typedef {{ canto: Cara, muro: Cara }} Vacio
 */

// La pared va más adentro que la losa y se cierra hacia abajo (cm).
const PARED = { mete: 3, cierra: 2.5, lados: 96 };

/** @type {(cara: Cara, arriba: number, abajo: number, alto: number) => THREE.Mesh} */
function vuelta({ cm, px, pinta }, arriba, abajo, alto) {
  const g = lienzo(px[0], px[1]);
  g.scale(px[0] / cm[0], px[1] / cm[1]);
  pinta(g, cm[0], cm[1]);
  const mapa = textura(g);
  mapa.repeat.set(Math.round((arriba * VUELTA) / cm[0]), 1);
  const m = new THREE.Mesh(
    new THREE.CylinderGeometry(arriba, abajo, alto, PARED.lados, 1, true),
    entinta(new THREE.MeshLambertMaterial({ map: mapa }), UMBRAL.mate),
  );
  m.castShadow = m.receiveShadow = true;
  return m;
}
/** @type {(v: Vacio, rel: Relieve) => Pausado<THREE.Object3D>} */
export function* vacio({ canto, muro }, rel) {
  const grupo = new THREE.Group();
  if (!rel.filo) return grupo;
  const { radio, losa, hondo } = rel.filo;
  const arriba = alturaFilo(rel);
  const orilla = vuelta(canto, radio, radio, losa);
  orilla.position.y = arriba - losa / 2;
  grupo.add(orilla);
  delinea(orilla, GRUESO.cosa);
  yield;
  const [q, abajo] = [radio - PARED.mete, arriba - losa];
  const pared = vuelta(muro, q, q - PARED.cierra, abajo + hondo);
  pared.position.y = (abajo - hondo) / 2;
  grupo.add(pared);
  delinea(pared, GRUESO.cosa);
  return grupo;
}
