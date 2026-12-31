// Los ángulos pertenecen al gesto, las piezas de cada brazo se hacen una vez.
import * as THREE from "three";
import { segmento } from "../bulto.js";
import { dedos, antebrazo } from "./manos.js";
import { peso } from "./entrada.js";
/** @import { Pieza, Tintas } from "../bulto.js" */
/**
 * @typedef {object} Ademan
 * @property {number[]} dentro giro hacia el pecho, izquierda y derecha
 * @property {number[]} arriba elevación de cada antebrazo
 * @property {number[]} abre amplitud al reaccionar
 * @property {number[]} [apoyo] giro de las palmas sobre una superficie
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
const apoyo = 1.49;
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
const GIRO = {
  muneca: 0.25,
  alza: 0.21,
  descanso: 0.047,
  vivo: 0.031,
  vueltas: Math.PI * 2,
  retraso: 0.067,
};
/**
 * @typedef {object} Brazo
 * @property {THREE.Group} grupo
 * @property {THREE.Group} mano
 * @property {(t: number, desde: number, fuerza: number, entrada?: import("./entrada.js").Acento[]) => void} mueve  `desde`,
 *   lo que lleva la reacción (s); `fuerza`, qué tanto abre: negativo, se encoge
 */
/** El izquierdo es el 0. @type {(piel: string, i: number, pose: Ademan, tintas: Tintas, trae?: Pieza[], agarre?:import("./manos.js").Agarre) => Brazo} */
export function brazo(piel, i, pose, tintas, trae = [], agarre = "suelta") {
  const s = i === 0 ? -1 : 1;
  const grupo = segmento([antebrazo(piel)], tintas);
  const apoyoMano = pose.apoyo?.[i] ?? 0;
  const abierta = agarre === "palma";
  const piezas = dedos(piel, s, agarre);
  const mano = segmento(abierta ? piezas : piezas.concat(trae), tintas);
  const objeto = abierta && trae.length ? segmento(trae, tintas) : null;
  const centro = [0.22, 0, 0.33];
  if (objeto) {
    objeto.position.fromArray(centro);
    mano.add(objeto);
  }
  mano.position.z = 2;
  grupo.add(mano);
  const codo = [s * apoyo, -0.49, 1.05];
  grupo.position.fromArray(codo);
  return {
    grupo,
    mano,
    mueve(t, desde, fuerza, entrada) {
      let alza = 0,
        abre = 0,
        giro = 0;
      if (entrada)
        for (const a of entrada) {
          const k = peso(t, a);
          const brazo = i === 0 ? a.izq : a.der;
          alza += brazo[0] * k;
          abre += brazo[1] * k;
          giro += brazo[2] * peso(t - GIRO.retraso, a);
        }

      const k = impulso(desde, i) * fuerza;
      const suelto = GIRO.vivo * Math.sin(t * pose.pulso + s);
      grupo.rotation.set(
        -pose.arriba[i] - k * GIRO.alza + suelto - alza,
        -s * (pose.dentro[i] - k * pose.abre[i] - abre),
        s * k * GIRO.descanso,
        "YXZ",
      );
      mano.rotation.set(
        GIRO.descanso + k * GIRO.alza,
        s * (GIRO.descanso - k * GIRO.muneca),
        s * k * GIRO.muneca + giro + apoyoMano + (abierta ? Math.PI / 2 : 0),
      );
      if (objeto) {
        // El trompo conserva la vertical al levantar el brazo; la punta
        // comparte el punto de apoyo de la palma.

        objeto.quaternion
          .copy(grupo.quaternion)
          .multiply(mano.quaternion)
          .invert();
        objeto.rotateY(t * GIRO.vueltas);
      }
    },
  };
}
