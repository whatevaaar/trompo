// El trompo en 3D: un perfil torneado a partir de su forma y su pinta. Quieto
// enseña el dibujo; girando, el dibujo se funde en anillos de color.
import * as THREE from "three";
import { rampa } from "../base/num.js";
import { giro } from "../fisica/cuerpo.js";
import { dibuja, funde, textura } from "./textura.js";
/** @import { Forma } from "../piezas/catalogo.js" */
/** @import { Pinta } from "../piezas/pinta.js" */
/** @import { Trompo } from "../fisica/cuerpo.js" */

/** @typedef {{ grupo: THREE.Group, pon: (t: Trompo) => void, libera: () => void }} Modelo */

const TORNO = { lados: 48, pasos: 18 };
// Entre estos giros (rad/s) el dibujo se funde.
const FUNDE = [18, 60];
const PUNTA = { metal: 0.85, aspero: 0.3, color: "#c9ced6" };
const MADERA = { roughness: 0.45, metalness: 0.05 };
// Del cuello al cuerpo baja en cono, como pera: ancho del cuello (parte del
// radio) y ángulo de la esfera donde empieza el cono. Solo es dibujo: la
// física toca con las esferas de la forma.
const PERA = { cuello: 0.2, desde: -0.45 };
const ARRIBA = new THREE.Vector3(0, 1, 0);

/** Donde acaba el metal y empieza la madera. @type {(f: Forma) => { y: number, r: number }} */
function cuello({ esferas: [punta, cuerpo] }) {
  return {
    y: Math.max(punta.z, cuerpo.z - cuerpo.r),
    r: Math.max(punta.r, cuerpo.r * PERA.cuello),
  };
}
/** Del cuello al hombro. @type {(f: Forma) => THREE.Vector2[]} */
function perfil(f) {
  const cuerpo = f.esferas[1];
  const { y, r } = cuello(f);
  const hombro = Math.acos(f.cara.r / cuerpo.r);
  const out = [new THREE.Vector2(r, y)];
  for (let i = 0; i <= TORNO.pasos; i++) {
    const a = PERA.desde + (hombro - PERA.desde) * (i / TORNO.pasos);
    const r = cuerpo.r * Math.cos(a);
    const y = cuerpo.z + cuerpo.r * Math.sin(a);
    out.push(new THREE.Vector2(r, y));
  }
  return out;
}
/** Del hombro a la cara, con su curva. @type {(f: Forma) => THREE.Vector2[]} */
function perfilCabeza({ cara, esferas: [, cuerpo] }) {
  const base = cuerpo.z + Math.sqrt(cuerpo.r ** 2 - cara.r ** 2);
  const out = [new THREE.Vector2(cara.r, base)];
  for (let i = TORNO.pasos; i >= 0; i--) {
    const r = (cara.r * i) / TORNO.pasos;
    out.push(new THREE.Vector2(r, cara.z + cara.curva * r * r));
  }
  return out;
}

/** @type {(f: Forma, p: Pinta) => Modelo} */
export function modelo(f, p) {
  const grupo = new THREE.Group();
  const gira = new THREE.Group();
  grupo.add(gira);
  const quieto = dibuja(p);
  const cuerpo = new THREE.LatheGeometry(perfil(f), TORNO.lados);
  const cabeza = new THREE.LatheGeometry(perfilCabeza(f), TORNO.lados);
  const bola = f.esferas[0];
  const punta = new THREE.SphereGeometry(bola.r, TORNO.lados);
  const { y: arriba, r: grueso } = cuello(f);
  const espiga = new THREE.CylinderGeometry(
    grueso,
    bola.r,
    Math.max(arriba - bola.z, bola.r / 2),
    TORNO.lados,
  );
  const madera = { side: THREE.DoubleSide, ...MADERA };
  const tinta = new THREE.MeshStandardMaterial({
    map: textura(quieto),
    ...madera,
  });
  const anillos = new THREE.MeshStandardMaterial({
    map: textura(funde(quieto)),
    transparent: true,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    ...madera,
  });
  const tapa = new THREE.MeshStandardMaterial({
    color: p.tintas[2],
    ...madera,
  });
  const metal = new THREE.MeshStandardMaterial({
    color: PUNTA.color,
    roughness: PUNTA.aspero,
    metalness: PUNTA.metal,
  });
  const bolita = new THREE.Mesh(punta, metal);
  bolita.position.y = bola.z;
  const clavo = new THREE.Mesh(espiga, metal);
  clavo.position.y = (arriba + bola.z) / 2;
  const mallas = [
    new THREE.Mesh(cuerpo, tinta),
    new THREE.Mesh(cuerpo, anillos),
    new THREE.Mesh(cabeza, tapa),
    bolita,
    clavo,
  ];
  for (const m of mallas) {
    m.castShadow = true;
    m.position.y -= f.cm;
    gira.add(m);
  }
  const eje = new THREE.Vector3();
  return {
    grupo,
    pon(t) {
      grupo.position.set(t.pos.x, t.pos.y, t.pos.z);
      eje.set(t.eje.x, t.eje.y, t.eje.z);
      grupo.quaternion.setFromUnitVectors(ARRIBA, eje);
      gira.rotation.y = t.fase;
      anillos.opacity = rampa(Math.abs(giro(t)), FUNDE[0], FUNDE[1]);
    },
    libera() {
      for (const g of [cuerpo, cabeza, punta, espiga]) g.dispose();
      for (const m of [tinta, anillos, tapa, metal]) {
        m.map?.dispose();
        m.dispose();
      }
    },
  };
}
