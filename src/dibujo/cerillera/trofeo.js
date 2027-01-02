// Una pieza suelta (ADR 0032), para sus fotos: con la pintura del trompo del que salió
// y su daño. Se arma cuando se va a ver y se suelta cuando ya no.
import * as THREE from "three";
import { armar } from "../../piezas/catalogo.js";
import { ROTA } from "../../piezas/estados.js";
import { SIN_TINTE, TINTAS, cuarto, oro, papel } from "../../piezas/tintas.js";
import { pintaDe } from "../../piezas/trofeos.js";
import { esmaltaCabeza, esmaltaPunta } from "../esmalte.js";
import { danable, METAL, PATIO } from "../adentro.js";
import { danada } from "../dano.js";
import { lienzo, textura } from "../lienzo.js";
import { trajeDe } from "../familias/familias.js";
import { CONO, quietaPorPasos, TEX } from "../pintura.js";
import { delinea, entinta, GRUESO } from "../tinta.js";
import { silueta, tornea } from "../torno.js";
import { BARNIZ, DE_PIE, LADEA, NEUTRO } from "./filas.js";
/** @import { Forma, Lugar } from "../../piezas/catalogo.js" */
/** @import { Ejemplar } from "../../piezas/coleccion.js" */
/** @import { Pinta } from "../../piezas/pinta.js" */
/** @import { Traje } from "../familias/arte.js" */
/** @import { P } from "../lienzo.js" */

// La punta de siempre, sin esmalte.
const FIERRO = cuarto(papel.base, oro.sombra);
// La pintura se ve en chico: con este tamaño basta.
const CHICA = 0.25;
/** Qué parte del lienzo de una familia es el lado. */
const LADO = TEX.alto / (TEX.alto + TEX.ancho / 2);
// La punta trae un pedacito del cono donde se clava: hasta qué punto del perfil.
const MUNON = 11;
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

/** De un solo color. @type {(color: string, de?: typeof PATIO) => THREE.MeshStandardMaterial} */
function liso(color, de = PATIO) {
  const m = barniz(sinPintar(), de);
  m.color.set(color);
  return m;
}
/** La punta o la cabeza: la ganada, en franjas del trompo del que salió; la tuya, de
 * su color. @type {(lugar: Lugar, p: Pinta, tuya: boolean) => THREE.Material} */
function esmalta(lugar, p, tuya) {
  if (lugar === "punta")
    return tuya ? liso(FIERRO, METAL) : barniz(esmaltaPunta(p), METAL);
  return tuya ? liso(TINTAS[p.colores.tapa]) : barniz(esmaltaCabeza(p));
}

/** Sus perfiles: lo que se esmalta y lo que va pintado.
 * @type {(lugar: Lugar, f: Forma) => { esmalte: P[] | null, pintado: P[] | null }} */
function perfiles(lugar, f) {
  const s = silueta(f);
  if (lugar === "cabeza") return { esmalte: s.cabeza, pintado: null };
  if (lugar === "cuerpo") return { esmalte: null, pintado: s.cuerpo };
  return { esmalte: s.clavo, pintado: s.cuerpo.slice(1, MUNON) };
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
 * `tuya`: la pinta del trompo donde va, para verla como quedaría.
 * @type {(e: Ejemplar, posada?: boolean, tuya?: Pinta) => { grupo: THREE.Group, pasos: Generator<void> | null }} */
export function pieza(e, posada = false, tuya = undefined) {
  const { lugar, modelo, estado } = e;
  const p = tuya ?? pintaDe(e);
  const f = armar({ ...NEUTRO, [lugar]: modelo });
  const { esmalte, pintado } = perfiles(lugar, f);
  // En un trompo de familia, con su arte (ADR 0040); la punta es la de todos.
  const traje = tuya ? trajeDe(tuya) : null;
  const suyo = lugar === "punta" ? null : traje;
  const dentro = new THREE.Group();
  /** @type {(pts: P[], m: THREE.Material) => void} */
  const pon = (pts, m) => {
    // El pedazo de cono de una punta no es suyo: sigue sano.
    const mal = estado && (pts === esmalte || lugar === "cuerpo");
    // La punta no trae traje: aquí solo llegan el cuerpo y la cabeza.
    const cual = lugar === "cabeza" ? lugar : "cuerpo";
    const de = suyo
      ? { molde: suyo.molde[cual](pts, f), dano: suyo.dano }
      : undefined;
    // Mientras no baje con qué tallarla, se ve sana.
    const g =
      (mal && danada(p.semilla, lugar, estado, pts, de)) ||
      (suyo?.[cual](pts, f) ?? tornea(pts));
    const malla = new THREE.Mesh(g, m);
    malla.castShadow = malla.receiveShadow = true;
    dentro.add(malla);
    delinea(malla, GRUESO.cosa);
  };
  /** @type {Generator<void> | null} */
  let pasos = null;
  if (suyo) {
    const m = liso(TINTAS[p.colores.base], suyo.dano.adentro);
    Object.assign(m, suyo.material);
    pon(/** @type {P[]} */ (esmalte ?? pintado), m);
    pasos = pinta(m, p, lugar, suyo);
  } else if (esmalte) pon(esmalte, esmalta(lugar, p, !!tuya));
  if (pintado && !suyo) {
    const m = liso(lugar === "punta" ? p.madera : TINTAS[p.colores.base]);
    pon(pintado, m);
    const sin = lugar === "punta" ? p : { ...p, cono: null };
    pasos = pinta(m, sin, lugar, traje);
  }
  const caja = new THREE.Box3().setFromObject(dentro);
  dentro.position.y = -(caja.min.y + caja.max.y) / 2;
  const grupo = new THREE.Group().add(dentro);
  const media = estado === ROTA && lugar === "cabeza";
  grupo.rotation.y = MIRA[media ? "media" : estado ? lugar : "sana"];
  const suya = new THREE.Group().add(grupo);
  if (posada) {
    const ladea = tuya ? DE_PIE : LADEA;
    suya.rotation.x = ladea[lugar];
    if (estado === ROTA) suya.rotation.z = ROTO.cae;
  }
  return { grupo: suya, pasos };
}
/** @type {(m: THREE.MeshStandardMaterial, p: Pinta, lugar: Lugar, traje: Traje | null) => Generator<void>} */
function* pinta(m, p, lugar, traje) {
  const t = textura(yield* (traje?.pintor.quieta ?? quietaPorPasos)(p, CHICA));
  // El muñón trae todo el dibujo del cono, apretado. En una familia, abajo del lado
  // va la planta (ADR 0040).
  if (lugar === "punta") {
    const lado = traje ? LADO : 1;
    t.repeat.y = (1 - CONO) * lado;
    t.offset.y = 1 - lado;
  }
  m.map = t;
  m.color.set(SIN_TINTE);
}
