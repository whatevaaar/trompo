// Una casilla del cajón: una cosa parada en su lugar que brinca al tocarla y,
// si es la escogida, se para en papel de oro.
import * as THREE from "three";
import { OFICIOS } from "../../piezas/tintas.js";
import { cosa } from "./cosas.js";
import { resorte } from "./resorte.js";

/** Lo que se toca de algo: dos esquinas opuestas, desde su origen (cm).
 * @typedef {{ de: THREE.Object3D, caja: number[] }} Blanco */
/**
 * @typedef {object} Casilla
 * @property {string} clave   grupo y opción, como en el menú: «punta:clavo»
 * @property {THREE.Group} grupo
 * @property {Blanco} blanco
 * @property {() => void} brinca
 * @property {(si: boolean) => void} marca
 * @property {(si: boolean, k: number) => void} [rotula]  si se le ve el letrero, y
 *   qué tan angosta va la casilla: el letrero no se achica con ella
 * @property {(dt: number, seg: number) => void} avanza
 *
 * @typedef {object} Hecha
 * @property {string} clave
 * @property {number[]} en   x, z
 * @property {number[]} mide  ancho y hondo
 * @property {THREE.Object3D} que
 * @property {number} alto   a qué altura queda
 * @property {number} [z]    y qué tan al fondo
 * @property {boolean} [gira]  se menea si es la escogida
 * @property {boolean} [plana]  no se levanta: el papel de oro lo trae ella
 * @property {string} [papel]  el color del suyo, si no es el de lo escogido
 * @property {{ malla: THREE.Mesh, marca?: (si: boolean) => void }} [letrero]
 */

const ALTO = { papel: 0.33, toca: [0.3, 1.2] };
const BRINCO = { v: 9, jala: 210, frena: 12, sube: 1.6 };
const SUYA = { sube: 0.3, gira: 0.4, ritmo: 1.4 };
// En una hilera que se recorre, el letrero crece a lo que queda y se viene al
// frente: si no, su pieza lo tapa (cm).
const APRETADA = { y: 0.42, z: 0.3, ancho: 1.05 };
const RECORTE = 0.12;
/** Con esto se inclina lo que se lee, hacia quien mira (rad). */
export const VE = -0.92;
/** El piso y las paredes del cajón, más oscuras (cm). */
const DIVISION = { alto: 0.7, contorno: 0.0045 };
/** Las divisiones: ancho, hondo, x, z.
 * @type {(cuales: number[][], color: string, piso: number) => THREE.Group} */
export const divisiones = (cuales, color, piso) =>
  cosa(
    cuales.map(([w, d, x, z]) => ({
      caja: [w, DIVISION.alto, d],
      en: [x, DIVISION.alto / 2 + piso, z],
      color,
    })),
    DIVISION.contorno,
  );

/** @type {(h: Hecha, calma: boolean) => Casilla} */
export function casilla(h, calma) {
  const [w, d] = h.mide;
  const grupo = new THREE.Group();
  grupo.position.set(h.en[0], 0, h.en[1]);
  const papel = new THREE.Mesh(
    new THREE.PlaneGeometry(w - RECORTE, d - RECORTE),
    new THREE.MeshBasicMaterial({
      color: h.papel ?? OFICIOS.puesto,
      toneMapped: false,
    }),
  );
  papel.rotation.x = -Math.PI / 2;
  papel.position.y = ALTO.papel;
  papel.visible = false;
  h.que.position.set(0, h.alto, h.z ?? 0);
  grupo.add(papel, h.que);
  if (h.letrero) grupo.add(h.letrero.malla);
  const brinco = resorte(0, BRINCO.jala, BRINCO.frena, calma);
  let suya = false;
  let apretada = false;
  const [abajo, arriba] = ALTO.toca;
  return {
    clave: h.clave,
    grupo,
    blanco: {
      de: grupo,
      caja: [-w / 2, abajo, -d / 2, w / 2, arriba, d / 2],
    },
    rotula(si, k) {
      if (!h.letrero) return;
      const { malla } = h.letrero;
      malla.visible = si;
      const aprieta = k < 1;
      if (aprieta === apretada) return;
      apretada = aprieta;
      const { y, z, ancho } = APRETADA;
      const m = aprieta ? 1 : 0;
      malla.scale.set(1 + m * (ancho - 1), 1 + m * (1 / k - 1), 1);
      malla.position.y += (2 * m - 1) * y;
      malla.position.z += (2 * m - 1) * z;
    },
    brinca() {
      if (!calma) brinco.v = BRINCO.v;
    },
    marca(si) {
      if (si === suya) return;
      suya = papel.visible = si;
      h.letrero?.marca?.(si);
    },
    avanza(dt, seg) {
      brinco.avanza(dt);
      const sube = suya && !h.plana ? SUYA.sube : 0;
      h.que.position.y = h.alto + Math.max(0, brinco.x) * BRINCO.sube + sube;
      if (h.gira && !calma)
        h.que.rotation.y = suya ? Math.sin(seg * SUYA.ritmo) * SUYA.gira : 0;
    },
  };
}
const v = new THREE.Vector3();
/** Dónde se ve un blanco (px), en una pantalla de ese tamaño.
 * @type {(b: Blanco, cam: THREE.Camera, w: number, h: number) => { x: number, y: number, w: number, h: number }} */
export function enPantalla({ de, caja: c }, cam, w, h) {
  de.updateWorldMatrix(true, false);
  const xs = [];
  const ys = [];
  for (const x of [c[0], c[3]])
    for (const y of [c[1], c[4]])
      for (const z of [c[2], c[5]]) {
        v.set(x, y, z).applyMatrix4(de.matrixWorld).project(cam);
        xs.push(((v.x + 1) / 2) * w);
        ys.push(((1 - v.y) / 2) * h);
      }
  const [x, y] = [Math.min(...xs), Math.min(...ys)];
  return { x, y, w: Math.max(...xs) - x, h: Math.max(...ys) - y };
}
