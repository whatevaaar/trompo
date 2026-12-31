// El trompo en el menú: gira, se cansa y se acomoda para enseñar su nombre.
import { rango } from "../base/rng.js";
/** @import { Modelo, Pose } from "./modelo.js" */

export const ESCALA = 1.5;
const VITRINA = {
  // Empuje (rad/s) al echarlo a andar, lo que se le va por segundo y el giro
  // en el que ya busca su lugar.
  echa: [44, 56],
  gasta: 0.55,
  cansado: 1.6,
  acomoda: 1.6,
  // Lo que se pasa de largo antes de escoger la cara más cercana.
  margen: 0.9,
  mece: [0.22, 0.8],
  // Ladeo parado y el que gana al cansarse, y qué tan rápido bambolea.
  ladea: [0.1, 0.07],
  firme: 12,
  bambolea: 0.9,
  // Hacia quien mira se ladea menos: si no, se tapa la punta.
  deFrente: 0.35,
  // Dibujado se ve más rápido de lo que gira.
  finge: 2.5,
};

export function vitrina() {
  let impulso = 0;
  let fase = 0;
  /** @type {number | null} */
  let meta = null;
  return {
    echa() {
      impulso = rango(Math.random, VITRINA.echa);
      meta = null;
    },
    /** @type {(m: Modelo, cm: number, dt: number, seg: number) => void} */
    pon(m, cm, dt, seg) {
      impulso *= Math.exp(-VITRINA.gasta * dt);
      if (impulso > VITRINA.cansado) fase += impulso * dt;
      else {
        // Los nombres están a los lados del dibujo: media vuelta entre uno y otro.
        meta ??=
          (Math.ceil((fase + VITRINA.margen) / Math.PI + 1 / 2) - 1 / 2) *
          Math.PI;
        fase += (meta - fase) * (1 - Math.exp(-VITRINA.acomoda * dt));
      }
      const [cuanto, ritmo] = VITRINA.mece;
      const mece = meta === null ? 0 : cuanto * Math.sin(seg * ritmo);
      const flojo = Math.max(0, 1 - impulso / VITRINA.firme);
      const ladeo = VITRINA.ladea[0] + VITRINA.ladea[1] * flojo;
      const a = seg * VITRINA.bambolea;
      const [x, z] = [
        ladeo * Math.sin(a),
        VITRINA.deFrente * ladeo * Math.cos(a),
      ];
      const largo = Math.hypot(x, 1, z);
      const eje = { x: x / largo, y: 1 / largo, z: z / largo };
      const alto = cm * ESCALA;
      /** @type {Pose} */
      const pose = {
        eje,
        pos: { x: eje.x * alto, y: alto, z: eje.z * alto },
        fase: fase + mece,
        giro: impulso * VITRINA.finge,
      };
      m.posa(pose, seg);
      m.grupo.scale.setScalar(ESCALA);
    },
  };
}
