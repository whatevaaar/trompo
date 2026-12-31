// El cerillo que se raspa para jugar: tiembla para que se sepa, sigue al dedo
// por la lija y prende.
import * as THREE from "three";
import { entre } from "../../base/num.js";
import { cosa } from "./cosas.js";
import { cerillo, llama } from "./fosforo.js";
import { resorte } from "./resorte.js";

const CERILLO = { largo: 5.2, punta: 5.3, llama: 3.4, ladea: 0.32, tumba: 0.5 };
const RESORTE = { jala: 200, frena: 22 };
const RASPA = {
  // Lo que raspa el dedo (cm), y con cuánto recorrido o vuelo (pantallas por
  // segundo) basta al soltarlo.
  dedo: 9,
  basta: 0.35,
  vuelo: 0.6,
  prende: 0.92,
};
const TIEMBLA = { cada: 3.4, dura: 0.5, ritmo: 40, a: 0.05 };
const LLAMA = { crece: 5, lame: [31, 0.1, 23, 0.14], alarga: 1.4 };

/** Dónde va: de dónde sale, cuánto corre al rasparse, y su inclinación.
 * @typedef {{ x: number, raspa: number, y: number, z: number, k: number, gira: number }} Lija */
/** @param {boolean} calma */
export function raspado(calma) {
  const grupo = new THREE.Group();
  const fuego = llama(CERILLO.llama);
  fuego.position.y = CERILLO.punta;
  grupo.add(cosa(cerillo(CERILLO.largo)), fuego);
  const raspa = resorte(0, RESORTE.jala, RESORTE.frena, calma);
  /** Cuánto lleva prendido (s). */
  let prendido = 0;
  let alPrender = () => {};
  /** @type {(seg: number) => number} */
  function tiembla(seg) {
    const { cada, dura, ritmo, a } = TIEMBLA;
    const quieto = !calma && !prendido && !raspa.mano && raspa.x < a;
    return quieto && seg % cada < dura ? Math.sin(seg * ritmo) * a : 0;
  }
  /** @type {(seg: number) => void} */
  function arde(seg) {
    const crece = Math.min(1, prendido * LLAMA.crece);
    const [va, dx, vb, dy] = LLAMA.lame;
    const largo = 1 + Math.min(1, prendido) * LLAMA.alarga;
    fuego.scale.set(
      crece * (1 + dx * Math.sin(seg * va)),
      crece * (1 + dy * Math.sin(seg * vb)) * largo,
      1,
    );
  }
  function prende() {
    raspa.mano = false;
    raspa.meta = 1;
  }
  return {
    grupo,
    fuego,
    prendido: () => prendido,
    prende,
    /** `dx`: lo que va el dedo (cm), hacia la izquierda.
     * @type {(dx: number) => void} */
    lleva(dx) {
      if (prendido || raspa.meta) return;
      raspa.mano = true;
      raspa.x = entre(-dx / RASPA.dedo, 0, 1);
      if (raspa.x > RASPA.prende) prende();
    },
    /** → si prende. @type {(vuelo: number) => boolean} */
    suelta(vuelo) {
      const ya = !!raspa.meta || -vuelo > RASPA.vuelo || raspa.x > RASPA.basta;
      raspa.mano = false;
      raspa.meta = Number(ya);
      return ya;
    },
    apaga() {
      raspa.salta(0);
      prendido = 0;
      fuego.visible = false;
    },
    /** @type {(f: () => void) => void} */
    alPrender(f) {
      alPrender = f;
    },
    /** Un cuadro, en esa lija; `x`, dónde va ella.
     * @type {(dt: number, seg: number, x: number, en: Lija) => void} */
    avanza(dt, seg, x, en) {
      raspa.avanza(dt);
      const k = raspa.x;
      grupo.position.set(x + en.x - k * en.raspa, en.y, en.z);
      grupo.scale.setScalar(en.k);
      const ladea = CERILLO.ladea + tiembla(seg) - k * CERILLO.tumba;
      grupo.rotation.set(en.gira, 0, ladea);
      if (prendido) prendido += dt;
      else if (raspa.meta && k > RASPA.prende) {
        prendido = Math.max(dt, 1 / LLAMA.lame[0]);
        fuego.visible = true;
        alPrender();
      }
      if (prendido) arde(seg);
    },
  };
}
