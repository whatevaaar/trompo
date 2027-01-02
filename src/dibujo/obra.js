// Tallar a ratos (ADR 0030): primero lo que un trompo trae, luego lo que le podría
// pasar, y al final lo demás. Lo que no está listo se ve sano.
import * as THREE from "three";
import { entre } from "../base/num.js";
import { deCorrido } from "./pintura.js";
import { LUGARES } from "../piezas/catalogo.js";
import { CADA, herida } from "./heridas.js";
import { ESTADOS, porLargo } from "./filo.js";
import { caras, mide, renglones, talla as tallaFilas } from "./talla.js";
/** @import { Lugar } from "../piezas/catalogo.js" */
/** @import { DeQue, Golpeada, Molde, Pieza } from "./dano.js" */
/** @import { Dano } from "./heridas.js" */
/** @import { P } from "./lienzo.js" */
/** @import { Bulto, Renglon } from "./talla.js" */

// Lo que ya no le puede pasar en esta ronda va hasta el final.
const ATRAS = 10;
// Y apartar su lugar, antes que todo.
const APARTA = -1;

/** En qué renglones se talla una pieza.
 * @type {(lugar: Lugar, molde: Molde) => Renglon[]} */
function enFilas(lugar, molde) {
  const { paso, largo } = CADA[lugar];
  // Una más larga que eso va con pasos más grandes: la chata tiene el triple de
  // perfil que el clavo y no necesita el triple de caras.
  const grande = Math.max(1, porLargo(molde.pts).largo / largo);
  return renglones(molde, paso * grande);
}
/** Talla una pieza en un estado, por pasos.
 * @type {(semilla: number, lugar: Lugar, estado: number, molde: Molde, dano?: Dano) => Generator<void, Bulto>} */
function* talla(semilla, lugar, estado, molde, dano) {
  const golpe = herida(semilla, lugar, estado, molde.pts, dano);
  const filas = enFilas(lugar, molde);
  return yield* tallaFilas(filas, molde, golpe, CADA[lugar].cols);
}
/** Lo que falta por tallar. `va`: qué tan lejos está de hacer falta.
 * @type {{ va: number, pasos: Generator<number> }[]} */
const cola = [];
/** Talla un rato. → si le queda trabajo.
 * @type {(ms: number, ahora?: () => number) => boolean} */
export function adelanta(ms, ahora = () => performance.now()) {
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
/** Si ese material se estrella. @type {(lugar: Lugar, dano?: Dano) => boolean} */
const conEstrella = (lugar, dano) =>
  lugar !== "punta" && !!dano?.[lugar].some((e) => e.estrella);
/** Una malla vacía con lugar para tantos estados de esa pieza.
 * @type {(lugar: Lugar, molde: Molde, cuantos: number, estrella: boolean) => THREE.BufferGeometry} */
function lugarPara(lugar, molde, cuantos, estrella) {
  const g = new THREE.BufferGeometry();
  const corazon = lugar === "cuerpo";
  const { filas, cols } = mide(
    enFilas(lugar, molde),
    CADA[lugar].cols,
    corazon,
  );
  const n = filas * cols;
  for (const [nombre, cada] of Object.entries(MIDE))
    if (estrella || nombre !== "golpe")
      g.setAttribute(
        nombre,
        new THREE.BufferAttribute(new Float32Array(n * cada * cuantos), cada),
      );
  const una = caras(filas, cols);
  const todas = new Uint16Array(una.length * cuantos);
  for (let k = 0; k < cuantos; k++)
    for (let i = 0; i < una.length; i++)
      todas[k * una.length + i] = una[i] + k * n;
  g.setIndex(new THREE.BufferAttribute(todas, 1));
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

/** Las que se dañan de una pieza, y cómo escoger. `fijo`: solo cómo está.
 * @type {(semilla: number, lugar: Lugar, pieza: Pieza, fijo: boolean) => { lugar: Lugar, listo: () => boolean, pon: (e: number) => void, falta: () => number, aparta: () => void, talla: () => Generator<void>, libera: () => void }} */
function una(semilla, lugar, { molde, mallas, dano }, fijo) {
  const sana = mallas[0].geometry;
  const listos = new Set();
  let estado = 0;
  /** Cuántos índices lleva cada estado. */
  let cada = 0;
  /** @type {THREE.BufferGeometry | null} */
  let g = null;
  /** La misma malla sin nada que dibujar: con ella se sube a la tarjeta de video
   * lo que se va tallando, antes de que haga falta. @type {THREE.Mesh | null} */
  let sube = null;
  // Con uno solo, todo el lugar es suyo.
  const cuantos = fijo ? 1 : ESTADOS;
  const va = (/** @type {number} */ n) => (fijo ? 0 : n - 1);
  const listo = () => !estado || listos.has(estado);
  const ensena = () => {
    if (!listo()) return;
    if (estado) g?.setDrawRange(va(estado) * cada, cada);
    viste(mallas, (estado && g) || sana);
  };
  const lejos = (/** @type {number} */ n) =>
    n < estado ? ATRAS + n : n - estado;
  const faltan = () =>
    [1, 2, ESTADOS].filter((n) => !listos.has(n) && (!fijo || n === estado));
  return {
    lugar,
    listo,
    pon(e) {
      estado = entre(e, 0, ESTADOS);
      ensena();
    },
    falta: () => Math.min(...faltan().map(lejos)),
    aparta() {
      if (fijo && !estado) return;
      g = lugarPara(lugar, molde, cuantos, conEstrella(lugar, dano));
      cada = (g.index?.count ?? 0) / cuantos;
      const nada = new THREE.BufferGeometry();
      nada.setIndex(g.index);
      for (const [n, a] of Object.entries(g.attributes))
        nada.setAttribute(n, a);
      nada.boundingSphere = g.boundingSphere;
      nada.setDrawRange(0, 0);
      sube = new THREE.Mesh(nada, mallas[0].material);
      mallas[0].parent?.add(sube);
    },
    *talla() {
      const cual = faltan().sort((a, b) => lejos(a) - lejos(b))[0];
      if (!cual) return;
      const b = yield* talla(semilla, lugar, cual, molde, dano);
      if (g) guarda(g, b, va(cual));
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
 * @param {boolean} [fijo]  no va a cambiar: solo se talla cómo está
 * @returns {Golpeada} */
export function golpeada(semilla, piezas, fijo = false) {
  const suyas = LUGARES.map((l) => una(semilla(l), l, piezas[l], fijo));
  function* todo() {
    // Primero su lugar en la tarjeta de video: así, tallar solo lo va llenando.
    for (const s of suyas) {
      s.aparta();
      yield APARTA;
    }
    for (;;) {
      const va = Math.min(...suyas.map((s) => s.falta()));
      if (va === Infinity) return;
      const cual = suyas.find((s) => s.falta() === va);
      if (!cual) return;
      for (const _ of cual.talla()) yield va;
      yield va;
    }
  }
  const obra = { va: APARTA, pasos: todo() };
  cola.push(obra);
  return {
    pon(e) {
      for (const s of suyas) s.pon(e[s.lugar] ?? 0);
    },
    listo: () => suyas.every((s) => s.listo()),
    libera() {
      const i = cola.indexOf(obra);
      if (i >= 0) cola.splice(i, 1);
      for (const s of suyas) s.libera();
    },
  };
}
/** Una pieza en un solo estado, para verla suelta.
 * @type {(semilla: number, lugar: Lugar, estado: number, pts: P[], de?: DeQue) => THREE.BufferGeometry} */
export function suelta(semilla, lugar, estado, pts, de) {
  const { molde = { pts }, dano } = de ?? {};
  const b = deCorrido(talla(semilla, lugar, estado, molde, dano));
  const g = lugarPara(lugar, molde, 1, conEstrella(lugar, dano));
  guarda(g, b, 0);
  g.boundingSphere = null;
  return g;
}
