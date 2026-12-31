// Los ángulos pertenecen al gesto, las piezas de cada brazo se hacen una vez.
import { MathUtils } from "three";
import { segmento } from "../bulto.js";
import { TINTA } from "../../piezas/tintas.js";
/** @import {Pieza} from "../bulto.js" */
/**
 * @typedef {object} Ademan
 * @property {number[]} dentro giro hacia el pecho, izquierda y derecha
 * @property {number[]} arriba elevación de cada antebrazo
 * @property {number[]} abre amplitud al reaccionar
 * @property {number} pulso frecuencia del movimiento
 * @property {number} orgullo cuánto levanta la cara al ganar
 * @property {number} revés cuánto baja la cabeza al perder
 */
export const firme = {
  dentro: [1.37, 1.37],
  arriba: [0.31, -0.038],
  abre: [0.67, 0.56],
  pulso: 2,
  orgullo: 0.23,
  revés: 0.12,
};
const compas = {
  anticipa: 0.13,
  inicio: 0.22,
  tope: 0.58,
  vuelta: 0.82,
  fin: 1.53,
  retraso: 0.105,
  rebote: 0.07,
};
const anatomia = {
  apoyo: 1.49,
  ancho: 0.183,
  paso: 0.144,
  alto: 0.211,
  profundo: 0.55,
  pulgar: 0.185,
  radio: 0.145,
};
const largos = [0.31, 0.35, 0.333, 0.269];
/** @type {(t:number,lado:number)=>number} */
export function impulso(t, lado) {
  const { anticipa, inicio, tope, vuelta, fin, retraso, rebote } = compas;
  const x = t - lado * retraso;
  const prepara =
    MathUtils.smoothstep(x, 0, anticipa) -
    MathUtils.smoothstep(x, anticipa, inicio);
  return (
    MathUtils.smoothstep(x, inicio, tope) -
    MathUtils.smoothstep(x, vuelta, fin) -
    prepara * rebote
  );
}
/** @type {(piel:string,s:number,extra:Pieza[])=>Pieza[]} */
function dedos(piel, s, extra) {
  const { paso, ancho, alto, profundo, pulgar, radio } = anatomia;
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
    ...extra,
  ];
  largos.forEach((l, i) => {
    const y = alto - i * paso;
    piezas.push({
      color: piel,
      en: [0, y, profundo],
      bola: [ancho, 0.096, l],
      sinFilo: true,
    });
    if (i < largos.length - 1)
      piezas.push({
        color: TINTA,
        en: [-s * radio, y - paso / 2, profundo],
        bola: [0.021, 0.015, 0.161],
        sinFilo: true,
      });
  });
  return piezas;
}
const giro = {
  muneca: 0.25,
  alza: 0.21,
  descanso: 0.047,
  vivo: 0.031,
  entrada: 0.35,
};
/** @type {(piel:string,i:number,pose:Ademan,extra?:Pieza[])=>{grupo:import('three').Group,mano:import('three').Group,mueve:(t:number,desde:number,estado:number)=>void}} */
export function brazo(piel, i, pose, extra = []) {
  const s = i === 0 ? -1 : 1;
  const grupo = segmento([
    { color: piel, en: [0, 0, 0.96], bola: [0.42, 0.394, 1.34] },
  ]);
  const mano = segmento(dedos(piel, s, extra));
  mano.position.z = 2;
  grupo.add(mano);
  const codo = [s * anatomia.apoyo, -0.49, 1.05];
  grupo.position.fromArray(codo);
  return {
    grupo,
    mano,
    mueve(t, desde, estado) {
      const k =
        impulso(desde, i) *
        (estado === 0 ? 1 : estado === 1 ? 1 : -giro.entrada);
      const suelto = giro.vivo * Math.sin(t * pose.pulso + s);
      grupo.rotation.set(
        -pose.arriba[i] - k * giro.alza + suelto,
        -s * (pose.dentro[i] - k * pose.abre[i]),
        s * k * giro.descanso,
        "YXZ",
      );
      mano.rotation.set(
        giro.descanso + k * giro.alza,
        s * (giro.descanso - k * giro.muneca),
        s * k * giro.muneca,
      );
    },
  };
}
