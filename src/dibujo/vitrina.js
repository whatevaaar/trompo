// El trompo en el menú: gira, se cansa y se acomoda para enseñar su nombre.
import { mezcla } from "../base/num.js";
import { rango } from "../base/rng.js";
/** @import { Modelo, Pose } from "./modelo.js" */

/** A qué tamaño se ve en el menú. */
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
  // De cerca, para verlo bien, se mece menos.
  derecho: 0.35,
  // Dibujado se ve más rápido de lo que gira.
  finge: 2.5,
  // Después de una prueba: con cuánto giro se queda, y qué tan rápido regresa a su
  // lugar (1/s).
  queda: 9,
  regresa: 5,
};
/** @typedef {{ avanza: (dt: number) => Pose | null }} Prueba  cómo anda de verdad */
// Con menos que esto ya llegó.
const CASI = 0.01;

/** De donde acabó la prueba a su lugar: le falta `k`.
 * @type {(a: Pose, de: Pose, k: number) => void} */
function acerca(a, de, k) {
  for (const e of /** @type {const} */ (["x", "y", "z"])) {
    a.pos[e] = mezcla(a.pos[e], de.pos[e] * ESCALA, k);
    a.eje[e] = mezcla(a.eje[e], de.eje[e], k);
  }
  const largo = Math.hypot(a.eje.x, a.eje.y, a.eje.z);
  for (const e of /** @type {const} */ (["x", "y", "z"])) a.eje[e] /= largo;
}

export function vitrina() {
  let impulso = 0;
  let fase = 0;
  /** @type {number | null} */
  let meta = null;
  /** @type {Prueba | null} */
  let prueba = null;
  /** Lo que le falta para regresar a su lugar: de 1 a 0. */
  let lejos = 0;
  /** La última de la prueba. @type {Pose | null} */
  let ultima = null;
  /** Mientras dure la prueba, manda ella. → si manda.
   * @type {(m: Modelo, dt: number, seg: number) => boolean} */
  function deVerdad(m, dt, seg) {
    const pose = prueba?.avanza(dt);
    if (!pose) {
      if (prueba) impulso = VITRINA.queda;
      prueba = null;
      return false;
    }
    ultima = pose;
    lejos = 1;
    fase = pose.fase;
    const { x, y, z } = pose.pos;
    const pos = { x: x * ESCALA, y: y * ESCALA, z: z * ESCALA };
    m.posa({ ...pose, pos }, seg);
    m.grupo.scale.setScalar(ESCALA);
    return true;
  }
  return {
    /** `como`: cómo anda de verdad; sin decir, nada más gira. @type {(como?: Prueba) => void} */
    echa(como) {
      prueba = como ?? null;
      impulso = rango(Math.random, VITRINA.echa);
      meta = null;
    },
    /** Si está probando. */
    prueba: () => !!prueba,
    /** `firme`: se para más derecho.
     * @type {(m: Modelo, cm: number, dt: number, seg: number, firme?: boolean) => void} */
    pon(m, cm, dt, seg, firme = false) {
      if (prueba && deVerdad(m, dt, seg)) return;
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
      const suyo = VITRINA.ladea[0] + VITRINA.ladea[1] * flojo;
      const ladeo = suyo * (firme ? VITRINA.derecho : 1);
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
      lejos *= Math.exp(-VITRINA.regresa * dt);
      if (ultima && lejos > CASI) acerca(pose, ultima, lejos);
      m.posa(pose, seg);
      m.grupo.scale.setScalar(ESCALA);
    },
  };
}
