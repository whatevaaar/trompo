// El lugar armado: piso, barda, bordo y cosas alrededor. En la portada se ve la
// barda; en la mesa, el círculo.
import * as THREE from "three";
import { azar } from "../base/rng.js";
import { barda } from "./barda.js";
import { bordo } from "./bordo.js";
import { bultos } from "./bulto.js";
import { etiquetas } from "./cerillos.js";
import { lienzoTelon, telon } from "./telon.js";
import { terreno } from "./terreno.js";
/** @import { Acabado } from "./escenarios.js" */
/** @import { Pausado } from "./terreno.js" */

// La semilla de lo que se pinta en el fondo.
const TELAR = 11;

/** @typedef {{ suelo: THREE.Mesh[], portada: THREE.Group, mesa: THREE.Group }} Armado */
/** Lo que se ve desde la portada, a pasos. La mesa queda vacía.
 * @type {(a: Acabado) => Pausado<Armado>} */
export function* lugar(a) {
  const portada = new THREE.Group();
  const suelo = yield* terreno(a.suelo);
  yield;
  portada.add(yield* barda(a.barda));
  yield;
  portada.add(...(yield* bultos(a.portada)), ...etiquetas(a.portada));
  return { suelo, portada, mesa: new THREE.Group() };
}
/** Pone la mesa: bordo, cosas y fondo.
 * @type {(a: Acabado, mesa: THREE.Group) => Pausado<void>} */
export function* ponMesa(a, mesa) {
  bordo(mesa, a.borde);
  yield;
  mesa.add(...(yield* bultos(a.mesa)), ...etiquetas(a.mesa));
  yield;
  const g = lienzoTelon();
  yield* a.telon(g, azar(TELAR));
  mesa.add(telon(g));
}
