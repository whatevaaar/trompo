// La funda de la caja de cerillos: corre a la derecha y deja ver tu trompo; a la
// izquierda, la reta. Arriba lleva lo que hay de cada lado, y de frente, la lija.
/** @import * as THREE from "three" */
import { armar } from "../../piezas/catalogo.js";
import { ESCENARIOS } from "../../piezas/escenarios.js";
import { azul, medio, OFICIOS, oro, papel, rojo } from "../../piezas/tintas.js";
import { rayos } from "../lienzo.js";
import { silueta } from "../torno.js";
import { cara, CARTON, cosa, en, escribe, traza } from "./cosas.js";
import { imagenDe } from "./estampas.js";
import { lija } from "./fosforo.js";
/** @import { Escenario } from "../../piezas/escenarios.js" */
/** @import { G, P } from "../lienzo.js" */
/** @import { Dibuja } from "./cosas.js" */
/** @import { Puesto } from "./cerillera.js" */

const { fondo, texto, mio, puesto, lugar: verde } = OFICIOS;

/** Por fuera, y lo grueso del cartón (cm). */
export const FUNDA = { w: 14.6, h: 6.9, d: 11, g: 0.35 };
const { w: W, h: H, d: D, g: R } = FUNDA;
const PEGA = { orilla: 0.1, encima: 0.03 };
// Lo impreso va sin luz ni trama: así se lee en cualquier aparato.
const PLANA = { px: 80, plana: true, maciza: true };
const LIJA = { w: W - PEGA.orilla, h: H - PEGA.orilla };

// La etiqueta: las orillas con su flecha y las dos mitades.
const ETIQUETA = {
  orilla: 0.95,
  flecha: 0.72,
  marco: 0.55,
  medio: 0.2,
  pie: 2.8,
  raya: 0.2,
};
const FLECHA = "M-.3 -1L.36 0L-.3 1Z";
const DOBLE = "M-.18 -.4L.14 0L-.18 .4M.24 -.4L.56 0L.24 .4";
const PIE = {
  sube: 1.35,
  // Va estirado: la caja se ve acostada.
  estira: 1.75,
  letra: { px: 1.12, ancho: 4.1, corre: 0.55 },
  flechas: { x: 2.05, w: 0.24 },
};
const DESARMADO = {
  rayos: { y: 0.36, largo: 9, n: 20 },
  // Lo que se separan las piezas, y cuánto ocupa el dibujo.
  separa: [0, 0.45, 0.9],
  aire: 1.3,
  pie: 4,
  sobra: 0.7,
  ancho: 0.86,
  corre: 0.15,
  raya: 0.34,
};
/** Tu trompo desarmado, visto de lado. @type {(g: G, w: number, h: number, q: Puesto) => void} */
function desarmado(g, w, h, { punta, cuerpo, cabeza }) {
  const { separa, rayos: r, raya } = DESARMADO;
  en(g, w / 2, h * r.y, 1, 1, () =>
    rayos(g, r.largo, medio(azul.sombra, azul.base), mio, r.n),
  );
  const s = silueta(armar(/** @type {any} */ ({ punta, cuerpo, cabeza })));
  const alto = Math.max(...s.cabeza.map((q) => q[1])) + DESARMADO.aire;
  const k = (h - DESARMADO.pie - DESARMADO.sobra) / alto;
  /** @type {(pts: P[], color: string, alza: number) => void} */
  const trozo = (pts, color, alza) => {
    g.beginPath();
    for (const [x, y] of pts) g.lineTo(x, -(y + alza));
    for (const [x, y] of pts.toReversed()) g.lineTo(-x, -(y + alza));
    g.closePath();
    g.lineWidth = raya;
    g.strokeStyle = texto;
    g.stroke();
    g.fillStyle = color;
    g.fill();
  };
  const x = w / 2 - DESARMADO.corre;
  en(g, x, h - DESARMADO.pie, k * DESARMADO.ancho, k, () => {
    trozo(s.clavo, papel.base, separa[0]);
    trozo(s.cuerpo, rojo.base, separa[1]);
    trozo(s.cabeza, oro.base, separa[2]);
  });
}
const CINTA = { alto: 1.35, letra: 0.92, baja: 0.06, estira: 1.35 };
/** La estampa del lugar, con su nombre en una cinta.
 * @type {(g: G, w: number, h: number, lugar: Escenario) => void} */
function donde(g, w, h, lugar) {
  const alto = h - ETIQUETA.pie;
  const im = imagenDe(lugar);
  const ancho = (alto * im.width) / im.height;
  g.drawImage(im, (w - ancho) / 2, 0, ancho, alto);
  const y = alto - ETIQUETA.marco - CINTA.alto;
  g.fillStyle = texto;
  g.fillRect(0, y - ETIQUETA.raya, w, CINTA.alto + 2 * ETIQUETA.raya);
  g.fillStyle = verde;
  g.fillRect(0, y, w, CINTA.alto);
  en(g, w / 2, y + CINTA.alto / 2 + CINTA.baja, 1, CINTA.estira, () =>
    escribe(g, ESCENARIOS[lugar].nombre, 0, 0, {
      px: CINTA.letra,
      ancho: w - 1,
      color: fondo,
    }),
  );
}
/** @type {(q: Puesto) => Dibuja} */
const etiqueta = (q) => (g, ancho, h) => {
  const { orilla, flecha, marco, medio: junta, pie, raya } = ETIQUETA;
  g.fillStyle = texto;
  g.fillRect(0, 0, ancho, h);
  for (const [x, k] of [
    [flecha, -1],
    [ancho - flecha, 1],
  ])
    en(g, x, h / 2, k, 1, () => traza(g, [[FLECHA, puesto]]));
  const m = (ancho - 2 * orilla) / 2;
  const w = m - marco - junta;
  const lados = [
    { x: marco, dice: "Tu trompo", papel: mio, letra: fondo, va: 1 },
    { x: m + junta, dice: "La reta", papel: fondo, letra: texto, va: -1 },
  ];
  for (const { x, dice, papel: color, letra, va } of lados) {
    g.save();
    g.translate(orilla + x, marco);
    g.beginPath();
    g.rect(0, 0, w, h - 2 * marco);
    g.clip();
    if (va > 0) desarmado(g, w, h - marco, q);
    else donde(g, w, h - marco, q.lugar);
    const y = h - 2 * marco - pie;
    g.fillStyle = texto;
    g.fillRect(0, y - raya, w, raya);
    g.fillStyle = color;
    g.fillRect(0, y, w, pie);
    en(g, w / 2, y + PIE.sube, 1, PIE.estira, () => {
      const { letra: l, flechas } = PIE;
      escribe(g, dice, -va * l.corre, 0, {
        ...l,
        color: letra,
        letra: "bloque",
      });
      en(g, va * flechas.x, 0, va, 1, () =>
        traza(g, [[DOBLE, null, letra, flechas.w]]),
      );
    });
    g.restore();
  }
};

/** Dónde se raspa, y lo que mide (cm).
 * @typedef {{ de: THREE.Object3D, w: number, h: number }} Lija */
/** @type {(q: Puesto) => { grupo: THREE.Group, pinta: (q: Puesto) => void, lija: Lija }} */
export function funda(q) {
  const color = CARTON.caja;
  const grupo = cosa([
    { caja: [W, R, D], en: [0, R / 2, 0], color },
    { caja: [W, R, D], en: [0, H - R / 2, 0], color },
    { caja: [W, H, R], en: [0, H / 2, (D - R) / 2], color },
    { caja: [W, H, R], en: [0, H / 2, (R - D) / 2], color },
  ]);
  const { orilla, encima } = PEGA;
  const arriba = cara(W - orilla, D - orilla, etiqueta(q), PLANA);
  arriba.malla.rotation.x = -Math.PI / 2;
  arriba.malla.position.y = H + encima;
  const frente = cara(LIJA.w, LIJA.h, lija("Jugar"), PLANA).malla;
  frente.position.set(0, H / 2, D / 2 + encima);
  grupo.add(arriba.malla, frente);
  return {
    grupo,
    pinta: (q) => arriba.pinta(etiqueta(q)),
    lija: { de: frente, ...LIJA },
  };
}
