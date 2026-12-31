// Lo que se lee en el piso: a dónde apuntas, dónde cae una picada y quién está
// plantado.
import * as THREE from "three";
import { lista, mezcla, rampa } from "../base/num.js";
import { mas } from "../base/vec.js";
import { alturaPintada, alturaPiso } from "../fisica/relieve.js";
import { OFICIOS, SIN_TINTE, TINTAS } from "../piezas/tintas.js";
import { trasluce } from "./tinta.js";
import { diana, estacas, tache } from "./vinetas.js";
/** @import { Vec } from "../base/vec.js" */
/** @import { Relieve } from "../fisica/relieve.js" */
/** @import { Trompo } from "../fisica/cuerpo.js" */

/** @typedef {{ x: number, z: number }} Lugar */
/**
 * @typedef {object} Marcas
 * @property {(m: Lugar | null, mal?: boolean) => void} meta  a dónde apuntas;
 *   con tache, si de ahí te irías al vacío
 * @property {(lado: number, m: Lugar | null, k: number) => void} cae  dónde va
 *   a caer su picada; k, de 0 a 1, cuánto lleva
 * @property {(lado: number, t: Trompo, k: number) => void} planta  k, de 0 a 1,
 *   qué tan clavado está
 * @property {() => void} limpia
 * @property {(dt: number, seg: number) => void} avanza
 */

// La punta raya la tierra si está a menos de esto (cm).
const RAYA = 0.5;
const META = { tam: 9, alza: 0.2, gira: 0.8 };
// La diana se amolda a la hondonada: en cuántos cuadros se parte por lado, y su
// orden, encima de lo demás que hay en el piso.
const DIANA = { cuadros: 10, orden: 1 };
// La de una picada llega grande y se cierra sobre el punto (cm).
const CAE = { tam: [20, 9], color: [TINTAS.papel, OFICIOS.rival] };
const PLANTA = {
  // Diámetro en partes del trompo, lo que se aplasta y lo rápido que sale (1/s).
  tam: 5.4,
  chico: 0.6,
  ancho: 0.12,
  bajo: 0.16,
  entra: 22,
};

/** @type {(mapa: THREE.Texture, color?: string) => THREE.MeshBasicMaterial} */
const calca = (mapa, color = SIN_TINTE) =>
  new THREE.MeshBasicMaterial({
    map: mapa,
    color,
    transparent: true,
    depthWrite: false,
    toneMapped: false,
  });
/** @type {(cuadros?: number) => THREE.PlaneGeometry} */
const hoja = (cuadros = 1) =>
  new THREE.PlaneGeometry(1, 1, cuadros, cuadros).rotateX(-Math.PI / 2);

/**
 * Una diana pintada en el piso. Lo que le tape un trompo se trasluce sobre él:
 * ahí es donde más importa leerla.
 * @typedef {object} Pintada
 * @property {THREE.Group} grupo
 * @property {(p: Lugar | null, tam: number) => void} pon
 * @property {(cual: THREE.Texture) => void} pinta
 * @property {(seg: number) => void} gira
 */
/** @type {(mapa: THREE.Texture, piso: () => Relieve, color?: string) => Pintada} */
function pintada(mapa, piso, color) {
  const plana = hoja(DIANA.cuadros).attributes.position;
  const g = hoja(DIANA.cuadros);
  const { position } = g.attributes;
  const grupo = new THREE.Group();
  const tintas = [calca(mapa, color), trasluce(calca(mapa, color))];
  for (const m of tintas) {
    const malla = new THREE.Mesh(g, m);
    malla.frustumCulled = false;
    malla.renderOrder = DIANA.orden;
    grupo.add(malla);
  }
  grupo.visible = false;
  let [x, z, tam] = [0, 0, 1];
  return {
    grupo,
    pon(p, cuanto) {
      grupo.visible = !!p;
      if (p) [x, z, tam] = [p.x, p.z, cuanto];
    },
    pinta(cual) {
      for (const m of tintas) m.map = cual;
    },
    gira(seg) {
      if (!grupo.visible) return;
      const rel = piso();
      const [c, s] = [Math.cos(seg * META.gira), Math.sin(seg * META.gira)];
      for (let i = 0; i < position.count; i++) {
        const [a, b] = [plana.getX(i) * tam, plana.getZ(i) * tam];
        const [u, v] = [x + a * c + b * s, z + b * c - a * s];
        position.setXYZ(i, u, alturaPintada(u, v, rel) + META.alza, v);
      }
      position.needsUpdate = true;
    },
  };
}

/** @type {(escena: THREE.Object3D, piso: () => Relieve) => Marcas} */
export function marcas(escena, piso) {
  const mapa = diana();
  const mala = tache();
  const meta = pintada(mapa, piso);
  const caen = CAE.color.map((color) => pintada(mapa, piso, color));
  const mapaE = estacas();
  const clavos = lista(2, () => {
    const m = new THREE.Mesh(hoja(), calca(mapaE));
    m.visible = false;
    return { m, k: 0, quiere: 0 };
  });
  escena.add(...[meta, ...caen].map((d) => d.grupo), ...clavos.map((c) => c.m));
  return {
    meta(p, mal = false) {
      meta.pon(p, META.tam);
      meta.pinta(mal ? mala : mapa);
    },
    cae(lado, p, k) {
      caen[lado].pon(p, mezcla(CAE.tam[0], CAE.tam[1], k));
    },
    planta(lado, t, k) {
      const c = clavos[lado];
      c.quiere = k;
      const tam = t.forma.radio * PLANTA.tam * mezcla(PLANTA.chico, 1, c.k);
      if (!c.m.visible) return;
      const { x, z } = t.pos;
      const rel = piso();
      c.m.position.set(x, alturaPiso(x, z, rel) + META.alza, z);
      c.m.scale.setScalar(tam);
      // Acostadas sobre la hondonada: si no, la tierra se come la mitad.
      c.m.rotation.set(-z / rel.hondonada, 0, x / rel.hondonada);
    },
    limpia() {
      for (const d of caen) d.pon(null, 0);
      for (const c of clavos) c.k = c.quiere = 0;
    },
    avanza(dt, seg) {
      for (const d of [meta, ...caen]) d.gira(seg);
      for (const c of clavos) {
        c.k += (c.quiere - c.k) * (1 - Math.exp(-PLANTA.entra * dt));
        c.m.material.opacity = rampa(c.k, 0, 1);
        c.m.visible = c.k > PLANTA.ancho;
      }
    },
  };
}
/** Clavado se ve más bajo y más ancho. @type {(grupo: THREE.Object3D, t: Trompo, k: number) => void} */
export function aplasta(grupo, t, k) {
  const { ancho, bajo } = PLANTA;
  grupo.scale.set(1 + ancho * k, 1 - bajo * k, 1 + ancho * k);
  grupo.position.y -= t.forma.cm * bajo * k;
}
/** Dónde raya la punta, si toca el piso.
 * @type {(t: Trompo, rel?: Relieve) => Vec | null} */
export function pisa({ pos, eje, forma }, rel) {
  const p = mas(pos, eje, -forma.cm);
  return p.y - alturaPiso(p.x, p.z, rel) < RAYA ? p : null;
}
