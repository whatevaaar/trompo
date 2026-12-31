// Lo que se lee en el piso: a dónde apuntas, dónde cae una picada y quién está
// plantado.
import * as THREE from "three";
import { lista, mezcla, rampa } from "../base/num.js";
import { alturaPiso, PISO } from "../fisica/mundo.js";
import { TINTAS } from "../piezas/tintas.js";
import { diana, estacas } from "./vinetas.js";
/** @import { Trompo } from "../fisica/cuerpo.js" */

/** @typedef {{ x: number, z: number }} Lugar */
/**
 * @typedef {object} Marcas
 * @property {(m: Lugar | null) => void} meta  a dónde apuntas
 * @property {(lado: number, m: Lugar | null, k: number) => void} cae  dónde va
 *   a caer su picada; k, de 0 a 1, cuánto lleva
 * @property {(lado: number, t: Trompo, k: number) => void} planta  k, de 0 a 1,
 *   qué tan clavado está
 * @property {() => void} limpia
 * @property {(dt: number, seg: number) => void} avanza
 */

const META = { tam: 7, alza: 0.2, gira: 0.8 };
// La de una picada llega grande y se cierra sobre el punto (cm).
const CAE = { tam: [20, 9], color: [TINTAS.papel, "#ff5a4a"] };
const PLANTA = {
  // Diámetro en partes del trompo, lo que se aplasta y lo rápido que sale (1/s).
  tam: 5.4,
  chico: 0.6,
  ancho: 0.12,
  bajo: 0.16,
  entra: 22,
};

/** @type {(mapa: THREE.Texture, encima: boolean) => THREE.Mesh<THREE.PlaneGeometry, THREE.MeshBasicMaterial>} */
function calca(mapa, encima) {
  const m = new THREE.Mesh(
    new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2),
    new THREE.MeshBasicMaterial({
      map: mapa,
      transparent: true,
      depthTest: !encima,
      depthWrite: false,
      toneMapped: false,
    }),
  );
  m.visible = false;
  return m;
}
/** @type {(m: THREE.Mesh, x: number, z: number, tam: number) => void} */
function pon(m, x, z, tam) {
  m.position.set(x, alturaPiso(x, z) + META.alza, z);
  m.scale.setScalar(tam);
}

/** @type {(escena: THREE.Object3D) => Marcas} */
export function marcas(escena) {
  const mapa = diana();
  const meta = calca(mapa, true);
  const caen = CAE.color.map((color) => {
    const m = calca(mapa, true);
    m.material.color.set(color);
    return m;
  });
  const mapaE = estacas();
  const clavos = lista(2, () => ({ m: calca(mapaE, false), k: 0, quiere: 0 }));
  escena.add(meta, ...caen, ...clavos.map((c) => c.m));
  return {
    meta(p) {
      meta.visible = !!p;
      if (p) pon(meta, p.x, p.z, META.tam);
    },
    cae(lado, p, k) {
      const m = caen[lado];
      m.visible = !!p;
      if (p) pon(m, p.x, p.z, mezcla(CAE.tam[0], CAE.tam[1], k));
    },
    planta(lado, t, k) {
      const c = clavos[lado];
      c.quiere = k;
      const tam = t.forma.radio * PLANTA.tam * mezcla(PLANTA.chico, 1, c.k);
      if (!c.m.visible) return;
      const { x, z } = t.pos;
      pon(c.m, x, z, tam);
      // Acostadas sobre la hondonada: si no, la tierra se come la mitad.
      c.m.rotation.set(-z / PISO.hondonada, 0, x / PISO.hondonada);
    },
    limpia() {
      for (const m of caen) m.visible = false;
      for (const c of clavos) c.k = c.quiere = 0;
    },
    avanza(dt, seg) {
      for (const m of [meta, ...caen]) m.rotation.y = seg * META.gira;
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
