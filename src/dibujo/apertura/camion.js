// El camión que te lleva a la cuadra (ADR 0044): la ventanilla por dentro y la calle que
// pasa. Empieza en los fríos de tu casa y acaba en los colores de allá.
import * as THREE from "three";
import { entre, lista } from "../../base/num.js";
import { azar, rango, una } from "../../base/rng.js";
import {
  BARRO,
  TINTAS,
  azul,
  nopal,
  oro,
  papel,
  rojo,
  rosa,
  tinta,
  turquesa,
} from "../../piezas/tintas.js";
import { cosa } from "../cerillera/cosas.js";
import { ciudad } from "../ciudad.js";
import { lienzo, textura } from "../lienzo.js";
import { deCorrido } from "../pintura.js";
import { GRUESO, UMBRAL, delinea, entinta } from "../tinta.js";
import { hoja, liso, pintado } from "./hechura.js";
import { FRIO, lejos } from "./lejos.js";
import { letrero } from "./papeles.js";
/** @import { Azar } from "../../base/rng.js" */
/** @import { Pieza } from "../bulto.js" */

const VIDRIO = { w: 24, h: 24, y: 13, esquina: 4 };
const LAMINA = { w: 90, h: 120, grueso: 2.4 };
const MARCO = { w: 1.5, grueso: 1.6, z: 1.5 };

/** @type {(s: THREE.Shape | THREE.Path, w: number, h: number, y: number, q: number) => void} */
function redondo(s, w, h, y, q) {
  const [a, b, c] = [w / 2, y - h / 2, y + h / 2];
  s.moveTo(-a + q, b);
  s.lineTo(a - q, b);
  s.quadraticCurveTo(a, b, a, b + q);
  s.lineTo(a, c - q);
  s.quadraticCurveTo(a, c, a - q, c);
  s.lineTo(-a + q, c);
  s.quadraticCurveTo(-a, c, -a, c - q);
  s.lineTo(-a, b + q);
  s.quadraticCurveTo(-a, b, -a + q, b);
}
/** Algo con un hueco del tamaño del vidrio. @type {(w: number, h: number, q: number, grueso: number, color: string) => THREE.Group} */
function conHueco(w, h, q, grueso, color) {
  const s = new THREE.Shape();
  redondo(s, w, h, VIDRIO.y, q);
  const hueco = new THREE.Path();
  redondo(hueco, VIDRIO.w, VIDRIO.h, VIDRIO.y, VIDRIO.esquina);
  s.holes.push(hueco);
  const forma = new THREE.ExtrudeGeometry(s, {
    depth: grueso,
    bevelEnabled: true,
    bevelSize: 0.22,
    bevelThickness: 0.22,
    bevelSegments: 2,
    curveSegments: 8,
  });
  const m = new THREE.Mesh(forma, liso(color));
  m.receiveShadow = true;
  const g = new THREE.Group().add(m);
  delinea(m, GRUESO.cosa);
  return g;
}
const ONDAS = 7;
/** La cortinita, con sus bolitas. @type {Pieza[]} */
const CORTINA = [
  {
    recorte: [
      [-14, 27],
      [14, 27],
      ...lista(ONDAS * 6 + 1, (i) => [
        14 - (i * 28) / (ONDAS * 6),
        22.2 - Math.abs(Math.sin((i * Math.PI) / 6)) * 1.5,
      ]),
    ],
    grueso: 0.5,
    en: [0, 0, 4.2],
    color: rojo.base,
  },
  ...lista(ONDAS + 1, (i) => ({
    bola: [0.62, 0.62, 0.62],
    en: [-14 + (i * 28) / ONDAS, 21.5, 4.4],
    color: oro.base,
  })),
  {
    palo: [0.5, 0.5, 32, 10],
    en: [0, 27.2, 4.2],
    gira: [0, 0, Math.PI / 2],
    color: papel.sombra,
  },
];
/** Lo de abajo: la repisa de la ventana y los respaldos. @type {Pieza[]} */
const ASIENTOS = [
  { caja: [34, 1.3, 5.4], en: [0, -0.4, 4], color: papel.base },
  ...[-1, 1].flatMap((s) => [
    { caja: [17, 16, 4.6], radio: 2, en: [s * 9, -12.5, 9], color: azul.base },
    {
      caja: [13, 1.1, 0.5],
      en: [s * 9, -7.6, 11.4],
      color: azul.luz,
      sinFilo: true,
    },
    {
      dona: [3, 0.42, Math.PI],
      en: [s * 9, -4.6, 9],
      color: papel.base,
    },
  ]),
];
const TUBO = [
  { palo: [0.7, 0.7, 70, 12], gira: [0, 0, Math.PI / 2], color: papel.luz },
];
/** De donde se agarran los de pie. @type {Pieza[]} */
const AGARRADERA = [
  { caja: [1, 3.6, 0.4], en: [0, -1.9, 0], color: tinta.base },
  {
    dona: [1.7, 0.42, 2 * Math.PI],
    en: [0, -5.2, 0],
    color: oro.base,
  },
];

const CALLE = {
  // Dónde quedan las fachadas, y cuánto se recorre (cm).
  z: -26,
  piso: -5,
  largo: 300,
  frios: 120,
  entre: [0.6, 2.4],
};
const DEPAS = { ancho: [14, 20], alto: [30, 46], hondo: 8 };
const CASAS = {
  ancho: [13, 18],
  alto: [12, 18],
  hondo: 8,
  muros: [rosa.base, oro.base, turquesa.base, rojo.luz, BARRO.claro, nopal.luz],
  puertas: [azul.base, rojo.base, nopal.base, turquesa.sombra],
};
/** @type {(r: Azar, x: number, w: number) => Pieza[]} */
function depa(r, x, w) {
  const h = rango(r, DEPAS.alto);
  const n = Math.floor((w - 2) / 4.4);
  return [
    {
      caja: [w, h, DEPAS.hondo],
      en: [x + w / 2, h / 2, 0],
      color: una(r, [FRIO.claro, FRIO.muro, FRIO.medio]),
    },
    {
      caja: [w + 1, 1, DEPAS.hondo + 1],
      en: [x + w / 2, h, 0],
      color: FRIO.claro,
    },
    ...lista(n * Math.floor(h / 6), (i) => ({
      caja: [2.3, 3.1, 0.5],
      en: [
        x + w / 2 + ((i % n) - (n - 1) / 2) * 4.4,
        3.6 + Math.floor(i / n) * 6,
        DEPAS.hondo / 2,
      ],
      color: r() < 0.12 ? oro.luz : tinta.luz,
    })),
  ];
}
/** @type {(r: Azar, x: number, w: number, color: string) => Pieza[]} */
function casita(r, x, w, color) {
  const h = rango(r, CASAS.alto);
  const z = CASAS.hondo / 2;
  const lado = r() < 1 / 2 ? -1 : 1;
  const [c, p] = [x + w / 2, x + w / 2 + lado * w * 0.27];
  const v = c - lado * w * 0.2;
  return [
    { caja: [w, h, CASAS.hondo], en: [c, h / 2, 0], color },
    {
      caja: [w + 0.1, 2.6, CASAS.hondo + 0.3],
      en: [c, 1.3, 0],
      color: una(r, CASAS.puertas),
    },
    {
      caja: [w + 1.2, 1.2, CASAS.hondo + 1.2],
      en: [c, h, 0],
      color: papel.base,
    },
    { caja: [5, 9, 0.5], en: [p, 4.5, z], color: papel.luz },
    { caja: [3.8, 8.2, 0.9], en: [p, 4.1, z], color: una(r, CASAS.puertas) },
    { bola: [0.3, 0.3, 0.3], en: [p + 1.2, 4.2, z + 0.6], color: oro.luz },
    { caja: [5.4, 4.6, 0.5], en: [v, 6.6, z], color: papel.luz },
    { caja: [4.2, 3.4, 0.8], en: [v, 6.6, z], color: tinta.luz },
    ...[-1, 0, 1].map((i) => ({
      palo: [0.13, 0.13, 3.6, 6],
      en: [v + i * 1.2, 6.6, z + 0.7],
      color: TINTAS.papel,
    })),
    { caja: [5.8, 0.7, 1.6], en: [v, 4.1, z + 0.6], color: BARRO.vivo },
    ...[-1, 0, 1].map((i) => ({
      roca: [0.95, 0.85, 0.8],
      en: [v + i * 1.7, 4.9, z + 1],
      color: i ? nopal.base : rosa.luz,
    })),
    ...(r() < 0.6
      ? [
          {
            palo: [1.7, 1.9, 3.6, 12],
            en: [c - lado * 2, h + 2.4, -1],
            color: tinta.luz,
          },
          {
            palo: [0.5, 1.7, 0.9, 12],
            en: [c - lado * 2, h + 4.6, -1],
            color: tinta.base,
          },
        ]
      : []),
  ];
}
const PICADO = { cada: 2.5, ancho: 2.1, alto: 2.7, cuelga: 2.2 };
const PAPELES = [
  rosa.base,
  oro.base,
  turquesa.base,
  rojo.base,
  nopal.base,
  papel.luz,
];
/** Papel picado de lado a lado. @type {(x: number, w: number, y: number) => Pieza[]} */
function picado(x, w, y) {
  const n = Math.floor(w / PICADO.cada);
  return lista(n, (i) => {
    const k = (i + 1 / 2) / n;
    const baja = PICADO.cuelga * 4 * k * (1 - k);
    const a = PICADO.ancho / 2;
    const b = -PICADO.alto;
    return {
      recorte: [
        [-a, 0],
        [a, 0],
        [a, b],
        [a / 2, b + 0.6],
        [0, b],
        [-a / 2, b + 0.6],
        [-a, b],
      ],
      grueso: 0.16,
      en: [x + k * w, y - baja, 9],
      gira: [0.1, 0, (1 / 2 - k) * -0.3],
      color: PAPELES[i % PAPELES.length],
    };
  });
}
/** La calle completa, de tu casa a la cuadra. */
function calle() {
  const r = azar(41);
  const grupo = new THREE.Group();
  const { largo, frios, entre: hueco, z, piso } = CALLE;
  /** @type {Pieza[]} */
  let junto = [
    {
      caja: [largo + 80, 1.2, 9],
      en: [largo / 2, 0.2, 8],
      color: papel.sombra,
    },
    { caja: [largo + 80, 1, 40], en: [largo / 2, -0.8, 20], color: tinta.luz },
  ];
  let x = -30;
  let i = 0;
  while (x < largo + 30) {
    const frio = x < frios;
    const w = rango(r, frio ? DEPAS.ancho : CASAS.ancho);
    junto.push(
      ...(frio
        ? depa(r, x, w)
        : casita(r, x, w, CASAS.muros[i++ % CASAS.muros.length])),
    );
    x += w + rango(r, hueco);
    // Por tramos: lo que no se ve no se dibuja.
    if (junto.length < 90) continue;
    grupo.add(cosa(junto, GRUESO.fina));
    junto = [];
  }
  for (let a = frios + 6; a < largo + 20; a += 31)
    junto.push(...picado(a, 30, 21));
  grupo.add(cosa(junto, GRUESO.fina));
  const anuncio = hoja(10, 3.4, pintado(10, 3.4, letrero));
  anuncio.position.set(frios + 52, 11.4, CASAS.hondo / 2 + 1.5);
  grupo.add(anuncio);
  grupo.position.set(0, piso, z);
  return grupo;
}
const FONDO = { z: -70, y: 24, k: 0.9, corre: 26, mide: [350, 48] };
/** Lo de más allá: la ciudad fría y, llegando, los volcanes. */
function fondo() {
  const g = lienzo(2048, 281);
  const [w, h] = FONDO.mide;
  g.translate(1024, 281);
  g.scale(2048 / w, 281 / h);
  deCorrido(ciudad(g, azar(5)));
  const alla = entinta(
    new THREE.MeshLambertMaterial({ map: textura(g) }),
    UMBRAL.mate,
  );
  const aqui = pintado(150, 66, lejos, 10);
  aqui.transparent = true;
  const a = new THREE.Mesh(new THREE.PlaneGeometry(w, h), alla);
  a.scale.setScalar(1.5);
  const b = new THREE.Mesh(new THREE.PlaneGeometry(150, 66), aqui);
  b.position.set(0, 2, 1);
  const grupo = new THREE.Group().add(a, b);
  grupo.position.set(0, FONDO.y, FONDO.z);
  return {
    grupo,
    /** @type {(k: number) => void} */
    va(k) {
      a.position.x = 10 - FONDO.corre * k;
      b.position.x = -FONDO.corre * k;
      aqui.opacity = 1 - entre((k - 0.3) * 4, 0, 1);
      b.visible = aqui.opacity > 0;
    },
  };
}

/** @type {() => { grupo: THREE.Group, avanza: (k: number, seg: number) => void }} */
export function camion() {
  const grupo = new THREE.Group();
  const interior = new THREE.Group();
  const pared = conHueco(LAMINA.w, LAMINA.h, 1, LAMINA.grueso, turquesa.base);
  pared.position.z = -LAMINA.grueso;
  const marco = conHueco(
    VIDRIO.w + 2 * MARCO.w,
    VIDRIO.h + 2 * MARCO.w,
    VIDRIO.esquina + MARCO.w,
    MARCO.grueso,
    papel.base,
  );
  marco.position.z = MARCO.z - 1;
  interior.add(
    pared,
    marco,
    cosa(CORTINA, GRUESO.cosa),
    cosa(ASIENTOS, GRUESO.cosa),
  );
  const tubo = cosa(TUBO, GRUESO.fina);
  tubo.position.set(0, 37, 11);
  const cuelgan = [-10, 0, 10].map((x) => {
    const a = cosa(AGARRADERA, GRUESO.cosa);
    a.position.set(x, 36.5, 11);
    return a;
  });
  interior.add(tubo, ...cuelgan);
  // La lámina no le hace sombra a la calle.
  for (const o of [pared, marco])
    o.traverse((m) => {
      m.castShadow = false;
    });
  const [pasa, atras] = [calle(), fondo()];
  grupo.add(interior, pasa, atras.grupo);
  return {
    grupo,
    avanza(k, seg) {
      // Arranca y frena suave.
      const va = k * k * (3 - 2 * k);
      pasa.position.x = -va * (CALLE.largo - 22);
      atras.va(va);
      const anda = Math.sin(Math.PI * Math.min(1, k + 0.02));
      interior.position.y = Math.sin(seg * 19) * 0.07 * anda;
      cuelgan.forEach((a, i) => {
        a.rotation.z = Math.sin(seg * 4.2 + i) * 0.13 * anda;
      });
    },
  };
}
