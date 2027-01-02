// Lo que se lee en el piso: a dónde apuntas, dónde cae una picada y quién está
// plantado.
import * as THREE from "three";
import { lista, mezcla, rampa } from "../base/num.js";
import { mas } from "../base/vec.js";
import { alturaPintada, alturaPiso } from "../fisica/relieve.js";
import { OFICIOS, SIN_TINTE, TINTAS } from "../piezas/tintas.js";
import { VUELTA } from "./lienzo.js";
import { trasluce } from "./tinta.js";
import { diana, estacas, tache, vueltas } from "./vinetas.js";
/** @import { Vec } from "../base/vec.js" */
/** @import { Relieve } from "../fisica/relieve.js" */
/** @import { Trompo } from "../fisica/cuerpo.js" */

/** @typedef {{ x: number, z: number }} Lugar */
/**
 * @typedef {object} Marcas
 * @property {(m: Lugar | null, mal?: boolean, lado?: number) => void} meta  a dónde
 *   apuntas; con tache, si de ahí te irías al vacío, y con flechas, si ya jalas para
 *   un lado (-1 o 1)
 * @property {(lado: number, t: Trompo | null, w: number) => void} gira  hacia dónde
 *   gira ese trompo (rad/s), en el piso
 * @property {(lado: number, m: Lugar | null, k: number) => void} cae  dónde va
 *   a caer su picada; k, de 0 a 1, cuánto lleva
 * @property {(lado: number, t: Trompo, k: number) => void} planta  k, de 0 a 1,
 *   qué tan clavado está
 * @property {() => void} limpia
 * @property {(dt: number, seg: number) => void} avanza
 * @property {THREE.Object3D} grupo  todo lo pintado, para subirlo antes de la pelea
 * @property {THREE.Texture[]} mapas
 */

// La punta raya la tierra si está a menos de esto (cm).
const RAYA = 0.5;
const META = { tam: 9, alza: 0.2, gira: 0.8 };
// Lo pintado se amolda al relieve: en cuántos cuadros se parte por lado, y su
// orden, encima de lo demás que hay en el piso.
const HOJA = { cuadros: 16, orden: 1 };
// La de una picada llega grande y se cierra sobre el punto (cm).
const CAE = {
  tam: [20, 9],
  color: [TINTAS.papel, OFICIOS.rival, OFICIOS.rival],
};
const PLANTA = {
  // Diámetro en partes del trompo, lo que se aplasta y lo rápido que sale (1/s).
  tam: 5.4,
  chico: 0.6,
  ancho: 0.12,
  bajo: 0.16,
  entra: 22,
};

const GIRA = {
  // Lo ancho: bajo el trompo, en partes de su radio; al apuntar, en cm.
  tam: 5.2,
  meta: 15,
  // Lo que dan vuelta las flechas (rad/s). Las de verdad irían tan rápido que no se
  // leerían.
  da: 3.2,
  // Con qué giro (rad/s) ya no se ven y con cuál se ven por completo.
  desde: [40, 140],
  cubre: 0.85,
  color: [TINTAS.papel, OFICIOS.rival, OFICIOS.rival],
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
const hoja = () =>
  new THREE.PlaneGeometry(1, 1, HOJA.cuadros, HOJA.cuadros).rotateX(
    -Math.PI / 2,
  );
const PLANA = hoja().attributes.position;
/** Acuesta una hoja de ese tamaño (cm) sobre el piso, girada `ang`. `espejo`, -1:
 * volteada.
 * @type {(g: THREE.BufferGeometry, p: Lugar, tam: number, rel: Relieve, ang?: number, espejo?: number) => void} */
function acuesta(g, { x, z }, tam, rel, ang = 0, espejo = 1) {
  const { position } = g.attributes;
  const [c, s] = [Math.cos(ang), Math.sin(ang)];
  for (let i = 0; i < position.count; i++) {
    const [a, b] = [PLANA.getX(i) * tam * espejo, PLANA.getZ(i) * tam];
    const [u, v] = [x + a * c + b * s, z + b * c - a * s];
    position.setXYZ(i, u, alturaPintada(u, v, rel) + META.alza, v);
  }
  position.needsUpdate = true;
}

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
  const g = hoja();
  const grupo = new THREE.Group();
  const tintas = [calca(mapa, color), trasluce(calca(mapa, color))];
  for (const m of tintas) {
    const malla = new THREE.Mesh(g, m);
    malla.frustumCulled = false;
    malla.renderOrder = HOJA.orden;
    grupo.add(malla);
  }
  grupo.visible = false;
  let [en, tam] = [{ x: 0, z: 0 }, 1];
  return {
    grupo,
    pon(p, cuanto) {
      grupo.visible = !!p;
      if (p) [en, tam] = [{ x: p.x, z: p.z }, cuanto];
    },
    pinta(cual) {
      for (const m of tintas) m.map = cual;
    },
    gira(seg) {
      if (grupo.visible) acuesta(g, en, tam, piso(), seg * META.gira);
    },
  };
}

/** Las flechas de un giro. @type {(mapa: THREE.Texture, color?: string) => THREE.Mesh<THREE.PlaneGeometry, THREE.MeshBasicMaterial>} */
function flechas(mapa, color) {
  const m = new THREE.Mesh(hoja(), calca(mapa, color));
  // Volteada se ve por atrás.
  m.material.side = THREE.DoubleSide;
  m.visible = m.frustumCulled = false;
  m.renderOrder = HOJA.orden;
  return m;
}

/** @type {(escena: THREE.Object3D, piso: () => Relieve) => Marcas} */
export function marcas(escena, piso) {
  const mapa = diana();
  const mala = tache();
  const meta = pintada(mapa, piso);
  const caen = CAE.color.map((color) => pintada(mapa, piso, color));
  const mapaE = estacas();
  const clavos = lista(CAE.color.length, () => {
    const m = new THREE.Mesh(hoja(), calca(mapaE));
    m.visible = m.frustumCulled = false;
    return { m, k: 0, quiere: 0 };
  });
  const mapaV = vueltas();
  const giran = GIRA.color.map((color) => flechas(mapaV, color));
  const tuya = flechas(mapaV);
  /** Cuánto llevan dando vuelta (rad). */
  let da = 0;
  const grupo = new THREE.Group();
  grupo.add(...[meta, ...caen].map((d) => d.grupo), ...clavos.map((c) => c.m));
  grupo.add(...giran, tuya);
  escena.add(grupo);
  return {
    grupo,
    mapas: [mapa, mala, mapaE, mapaV],
    gira(lado, t, w) {
      const m = giran[lado];
      const k = rampa(Math.abs(w), GIRA.desde[0], GIRA.desde[1]);
      // Clavado manda lo suyo: las dos cosas a la vez no se leen.
      m.visible = !!t && k > 0 && !clavos[lado].quiere;
      if (!t || !m.visible) return;
      const va = Math.sign(w);
      m.material.opacity = GIRA.cubre * k;
      const tam = t.forma.radio * GIRA.tam;
      acuesta(m.geometry, t.pos, tam, piso(), va * da, va);
    },
    meta(p, mal = false, lado = 0) {
      tuya.visible = !!p && !!lado && !mal;
      if (p && tuya.visible)
        acuesta(tuya.geometry, p, GIRA.meta, piso(), lado * da, lado);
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
      // Sobre el relieve: si no, la tierra se come la mitad.
      acuesta(c.m.geometry, t.pos, tam, piso());
    },
    limpia() {
      for (const d of caen) d.pon(null, 0);
      for (const c of clavos) c.k = c.quiere = 0;
      for (const m of [...giran, tuya]) m.visible = false;
    },
    avanza(dt, seg) {
      da = (seg * GIRA.da) % VUELTA;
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
