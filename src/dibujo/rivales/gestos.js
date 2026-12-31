// Los ángulos pertenecen al gesto, las piezas de cada brazo se hacen una vez.
import * as THREE from "three";
import { segmento } from "../bulto.js";
import { TINTA } from "../../piezas/tintas.js";
/** @import { Pieza, Tintas } from "../bulto.js" */
/**
 * @typedef {object} Ademan
 * @property {number[]} dentro giro hacia el pecho, izquierda y derecha
 * @property {number[]} arriba elevación de cada antebrazo
 * @property {number[]} abre amplitud al reaccionar
 * @property {number} pulso frecuencia del movimiento
 * @property {number} orgullo cuánto levanta la cara al ganar
 */
export const firme = {
  dentro: [1.37, 1.37],
  arriba: [0.31, -0.038],
  abre: [0.67, 0.56],
  pulso: 2,
  orgullo: 0.23,
};
const { smoothstep } = THREE.MathUtils;
const COMPAS = {
  anticipa: 0.13,
  inicio: 0.22,
  tope: 0.58,
  vuelta: 0.82,
  fin: 1.53,
  retraso: 0.105,
  rebote: 0.07,
};
const MANO = {
  apoyo: 1.49,
  ancho: 0.183,
  paso: 0.144,
  alto: 0.211,
  profundo: 0.55,
  pulgar: 0.185,
  radio: 0.145,
};
const DEDOS = [0.31, 0.35, 0.333, 0.269];
/** Cuánto va de una reacción a los `t` segundos: se prepara, llega y regresa.
 * La otra mano va atrás. @type {(t: number, lado: number) => number} */
export function impulso(t, lado) {
  const { anticipa, inicio, tope, vuelta, fin, retraso, rebote } = COMPAS;
  const x = t - lado * retraso;
  const prepara = smoothstep(x, 0, anticipa) - smoothstep(x, anticipa, inicio);
  return (
    smoothstep(x, inicio, tope) - smoothstep(x, vuelta, fin) - prepara * rebote
  );
}
/** @type {(piel: string, s: number, trae: Pieza[]) => Pieza[]} */
function dedos(piel, s, trae) {
  const { paso, ancho, alto, profundo, pulgar, radio } = MANO;
  /** @type {Pieza[]} */
  const piezas = [
    { color: piel, bola: [0.251, 0.326, 0.445], en: [0, 0, 0.28] },
    {
      color: piel,
      bola: [radio, 0.128, 0.28],
      en: [-s * pulgar, 0.207, 0.31],
      gira: [0.43, 0, 0],
      sinFilo: true,
    },
    ...trae,
  ];
  DEDOS.forEach((l, i) => {
    const y = alto - i * paso;
    piezas.push({
      color: piel,
      en: [0, y, profundo],
      bola: [ancho, 0.096, l],
      sinFilo: true,
    });
    if (i < DEDOS.length - 1)
      piezas.push({
        color: TINTA,
        en: [-s * radio, y - paso / 2, profundo],
        bola: [0.021, 0.015, 0.161],
        sinFilo: true,
      });
  });
  return piezas;
}
const GIRO = {
  muneca: 0.25,
  alza: 0.21,
  descanso: 0.047,
  vivo: 0.031,
};
/**
 * @typedef {object} Brazo
 * @property {THREE.Group} grupo
 * @property {THREE.Group} mano
 * @property {(t: number, desde: number, fuerza: number) => void} mueve  `desde`,
 *   lo que lleva la reacción (s); `fuerza`, qué tanto abre: negativo, se encoge
 */
/** El izquierdo es el 0. @type {(piel: string, i: number, pose: Ademan, tintas: Tintas, trae?: Pieza[]) => Brazo} */
export function brazo(piel, i, pose, tintas, trae = []) {
  const s = i === 0 ? -1 : 1;
  const grupo = segmento(
    [{ color: piel, en: [0, 0, 0.96], bola: [0.42, 0.394, 1.34] }],
    tintas,
  );
  const mano = segmento(dedos(piel, s, trae), tintas);
  mano.position.z = 2;
  grupo.add(mano);
  const codo = [s * MANO.apoyo, -0.49, 1.05];
  grupo.position.fromArray(codo);
  return {
    grupo,
    mano,
    mueve(t, desde, fuerza) {
      const k = impulso(desde, i) * fuerza;
      const suelto = GIRO.vivo * Math.sin(t * pose.pulso + s);
      grupo.rotation.set(
        -pose.arriba[i] - k * GIRO.alza + suelto,
        -s * (pose.dentro[i] - k * pose.abre[i]),
        s * k * GIRO.descanso,
        "YXZ",
      );
      mano.rotation.set(
        GIRO.descanso + k * GIRO.alza,
        s * (GIRO.descanso - k * GIRO.muneca),
        s * k * GIRO.muneca,
      );
    },
  };
}
