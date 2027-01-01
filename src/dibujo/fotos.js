// La foto de una pieza, para las hojas de papel (ADR 0034): con la pintura y el
// daño que trae. La toma el mismo contexto de WebGL, en una esquina del lienzo de
// la mesa que ella tapa enseguida, como el retrato del rival (ADR 0027).
import * as THREE from "three";
import { LUZ, OFICIOS, SIN_TINTE } from "../piezas/tintas.js";
import { mide, pieza, suelta } from "./cerillera/trofeo.js";
/** @import { Lugar } from "../piezas/catalogo.js" */
/** @import { Ejemplar } from "../piezas/coleccion.js" */

// Desde qué tan arriba se toma (rad): de lado, una cabeza es pura raya.
const CAMARA = {
  campo: 24,
  sube: { punta: 0.3, cuerpo: 0.3, cabeza: 0.72 },
  aire: 1.16,
};
const SOL = { fuerza: 2.6, desde: [-0.7, 1, 1], cielo: 1.1 };
/** El contorno, en partes de la foto: en chico va más grueso. */
const FILO = 0.028;
/** Los pixeles que se le dan por cada uno de la página. */
const NITIDEZ = 2;

/** @typedef {{ lienzo: HTMLCanvasElement, e: Ejemplar }} Pedido */
/** @param {THREE.WebGLRenderer} render */
export function fotos(render) {
  const escena = new THREE.Scene();
  escena.background = new THREE.Color(OFICIOS.fondo);
  const sol = new THREE.DirectionalLight(SIN_TINTE, SOL.fuerza);
  sol.position.fromArray(SOL.desde);
  escena.add(sol, new THREE.HemisphereLight(SIN_TINTE, LUZ.suelo, SOL.cielo));
  const cam = new THREE.PerspectiveCamera(CAMARA.campo);
  const [vista, corte] = [new THREE.Vector4(), new THREE.Vector4()];
  /** @type {Pedido[]} */
  let faltan = [];
  /** La que se está pintando.
   * @type {{ pedido: Pedido, grupo: THREE.Group, pasos: Generator<void> | null } | null} */
  let va = null;

  /** @type {(grupo: THREE.Group, lugar: Lugar) => void} */
  function posa(grupo, lugar) {
    grupo.traverse((o) => {
      if (!(o instanceof THREE.Mesh)) return;
      const grueso = o.material.uniforms?.grueso;
      if (grueso) grueso.value = FILO;
    });
    const { centro, tam } = mide(grupo);
    const { campo, aire } = CAMARA;
    const sube = CAMARA.sube[lugar];
    const medio = Math.tan((campo * Math.PI) / 360);
    const alto =
      Math.max(
        tam.y * Math.cos(sube) + tam.z * Math.sin(sube),
        tam.x / cam.aspect,
      ) * aire;
    const largo = alto / 2 / medio + tam.z / 2;
    cam.position.set(
      centro.x,
      centro.y + largo * Math.sin(sube),
      centro.z + largo * Math.cos(sube),
    );
    cam.lookAt(centro);
  }
  /** @type {(p: Pedido, grupo: THREE.Group) => void} */
  function toma({ lienzo, e }, grupo) {
    const { domElement: mesa } = render;
    const nitidez = Math.min(NITIDEZ, devicePixelRatio);
    const w = Math.min(mesa.width, Math.round(lienzo.clientWidth * nitidez));
    const h = Math.min(mesa.height, Math.round(lienzo.clientHeight * nitidez));
    // Ya quitaron la hoja: no hay a quién dársela.
    if (!w || !h) return;
    lienzo.width = w;
    lienzo.height = h;
    cam.aspect = w / h;
    cam.updateProjectionMatrix();
    escena.add(grupo);
    posa(grupo, e.lugar);
    const px = render.getPixelRatio();
    render.getViewport(vista);
    render.getScissor(corte);
    const recorta = render.getScissorTest();
    try {
      render.setViewport(0, 0, w / px, h / px);
      render.setScissor(0, 0, w / px, h / px);
      render.setScissorTest(true);
      render.render(escena, cam);
    } finally {
      render.setViewport(vista);
      render.setScissor(corte);
      render.setScissorTest(recorta);
    }
    lienzo
      .getContext("2d")
      ?.drawImage(mesa, 0, mesa.height - h, w, h, 0, 0, w, h);
    lienzo.dataset.lista = "";
  }
  return {
    /** @type {(lienzo: HTMLCanvasElement, e: Ejemplar) => void} */
    pide(lienzo, e) {
      delete lienzo.dataset.lista;
      faltan = [...faltan.filter((p) => p.lienzo !== lienzo), { lienzo, e }];
    },
    /** Un paso de la que sigue, antes de dibujar la mesa. */
    avanza() {
      if (!va) {
        const [pedido, ...resto] = faltan;
        if (!pedido) return;
        faltan = resto;
        va = { pedido, ...pieza(pedido.e, true) };
      }
      if (va.pasos && !va.pasos.next().done) return;
      toma(va.pedido, va.grupo);
      suelta(va.grupo);
      va = null;
    },
  };
}
