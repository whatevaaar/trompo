// La solapa de Tu trompo: su placa con el nombre y, colgado abajo, lo que hay que
// saber de la pieza que tocaste (ADR 0032).
import * as THREE from "three";
import { OFICIOS } from "../../piezas/tintas.js";
import { cara, carton, CARTON, en, escribe, traza } from "./cosas.js";
/** @import { Blanco } from "./casilla.js" */
/** @import { Dibuja } from "./cosas.js" */

const { fondo, texto, mio, puesto } = OFICIOS;
const PX = 80;
const PLACA = {
  marcos: [
    { orilla: 0.1, w: 0.28, color: texto },
    { orilla: 0.42, w: 0.1, color: fondo },
  ],
  letra: { x: 0.5, y: 0.52, px: 0.5, ancho: 4 },
  lapiz: { x: 1.6, gira: -0.8, k: [1, 1.2], w: 0.13 },
};
/** Con lápiz: ese nombre se puede cambiar. @type {(nombre: string) => Dibuja} */
const placa = (nombre) => (g, w, h) => {
  g.fillStyle = mio;
  g.fillRect(0, 0, w, h);
  for (const { orilla, w: grueso, color } of PLACA.marcos) {
    g.strokeStyle = color;
    g.lineWidth = grueso;
    g.strokeRect(orilla, orilla, w - 2 * orilla, h - 2 * orilla);
  }
  const { letra, lapiz } = PLACA;
  escribe(g, nombre, w / 2 - letra.x, h * letra.y, {
    px: h * letra.px,
    ancho: w - letra.ancho,
    color: fondo,
    letra: "rotulo",
  });
  en(g, w - lapiz.x, h / 2, lapiz.k[0], lapiz.k[1], () => {
    g.rotate(lapiz.gira);
    traza(g, [
      ["M-.95 0L-.5 -.24H.85V.24H-.5Z", CARTON.crudo, texto, lapiz.w],
      ["M-.95 0L-.5 -.24V.24Z", fondo, texto, lapiz.w],
    ]);
  });
};

/** @param {number} w @param {number} h @param {number} pega  lo que mengua */
export function solapa(w, h, pega) {
  const [ancho, alto] = [w - pega, h - pega];
  const c = cara(ancho, alto, null, { px: PX, plana: true, maciza: true });
  let escrito = "";
  return {
    malla: c.malla,
    blanco: /** @type {Blanco} */ ({
      de: c.malla,
      caja: [-ancho / 2, -alto / 2, 0, ancho / 2, alto / 2, 0],
    }),
    /** @type {(nombre: string) => void} */
    pinta(nombre) {
      if (nombre === escrito) return;
      escrito = nombre;
      c.pinta(placa(nombre));
    },
  };
}

// Cuelga de la solapa, sobre el suelo: ahí no tapa nada.
const AVISO = {
  mide: [12.6, 1.35],
  en: [0, 0.34],
  px: 84,
  cae: -0.2,
  carton: { radio: 0.16, raya: 0.14 },
  letra: { px: 1, baja: 0.54, orilla: 0.7 },
};
/** Lo que conviene saber, si hay algo.
 * @type {() => { malla: THREE.Group, hay: () => boolean, dice: (aviso?: string) => void }} */
export function advertencia() {
  const { mide, en: donde, px, cae, letra } = AVISO;
  const [w, h] = mide;
  const c = cara(w, h, null, { px, plana: true });
  c.malla.position.set(donde[0], donde[1] - h / 2, 0);
  // La grava sube hacia quien mira y se la comería.
  /** @type {THREE.Material} */ (c.malla.material).depthTest = false;
  c.malla.renderOrder = 1;
  const malla = new THREE.Group().add(c.malla);
  malla.rotation.x = cae;
  let escrito = "";
  return {
    malla,
    hay: () => !!escrito,
    dice(aviso = "") {
      if (aviso === escrito) return;
      escrito = aviso;
      c.pinta((g) => {
        carton(g, w, h, puesto, AVISO.carton);
        escribe(g, aviso, w / 2, h * letra.baja, {
          px: letra.px,
          ancho: w - letra.orilla,
          color: texto,
        });
      });
    },
  };
}
