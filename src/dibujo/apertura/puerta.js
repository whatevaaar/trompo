// Tu casa, lejos de la cuadra (ADR 0044): la puerta abierta, el tapete con el paquete, el
// pasillo del edificio y la ciudad detrás. Todo en fríos, menos lo que llegó.
import * as THREE from "three";
import { lista } from "../../base/num.js";
import { TINTAS, azul, papel, tinta } from "../../piezas/tintas.js";
import { cosa } from "../cerillera/cosas.js";
import { GRUESO } from "../tinta.js";
import { hoja, liso, pintado, tablon } from "./hechura.js";
import { FRIO, aplanado, lejos, mosaico } from "./lejos.js";
/** @import { Pieza } from "../bulto.js" */

const PISO = { lado: 112, z: -6 };
const MURO = { z: -34, alto: 20, grueso: 3 };
const LEJOS = { mide: [150, 66], en: [0, 22, -70], px: 12 };
/** El vano: lo que mide la puerta y dónde está. */
const VANO = { x: 14, alto: 46, z: -11, marco: 2.6, hondo: 4, muro: 40 };
const HOJA = { ancho: 26, grueso: 1.3, abre: 1.92 };
/** @type {Pieza[]} */
const TABLEROS = [7, 20, 34].flatMap((y) =>
  [-1, 1].map((s) => ({
    caja: [9, 9.6, 0.7],
    en: [HOJA.ancho / 2 + s * 5.6, y, 0.7],
    color: azul.sombra,
  })),
);
/** @type {Pieza[]} */
const CHAPA = [
  { palo: [0.5, 0.5, 2.4, 10], color: TINTAS.papel },
  { bola: [1.1, 1.1, 1.1], en: [0, 1.5, 0], color: TINTAS.papel },
].map((p) => ({ ...p, gira: [Math.PI / 2, 0, 0] }));
const BARROTES = { n: 21, cada: 4.6, alto: 12 };
/** El barandal del pasillo. @type {Pieza[]} */
const BARANDAL = [
  ...lista(BARROTES.n, (i) => ({
    palo: [0.34, 0.34, BARROTES.alto, 6],
    en: [(i - (BARROTES.n - 1) / 2) * BARROTES.cada, BARROTES.alto / 2, 0],
    color: tinta.luz,
  })),
  { caja: [110, 1.5, 1.7], en: [0, BARROTES.alto, 0], color: FRIO.claro },
  { caja: [110, 1, 1.2], en: [0, 1.6, 0], color: FRIO.claro },
];
const TAPETE = { mide: [25, 0.5, 18], en: [0, 0.25, 2.6], fleco: 21 };
/** El tapete, con sus rayas y sus flecos. @type {Pieza[]} */
const TEJIDO = [
  ...lista(5, (i) => ({
    caja: [25.06, 0.1, i % 2 ? 1 : 1.7],
    en: [0, 0.3, (i - 2) * 3.6],
    color: i % 2 ? papel.luz : FRIO.noche,
    sinFilo: true,
  })),
  ...[-1, 1].flatMap((s) =>
    lista(TAPETE.fleco, (i) => ({
      caja: [1.5, 0.26, 0.34],
      en: [s * 13, -0.06, (i - 10) * 0.84],
      gira: [0, Math.sin(i * 5) * 0.3, 0],
      color: papel.luz,
    })),
  ),
];
/** La maceta del vecino, que nadie riega. @type {Pieza[]} */
const MACETA = [
  { palo: [4, 2.9, 6.6, 14], en: [0, 3.3, 0], color: FRIO.muro },
  { palo: [4.5, 4.5, 1.5, 14], en: [0, 6.9, 0], color: FRIO.claro },
  ...lista(7, (i) => ({
    recorte: [
      [-0.5, 0],
      [-1.3, 5],
      [0.2, 11 - (i % 3) * 2],
      [1.1, 5],
      [0.5, 0],
    ],
    grueso: 0.34,
    en: [Math.cos(i * 0.9) * 1.6, 7, Math.sin(i * 0.9) * 1.6],
    gira: [Math.sin(i * 0.9) * 0.5, i * 0.9, -Math.cos(i * 0.9) * 0.55],
    color: i % 2 ? FRIO.hondo : FRIO.medio,
  })),
];

/** @type {() => THREE.Group} */
export function puerta() {
  const grupo = new THREE.Group();
  const { lado, z } = PISO;
  const piso = hoja(lado, lado, pintado(lado, lado, mosaico, 14));
  piso.rotation.x = -Math.PI / 2;
  piso.position.z = z;
  const [w, h] = LEJOS.mide;
  const ciudad = hoja(w, h, pintado(w, h, lejos, LEJOS.px));
  ciudad.receiveShadow = false;
  ciudad.position.fromArray(LEJOS.en);
  const barandal = cosa(BARANDAL, GRUESO.fina);
  barandal.position.z = MURO.z;
  const maceta = cosa(MACETA, GRUESO.cosa);
  maceta.position.set(9.5, 0, MURO.z + 9);
  maceta.scale.setScalar(0.9);
  grupo.add(piso, ciudad, barandal, maceta);

  const { x, alto, marco, hondo, muro, z: aqui } = VANO;
  const pared = pintado(muro, alto, aplanado(FRIO.claro, FRIO.noche), 20);
  const blanco = liso(papel.luz);
  for (const s of [-1, 1])
    grupo.add(
      tablon([muro, alto, hondo], pared, [
        s * (x + marco + muro / 2),
        alto / 2,
        aqui,
      ]),
      tablon([marco, alto, hondo + 1.4], blanco, [
        s * (x + marco / 2),
        alto / 2,
        aqui,
      ]),
    );
  grupo.add(
    tablon([2 * x + 2 * marco, marco, hondo + 1.4], blanco, [
      0,
      alto + marco / 2,
      aqui,
    ]),
  );
  const abatible = new THREE.Group();
  abatible.add(
    tablon([HOJA.ancho, alto - 1, HOJA.grueso], liso(azul.base), [
      HOJA.ancho / 2,
      alto / 2,
      0,
    ]),
    cosa(TABLEROS, GRUESO.fina),
  );
  const chapa = cosa(CHAPA, GRUESO.fina);
  chapa.position.set(HOJA.ancho - 2.4, 21, 1);
  abatible.add(chapa);
  abatible.position.set(-x, 0, aqui + hondo / 2);
  abatible.rotation.y = -HOJA.abre;
  grupo.add(abatible);

  const tejido = cosa(TEJIDO, GRUESO.piedra);
  const tapete = new THREE.Group().add(
    tablon(TAPETE.mide, liso(papel.sombra), [0, 0, 0], GRUESO.fina),
    tejido,
  );
  tapete.position.fromArray(TAPETE.en);
  grupo.add(tapete);
  return grupo;
}
