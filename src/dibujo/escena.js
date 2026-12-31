// La escena en Three.js: junta el patio, la tarde, la cámara y los efectos.
import * as THREE from "three";
import { alturaPiso, PISO } from "../fisica/mundo.js";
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
 *   ventana; `tapa`, lo que cubre el menú (px)
 * @property {(portada: boolean) => void} modo
 * @property {(dt: number, seg: number) => void} pinta
 * @property {(m: { x: number, z: number } | null) => void} meta
 * @property {(x: number, y: number) => { x: number, z: number }} enPiso  qué
 *   punto del círculo está en ese pixel
 * @property {(donde: Vec, fuerza: number) => void} golpe
 * @property {(lado: number, p: Vec | null) => void} rastro  la punta en el piso
 * @property {(otra: THREE.Scene, cam: THREE.Camera, lienzo: HTMLCanvasElement) => boolean} retrata
 *   pinta otra escena en `lienzo`, sin fondo, mientras algo tapa la mesa.
 *   Responde si pudo. Al destapar la mesa hay que llamar a `mide`
 * @property {() => void} limpia
 * @property {(p: Vec[]) => void} sigue  acerca la cámara a estos puntos
 */

const DPR = 2;
// Vueltas para dar con el hoyito, que no es plano.
const BUSCA = 4;
const ARRIBA = new THREE.Vector3(0, 1, 0);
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
  const marca = apuntador();
  escena.add(...suelo, portada, mesa, marca);
  const { avanza, golpe, rastro, limpia } = efectos(escena);
  const calma = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const mira = camara(calma);

  const rayo = new THREE.Raycaster();
  const plano = new THREE.Plane();
  const toca = new THREE.Vector3();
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
    retrata(otra, cam, lienzo) {
      if (render.getContext().isContextLost()) return false;
      const { width: lado } = lienzo;
      if (canvas.width !== lado || canvas.height !== lado)
        render.setDrawingBufferSize(lado, lado, 1);
      // La mesa en pausa no es lentitud.
      reloj.olvida();
      ponPunto(DPR);
      const { toneMapping } = render;
      render.toneMapping = THREE.NoToneMapping;
      render.setClearAlpha(0);
      render.render(otra, cam);
      render.setClearAlpha(1);
      render.toneMapping = toneMapping;
      const g = lienzo.getContext("2d");
      g?.clearRect(0, 0, lado, lado);
      g?.drawImage(canvas, 0, 0);
      return true;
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
    enPiso(x, y) {
      const { clientWidth: w, clientHeight: h } = canvas;
      const en = new THREE.Vector2((2 * x) / w - 1, 1 - (2 * y) / h);
      rayo.setFromCamera(en, mira.cam);
      toca.set(0, 0, 0);
      for (let i = 0; i < BUSCA; i++) {
        // Fuera del círculo el piso sube mucho: se busca a la altura del borde.
        const q = Math.min(PISO.circulo, Math.hypot(toca.x, toca.z));
        plano.set(ARRIBA, -alturaPiso(q, 0));
        rayo.ray.intersectPlane(plano, toca);
      }
      const k = Math.min(1, PISO.circulo / (Math.hypot(toca.x, toca.z) || 1));
      return { x: toca.x * k, z: toca.z * k };
    },
    meta(m) {
      marca.visible = !!m;
      if (m) marca.position.set(m.x, alturaPiso(m.x, m.z) + META.alza, m.z);
    },
  };
}
