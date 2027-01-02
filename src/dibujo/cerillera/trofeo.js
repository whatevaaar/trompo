// Una pieza ganada en su casilla (ADR 0032): con la pintura del trompo del que
// salió y su daño. Se arma cuando se va a ver y se suelta cuando ya no.
import * as THREE from "three";
import { armar } from "../../piezas/catalogo.js";
import { ROTA } from "../../piezas/estados.js";
import { OFICIOS, SIN_TINTE, TINTAS } from "../../piezas/tintas.js";
import { pintaDe } from "../../piezas/trofeos.js";
import { esmaltaCabeza, esmaltaPunta } from "../esmalte.js";
import { danable, METAL, PATIO } from "../adentro.js";
import { danada } from "../dano.js";
import { lienzo, textura } from "../lienzo.js";
import { CONO, quietaPorPasos } from "../pintura.js";
import { delinea, entinta, GRUESO } from "../tinta.js";
import { silueta, tornea } from "../torno.js";
import { casilla, VE } from "./casilla.js";
import { letrero } from "./cosas.js";
import { BARNIZ, FILAS, NEUTRO, NOMBRE, SE_LEE } from "./filas.js";
/** @import { Lugar } from "../../piezas/catalogo.js" */
/** @import { Ejemplar } from "../../piezas/coleccion.js" */
/** @import { Pinta } from "../../piezas/pinta.js" */
/** @import { P } from "../lienzo.js" */
/** @import { Casilla } from "./casilla.js" */

/** @typedef {Casilla & { pinta: () => boolean, libera: () => void }} Trofeo
 *   `pinta`: un paso de su pintura. → si falta */
/** Dónde va: `en`, x y z; `mide`, ancho y hondo; `k`, qué tan grande.
 * @typedef {{ clave: string, en: number[], mide: number[], k: number }} Donde */

// La pintura se ve en chico: con este tamaño basta.
const CHICA = 0.25;
// La punta trae un pedacito del cono donde se clava: hasta dónde y a qué tamaño,
// porque la chata es ancha. Va de perfil a quien mira, en el cajón o sola: ahí se
// ve si está chueca.
const MUNON = { hasta: 11, k: 1.05, chata: 0.85, ladea: -1.08, posada: -0.42 };
// De frente va el nombre; si está dañada, el golpe, y de la punta su perfil, que es
// donde se ve chueca (rad). Una rota, además, está caída.
const ROTO = { cae: 0.42 };
const MIRA = {
  sana: -Math.PI / 2,
  cuerpo: -0.35,
  cabeza: -0.5,
  punta: 1.3,
  // A una cabeza partida se le ve también lo que le queda.
  media: -0.95,
};

/** @type {THREE.Texture | undefined} */
let blanca;
/** Mientras se pinta, su puro color: el mismo programa. */
function sinPintar() {
  if (blanca) return blanca;
  const g = lienzo(1);
  g.fillStyle = SIN_TINTE;
  g.fillRect(0, 0, 1, 1);
  blanca = textura(g);
  blanca.userData.comun = true;
  return blanca;
}
/** @type {(map: THREE.Texture, de?: typeof PATIO) => THREE.MeshStandardMaterial} */
const barniz = (map, de = PATIO) =>
  danable(
    entinta(
      new THREE.MeshStandardMaterial({
        ...BARNIZ,
        map,
        side: THREE.DoubleSide,
      }),
    ),
    de,
  );

/** Sus perfiles: lo que se esmalta y lo que va pintado.
 * @type {(lugar: Lugar, modelo: string) => { esmalte: P[] | null, pintado: P[] | null }} */
function perfiles(lugar, modelo) {
  const s = silueta(armar({ ...NEUTRO, [lugar]: modelo }));
  if (lugar === "cabeza") return { esmalte: s.cabeza, pintado: null };
  if (lugar === "cuerpo") return { esmalte: null, pintado: s.cuerpo };
  return { esmalte: s.clavo, pintado: s.cuerpo.slice(1, MUNON.hasta) };
}
const TAM = { caja: new THREE.Box3(), centro: new THREE.Vector3() };
/** Dónde queda su centro y cuánto mide. @type {(o: THREE.Object3D) => { centro: THREE.Vector3, tam: THREE.Vector3 }} */
export function mide(o) {
  o.updateWorldMatrix(true, true);
  TAM.caja.setFromObject(o, true);
  return {
    centro: TAM.caja.getCenter(TAM.centro),
    tam: TAM.caja.getSize(new THREE.Vector3()),
  };
}
/** Suelta todo lo suyo de la tarjeta de video. @type {(grupo: THREE.Group) => void} */
export function suelta(grupo) {
  grupo.removeFromParent();
  grupo.traverse((o) => {
    if (!(o instanceof THREE.Mesh)) return;
    o.geometry.dispose();
    const { map } = o.material;
    if (map && !map.userData.comun) map.dispose();
    o.material.dispose();
  });
}
/** La pieza, con su centro en el origen. `posada`: inclinada, para mirarla sola.
 * @type {(e: Ejemplar, posada?: boolean) => { grupo: THREE.Group, pasos: Generator<void> | null }} */
export function pieza(e, posada = false) {
  const { lugar, modelo, estado } = e;
  const p = pintaDe(e);
  const { esmalte, pintado } = perfiles(lugar, modelo);
  const dentro = new THREE.Group();
  /** @type {(pts: P[], m: THREE.Material) => void} */
  const pon = (pts, m) => {
    // El pedazo de cono de una punta no es suyo: sigue sano.
    const mal = estado && (pts === esmalte || lugar === "cuerpo");
    // Mientras no baje con qué tallarla, se ve sana.
    const g = (mal && danada(p.semilla, lugar, estado, pts)) || tornea(pts);
    const malla = new THREE.Mesh(g, m);
    malla.castShadow = malla.receiveShadow = true;
    dentro.add(malla);
    delinea(malla, GRUESO.cosa);
  };
  if (esmalte)
    pon(
      esmalte,
      lugar === "punta"
        ? barniz(esmaltaPunta(p), METAL)
        : barniz(esmaltaCabeza(p)),
    );
  /** @type {Generator<void> | null} */
  let pasos = null;
  if (pintado) {
    const m = barniz(sinPintar());
    m.color.set(lugar === "punta" ? p.madera : TINTAS[p.colores.base]);
    pon(pintado, m);
    pasos = pinta(m, lugar === "punta" ? p : { ...p, cono: null }, lugar);
  }
  const caja = new THREE.Box3().setFromObject(dentro);
  dentro.position.y = -(caja.min.y + caja.max.y) / 2;
  const grupo = new THREE.Group().add(dentro);
  const media = estado === ROTA && lugar === "cabeza";
  grupo.rotation.y = MIRA[media ? "media" : estado ? lugar : "sana"];
  const suya = new THREE.Group().add(grupo);
  if (posada) {
    suya.rotation.x = lugar === "punta" ? MUNON.posada : FILAS[lugar].ladea;
    if (estado === ROTA) suya.rotation.z = ROTO.cae;
  }
  return { grupo: suya, pasos };
}
/** @type {(m: THREE.MeshStandardMaterial, p: Pinta, lugar: Lugar) => Generator<void>} */
function* pinta(m, p, lugar) {
  const t = textura(yield* quietaPorPasos(p, CHICA));
  // El muñón trae todo el dibujo del cono, apretado.
  if (lugar === "punta") t.repeat.y = 1 - CONO;
  m.map = t;
  m.color.set(SIN_TINTE);
}

/** @type {(e: Ejemplar, donde: Donde, calma: boolean) => Trofeo} */
export function trofeo(e, { clave, en, mide, k }, calma) {
  const { lugar, modelo, estado } = e;
  const fila = FILAS[lugar];
  const rota = estado === ROTA;
  const { grupo: que, pasos } = pieza(e);
  const suPunta = modelo === "chata" ? MUNON.chata : MUNON.k;
  const suya = lugar === "punta" ? suPunta : fila.k;
  que.scale.setScalar(suya * k);
  que.rotation.x = lugar === "punta" ? MUNON.ladea : fila.ladea;
  if (rota) que.rotation.z = ROTO.cae;
  const l = letrero(
    NOMBRE.mide[0] * k,
    NOMBRE.mide[1] * k,
    SE_LEE[modelo] ?? modelo,
    rota,
  );
  const { y, z } = lugar === "cuerpo" ? NOMBRE.medio : NOMBRE.orilla;
  l.malla.rotation.x = VE;
  l.malla.position.set(0, y, z * k);
  const c = casilla(
    {
      clave,
      en,
      mide,
      que,
      alto: fila.alto * k,
      z: fila.z * k,
      gira: true,
      letrero: l,
      papel: rota ? OFICIOS.peligro : undefined,
    },
    calma,
  );
  return {
    ...c,
    pinta: () => !!pasos && !pasos.next().done,
    libera: () => suelta(c.grupo),
  };
}
