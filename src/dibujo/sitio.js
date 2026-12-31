// El lugar puesto en la escena, y cómo se cambia por otro sin trabar la
// pantalla: el nuevo se arma a ratos y, ya completo, toma el lugar del viejo.
import * as THREE from "three";
import { relieveDe } from "../fisica/relieve.js";
import { ACABADOS } from "./escenarios.js";
import { lugar, ponMesa } from "./patio.js";
import { deCorrido } from "./pintura.js";
/** @import { Escenario } from "../piezas/escenarios.js" */
/** @import { Armado } from "./patio.js" */

// Lo que se trabaja por cuadro (ms): mientras escoges, y si ya le urge.
const RATO = { calma: 8, prisa: 40 };

/** @type {(o: THREE.Object3D, haz: (m: THREE.Mesh) => void) => void} */
const cada = (o, haz) =>
  o.traverse((m) => {
    if (m instanceof THREE.Mesh) haz(m);
  });
/** @type {(m: THREE.Mesh) => THREE.Material[]} */
const materiales = (m) => [m.material].flat();
/** @type {(a: Armado) => THREE.Object3D[]} */
const partes = ({ suelo, portada, mesa }) => [...suelo, portada, mesa];
/** @type {(cosas: THREE.Object3D[]) => THREE.Texture[]} */
export function texturas(cosas) {
  /** @type {Set<THREE.Texture>} */
  const todas = new Set();
  for (const o of cosas)
    cada(o, (m) => {
      for (const mat of materiales(m))
        if (mat instanceof THREE.MeshLambertMaterial && mat.map)
          todas.add(mat.map);
    });
  return [...todas];
}
/** Suelta todo lo de la tarjeta de video. Lo que comparta con la caja de
 * Tesoros se vuelve a subir solo. @type {(a: Armado) => void} */
function suelta(a) {
  for (const t of texturas(partes(a))) t.dispose();
  for (const o of partes(a))
    cada(o, (m) => {
      m.geometry.dispose();
      for (const mat of materiales(m)) mat.dispose();
      if (m instanceof THREE.InstancedMesh) m.dispose();
    });
}

/**
 * @typedef {object} Sitio
 * @property {THREE.Group} suelo
 * @property {THREE.Group} portada
 * @property {THREE.Group} mesa
 * @property {(id: Escenario) => void} cambia
 * @property {(haz: () => void) => void} listo  en cuanto esté puesto lo pedido;
 *   si ya está, de una vez
 * @property {() => boolean} avanza  un rato de trabajo → si había qué hacer
 * @property {() => Escenario} cual
 */
/**
 * @param {Escenario} inicial
 * @param {object} tarjeta  lo que se le pide a la de video
 * @param {(t: THREE.Texture) => void} tarjeta.sube
 * @param {(o: THREE.Object3D) => Promise<unknown>} tarjeta.prepara
 * @param {(id: Escenario) => void} puso
 * @returns {Sitio}
 */
export function sitio(inicial, { sube, prepara }, puso) {
  const suelo = new THREE.Group();
  const portada = new THREE.Group();
  const mesa = new THREE.Group();
  /** @type {Armado | null} */
  let puesto = null;
  let cual = inicial;
  /** Si lo puesto ya tiene su mesa. */
  let completo = false;
  /** @type {{ id: Escenario, pasos: Generator<boolean | void>, armado: Armado | null } | null} */
  let obra = null;
  /** @type {(() => void) | null} */
  let espera = null;

  /** @type {(id: Escenario, a: Armado) => void} */
  function pon(id, a) {
    for (const g of [suelo, portada, mesa]) g.clear();
    if (puesto) suelta(puesto);
    puesto = a;
    cual = id;
    suelo.add(...a.suelo);
    portada.add(a.portada);
    mesa.add(a.mesa);
    puso(id);
  }
  /** Lo sube a la tarjeta de video, de una cosa por cuadro. Da `true` cuando no
   * hay más que esperar al siguiente.
   * @type {(cosas: THREE.Object3D[]) => Generator<boolean | void>} */
  function* alza(cosas) {
    for (const t of texturas(cosas)) {
      yield true;
      sube(t);
    }
    let faltan = 0;
    // Si una no se pudo preparar antes, se prepara al pintarla: no se atora.
    const listo = () => {
      faltan--;
    };
    for (const o of cosas) {
      yield true;
      faltan++;
      prepara(o).then(listo, listo);
    }
    while (faltan) yield true;
  }
  /** @type {(id: Escenario) => Generator<boolean | void>} */
  function* arma(id) {
    const a = yield* lugar(ACABADOS[id], relieveDe(id));
    if (obra) obra.armado = a;
    yield* ponMesa(ACABADOS[id], a.mesa, relieveDe(id));
    yield* alza(partes(a));
  }
  /** @type {(a: Armado) => Generator<boolean | void>} */
  function* acaba({ mesa }) {
    yield* ponMesa(ACABADOS[inicial], mesa, relieveDe(inicial));
    yield* alza([mesa]);
  }
  {
    // Del primero se arma de un jalón lo que se ve en la portada. Su mesa se
    // pone después, con la portada ya a la vista.
    const armado = deCorrido(lugar(ACABADOS[inicial], relieveDe(inicial)));
    pon(inicial, armado);
    obra = { id: inicial, armado, pasos: acaba(armado) };
  }
  return {
    suelo,
    portada,
    mesa,
    cual: () => cual,
    cambia(id) {
      if (id === (obra?.id ?? cual)) return;
      if (obra?.armado && obra.armado !== puesto) suelta(obra.armado);
      obra = null;
      // Si te arrepientes antes de que acabe el primero, se arma otra vez.
      if (id !== cual || !completo)
        obra = { id, pasos: arma(id), armado: null };
    },
    listo(haz) {
      if (obra) espera = haz;
      else haz();
    },
    avanza() {
      if (!obra) return false;
      const hasta = performance.now() + (espera ? RATO.prisa : RATO.calma);
      do {
        const { value, done } = obra.pasos.next();
        if (done && obra.armado) {
          const { id, armado } = obra;
          obra = null;
          if (armado !== puesto) pon(id, armado);
          completo = true;
          const haz = espera;
          espera = null;
          haz?.();
          return true;
        }
        if (value) return true;
      } while (performance.now() < hasta);
      return true;
    },
  };
}
