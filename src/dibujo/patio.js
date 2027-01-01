// El lugar armado: piso, bordo y cosas alrededor. El menú se pone en su mismo
// suelo, y le toma lo que cabe a un lado.
import * as THREE from "three";
import { azar } from "../base/rng.js";
import { bordo } from "./bordo.js";
import { bultos } from "./bulto.js";
import { etiquetas } from "./cerillos.js";
import { ponMontones } from "./montones.js";
import { lienzoTelon, telon } from "./telon.js";
import { terreno } from "./terreno.js";
import { vacio } from "./vacio.js";
/** @import { Relieve } from "../fisica/relieve.js" */
/** @import { Acabado } from "./escenarios.js" */
/** @import { Pausado } from "./terreno.js" */

// La semilla de lo que se pinta en el fondo.
const TELAR = 11;

/** @typedef {{ suelo: THREE.Mesh[], portada: THREE.Group, mesa: THREE.Group }} Armado */
/** Lo que se ve desde el menú, a pasos. La mesa queda vacía.
 * @type {(a: Acabado, rel: Relieve) => Pausado<Armado>} */
export function* lugar(a, rel) {
  const portada = new THREE.Group();
  const suelo = yield* terreno(a.suelo, rel);
  yield;
  portada.add(...(yield* bultos(a.portada)), ...etiquetas(a.portada));
  return { suelo, portada, mesa: new THREE.Group() };
}
/** Pone la mesa: bordo o vacío, montones, cosas y fondo.
 * @type {(a: Acabado, mesa: THREE.Group, rel: Relieve) => Pausado<void>} */
export function* ponMesa(a, mesa, rel) {
  if (a.borde) bordo(mesa, a.borde);
  if (a.monton && rel.montones)
    mesa.add(yield* ponMontones(rel.montones, rel, a.monton));
  if (a.vacio) mesa.add(yield* vacio(a.vacio, rel));
  yield;
  mesa.add(...(yield* bultos(a.mesa, rel)), ...etiquetas(a.mesa));
  yield;
  const g = lienzoTelon();
  yield* a.telon(g, azar(TELAR));
  mesa.add(telon(g, rel));
}
