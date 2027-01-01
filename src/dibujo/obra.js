// Tallar a ratos (ADR 0030): primero lo que un trompo trae, luego lo que le podría
// pasar, y al final lo demás. Lo que no está listo se ve sano.
import * as THREE from "three";
import { entre } from "../base/num.js";
import { deCorrido } from "./pintura.js";
import { LUGARES } from "../piezas/catalogo.js";
import { CADA, herida } from "./heridas.js";
import { ESTADOS, porLargo } from "./filo.js";
import { renglones, talla as tallaFilas } from "./talla.js";
/** @import { Lugar } from "../piezas/catalogo.js" */
/** @import { Golpeada, Molde, Pieza } from "./dano.js" */
/** @import { Dano } from "./heridas.js" */
/** @import { P } from "./lienzo.js" */
/** @import { Bulto } from "./talla.js" */

// Lo que se talla por cuadro (ms).
const RATO = 2.5;
// Lo que ya no le puede pasar en esta ronda va hasta el final.
const ATRAS = 10;

/** Talla una pieza en un estado, por pasos.
 * @type {(semilla: number, lugar: Lugar, estado: number, molde: Molde, dano?: Dano) => Generator<void, Bulto>} */
function* talla(semilla, lugar, estado, molde, dano) {
  const { paso, cols, largo } = CADA[lugar];
  // Una más larga que eso va con pasos más grandes: la chata tiene el triple de
  // perfil que el clavo y no necesita el triple de caras.
  const grande = Math.max(1, porLargo(molde.pts).largo / largo);
  const golpe = herida(semilla, lugar, estado, molde.pts, dano);
  const filas = renglones(molde, paso * grande);
  return yield* tallaFilas(filas, molde, golpe, cols);
}
/** Lo que falta por tallar. `va`: qué tan lejos está de hacer falta.
 * @type {{ va: number, pasos: Generator<number> }[]} */
const cola = [];
/** Talla un rato. → si le queda trabajo.
 * @type {(ms?: number, ahora?: () => number) => boolean} */
export function adelanta(ms = RATO, ahora = () => performance.now()) {
  if (!cola.length) return false;
  const hasta = ahora() + ms;
  do {
    const van = Math.min(...cola.map((o) => o.va));
    const obra = cola.findIndex((o) => o.va === van);
    const paso = cola[obra].pasos.next();
    if (paso.done) cola.splice(obra, 1);
    else cola[obra].va = paso.value;
  } while (cola.length && ahora() < hasta);
  return cola.length > 0;
}

/** Cuántos números lleva cada vértice, por atributo. */
const MIDE = {
  position: 3,
  normal: 3,
  uv: 2,
  herida: 3,
  hacia: 3,
  gira: 3,
  golpe: 3,
};
/** Una malla con lugar para tantos bultos como ese.
 * @type {(b: Bulto, cuantos: number) => THREE.BufferGeometry} */
function lugarPara(b, cuantos) {
  const g = new THREE.BufferGeometry();
  const n = b.uv.length / 2;
  for (const [nombre, mide] of Object.entries(MIDE))
    if (b[/** @type {keyof Bulto} */ (nombre)])
      g.setAttribute(
        nombre,
        new THREE.BufferAttribute(new Float32Array(n * mide * cuantos), mide),
      );
  const caras = new Uint16Array(b.caras.length * cuantos);
  for (let k = 0; k < cuantos; k++)
    for (let i = 0; i < b.caras.length; i++)
      caras[k * b.caras.length + i] = b.caras[i] + k * n;
  g.setIndex(new THREE.BufferAttribute(caras, 1));
  // Todo cabe donde cabía la sana: no hay que medirlo con lo que aún no se talla.
  g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), Infinity);
  return g;
}
/** Lo pone en su lugar, y que solo eso se suba.
 * @type {(g: THREE.BufferGeometry, b: Bulto, k: number) => void} */
function guarda(g, b, k) {
  for (const [nombre, a] of Object.entries(g.attributes)) {
    const datos = /** @type {Float32Array} */ (
      b[/** @type {keyof Bulto} */ (nombre)]
    );
    const suyo = /** @type {THREE.BufferAttribute} */ (a);
    suyo.array.set(datos, k * datos.length);
    suyo.addUpdateRange(k * datos.length, datos.length);
    suyo.needsUpdate = true;
  }
}
/** Cambia la malla de estas y de lo que llevan puesto: la orilla de papel.
 * @type {(mallas: THREE.Mesh[], g: THREE.BufferGeometry) => void} */
function viste(mallas, g) {
  for (const m of mallas)
    m.traverse((o) => {
      if (o instanceof THREE.Mesh) o.geometry = g;
    });
}

/** Las que se dañan de una pieza, y cómo escoger.
 * @type {(semilla: number, lugar: Lugar, pieza: Pieza) => { lugar: Lugar, pon: (e: number) => void, falta: () => number, talla: () => Generator<void>, libera: () => void }} */
function una(semilla, lugar, { molde, mallas, dano }) {
  const sana = mallas[0].geometry;
  const listos = new Set();
  let estado = 0;
  let caras = 0;
  /** @type {THREE.BufferGeometry | null} */
  let g = null;
  /** La misma malla sin nada que dibujar: con ella se sube a la tarjeta de video
   * lo que se va tallando, antes de que haga falta. @type {THREE.Mesh | null} */
  let sube = null;
  const ensena = () => {
    if (estado && !listos.has(estado)) return;
    if (estado) g?.setDrawRange((estado - 1) * caras, caras);
    viste(mallas, (estado && g) || sana);
  };
  const lejos = (/** @type {number} */ n) =>
    n < estado ? ATRAS + n : n - estado;
  const faltan = () => [1, 2, ESTADOS].filter((n) => !listos.has(n));
  return {
    lugar,
    pon(e) {
      estado = entre(e, 0, ESTADOS);
      ensena();
    },
    falta: () => Math.min(...faltan().map(lejos)),
    *talla() {
      const cual = faltan().sort((a, b) => lejos(a) - lejos(b))[0];
      if (!cual) return;
      const b = yield* talla(semilla, lugar, cual, molde, dano);
      if (!g) {
        g = lugarPara(b, ESTADOS);
        caras = b.caras.length;
        const nada = new THREE.BufferGeometry();
        nada.setIndex(g.index);
        for (const [n, a] of Object.entries(g.attributes))
          nada.setAttribute(n, a);
        nada.boundingSphere = g.boundingSphere;
        nada.setDrawRange(0, 0);
        sube = new THREE.Mesh(nada, mallas[0].material);
        mallas[0].parent?.add(sube);
        yield;
      }
      guarda(g, b, cual - 1);
      listos.add(cual);
      ensena();
    },
    libera() {
      viste(mallas, sana);
      sube?.removeFromParent();
      sube?.geometry.dispose();
      g?.dispose();
    },
  };
}
/** Deja un trompo listo para dañarse, a ratos (`adelanta`).
 * @param {(l: Lugar) => number} semilla  la del trompo del que salió cada pieza
 * @param {Record<Lugar, Pieza>} piezas
 * @returns {Golpeada} */
export function golpeada(semilla, piezas) {
  const suyas = LUGARES.map((l) => una(semilla(l), l, piezas[l]));
  function* todo() {
    for (;;) {
      const va = Math.min(...suyas.map((s) => s.falta()));
      if (va === Infinity) return;
      const cual = suyas.find((s) => s.falta() === va);
      if (!cual) return;
      for (const _ of cual.talla()) yield va;
      yield va;
    }
  }
  const obra = { va: 0, pasos: todo() };
  cola.push(obra);
  return {
    pon(e) {
      for (const s of suyas) s.pon(e[s.lugar] ?? 0);
    },
    libera() {
      const i = cola.indexOf(obra);
      if (i >= 0) cola.splice(i, 1);
      for (const s of suyas) s.libera();
    },
  };
}
/** Una pieza en un solo estado, para verla suelta.
 * @type {(semilla: number, lugar: Lugar, estado: number, pts: P[]) => THREE.BufferGeometry} */
export function suelta(semilla, lugar, estado, pts) {
  const b = deCorrido(talla(semilla, lugar, estado, { pts }));
  const g = lugarPara(b, 1);
  guarda(g, b, 0);
  g.boundingSphere = null;
  return g;
}
