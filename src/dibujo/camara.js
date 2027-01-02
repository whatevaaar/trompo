// Desde dónde se mira: el menú, como él lo pida; la caja de Tesoros, de cerca; la
// mesa, desde arriba y siguiendo la pelea.
import * as THREE from "three";
import { entre } from "../base/num.js";
import { FOV } from "./mirador.js";
/** @import { Mirada } from "./mirador.js" */
/** @import { Vec } from "../base/vec.js" */

const LENTE = { cerca: 0.5, lejos: 400 };
// Pares: en vertical y en horizontal.
const MESA = {
  fov: 46,
  // Elevación (rad) y lo más que se aleja (medio ancho, cm).
  sube: [0.66, 0.5],
  tope: [29.5, 32],
  minimo: 8.5,
  // Con más de dos hay más a quién perder de vista: otro poco de aire.
  aire: 6.5,
  aireDeVarios: 8,
  solo: 5,
  // Lo hondo ocupa distinto que lo ancho.
  hondo: [0.72, 1.15],
  mira: 1.5,
  // Qué tan rápido va (1/s) al seguir, al alejarse y al acercarse.
  sigue: 5.5,
  abre: 9,
  cierra: 2,
};
// Lo que tarda en ir de la portada a la caja y en regresar (s), y cuánto se
// asoma (cm) cuando el dedo va a la orilla.
const VIAJE = { va: 0.46, vuelve: 0.4, asoma: [1.1, 0.9], sigue: 5 };
// Qué tan rápido se acomoda a lo que la página deja libre (1/s), y cuándo ya llegó.
const LIBRE = { ritmo: 9, nada: 0.5 };
/** Más angosto que esto (ancho/alto) es vertical. */
const VERTICAL = 0.8;
/** @type {(fov: number) => number} */
const mitad = (fov) => Math.tan((fov * Math.PI) / 360);

/** @type {(v: number[]) => number} */
const promedio = (v) => v.reduce((s, q) => s + q, 0) / v.length;
/** @type {(v: number[]) => number} */
const enMedio = (v) => (Math.min(...v) + Math.max(...v)) / 2;

/** El campo de la mesa (grados), y si esa pantalla está acostada: 1; si no, 0. */
export const VISTA = {
  fov: MESA.fov,
  como: (/** @type {number} */ aspecto) => (aspecto < VERTICAL ? 0 : 1),
};
/** Dónde se para el ojo para ver ese punto, con ese medio ancho (cm) y tanto más de
 * lo normal levantado (rad).
 * `como`: si la pantalla está acostada, cuando lo que se ve es solo una parte.
 * @type {(ve: { x: number, y: number, z: number, ancho: number, sube: number }, aspecto: number, como?: number) => Vec} */
export function ojoDe(ve, aspecto, como = VISTA.como(aspecto)) {
  const largo = ve.ancho / (mitad(MESA.fov) * Math.min(1, aspecto));
  const sube = MESA.sube[como] + ve.sube;
  const alto = ve.y - MESA.mira;
  return {
    x: ve.x,
    y: Math.sin(sube) * largo + alto,
    z: ve.z + Math.cos(sube) * largo,
  };
}

/** Con `calma`, salta a donde se le pide.
 * @param {boolean} calma */
export function camara(calma) {
  const { cerca, lejos } = LENTE;
  const cam = new THREE.PerspectiveCamera(MESA.fov, 1, cerca, lejos);
  // `sube`: cuánto más de lo normal se levanta (rad).
  const ve = { x: 0, y: MESA.mira, z: 0, ancho: MESA.tope[0], sube: 0 };
  let quiere = { ...ve };
  /** Qué tan rápido va a lo que se le pidió ver (1/s); 0, sigue la pelea. */
  let enfoca = 0;
  let enMenu = true;
  let [w, h] = [1, 1];
  /** Lo que la página deja libre (px): donde va lo que se encuadra. El resto de la
   * pantalla también se dibuja, alrededor. */
  const hueco = { x: 0, y: 0, w: 1, h: 1 };
  let libre = { ...hueco };
  /** La caja: su mirada y qué tanto se llegó. @type {Mirada | null} */
  let caja = null;
  /** Desde dónde se ve el menú. @type {Mirada | null} */
  let menu = null;
  let enCaja = false;
  let va = 0;
  const asoma = { x: 0, y: 0, quiereX: 0, quiereY: 0 };
  const mira = new THREE.Vector3();
  const cual = () => VISTA.como(w / h);

  /** @type {(dt: number) => void} */
  function delMenu(dt) {
    if (!menu) return;
    cam.position.copy(menu.ojo);
    mira.copy(menu.mira);
    if (caja) enLaCaja(caja, dt);
    cam.lookAt(mira);
  }
  /** @type {(m: Mirada, dt: number) => void} */
  function enLaCaja(m, dt) {
    const paso = enCaja ? dt / VIAJE.va : -dt / VIAJE.vuelve;
    va = calma ? Number(enCaja) : entre(va + paso, 0, 1);
    const k = THREE.MathUtils.smoothstep(va, 0, 1);
    const s = 1 - Math.exp(-VIAJE.sigue * dt);
    asoma.x += (asoma.quiereX - asoma.x) * s;
    asoma.y += (asoma.quiereY - asoma.y) * s;
    cam.position.lerp(m.ojo, k);
    cam.position.x += asoma.x * VIAJE.asoma[0] * k;
    cam.position.z += asoma.y * VIAJE.asoma[1] * k;
    mira.lerp(m.mira, k);
  }
  /** @type {(dt: number) => void} */
  function enMesa(dt) {
    const salto = calma && enfoca;
    const k = salto ? 1 : 1 - Math.exp(-(enfoca || MESA.sigue) * dt);
    ve.x += (quiere.x - ve.x) * k;
    ve.y += (quiere.y - ve.y) * k;
    ve.z += (quiere.z - ve.z) * k;
    ve.sube += (quiere.sube - ve.sube) * k;
    const va = quiere.ancho > ve.ancho ? MESA.abre : MESA.cierra;
    const cambia = enfoca ? k : 1 - Math.exp(-va * dt);
    ve.ancho += (quiere.ancho - ve.ancho) * cambia;
    const { x, y, z } = ojoDe(ve, hueco.w / hueco.h, cual());
    cam.position.set(x, y, z);
    cam.lookAt(ve.x, ve.y, ve.z);
  }
  function ajusta() {
    cam.fov = enMenu ? FOV : MESA.fov;
    // También pone la proporción y recalcula.
    cam.setViewOffset(hueco.w, hueco.h, -hueco.x, -hueco.y, w, h);
  }
  /** Se acomoda a lo libre. @type {(k: number) => void} */
  function corre(k) {
    /** @type {("x" | "y" | "w" | "h")[]} */
    const lados = ["x", "y", "w", "h"];
    const falta = lados.some((l) => Math.abs(libre[l] - hueco[l]) > LIBRE.nada);
    if (!falta) return;
    for (const l of lados) hueco[l] += (libre[l] - hueco[l]) * k;
    ajusta();
  }
  return {
    cam,
    /** Va a la caja o regresa al menú. @type {(si: boolean) => void} */
    haciaCaja(si) {
      enCaja = si;
      asoma.quiereX = asoma.quiereY = 0;
    },
    /** Desde dónde se mira la caja. @type {(m: Mirada) => void} */
    ponCaja(m) {
      caja = m;
    },
    /** @type {(m: Mirada) => void} */
    ponMenu(m) {
      menu = m;
    },
    /** Qué tanto se llegó a la caja, de 0 a 1. */
    llego: () => va,
    /** Se asoma un poco hacia ahí (de -1 a 1). @type {(x: number, y: number) => void} */
    asoma(x, y) {
      if (calma) return;
      asoma.quiereX = x;
      asoma.quiereY = y;
    },
    /** @type {(ancho: number, alto: number) => void} */
    mide(ancho, alto) {
      [w, h] = [ancho, alto];
      libre = { x: 0, y: 0, w, h };
      Object.assign(hueco, libre);
      ajusta();
    },
    /** Lo que tapa la página (px). `ya`: de una vez.
     * @type {(tapa: { arriba: number, abajo: number, derecha: number }, ya?: boolean) => void} */
    libre({ arriba, abajo, derecha }, ya = false) {
      libre = { x: 0, y: arriba, w: w - derecha, h: h - arriba - abajo };
      if (!ya && !calma) return;
      Object.assign(hueco, libre);
      ajusta();
    },
    /** @type {(si: boolean) => void} */
    modo(si) {
      enMenu = si;
      va = 0;
      ajusta();
      const ancho = MESA.tope[cual()];
      Object.assign(ve, { x: 0, y: MESA.mira, z: 0, ancho, sube: 0 });
      quiere = { ...ve };
      enfoca = 0;
    },
    /** Encuadra estos puntos; sin puntos, el círculo. `varios`: son más de dos, y
     * se centra en lo que ocupan para no alejarse de más.
     * @type {(p: Vec[], varios?: boolean) => void} */
    sigue(p, varios = false) {
      const i = cual();
      const tope = MESA.tope[i];
      enfoca = 0;
      quiere = { x: 0, y: MESA.mira, z: 0, ancho: tope, sube: 0 };
      if (!p.length) return;
      const centro = varios ? enMedio : promedio;
      const [x, z] = [centro(p.map((q) => q.x)), centro(p.map((q) => q.z))];
      const lejos = p.map((q) =>
        Math.max(Math.abs(q.x - x), Math.abs(q.z - z) * MESA.hondo[i]),
      );
      const d = p.length > 1 ? Math.max(...lejos) : MESA.solo;
      const aire = varios ? MESA.aireDeVarios : MESA.aire;
      const ancho = entre(d + aire, MESA.minimo, tope);
      quiere = { x, y: MESA.mira, z, ancho, sube: 0 };
    },
    /** Se va a ver algo en particular: qué punto, con cuánto a los lados (cm) y
     * qué tan rápido (1/s), y cuánto más desde arriba (rad).
     * @type {(p: Vec, ancho: number, ritmo: number, sube?: number) => void} */
    enfoca(p, ancho, ritmo, sube = 0) {
      enfoca = ritmo;
      quiere = { ...p, ancho, sube };
    },
    /** Ancho entre alto. */
    aspecto: () => w / h,
    /** 1 si la pantalla está acostada; si no, 0. */
    acostado: cual,
    /** @type {(dt: number) => void} */
    avanza(dt) {
      corre(1 - Math.exp(-LIBRE.ritmo * dt));
      if (enMenu) delMenu(dt);
      else enMesa(dt);
    },
  };
}
