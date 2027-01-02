// Un trompo de la caja: cómo se recuesta en su lugar y con qué resorte persigue
// el sitio que le toca.
import * as THREE from "three";
import { entre, mezcla, rampa } from "../base/num.js";
import { centro, COJIN, RECUESTA } from "./estuche.js";
import { halo } from "./cerillera/halo.js";
import { modelo } from "./modelo.js";
import { GRUESO } from "./tinta.js";
/** @import { Forma } from "../piezas/catalogo.js" */
/** @import { Sellos } from "../piezas/sello.js" */
/** @import { Modelo, Pintura } from "./modelo.js" */

// Resorte (1/s²) y freno (1/s): en su lugar rebota; en la mano, no.
const RESORTE = {
  reposo: { k: 210, c: 21 },
  mano: { k: 620, c: 46 },
  cerca: { k: 120, c: 20 },
};
// En pasos cortos (s), para que no truene si se pierde un cuadro.
const PASO = 0.008;
const REPOSO = {
  // Cuánto se clava en el paño antes de rebotar, y con cuánto sale.
  clava: 0.22,
  rebota: 0.38,
  // Para cambiar de lugar brinca: cuánto por cada cm, y lo más.
  brinca: 0.95,
  alto: 6,
  gira: 13,
};
// De cerca, en esto (s) ya sigue al dedo sin retraso, y así de rápido (1/s).
const SIGUE = { en: 0.45, rapido: 60 };
// El contorno de los que están en su lugar, y qué tan rápido engorda (1/s).
const CONTORNO = { lejos: 0.0066, cambia: 9 };
// Desde dónde se ven, contra la vertical (rad): hacia ahí va el nombre.
const ELEVA = 0.4;
const ENCIMA = new THREE.Vector3().setFromSphericalCoords(1, ELEVA, 0);
// Más lento que esto (cm/s) ya está quieto.
const QUIETO = 0.5;

/** @typedef {"reposo" | "mano" | "cerca"} Como */
/**
 * @typedef {object} Pieza  un trompo de la caja
 * @property {string} clave
 * @property {THREE.Group} raiz  su origen es el centro de la panza
 * @property {Modelo} modelo
 * @property {Pintura} piel
 * @property {Forma} forma
 * @property {number} lugar
 * @property {Como} como
 * @property {number} hace   segundos así
 * @property {THREE.Vector3} v
 * @property {number} grueso
 */

/** Cómo descansa: la panza hundida y la punta sobre el paño.
 * @type {(f: Forma, i: number) => { en: THREE.Vector3, rota: THREE.Quaternion }} */
export function descansa(f, i) {
  const [punta, panza] = f.esferas;
  const { x, z } = centro(i);
  const y = COJIN.centro - COJIN.hueco + panza.r;
  const apoyo = COJIN.alto - COJIN.surco.hondo + punta.r;
  const cae = Math.asin(
    entre((y - apoyo) / (panza.z - punta.z), -1 / 2, 1 / 2),
  );
  const eje = new THREE.Vector3(
    -Math.sin(RECUESTA) * Math.cos(cae),
    Math.sin(cae),
    -Math.cos(RECUESTA) * Math.cos(cae),
  );
  return { en: new THREE.Vector3(x, y, z), rota: deCara(eje, ENCIMA) };
}
/** El giro que pone el eje donde se pide y el nombre hacia quien mira.
 * @type {(eje: THREE.Vector3, ve: THREE.Vector3) => THREE.Quaternion} */
function deCara(eje, ve) {
  const z = ve.clone().addScaledVector(eje, -ve.dot(eje)).normalize();
  const x = new THREE.Vector3().crossVectors(eje, z);
  return new THREE.Quaternion().setFromRotationMatrix(
    new THREE.Matrix4().makeBasis(x, eje, z),
  );
}

/** Uno recién llegado, ya en su lugar.
 * @type {(clave: string, forma: Forma, piel: Pintura, lugar: number, sellos?: Sellos) => Pieza} */
export function nace(clave, forma, piel, lugar, sellos) {
  const m = modelo(forma, piel, sellos);
  m.posa(
    {
      pos: { x: 0, y: forma.cm - forma.esferas[1].z, z: 0 },
      eje: { x: 0, y: 1, z: 0 },
      fase: Math.PI / 2,
      giro: 0,
    },
    0,
  );
  m.contorno(CONTORNO.lejos);
  const raiz = new THREE.Group();
  raiz.add(m.grupo);
  const { en, rota } = descansa(forma, lugar);
  raiz.position.copy(en);
  raiz.quaternion.copy(rota);
  return {
    clave,
    raiz,
    modelo: m,
    piel,
    forma,
    lugar,
    como: "reposo",
    hace: 0,
    v: new THREE.Vector3(),
    grueso: CONTORNO.lejos,
  };
}
/** La orilla de papel de cada uno, desde que se mira de cerca la primera vez.
 * @type {WeakMap<Modelo, (si: boolean) => void>} */
const orillas = new WeakMap();
/** De cerca va recortado, como en el menú: contra lo oscuro, la punta se perdía.
 * @type {(p: Pieza, si: boolean) => void} */
function recorta({ modelo: m }, si) {
  let orilla = orillas.get(m);
  if (!orilla) {
    if (!si) return;
    // Se mide del contorno con el que se ve de cerca.
    m.contorno(GRUESO.trompo);
    orilla = halo(m.grupo);
    orillas.set(m, orilla);
  }
  orilla(si);
}
/** @type {(p: Pieza | null, como: Como) => void} */
export function pasa(p, como) {
  if (!p) return;
  recorta(p, como === "cerca");
  p.como = como;
  p.hace = 0;
}
/** Entre un lugar y otro va por arriba: cuánto.
 * @type {(p: Pieza, a: THREE.Vector3) => number} */
export function brinca({ raiz: { position: en } }, a) {
  const falta = Math.hypot(a.x - en.x, a.z - en.z);
  return Math.min(REPOSO.alto, falta * REPOSO.brinca);
}
/** @type {(p: Pieza) => boolean} */
export const quieto = (p) => p.como === "reposo" && p.v.length() < QUIETO;

const jala = new THREE.Vector3();
/** El resorte; en su lugar, además rebota en el paño.
 * @type {(p: Pieza, a: THREE.Vector3, dt: number) => void} */
function resorte(p, a, dt) {
  const en = p.raiz.position;
  const { k, c } = RESORTE[p.como];
  const piso = p.como === "reposo" ? a.y - REPOSO.clava : -Infinity;
  for (let t = dt; t > 0; t -= PASO) {
    const h = Math.min(t, PASO);
    jala.copy(a).sub(en).multiplyScalar(k);
    p.v.addScaledVector(jala, h).multiplyScalar(Math.exp(-c * h));
    en.addScaledVector(p.v, h);
    if (en.y > piso || p.v.y > 0) continue;
    en.y = piso;
    p.v.y *= -REPOSO.rebota;
  }
}
/** Un cuadro hacia el sitio `a` con el giro `rota`. En la mano sigue al dedo
 * aunque se pida calma.
 * @type {(p: Pieza, a: THREE.Vector3, rota: THREE.Quaternion, dt: number, calma: boolean) => void} */
export function persigue(p, a, rota, dt, calma) {
  p.hace += dt;
  const salta = calma && p.como !== "mano";
  if (salta) {
    p.raiz.position.copy(a);
    p.raiz.quaternion.copy(rota);
    p.v.set(0, 0, 0);
  } else {
    resorte(p, a, dt);
    const junto = p.como === "cerca" ? rampa(p.hace, 0, SIGUE.en) : 0;
    const g = REPOSO.gira + junto * SIGUE.rapido;
    p.raiz.quaternion.slerp(rota, 1 - Math.exp(-g * dt));
  }
  const grueso = p.como === "reposo" ? CONTORNO.lejos : GRUESO.trompo;
  const k = salta ? 1 : 1 - Math.exp(-CONTORNO.cambia * dt);
  p.grueso = mezcla(p.grueso, grueso, k);
  p.modelo.contorno(p.grueso);
}
