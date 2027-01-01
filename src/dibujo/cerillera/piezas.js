// El cajón de Tu trompo: sus piezas en el mismo orden que en él, el bote de la
// pintura y la cuerda.
import * as THREE from "three";
import { armar } from "../../piezas/catalogo.js";
import { azul, medio, OFICIOS, oro, papel, rojo } from "../../piezas/tintas.js";
import { TONO } from "../bulto.js";
import { delinea, entinta, GRUESO, UMBRAL } from "../tinta.js";
import { silueta, tornea } from "../torno.js";
import { casilla, divisiones, VE } from "./casilla.js";
import { cara, carton, cosa, CARTON, escribe, letrero } from "./cosas.js";
import { BARNIZ, CHATA, FILAS, NEUTRO, NOMBRE, SE_LEE } from "./filas.js";
import { hilera } from "./hilera.js";
import { resorte } from "./resorte.js";
import { trofeo } from "./trofeo.js";
/** @import { Armado } from "../../piezas/catalogo.js" */
/** @import { Pieza } from "../bulto.js" */
/** @import { Ejemplar } from "../../piezas/coleccion.js" */
/** @import { Casilla } from "./casilla.js" */
/** @import { Dibuja } from "./cosas.js" */
/** @import { Hilera } from "./hilera.js" */

/** @typedef {"cabeza" | "cuerpo" | "punta"} Parte */
// Dos rayas de pintura en la panza, para que se vea torneada (cm).
const CINTAS = { y: [0.55, -0.5], alto: 0.26, encima: 1.004, lados: 48 };
const COLOR = {
  punta: papel.luz,
  cuerpo: medio(papel.base, papel.sombra),
  cabeza: oro.base,
};
/** Una pieza suelta, torneada y sin pintar, con su centro en el origen.
 * @type {(parte: Parte, id: string) => THREE.Group} */
function suelta(parte, id) {
  const forma = armar(/** @type {Armado} */ ({ ...NEUTRO, [parte]: id }));
  const g = tornea(silueta(forma)[parte === "punta" ? "clavo" : parte]);
  g.computeBoundingBox();
  const { min, max } = /** @type {THREE.Box3} */ (g.boundingBox);
  const centro = (min.y + max.y) / 2;
  g.translate(0, -centro, 0);
  const m = new THREE.Mesh(
    g,
    entinta(
      new THREE.MeshStandardMaterial({
        ...BARNIZ,
        color: COLOR[parte],
        side: THREE.DoubleSide,
      }),
    ),
  );
  m.castShadow = m.receiveShadow = true;
  const grupo = new THREE.Group().add(m);
  delinea(m, GRUESO.cosa);
  if (parte !== "cuerpo") return grupo;
  const { r, z } = forma.esferas[1];
  const { alto, encima, lados } = CINTAS;
  const pintura = entinta(
    new THREE.MeshLambertMaterial({ color: rojo.base }),
    UMBRAL.mate,
  );
  for (const y of CINTAS.y) {
    const [arriba, abajo] = [y + alto / 2, y - alto / 2].map(
      (h) => Math.sqrt(r * r - h * h) * encima,
    );
    const cinta = new THREE.CylinderGeometry(
      arriba,
      abajo,
      alto,
      lados,
      1,
      true,
    );
    const c = new THREE.Mesh(cinta, pintura);
    c.position.y = z - centro + y;
    grupo.add(c);
  }
  return grupo;
}

const REJA = {
  pone: [
    [0.2, 9.6, -3.35, 0],
    [0.2, 9.6, -0.05, 0],
    [0.2, 9.6, 3.25, 0],
    [13.2, 0.2, 0, -1.62],
    [9.9, 0.2, -1.7, 1.62],
  ],
  // Las dos de en medio se quitan en la hilera que se recorre: quedan estas.
  medias: 2,
  media: [0.2, 3.1],
  // El centro de la primera columna, y lo que hay de una a otra.
  x: [-5, 3.3],
  z: 3.24,
  mide: [3.1, 3.04],
  ultima: 5.02,
};
// Por dónde se ve una hilera, y cuánto mide cada casilla cuando no caben.
const VENTANA = { x: -6.65, ancho: 9.9, junta: 2.85 };

const PINTA = {
  bote: /** @type {Pieza[]} */ ([
    { palo: [0.95, 0.95, 1.5, 22], color: papel.luz },
    { palo: [0.99, 0.99, 0.62, 22], en: [0, -0.05, 0], color: azul.base },
    { palo: [0.8, 0.8, 0.1, 22], en: [0, 0.76, 0], color: rojo.base },
    {
      palo: [0.13, 0.17, 2.1, 10],
      en: [0.5, 1.3, -0.1],
      gira: [0, 0, -0.5],
      color: TONO.palo,
    },
    {
      caja: [0.6, 0.5, 0.3],
      en: [0.02, 0.45, -0.1],
      gira: [0, 0, -0.5],
      color: rojo.base,
    },
  ]),
  escala: 0.95,
  ladea: -0.45,
  alto: 1.35,
  z: -0.5,
  mide: [3, 3],
  letrero: { mide: [3.1, 0.92], y: 0.85, z: 0.9 },
  contorno: 0.005,
};

const CUERDA = {
  vueltas: [0, 1, 2, 3],
  radio: [1.02, 0.05],
  grueso: 0.16,
  sube: 0.24,
  // La punta suelta: sale para el lado de tu mano.
  punta: /** @type {Pieza[]} */ ([
    {
      palo: [0.15, 0.15, 1.5, 10],
      en: [1.05, 0.1, 0.75],
      gira: [Math.PI / 2, 0, 0],
      color: oro.base,
    },
    {
      dona: [0.36, 0.13, 2 * Math.PI],
      en: [1.05, 0.1, 1.8],
      gira: [Math.PI / 2, 0, 0],
      color: rojo.base,
    },
  ]),
  z: 1.62,
  corre: -1.35,
  alto: 0.75,
  brinca: 1.2,
  // De canto no desaparece: así de flaca queda.
  canto: 0.05,
  jala: 130,
  frena: 12,
  mide: [3, 6],
  letrero: { mide: [3, 1.75], px: 72, y: 1.4, z: 1.75, orilla: 0.4 },
  dice: { arriba: 0.29, abajo: 0.69, px: [0.66, 0.76] },
};
/** @type {(mano: string) => Dibuja} */
const deQuien = (mano) => (g, w, h) => {
  const { arriba, abajo, px } = CUERDA.dice;
  const { fondo: color, texto } = OFICIOS;
  carton(g, w, h, color);
  const ancho = w - CUERDA.letrero.orilla;
  escribe(g, "cuerda", w / 2, h * arriba, { px: px[0], ancho, color: texto });
  escribe(g, mano, w / 2, h * abajo, { px: px[1], ancho, color: texto });
};
/** @type {(calma: boolean) => { casilla: Casilla, pinta: (mano: string) => void }} */
function cuerda(calma) {
  const { vueltas, radio, grueso, sube, letrero: l } = CUERDA;
  const que = cosa(
    [
      ...vueltas.map((i) => ({
        dona: [radio[0] - (i % 2) * radio[1], grueso, 2 * Math.PI],
        en: [0, i * sube, 0],
        gira: [Math.PI / 2, 0, 0],
        color: i % 2 ? oro.base : papel.base,
      })),
      ...CUERDA.punta,
    ],
    PINTA.contorno,
  );
  const dice = cara(l.mide[0], l.mide[1], null, { px: l.px, plana: true });
  dice.malla.rotation.x = VE;
  dice.malla.position.set(0, l.y, l.z);
  const c = casilla(
    {
      clave: "mano",
      en: [REJA.ultima, CUERDA.z],
      mide: CUERDA.mide,
      que,
      alto: CUERDA.alto,
      z: CUERDA.corre,
      letrero: dice,
    },
    calma,
  );
  const lado = resorte(1, CUERDA.jala, CUERDA.frena, calma);
  let mano = "";
  return {
    pinta(cual) {
      if (cual === mano) return;
      dice.pinta(deQuien(cual));
      lado.meta = cual === "zurda" ? -1 : 1;
      if (!mano) lado.salta(lado.meta);
      mano = cual;
    },
    casilla: {
      ...c,
      brinca() {},
      // Da la vuelta en el aire.
      avanza(dt) {
        lado.avanza(dt);
        const k = Math.min(1, Math.abs(lado.x));
        que.scale.x = k < CUERDA.canto ? CUERDA.canto : lado.x;
        que.position.y = CUERDA.alto + (1 - k) * CUERDA.brinca;
      },
    },
  };
}

/** La división: donde una hilera se recorre, sin las de en medio.
 * @type {(piso: number) => { grupo: THREE.Group, abre: (cuales: boolean[]) => void }} */
function reja(piso) {
  const grupo = new THREE.Group();
  let clave = "";
  return {
    grupo,
    abre(cuales) {
      if (clave === cuales.join()) return;
      clave = cuales.join();
      for (const o of [...grupo.children]) {
        o.removeFromParent();
        o.traverse((m) => {
          if (!(m instanceof THREE.Mesh)) return;
          m.geometry.dispose();
          m.material.dispose();
        });
      }
      const { pone, medias, media, z } = REJA;
      const van = cuales.some(Boolean)
        ? [
            ...pone.slice(medias),
            ...pone
              .slice(0, medias)
              .flatMap(([, , x]) =>
                cuales.flatMap((corre, f) =>
                  corre ? [] : [[...media, x, (f - 1) * z]],
                ),
              ),
          ]
        : pone;
      grupo.add(divisiones(van, CARTON.crudo, piso));
    },
  };
}

/**
 * @typedef {object} TuTrompo
 * @property {THREE.Group} grupo
 * @property {Casilla[]} casillas  las que no son piezas: la pintura y la cuerda
 * @property {Record<Parte, Hilera>} hileras
 * @property {(ganadas: Ejemplar[]) => void} pon
 * @property {(mano: string) => void} cuerda
 */
/** Se arma por pasos: es mucho para un solo cuadro.
 * `tienes`: las de siempre que son tuyas; donde falta una, queda su hueco.
 * @type {(piso: number, calma: boolean, tienes: Record<Parte, string[]>) => Generator<void, TuTrompo>} */
export function* tuTrompo(piso, calma, tienes) {
  const grupo = new THREE.Group();
  /** @type {Casilla[]} */
  const casillas = [];
  const division = reja(piso);
  division.abre([]);
  grupo.add(division.grupo);
  yield;
  const hileras = /** @type {Record<Parte, Hilera>} */ ({});
  const partes = /** @type {Parte[]} */ (Object.keys(FILAS));
  for (const [f, parte] of partes.entries()) {
    const { k, ladea, alto, z } = FILAS[parte];
    const ids = tienes[parte];
    const { y, z: baja } = f === 1 ? NOMBRE.medio : NOMBRE.orilla;
    const renglon = (f - 1) * REJA.z;
    /** @type {Casilla[]} */
    const iniciales = [];
    for (const [i, id] of ids.entries()) {
      const que = suelta(parte, id);
      que.scale.setScalar(k * (id === "chata" ? CHATA : 1));
      que.rotation.x = ladea;
      const l = letrero(NOMBRE.mide[0], NOMBRE.mide[1], SE_LEE[id] ?? id);
      l.malla.rotation.x = VE;
      l.malla.position.set(0, y, baja);
      iniciales.push(
        casilla(
          {
            clave: `${parte}:${id}`,
            en: [REJA.x[0] + i * REJA.x[1], renglon],
            mide: REJA.mide,
            que,
            alto,
            z,
            gira: true,
            letrero: l,
          },
          calma,
        ),
      );
      yield;
    }
    const { x, ancho, junta } = VENTANA;
    const [, paso] = REJA.x;
    const [, hondo] = REJA.mide;
    hileras[parte] = hilera(
      { x, z: renglon, ancho, hondo, paso, junta },
      iniciales,
      (e) =>
        trofeo(
          e,
          {
            clave: `${parte}:${e.id}`,
            en: [0, renglon],
            mide: REJA.mide,
            k: 1,
          },
          calma,
        ),
      calma,
    );
    grupo.add(hileras[parte].grupo);
  }
  const { bote, letrero: l } = PINTA;
  const que = cosa(bote, PINTA.contorno);
  que.scale.setScalar(PINTA.escala);
  que.rotation.x = PINTA.ladea;
  const dice = letrero(l.mide[0], l.mide[1], "otra pinta");
  dice.malla.rotation.x = VE;
  dice.malla.position.set(0, l.y, l.z);
  casillas.push(
    casilla(
      {
        clave: "otra-pinta",
        en: [REJA.ultima, -REJA.z],
        mide: PINTA.mide,
        que,
        alto: PINTA.alto,
        z: PINTA.z,
        letrero: dice,
      },
      calma,
    ),
  );
  yield;
  const c = cuerda(calma);
  casillas.push(c.casilla);
  for (const { grupo: g } of casillas) grupo.add(g);
  return {
    grupo,
    casillas,
    hileras,
    cuerda: c.pinta,
    pon(ganadas) {
      for (const parte of partes)
        hileras[parte].pon(ganadas.filter((e) => e.lugar === parte));
      division.abre(partes.map((p) => hileras[p].sobra()));
    },
  };
}
