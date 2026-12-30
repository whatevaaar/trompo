// La escena en Three.js: junta el patio, la tarde, la cámara y los efectos.
import * as THREE from "three";
import { alturaPiso } from "../fisica/mundo.js";
import { calidad } from "./calidad.js";
import { camara } from "./camara.js";
import { efectos } from "./efectos.js";
import { patio } from "./patio.js";
import { tarde } from "./tarde.js";
import { late, ponPunto } from "./tinta.js";
import { diana } from "./vinetas.js";
/** @import { Vec } from "../base/vec.js" */

/**
 * @typedef {object} Escena
 * @property {THREE.Scene} escena
 * @property {(tapa: { abajo: number, lado: number }) => void} mide  ajusta a la
 *   ventana; `tapa`, lo que cubre el taller (px)
 * @property {(portada: boolean) => void} modo
 * @property {(dt: number, seg: number) => void} pinta
 * @property {(m: { x: number, z: number } | null) => void} meta
 * @property {(donde: Vec, fuerza: number) => void} golpe
 * @property {(lado: number, p: Vec | null) => void} rastro  la punta en el piso
 * @property {() => void} limpia
 * @property {(p: Vec[]) => void} sigue  acerca la cámara a estos puntos
 */

const DPR = 2;
const META = { tam: 7, alza: 0.2, gira: 0.8 };

/** @type {() => THREE.Mesh} */
function apuntador() {
  const m = new THREE.Mesh(
    new THREE.PlaneGeometry(META.tam, META.tam).rotateX(-Math.PI / 2),
    new THREE.MeshBasicMaterial({
      map: diana(),
      transparent: true,
      depthTest: false,
      toneMapped: false,
    }),
  );
  m.visible = false;
  return m;
}

/** @type {(canvas: HTMLCanvasElement) => Escena} */
export function creaEscena(canvas) {
  const render = new THREE.WebGLRenderer({ canvas, antialias: true });
  const escena = new THREE.Scene();
  const luz = tarde(render, escena);
  const { suelo, portada, mesa } = patio();
  const mira = camara();
  const marca = apuntador();
  escena.add(...suelo, portada, mesa, marca);
  const { avanza, golpe, rastro, limpia } = efectos(escena);
  const calma = matchMedia("(prefers-reduced-motion: reduce)").matches;

  let parte = 1;
  function resuelve() {
    const dpr = parte * Math.min(DPR, devicePixelRatio);
    render.setPixelRatio(dpr);
    render.setSize(canvas.clientWidth, canvas.clientHeight, false);
    ponPunto(dpr);
  }
  const reloj = calidad((nivel) => {
    parte = nivel.dpr;
    resuelve();
    luz.sombra(nivel.sombra);
  });

  return {
    escena,
    golpe,
    rastro,
    limpia,
    sigue: mira.sigue,
    mide(tapa) {
      resuelve();
      mira.mide(canvas.clientWidth, canvas.clientHeight, tapa);
    },
    modo(si) {
      portada.visible = si;
      mesa.visible = !si;
      luz.modo(si);
      reloj.olvida();
      mira.modo(si);
    },
    pinta(dt, seg) {
      reloj.cuadro(performance.now());
      // Con menos movimiento, la tinta no tiembla y el aire se queda quieto.
      const t = calma ? 0 : seg;
      late(t);
      luz.mece(t);
      avanza(dt);
      mira.avanza(dt, t);
      marca.rotation.y = t * META.gira;
      render.render(escena, mira.cam);
    },
    meta(m) {
      marca.visible = !!m;
      if (m) marca.position.set(m.x, alturaPiso(m.x, m.z) + META.alza, m.z);
    },
  };
}
