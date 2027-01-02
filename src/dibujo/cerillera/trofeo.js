// Una pieza suelta (ADR 0032), para sus fotos: con la pintura del trompo del que salió
// y su daño. Se arma cuando se va a ver y se suelta cuando ya no.
import * as THREE from "three";
import { armar } from "../../piezas/catalogo.js";
import { ROTA } from "../../piezas/estados.js";
import { SIN_TINTE, TINTAS, cuarto, oro, papel } from "../../piezas/tintas.js";
import { pintaDe } from "../../piezas/trofeos.js";
import { esmaltaCabeza, esmaltaPunta } from "../esmalte.js";
import { grietaSuelta } from "../grietas.js";
import { lienzo, textura } from "../lienzo.js";
import { CONO, quietaPorPasos } from "../pintura.js";
import { delinea, entinta, GRUESO } from "../tinta.js";
import { silueta, tornea } from "../torno.js";
import { BARNIZ, DE_PIE, LADEA, NEUTRO } from "./filas.js";
/** @import { Lugar } from "../../piezas/catalogo.js" */
/** @import { Ejemplar } from "../../piezas/coleccion.js" */
/** @import { Pinta } from "../../piezas/pinta.js" */
/** @import { P } from "../lienzo.js" */

// La punta de siempre, sin esmalte.
const FIERRO = cuarto(papel.base, oro.sombra);
// La pintura se ve en chico: con este tamaño basta.
const CHICA = 0.25;
// Las rayas van más gordas que en el trompo, para que se lean.
const GORDA = { punta: 1.5, cuerpo: 2.6, cabeza: 1.3 };
// La punta trae el pedazo de cono donde se clava: hasta qué punto del perfil.
const MUNON = 20;
// De frente va el nombre; si está dañada, la grieta (rad).
// Una rota, además, está caída (rad) y con la grieta más gorda.
const ROTO = { cae: 0.42, gorda: 1.7 };
const MIRA = { sana: -Math.PI / 2, mal: -0.14 };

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
/** @type {(map: THREE.Texture) => THREE.MeshStandardMaterial} */
const barniz = (map) =>
  entinta(
    new THREE.MeshStandardMaterial({ ...BARNIZ, map, side: THREE.DoubleSide }),
  );

/** De un solo color. @type {(color: string) => THREE.MeshStandardMaterial} */
function liso(color) {
  const m = barniz(sinPintar());
  m.color.set(color);
  return m;
}

/** Sus perfiles: lo que se esmalta y lo que va pintado.
 * @type {(lugar: Lugar, modelo: string) => { esmalte: P[] | null, pintado: P[] | null }} */
function perfiles(lugar, modelo) {
  const s = silueta(armar({ ...NEUTRO, [lugar]: modelo }));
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
  const { esmalte, pintado } = perfiles(lugar, modelo);
  const dentro = new THREE.Group();
  /** @type {(pts: P[], m: THREE.Material) => void} */
  const pon = (pts, m) => {
    const malla = new THREE.Mesh(tornea(pts), m);
    malla.castShadow = malla.receiveShadow = true;
    dentro.add(malla);
    delinea(malla, GRUESO.cosa);
  };
  if (esmalte)
    pon(
      esmalte,
      tuya
        ? liso(lugar === "punta" ? FIERRO : TINTAS[p.colores.tapa])
        : barniz(lugar === "punta" ? esmaltaPunta(p) : esmaltaCabeza(p)),
    );
  /** @type {Generator<void> | null} */
  let pasos = null;
  if (pintado) {
    const m = liso(lugar === "punta" ? p.madera : TINTAS[p.colores.base]);
    pon(pintado, m);
    pasos = pinta(m, lugar === "punta" ? p : { ...p, cono: null }, lugar);
  }
  const perfil = pintado ?? esmalte ?? [];
  if (estado)
    dentro.add(
      grietaSuelta(
        p.semilla,
        lugar,
        estado,
        perfil,
        GORDA[lugar] * (estado === ROTA ? ROTO.gorda : 1),
      ),
    );
  const caja = new THREE.Box3().setFromObject(dentro);
  dentro.position.y = -(caja.min.y + caja.max.y) / 2;
  const grupo = new THREE.Group().add(dentro);
  grupo.rotation.y = estado ? MIRA.mal : MIRA.sana;
  const suya = new THREE.Group().add(grupo);
  if (posada) {
    const ladea = tuya ? DE_PIE : LADEA;
    suya.rotation.x = ladea[lugar];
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
