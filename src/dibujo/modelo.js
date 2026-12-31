// El trompo en 3D: madera torneada y pintada, con contorno de tinta. Quieto
// enseña su pintura; girando, el nombre pasa barrido a doce cuadros.
import * as THREE from "three";
import { rampa } from "../base/num.js";
import { giro } from "../fisica/cuerpo.js";
import { TINTA, TINTAS } from "../piezas/tintas.js";
import { relieve, textura } from "./lienzo.js";
import { enRelieve, girando, quieta } from "./pintura.js";
import { aire, coma, delinea, entinta, GRUESO } from "./tinta.js";
import { silueta, tornea } from "./torno.js";
/** @import { Vec } from "../base/vec.js" */
/** @import { Forma } from "../piezas/catalogo.js" */
/** @import { Pinta } from "../piezas/pinta.js" */
/** @import { Trompo } from "../fisica/cuerpo.js" */

/** @typedef {{ pos: Vec, eje: Vec, fase: number, giro: number }} Pose */
/**
 * @typedef {object} Modelo
 * @property {THREE.Group} grupo
 * @property {(q: Pose, seg: number) => void} posa
 * @property {(t: Trompo, seg: number) => void} pon
 * @property {() => void} libera
 */

const MADERA = { roughness: 0.4, metalness: 0, envMapIntensity: 1.6 };
const METAL = { color: "#d9c9ae", metalness: 1, roughness: 0.25 };
const BULTO = 5;
// Entre estos giros (rad/s) el dibujo pasa de quieto a barrido.
const FUNDE = [16, 60];
// El giro dibujado: cuadros por segundo y cuánto avanza el nombre en cada uno.
const CARICATURA = { cuadros: 12, paso: 0.62 };
const AIRE = {
  desde: 0.5,
  corre: 1.9,
  aparta: 2.3,
  // Cada cuántos cuadros descansa una línea.
  descansa: 5,
  // Radio (partes del trompo), arco, grueso (cm) y altura sobre la panza (cm).
  lineas: [
    { r: 1.24, arco: 2.2, w: 0.62, y: 0.9, color: TINTA },
    { r: 1.4, arco: 1.7, w: 0.5, y: -0.5, color: TINTAS.papel },
    { r: 1.22, arco: 1.6, w: 0.42, y: -1.5, color: TINTA },
  ],
};
const ARRIBA = new THREE.Vector3(0, 1, 0);

/** @type {(f: Forma, grupo: THREE.Group) => THREE.Mesh[]} */
const vientos = (f, grupo) =>
  AIRE.lineas.map(({ r, arco, w, y, color }) => {
    const m = new THREE.Mesh(coma(f.radio * r, arco, w), aire(color, f.radio));
    m.position.y = f.esferas[1].z - f.cm + y;
    grupo.add(m);
    return m;
  });

/**
 * Lo pintado de un trompo. Va aparte del modelo: cambiar de pieza no repinta.
 * @typedef {{ pinta: Pinta, quieto: THREE.Texture, bulto: THREE.Texture, barrido: THREE.Texture | null }} Pintura
 */
/** Si no va a girar, se ahorra el barrido, que es lo más tardado.
 * @type {(p: Pinta, gira?: boolean) => Pintura} */
export function pintura(p, gira = true) {
  const g = quieta(p);
  return {
    pinta: p,
    quieto: textura(g),
    bulto: relieve(enRelieve(p)),
    barrido: gira ? textura(girando(g, p.semilla)) : null,
  };
}
/** @type {(p: Pintura) => void} */
export function despinta(p) {
  for (const t of [p.quieto, p.bulto, p.barrido]) t?.dispose();
}

/** @type {(f: Forma, p: Pintura) => Modelo} */
export function modelo(f, p) {
  const grupo = new THREE.Group();
  const gira = new THREE.Group();
  grupo.add(gira);
  const forma = silueta(f);
  /** @type {(o: THREE.MeshStandardMaterialParameters) => THREE.MeshStandardMaterial} */
  const material = (o) =>
    entinta(new THREE.MeshStandardMaterial({ ...MADERA, ...o }));
  const pintado = material({
    map: p.quieto,
    bumpMap: p.bulto,
    bumpScale: BULTO,
  });
  const barrido = material({
    map: p.barrido,
    transparent: true,
    polygonOffset: true,
    polygonOffsetFactor: -1,
  });
  const cuerpo = tornea(forma.cuerpo);
  /** @type {(g: THREE.BufferGeometry, m: THREE.Material) => THREE.Mesh} */
  const pieza = (g, m) => {
    const malla = new THREE.Mesh(g, m);
    malla.position.y = -f.cm;
    malla.castShadow = malla.receiveShadow = true;
    gira.add(malla);
    return malla;
  };
  delinea(pieza(cuerpo, pintado), GRUESO.trompo);
  const tapa = material({ color: TINTAS[p.pinta.colores.tapa] });
  delinea(pieza(tornea(forma.cabeza), tapa), GRUESO.trompo);
  delinea(pieza(tornea(forma.clavo), material(METAL)), GRUESO.trompo);
  const capa = pieza(cuerpo, barrido);
  capa.castShadow = false;
  const lineas = vientos(f, grupo);
  const eje = new THREE.Vector3();

  /** @type {Modelo["posa"]} */
  function posa(q, seg) {
    grupo.position.set(q.pos.x, q.pos.y, q.pos.z);
    eje.set(q.eje.x, q.eje.y, q.eje.z);
    grupo.quaternion.setFromUnitVectors(ARRIBA, eje);
    gira.rotation.y = q.fase;
    const k = rampa(Math.abs(q.giro), FUNDE[0], FUNDE[1]);
    const va = Math.sign(q.giro) || 1;
    const n = Math.floor(seg * CARICATURA.cuadros);
    barrido.opacity = k;
    capa.visible = k > 0;
    capa.rotation.y = va * n * CARICATURA.paso - q.fase;
    lineas.forEach((l, i) => {
      l.visible = k > AIRE.desde && (n + i) % AIRE.descansa !== 0;
      l.rotation.y = va * (n * AIRE.corre + i * AIRE.aparta);
    });
  }
  return {
    grupo,
    posa,
    pon: (t, seg) =>
      posa({ pos: t.pos, eje: t.eje, fase: t.fase, giro: giro(t) }, seg),
    libera() {
      grupo.traverse((o) => {
        if (!(o instanceof THREE.Mesh)) return;
        o.geometry.dispose();
        o.material.dispose();
      });
    },
  };
}
