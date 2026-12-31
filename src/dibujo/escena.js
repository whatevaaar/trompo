// La escena en Three.js: junta el patio, la tarde, la cámara y los efectos.
import * as THREE from "three";
import { alturaPiso, PISO } from "../fisica/mundo.js";
import { calidad } from "./calidad.js";
import { camara } from "./camara.js";
import { efectos } from "./efectos.js";
import { patio } from "./patio.js";
import { tarde } from "./tarde.js";
import { EN, tesoros } from "./tesoros.js";
import { late, ponPunto } from "./tinta.js";
import { diana } from "./vinetas.js";
/** @import { Vec } from "../base/vec.js" */
/** @import { Tesoros } from "./tesoros.js" */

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
 * @property {(desde: Vec, dx: number, dy: number) => { x: number, z: number }} rumbo
 *   hacia dónde del piso va un trazo del dedo (px), visto desde ese punto
 * @property {(donde: Vec, fuerza: number) => void} golpe
 * @property {(donde: Vec) => void} arranca  la tierra que levanta quien se avienta
 * @property {(lado: number, p: Vec | null) => void} rastro  la punta en el piso
 * @property {Tesoros & { asoma: (x: number, y: number) => void }} caja  abrirla
 *   lleva la cámara a ella, y cerrarla la regresa a la portada
 * @property {() => void} limpia
 * @property {(p: Vec[]) => void} sigue  acerca la cámara a estos puntos
 */

const DPR = 2;
// Vueltas para dar con el hoyito, que no es plano.
const BUSCA = 4;
// Cuánto se avanza en la pantalla para saber el rumbo de un trazo (px).
const PASO = 20;
const ARRIBA = new THREE.Vector3(0, 1, 0);
// De qué parte del viaje a la caja en adelante la alumbra a ella.
const MUDA = 0.3;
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
  const { avanza, golpe, arranca, rastro, limpia } = efectos(escena);
  const calma = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const mira = camara(calma);
  /** Dibuja algo donde nadie lo ve, para que sus programas ya estén listos: si
   * se compilan al abrir la caja, la congelan. Va sin la portada, porque el de
   * la sombra depende de quién se dibuja primero.
   * @type {(que: THREE.Object3D) => void} */
  function ensaya(que) {
    /** @type {THREE.Object3D[]} */
    const ocultas = [];
    que.traverse((o) => {
      o.frustumCulled = false;
      if (!o.visible) ocultas.push(o);
      o.visible = true;
    });
    const estaba = portada.visible;
    portada.visible = false;
    render.render(escena, mira.cam);
    portada.visible = estaba;
    for (const o of ocultas) o.visible = false;
    que.traverse((o) => (o.frustumCulled = true));
  }
  const caja = tesoros(escena, mira.cam, calma, (que) => {
    if (que instanceof THREE.Object3D) ensaya(que);
    else render.initTexture(que);
  });
  /** Qué alumbra la tarde ahora. */
  let alumbra = "";
  /** La luz se muda a medio viaje.
   * @type {(portada: boolean) => void} */
  function ilumina(portada) {
    const cual = !portada ? "mesa" : mira.llego() > MUDA ? "caja" : "portada";
    if (cual === alumbra) return;
    alumbra = cual;
    luz.modo(cual, cual === "caja" ? EN : undefined);
  }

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
    arranca,
    rastro,
    limpia,
    sigue: mira.sigue,
    mide(tapa) {
      resuelve();
      mira.mide(canvas.clientWidth, canvas.clientHeight, tapa);
      mira.ponCaja(caja.mirada(canvas.clientWidth / canvas.clientHeight));
    },
    caja: {
      ...caja,
      asoma: mira.asoma,
      abre(suyo, orden) {
        mira.haciaCaja(true);
        reloj.olvida();
        return caja.abre(suyo, orden);
      },
      cierra() {
        mira.haciaCaja(false);
        caja.cierra();
      },
    },
    modo(si) {
      portada.visible = si;
      mesa.visible = !si;
      ilumina(si);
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
      if (portada.visible) ilumina(true);
      mira.cam.updateMatrixWorld();
      // Pintar la caja es una carga, no lentitud del aparato.
      if (caja.avanza(dt, mira.llego())) reloj.olvida();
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
    rumbo(desde, dx, dy) {
      // Solo importa la dirección: con un paso corto basta y nunca pasa del
      // horizonte.
      const { clientWidth: w, clientHeight: h } = canvas;
      const paso = PASO / Math.hypot(dx, dy);
      plano.set(ARRIBA, -desde.y);
      const p = new THREE.Vector3(desde.x, desde.y, desde.z).project(mira.cam);
      const en = new THREE.Vector2(
        p.x + (2 * dx * paso) / w,
        p.y - (2 * dy * paso) / h,
      );
      rayo.setFromCamera(en, mira.cam);
      rayo.ray.intersectPlane(plano, toca);
      return { x: toca.x - desde.x, z: toca.z - desde.z };
    },
    meta(m) {
      marca.visible = !!m;
      if (m) marca.position.set(m.x, alturaPiso(m.x, m.z) + META.alza, m.z);
    },
  };
}
