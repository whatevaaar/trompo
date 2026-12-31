// Desde dónde se mira: la portada, de cerca y a la altura del trompo; la mesa,
// desde arriba y siguiendo la pelea.
import * as THREE from "three";
import { entre } from "../base/num.js";
import { TITULAR } from "./barda.js";
import { FOV } from "./mirador.js";
/** @import { Mirada } from "./mirador.js" */
/** @import { Vec } from "../base/vec.js" */

const LENTE = { cerca: 0.5, lejos: 400 };
const PORTADA = {
  fov: FOV,
  // Lo que debe caber a lo ancho y a lo alto (cm), parado y acostado: el
  // trompo y, arriba, el letrero completo.
  cabe: [
    [13.2, 18.8],
    [15, 19.6],
  ],
  ojo: 13,
  mira: [8.6, 8.9],
  // Qué tan rápido se acomoda (1/s) al cambiar de pantalla.
  acomoda: 9,
  mece: [0.1, 0.45],
};
// Pares: en vertical y en horizontal.
const MESA = {
  fov: 46,
  // Elevación (rad) y lo más que se aleja (medio ancho, cm).
  sube: [0.66, 0.5],
  tope: [29.5, 32],
  minimo: 8.5,
  aire: 6.5,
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
const VIAJE = { va: 0.46, vuelve: 0.4, asoma: [5, 4], sigue: 5 };
/** Más angosto que esto (ancho/alto) es vertical. */
const VERTICAL = 0.8;
// El centro del letrero, visto desde arriba (cm).
const LETRERO = { x: (TITULAR[0].x + TITULAR[1].x) / 2, z: TITULAR[0].z };
/** @type {(fov: number) => number} */
const mitad = (fov) => Math.tan((fov * Math.PI) / 360);

/** Con `calma`, al cambiar de pantalla salta a su lugar.
 * @param {boolean} calma */
export function camara(calma) {
  const { cerca, lejos } = LENTE;
  const cam = new THREE.PerspectiveCamera(MESA.fov, 1, cerca, lejos);
  // `sube`: cuánto más de lo normal se levanta (rad).
  const ve = { x: 0, y: MESA.mira, z: 0, ancho: MESA.tope[0], sube: 0 };
  let quiere = { ...ve };
  /** Qué tan rápido va a lo que se le pidió ver (1/s); 0, sigue la pelea. */
  let enfoca = 0;
  let portada = true;
  let [w, h] = [1, 1];
  let tapado = { abajo: 0, lado: 0 };
  let taparan = tapado;
  let salta = true;
  /** Por dónde va el vaivén de la portada, de -1 a 1. */
  let vaiven = 0;
  /** La caja: su mirada y qué tanto se llegó. @type {Mirada | null} */
  let caja = null;
  let enCaja = false;
  let va = 0;
  const asoma = { x: 0, y: 0, quiereX: 0, quiereY: 0 };
  const mira = new THREE.Vector3();
  const cual = () => (cam.aspect < VERTICAL ? 0 : 1);

  /** @type {(dt: number, seg: number) => void} */
  function enPortada(dt, seg) {
    const k = salta ? 1 : 1 - Math.exp(-PORTADA.acomoda * dt);
    tapado = {
      abajo: tapado.abajo + (taparan.abajo - tapado.abajo) * k,
      lado: tapado.lado + (taparan.lado - tapado.lado) * k,
    };
    salta = calma;
    ajusta();
    // La distancia sale del hueco que deja el menú.
    const [ancho, alto] = PORTADA.cabe[cual()];
    const cabe =
      Math.max(ancho / (w - tapado.lado), alto / (h - tapado.abajo)) * h;
    const largo = cabe / 2 / mitad(PORTADA.fov);
    const [cuanto, ritmo] = PORTADA.mece;
    vaiven = Math.sin(seg * ritmo);
    const a = cuanto * vaiven;
    cam.position.set(Math.sin(a) * largo, PORTADA.ojo, Math.cos(a) * largo);
    // El letrero apenas cabe de ancho: se queda centrado, y lo que se mueve es
    // el trompo, que tiene de sobra a los lados.
    const { x, z } = cam.position;
    const corre = x + ((LETRERO.x - x) * z) / (z - LETRERO.z);
    mira.set(corre, PORTADA.mira[cual()], 0);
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
    const largo = ve.ancho / (mitad(MESA.fov) * Math.min(1, cam.aspect));
    const sube = MESA.sube[cual()] + ve.sube;
    const z = ve.z + Math.cos(sube) * largo;
    const alto = ve.y - MESA.mira;
    cam.position.set(ve.x, Math.sin(sube) * largo + alto, z);
    cam.lookAt(ve.x, ve.y, ve.z);
  }
  function ajusta() {
    cam.aspect = w / h;
    cam.fov = portada ? PORTADA.fov : MESA.fov;
    // Lo que tapa el menú no cuenta: el trompo se centra en lo que queda.
    const { abajo, lado } = tapado;
    if (portada) cam.setViewOffset(w, h, lado / 2, abajo / 2, w, h);
    else cam.clearViewOffset();
    cam.updateProjectionMatrix();
  }
  return {
    cam,
    /** Va a la caja o regresa a la portada. @type {(si: boolean) => void} */
    haciaCaja(si) {
      enCaja = si;
      asoma.quiereX = asoma.quiereY = 0;
    },
    /** Desde dónde se mira la caja. @type {(m: Mirada) => void} */
    ponCaja(m) {
      caja = m;
    },
    vaiven: () => vaiven,
    /** Qué tanto se llegó a la caja, de 0 a 1. */
    llego: () => va,
    /** Se asoma un poco hacia ahí (de -1 a 1). @type {(x: number, y: number) => void} */
    asoma(x, y) {
      if (calma) return;
      asoma.quiereX = x;
      asoma.quiereY = y;
    },
    /** @type {(ancho: number, alto: number, tapa: { abajo: number, lado: number }) => void} */
    mide(ancho, alto, tapa) {
      [w, h, taparan] = [ancho, alto, tapa];
      ajusta();
    },
    /** @type {(si: boolean) => void} */
    modo(si) {
      portada = si;
      salta = true;
      va = 0;
      ajusta();
      const ancho = MESA.tope[cual()];
      Object.assign(ve, { x: 0, y: MESA.mira, z: 0, ancho, sube: 0 });
      quiere = { ...ve };
      enfoca = 0;
    },
    /** Encuadra estos puntos; sin puntos, el círculo. @type {(p: Vec[]) => void} */
    sigue(p) {
      const i = cual();
      const tope = MESA.tope[i];
      enfoca = 0;
      quiere = { x: 0, y: MESA.mira, z: 0, ancho: tope, sube: 0 };
      if (!p.length) return;
      const x = p.reduce((s, q) => s + q.x, 0) / p.length;
      const z = p.reduce((s, q) => s + q.z, 0) / p.length;
      const lejos = p.map((q) =>
        Math.max(Math.abs(q.x - x), Math.abs(q.z - z) * MESA.hondo[i]),
      );
      const d = p.length > 1 ? Math.max(...lejos) : MESA.solo;
      const ancho = entre(d + MESA.aire, MESA.minimo, tope);
      quiere = { x, y: MESA.mira, z, ancho, sube: 0 };
    },
    /** Se va a ver algo en particular: qué punto, con cuánto a los lados (cm) y
     * qué tan rápido (1/s), y cuánto más desde arriba (rad).
     * @type {(p: Vec, ancho: number, ritmo: number, sube?: number) => void} */
    enfoca(p, ancho, ritmo, sube = 0) {
      enfoca = ritmo;
      quiere = { ...p, ancho, sube };
    },
    /** 1 si la pantalla está acostada; si no, 0. */
    acostado: cual,
    /** @type {(dt: number, seg: number) => void} */
    avanza(dt, seg) {
      if (portada) enPortada(dt, seg);
      else enMesa(dt);
    },
  };
}
