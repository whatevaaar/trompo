// La tapa de la caja: cuánto está abierta y quién la mueve. Se abre con un
// resorte, se cierra por su peso y en la mano va a donde va el dedo (ADR 0021).
import * as THREE from "three";
import { mezcla } from "../base/num.js";
/** @import { Estuche } from "./estuche.js" */

const ABRE = { k: 330, c: 25 };
const CIERRA = {
  // Con qué empieza a caer, y lo que la jala su peso (1/s y 1/s²).
  empuja: 1.2,
  peso: 15,
  // Al pegar rebota tantito, si trae con qué.
  rebota: 0.2,
  apenas: 0.7,
  // Lo que se queda cerrada antes de que la cámara se vaya (s).
  espera: 0.24,
};
const MANO = {
  // De aquí para abajo, se cierra; más rápido que esto (1/s) manda el vuelo.
  mitad: 0.5,
  vuelo: 1.6,
  // Lo que da de más hacia atrás, y qué tan pronto olvida su vuelo (1/s).
  tope: 1.03,
  olvida: 22,
  // Más cerca de la bisagra que esto (cm) se movería de golpe.
  brazo: 9,
};
// El cabeceo que la delata: con qué empieza (1/s).
const CABECEA = 1.5;
// Con esto de más o de menos ya cuenta como abierta.
const QUIETA = 0.08;
const PASO = 0.008;
const TANTEOS = 18;

/** @typedef {"golpe" | "cerrada"} Paso */
/**
 * @param {Estuche} caja
 * @param {THREE.PerspectiveCamera} cam
 * @param {boolean} calma  sin vuelos ni rebotes; la mano sí la mueve
 */
export function tapa(caja, cam, calma) {
  let k = 0;
  let v = 0;
  let mano = false;
  /** Si ya venía cayendo o la mano la movió: solo así se cierra al soltarla. */
  let baja = false;
  /** La están cerrando a propósito: al acabar hay que avisar. */
  let cierra = false;
  let pego = false;
  let espera = 0;
  let antes = 0;
  /** De dónde la agarraron, desde la bisagra (cm). */
  const agarre = new THREE.Vector3();
  const ve = new THREE.Vector3();
  /** Lo que el dedo quedó lejos de ese punto al agarrarla. */
  let corre = 0;

  /** A qué altura de la pantalla (de -1 a 1) quedaría lo agarrado.
   * @type {(k: number) => number} */
  const alto = (k) => caja.enTapa(ve.copy(agarre), k).project(cam).y;

  /** @type {(dt: number) => void} */
  function sube(dt) {
    for (let t = dt; t > 0; t -= PASO) {
      const h = Math.min(t, PASO);
      v = (v + (1 - k) * ABRE.k * h) * Math.exp(-ABRE.c * h);
      k += v * h;
    }
  }
  /** → si acaba de pegar. @type {(dt: number) => boolean} */
  function cae(dt) {
    v -= CIERRA.peso * dt;
    k += v * dt;
    if (k > 0) return false;
    k = 0;
    v = -v * CIERRA.rebota;
    if (v < CIERRA.apenas) v = 0;
    const primera = !pego;
    pego = true;
    return primera;
  }
  return {
    /** Un cuadro. `libre`: si ya toca que esté abierta. → qué pasó.
     * @type {(dt: number, libre: boolean) => Paso | null} */
    avanza(dt, libre) {
      /** @type {Paso | null} */
      let paso = null;
      if (mano) {
        const va = (k - antes) / Math.max(dt, PASO);
        v = mezcla(v, va, 1 - Math.exp(-MANO.olvida * dt));
        antes = k;
      } else if (libre && !cierra) {
        if (calma) k = 1;
        else sube(dt);
        pego = false;
      } else if (k > 0 || v > 0 || !pego) {
        if (calma) k = v = 0;
        const golpe = cae(dt);
        if (golpe && cierra) paso = "golpe";
        espera = CIERRA.espera;
      } else if (cierra && espera > 0) {
        espera -= dt;
        // Y así se queda, hasta que alguien la abra.
        if (espera <= 0) paso = "cerrada";
      }
      caja.abre(k);
      return paso;
    },
    /** Cuánto está abierta, de 0 a 1. */
    cuanto: () => k,
    /** Si está abierta y ya casi no se mueve. */
    abierta: () => !mano && !cierra && Math.abs(1 - k) < QUIETA,
    enMano: () => mano,
    /** → si el rayo la tocó, y ahí se queda agarrada.
     * @type {(rayo: THREE.Ray, y: number) => boolean} */
    toma(rayo, y) {
      const en = caja.tocaTapa(rayo);
      if (!en) return false;
      agarre.copy(en);
      agarre.z = Math.max(agarre.z, MANO.brazo);
      corre = alto(k) - y;
      mano = true;
      baja = cierra;
      cierra = pego = false;
      v = 0;
      antes = k;
      return true;
    },
    /** La lleva a donde va el dedo (de -1 a 1). @type {(y: number) => void} */
    lleva(y) {
      baja = true;
      let [abajo, arriba] = [0, MANO.tope];
      for (let i = 0; i < TANTEOS; i++) {
        const m = (abajo + arriba) / 2;
        if (alto(m) < y + corre) abajo = m;
        else arriba = m;
      }
      k = (abajo + arriba) / 2;
    },
    /** → si se va a cerrar. Si no `cuenta`, o solo la tocaron abriéndose, se abre.
     * @type {(cuenta: boolean) => boolean} */
    suelta(cuenta) {
      mano = false;
      const cae = Math.abs(v) > MANO.vuelo ? v < 0 : k < MANO.mitad;
      cierra = cuenta && baja && cae;
      return cierra;
    },
    /** Se cierra sola, con su peso. */
    cierra() {
      if (cierra) return;
      mano = false;
      cierra = true;
      v = Math.min(v, -CIERRA.empuja);
    },
    /** Que se quede abierta, o que se abra. */
    abre() {
      mano = cierra = false;
    },
    /** Baja tantito y regresa. */
    cabecea() {
      if (!calma) v -= CABECEA;
    },
  };
}
