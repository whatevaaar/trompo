// Desde dónde se mira la caja: casi desde arriba, tan cerca como quepa.
import * as THREE from "three";
import { esquinas } from "./estuche.js";

export const FOV = 34;
const MIRA = {
  // Elevación (rad), parado y acostado.
  sube: [1.13, 1.08],
  // Lo que ocupa de la pantalla (de -1 a 1): a los lados, abajo y arriba.
  lados: 0.9,
  abajo: [-0.93, -0.92],
  arriba: [0.97, 0.94],
  // Cuánto de la tapa se tiene que ver.
  tapa: [0.55, 0.22],
  vueltas: 24,
  // Entre estas distancias se busca (cm).
  entre: [30, 260],
};

/** @typedef {{ ojo: THREE.Vector3, mira: THREE.Vector3 }} Mirada */
/** La mirada que hace caber la caja en una pantalla de esta proporción, desde
 * el centro de la caja. @type {(aspecto: number) => Mirada} */
export function mirador(aspecto) {
  const i = aspecto < 1 ? 0 : 1;
  const { caja, tapa } = esquinas();
  const cam = new THREE.PerspectiveCamera(FOV, aspecto);
  const hacia = new THREE.Vector3(
    0,
    Math.sin(MIRA.sube[i]),
    Math.cos(MIRA.sube[i]),
  );
  const mira = new THREE.Vector3();
  /** Dónde quedan sus orillas en la pantalla. @type {(d: number) => { x: number, abajo: number, arriba: number }} */
  const mide = (d) => {
    cam.position.copy(mira).addScaledVector(hacia, d);
    cam.lookAt(mira);
    cam.updateMatrixWorld();
    /** @type {(v: THREE.Vector3) => THREE.Vector3} */
    const ve = (v) => v.clone().project(cam);
    const c = caja.map(ve);
    const alto = Math.max(...c.map((p) => p.y));
    const lejos = Math.max(...tapa.map((v) => ve(v).y));
    return {
      x: Math.max(...c.map((p) => Math.abs(p.x))),
      abajo: Math.min(...c.map((p) => p.y)),
      arriba: alto + (lejos - alto) * MIRA.tapa[i],
    };
  };
  let [cerca, lejos] = MIRA.entre;
  for (let n = 0; n < MIRA.vueltas; n++) {
    const d = (cerca + lejos) / 2;
    // Primero se centra a esta distancia y luego se ve si cabe.
    let m = mide(d);
    const centro = (MIRA.abajo[i] + MIRA.arriba[i]) / 2;
    const alto = d * Math.tan((FOV * Math.PI) / 360);
    mira.z -=
      (((m.abajo + m.arriba) / 2 - centro) * alto) / Math.sin(MIRA.sube[i]);
    m = mide(d);
    const cabe =
      m.x < MIRA.lados && m.arriba - m.abajo < MIRA.arriba[i] - MIRA.abajo[i];
    if (cabe) lejos = d;
    else cerca = d;
  }
  mide(lejos);
  return { ojo: cam.position.clone(), mira };
}
