// El cajón de La reta: la estampa de cada lugar y cuántos cerillos trae el rival.
import * as THREE from "three";
import { ESCENARIOS } from "../../piezas/escenarios.js";
import { OFICIOS } from "../../piezas/tintas.js";
import { disco } from "../lienzo.js";
import { casilla, divisiones, VE } from "./casilla.js";
import {
  cara,
  carton,
  CARTON,
  cosa,
  en,
  escribe,
  letrero,
  PALOMA,
  traza,
} from "./cosas.js";
import { imagenDe } from "./estampas.js";
import { cerillo } from "./fosforo.js";
/** @import { Escenario } from "../../piezas/escenarios.js" */
/** @import { Blanco, Casilla } from "./casilla.js" */
/** @import { Dibuja } from "./cosas.js" */

const { fondo, texto, puesto, lugar: verde, rival } = OFICIOS;
const REJA = [
  [13.2, 0.2, 0, 1.25],
  [0.2, 3.5, -2.25, 3.1],
  [0.2, 3.5, 2.25, 3.1],
  [0.2, 5.9, -3.3, -1.75],
  [0.2, 5.9, 0, -1.75],
  [0.2, 5.9, 3.3, -1.75],
];
const LUGAR = {
  x: [-4.95, 3.3],
  z: -1.78,
  mide: [3.1, 5.9],
  carta: [3, 4.6],
  px: 84,
  alto: 1.75,
  // Se ve un poco más de frente que los letreros.
  para: 0.05,
  carton: { radio: 0.16, raya: 0.14 },
  dibujo: { orilla: 0.26, pie: 1.35, raya: 0.1 },
  cinta: { orilla: 0.14, sube: 1.05, alto: 0.9 },
  letra: { px: 0.74, sube: 0.6, orilla: 0.45 },
  sello: { en: 0.72, radio: [0.52, 0.41], k: 0.95, raya: 0.14 },
};
/** @type {(id: Escenario, si: boolean) => Dibuja} */
const carta = (id, si) => (g, w, h) => {
  const { dibujo, cinta, letra, sello } = LUGAR;
  carton(g, w, h, si ? puesto : fondo, LUGAR.carton);
  const { orilla } = dibujo;
  const im = imagenDe(id);
  const [ancho, alto] = [w - 2 * orilla, h - dibujo.pie];
  // Lo que cabe del centro del dibujo.
  const corta = (ancho / alto) * im.height;
  const x = (im.width - corta) / 2;
  g.drawImage(im, x, 0, corta, im.height, orilla, orilla, ancho, alto);
  g.strokeStyle = texto;
  g.lineWidth = dibujo.raya;
  g.strokeRect(orilla, orilla, ancho, alto);
  if (!si) {
    g.fillStyle = verde;
    const { orilla: o, sube, alto: grueso } = cinta;
    g.fillRect(o, h - sube, w - 2 * o, grueso);
  }
  escribe(g, ESCENARIOS[id].nombre, w / 2, h - letra.sube, {
    px: letra.px,
    ancho: w - letra.orilla,
    color: si ? texto : fondo,
  });
  if (!si) return;
  const [fuera, dentro] = sello.radio;
  disco(g, w - sello.en, sello.en, fuera, texto);
  disco(g, w - sello.en, sello.en, dentro, puesto);
  en(g, w - sello.en, sello.en, sello.k, sello.k, () =>
    traza(g, [[PALOMA, null, texto, sello.raya]]),
  );
};

// Cuelga de la solapa, sobre el suelo: ahí no tapa nada.
const AVISO = {
  mide: [10.6, 1.35],
  en: [-0.9, 0.34],
  px: 84,
  cae: -0.2,
  letra: { px: 1, baja: 0.54, orilla: 0.7 },
};
/** Lo que conviene saber del lugar escogido, si hay algo.
 * @type {() => { malla: THREE.Group, blanco: Blanco, hay: () => boolean, dice: (id: Escenario) => void }} */
export function advertencia() {
  const { mide, en, px, cae, letra } = AVISO;
  const [w, h] = mide;
  const c = cara(w, h, null, { px, plana: true });
  c.malla.position.set(en[0], en[1] - h / 2, 0);
  // La grava sube hacia quien mira y se la comería.
  /** @type {THREE.Material} */ (c.malla.material).depthTest = false;
  c.malla.renderOrder = 1;
  const malla = new THREE.Group().add(c.malla);
  malla.rotation.x = cae;
  let escrito = "";
  return {
    malla,
    blanco: {
      de: malla,
      caja: [en[0] - w / 2, en[1] - h, 0, en[0] + w / 2, en[1], 0],
    },
    hay: () => !!escrito,
    dice(id) {
      const { aviso = "" } = ESCENARIOS[id];
      if (aviso === escrito) return;
      escrito = aviso;
      c.pinta((g) => {
        carton(g, w, h, puesto, LUGAR.carton);
        escribe(g, aviso, w / 2, h * letra.baja, {
          px: letra.px,
          ancho: w - letra.orilla,
          color: texto,
        });
      });
    },
  };
}

const RIVAL = {
  // De menos a más: tantos cerillos como cuesta ganarle.
  ids: ["novato", "aprendiz", "experto"],
  x: [-4.5, 4.5],
  z: 3.15,
  mide: [4.25, 3.4],
  largo: [1.75, 0.16],
  abre: 0.42,
  baja: 1,
  ladea: -0.85,
  alto: 1.35,
  atras: -0.5,
  contorno: 0.005,
  letrero: { mide: [4, 0.95], y: 1.35, z: 0.75 },
};
/** @type {(cuantos: number) => THREE.Group} */
function manojo(cuantos) {
  const { largo, abre, baja, contorno } = RIVAL;
  const m = cosa(
    Array.from({ length: cuantos }, (_, k) =>
      cerillo(largo[0] + (cuantos - 1) * largo[1], {
        ladea: -(k - (cuantos - 1) / 2) * abre,
        baja,
        color: rival,
      }),
    ).flat(),
    contorno,
  );
  m.rotation.x = RIVAL.ladea;
  return m;
}
/** @type {(piso: number, calma: boolean) => Generator<void, { grupo: THREE.Group, casillas: Casilla[] }>} */
export function* laReta(piso, calma) {
  const grupo = new THREE.Group();
  /** @type {Casilla[]} */
  const casillas = [];
  grupo.add(divisiones(REJA, CARTON.crudo, piso));
  yield;
  const ids = /** @type {Escenario[]} */ (Object.keys(ESCENARIOS));
  for (const [i, id] of ids.entries()) {
    const [w, h] = LUGAR.carta;
    const c = cara(w, h, carta(id, false), { px: LUGAR.px, plana: true });
    c.malla.rotation.x = VE + LUGAR.para;
    casillas.push(
      casilla(
        {
          clave: `lugar:${id}`,
          en: [LUGAR.x[0] + i * LUGAR.x[1], LUGAR.z],
          mide: LUGAR.mide,
          que: c.malla,
          alto: LUGAR.alto,
          plana: true,
          letrero: {
            malla: c.malla,
            marca: (si) => c.pinta(carta(id, si)),
          },
        },
        calma,
      ),
    );
    yield;
  }
  for (const [i, id] of RIVAL.ids.entries()) {
    const { mide, y, z } = RIVAL.letrero;
    const l = letrero(mide[0], mide[1], id);
    l.malla.rotation.x = VE;
    l.malla.position.set(0, y, z);
    casillas.push(
      casilla(
        {
          clave: `rival:${id}`,
          en: [RIVAL.x[0] + i * RIVAL.x[1], RIVAL.z],
          mide: RIVAL.mide,
          que: manojo(i + 1),
          alto: RIVAL.alto,
          z: RIVAL.atras,
          letrero: l,
        },
        calma,
      ),
    );
    yield;
  }
  for (const { grupo: g } of casillas) grupo.add(g);
  return { grupo, casillas };
}
