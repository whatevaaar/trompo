// El retrato del rival (ADR 0027): lo dibuja el mismo contexto de WebGL del
// patio, en una esquina que la mesa tapa enseguida, y de ahí se copia a su
// estampa. Va a pocos cuadros por segundo; entre uno y otro, no cuesta nada.
import * as THREE from "three";
import { LUZ, SIN_TINTE, TINTAS } from "../../piezas/tintas.js";
import { lienzo, rayos, textura } from "../lienzo.js";
import { alisa, contorno } from "../tinta.js";
import { busto, CUADRO } from "./busto.js";
import { dibuja, hoja } from "./cara.js";
import { marco, rotulo } from "./estampa.js";
/** @import { G } from "../lienzo.js" */
/** @import { Ficha, Materiales } from "./busto.js" */
/** @import { Cual } from "./muecas.js" */

const CAMARA = {
  campo: 27,
  // Lo que cabe a lo alto y a dónde se mira: de cuerpo entero y de cerca. De
  // cerca se mide en cabezas de cada quien.
  lejos: { cabe: 5.7, mira: 0.88 },
  cerca: { cabe: 3.2, mira: 1.66 },
  // Qué tan arriba se pone (rad).
  sube: 0.05,
};
const SOL = { fuerza: 2.5, desde: [-0.8, 0.45, 1.25], cielo: 0.55 };
/** Desde cuánta luz empieza la sombra. */
const UMBRAL = 0.62;
/** El contorno (px de la página): de lejos y de cerca. */
const FILO = [2.3, 1.5];
const FONDO = { px: 256, rayos: 13, sol: 0.36, alto: 0.5 };

/** @type {(g: G, colores: [string, string]) => void} */
function fondo(g, [claro, oscuro]) {
  const { px, rayos: n, sol, alto } = FONDO;
  g.save();
  g.translate(px / 2, px * alto);
  rayos(g, px, claro, oscuro, n);
  g.fillStyle = claro;
  g.beginPath();
  g.arc(0, 0, px * sol, 0, 2 * Math.PI);
  g.fill();
  g.restore();
}
/** @param {THREE.WebGLRenderer} render */
export function retrato(render) {
  const escena = new THREE.Scene();
  const cam = new THREE.PerspectiveCamera(CAMARA.campo);
  const sol = new THREE.DirectionalLight(SIN_TINTE, SOL.fuerza);
  sol.position.fromArray(SOL.desde);
  escena.add(sol, new THREE.HemisphereLight(SIN_TINTE, LUZ.suelo, SOL.cielo));
  const [hojaCara, hojaFondo] = [hoja(), lienzo(FONDO.px)];
  const cara = textura(hojaCara);
  cara.repeat.setScalar(CUADRO);
  cara.premultiplyAlpha = true;
  const atras = textura(hojaFondo);
  escena.background = atras;
  const filo = contorno(0);
  /** Los de todos: cambiar de rival no compila nada. @type {Materiales} */
  const materiales = {
    cuerpo: alisa(
      new THREE.MeshLambertMaterial({ vertexColors: true }),
      UMBRAL,
    ),
    filo,
    cara: new THREE.MeshBasicMaterial({
      map: cara,
      transparent: true,
      premultipliedAlpha: true,
      depthWrite: false,
    }),
    hilo: new THREE.MeshBasicMaterial({ color: TINTAS.papel }),
  };
  const [vista, corte] = [new THREE.Vector4(), new THREE.Vector4()];
  /** @type {{ ficha: Ficha, actor: ReturnType<typeof busto> } | null} */
  let quien = null;

  /** Lo pone en la esquina de abajo del lienzo de la mesa, a este tamaño (px de
   * verdad). `k`: 0, de cuerpo entero; 1, de cerca.
   * @type {(w: number, h: number, k: number, nitidez: number, ficha: Ficha) => void} */
  function retrata(w, h, k, nitidez, ficha) {
    const { lejos, cerca, sube, campo } = CAMARA;
    const suyo = ficha.escala[1] * ficha.cabeza[1];
    const cabe = THREE.MathUtils.lerp(lejos.cabe, cerca.cabe * suyo, k);
    const alto = ficha.escala[1] * (1 + (cerca.mira - 1) * ficha.cabeza[1]);
    const mira = THREE.MathUtils.lerp(lejos.mira, alto, k);
    const largo = cabe / 2 / Math.tan((campo * Math.PI) / 360);
    cam.aspect = w / h;
    cam.position.set(0, mira + largo * Math.sin(sube), largo * Math.cos(sube));
    cam.lookAt(0, mira, 0);
    cam.updateProjectionMatrix();
    filo.uniforms.grueso.value =
      (2 * nitidez * THREE.MathUtils.lerp(FILO[0], FILO[1], k)) / h;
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
  }
  return {
    /** Trae a este, y suelta al que estaba. @type {(ficha: Ficha | null) => void} */
    elige(ficha) {
      if (quien) {
        escena.remove(quien.actor.raiz);
        quien.actor.suelta();
        quien = null;
      }
      if (!ficha) return;
      dibuja(hojaCara, ficha.rasgos);
      fondo(hojaFondo, ficha.fondo);
      cara.needsUpdate = atras.needsUpdate = true;
      const actor = busto(ficha, materiales);
      escena.add(actor.raiz);
      quien = { ficha, actor };
      // El telón todavía tapa: que los sombreadores del primero no traben.
      void render.compileAsync(escena, cam);
    },
    /** Dibuja la estampa completa en `g`, que ya tiene su tamaño. Va antes que
     * la mesa: lo que pinta en su lienzo, ella lo tapa.
     * `hoja`: el color de su papel. `sola`: sin papel, de orilla a orilla.
     * @type {(g: G, c: { t: number, dt?: number, cual: Cual, k: number, nitidez: number, hoja?: string, sola?: boolean }) => void} */
    pinta(g, { t, dt, cual, k, nitidez, hoja, sola = false }) {
      if (!quien) return;
      const { ficha, actor } = quien;
      actor.anima(t, cual, dt, k === 0);
      const { width, height } = g.canvas;
      const { x, y, w, h, faja } = sola
        ? { x: 0, y: 0, w: width, h: height, faja: 0 }
        : marco(g, k, hoja);
      const { domElement: mesa } = render;
      const [ancho, alto] = [
        Math.min(mesa.width, Math.round(w)),
        Math.min(mesa.height, Math.round(h)),
      ];
      retrata(ancho, alto, k, (nitidez * ancho) / w, ficha);
      g.drawImage(mesa, 0, mesa.height - alto, ancho, alto, x, y, w, h);
      if (!sola) rotulo(g, ficha.nombre, { x, y, w, h, faja });
    },
  };
}
