// El cielo del menú: rayos y sol de etiqueta de cerillos, con el letrero aparte
// para que suba cuando tu trompo crece y nunca lo tape (ADR 0025).
import * as THREE from "three";
import { lista } from "../../base/num.js";
import { azar, rango, una } from "../../base/rng.js";
import { azul, cuarto, papel, tinta } from "../../piezas/tintas.js";
import { rotula } from "../letras.js";
import {
  disco,
  lienzo,
  polar,
  rayos,
  textura,
  traza,
  VUELTA,
} from "../lienzo.js";
import { achura, grieta, trazo } from "../plumilla.js";
import { entinta, UMBRAL } from "../tinta.js";
import { cara } from "./cosas.js";
/** @import { Azar } from "../../base/rng.js" */
/** @import { Tinta } from "../../piezas/pinta.js" */
/** @import { G, P } from "../lienzo.js" */
/** @import { Pausado } from "../terreno.js" */

// Azul y papel, siempre: es la firma del menú, y lo que deja a los rojos, los oros
// y las maderas sin ahogarse. No cambia con el lugar.
const CIELO = {
  // Claro y oscuro.
  rayos: [papel.luz, cuarto(azul.base, azul.luz)],
  // El papel del sol y sus puntos; si tu trompo es de papel, otro, para que no se
  // pierda contra él.
  sol: [papel.luz, azul.base],
  solDePapel: [azul.luz, azul.base],
  // Lo que asoma donde se descarapeló, y en cuántas partes.
  pelado: [cuarto(azul.luz, papel.base), azul.luz],
  pelados: 70,
  // Lo que se ve más allá de la barda.
  lejos: azul.sombra,
};

const BARDA = {
  cm: [64, 40],
  px: [2048, 1280],
  en: [0, 15, -11],
  centro: 0.717,
  rayos: 28,
};
const SOL = {
  // La orilla de papel, el aro de tinta y el papel de adentro.
  aros: [286, 270, 252],
  puntos: 20,
  paso: 22,
  borde: 0.45,
};
const PELADO = {
  y: 0.14,
  // Detrás del trompo (parte del ancho) no hay: parecerían parte de él.
  libre: 0.13,
  tam: [6, 64],
  curva: 4,
  puntas: 13,
  radio: [0.6, 1.3],
  ancho: 1.4,
  // Desde este tamaño lleva su raya; desde este otro, su sombra.
  raya: 11,
  sombra: 21,
  tinta: [3.5, 8],
};
const SOMBRA = { corre: 0.9, a: 0.7, n: 7, largo: 33, paso: 9, w: 3.5 };
const GRIETAS = { n: 10, y: [0.17, 0.95], largo: [114, 285], w: 6, libre: 0.2 };

/** @type {(g: G, papel: string, punto: string) => void} */
function sol(g, papelSol, punto) {
  const [orilla, aro, dentro] = SOL.aros;
  disco(g, 0, 0, orilla, papel.luz);
  disco(g, 0, 0, aro, tinta.base);
  disco(g, 0, 0, dentro, papelSol);
  const { puntos: n, paso, borde } = SOL;
  for (let y = -n; y <= n; y++)
    for (let x = -n; x <= n; x++) {
      const lejos = (Math.hypot(x, y) * paso) / dentro;
      if (lejos < borde || lejos > 1) continue;
      disco(g, x * paso, y * paso, (lejos - borde) * paso, punto);
    }
}
/** @type {(g: G, r: Azar, x: number, y: number, q: number, tonos: string[]) => void} */
function pelado(g, r, x, y, q, tonos) {
  const n = PELADO.puntas;
  /** @type {P[]} */
  const pts = lista(n, (i) => {
    const [dx, dy] = polar(q * rango(r, PELADO.radio), (i * VUELTA) / n);
    return [x + dx * PELADO.ancho, y + dy];
  });
  g.fillStyle = una(r, tonos);
  traza(g, pts);
  g.fill();
  if (q < PELADO.raya) return;
  pts.forEach((a, i) => {
    const b = pts[(i + 1) % n];
    /** @type {P} */
    const medio = [(a[0] + b[0]) / 2 + 1, (a[1] + b[1]) / 2];
    trazo(g, [a, medio, b], rango(r, PELADO.tinta), tinta.base, 1 / 2);
  });
  const { corre, ...rayas } = SOMBRA;
  if (q > PELADO.sombra)
    achura(g, r, { x: x + q * corre, y: y + q * corre, ...rayas }, tinta.base);
}
/** @type {(g: G, delSol: string[]) => Pausado<void>} */
function* pinta(g, delSol) {
  const [w, h] = BARDA.px;
  const r = azar(w);
  g.save();
  g.translate(w / 2, h * BARDA.centro);
  rayos(g, w, CIELO.rayos[0], CIELO.rayos[1], BARDA.rayos);
  sol(g, delSol[0], delSol[1]);
  g.restore();
  yield;
  const { tam, curva } = PELADO;
  for (let i = 0; i < CIELO.pelados; i++) {
    const y = h * (PELADO.y + (1 - PELADO.y) * Math.sqrt(r()));
    const x = r();
    const q = tam[0] + tam[1] * r() ** curva;
    if (Math.abs(x - 1 / 2) < PELADO.libre) continue;
    pelado(g, r, x * w, y, q, CIELO.pelado);
  }
  yield;
  for (let i = 0; i < GRIETAS.n; i++) {
    const x = r();
    const raja = { y: h * rango(r, GRIETAS.y), a: r() * VUELTA };
    const largo = rango(r, GRIETAS.largo);
    if (Math.abs(x - 1 / 2) < GRIETAS.libre) continue;
    grieta(g, r, { ...raja, x: x * w, largo, w: GRIETAS.w }, tinta.base);
  }
}

const LETRERO = { mide: [17, 5.4], px: 64, en: [0, 16, -10.8], doble: 32 };
const LETRA = { px: 118, ancho: 430, grueso: 11, fondo: 14 };
/** Lo que ocupa el letrero, con su sombra: de su centro a la orilla (cm). */
export const TITULAR = { x: 7.4, y: 2.4, en: LETRERO.en };
function titulo() {
  const [w, h] = LETRERO.mide;
  const k = LETRERO.doble;
  const { malla } = cara(
    w,
    h,
    (g) => {
      g.scale(1 / k, 1 / k);
      const letra = /** @type {const} */ ("bloque");
      const o = { ...LETRA, letra, cara: papel.luz, tinta: tinta.base };
      rotula(g, "Trompo", (w * k) / 2, (h * k) / 2, o);
    },
    { px: LETRERO.px, plana: true },
  );
  malla.position.set(LETRERO.en[0], LETRERO.en[1], LETRERO.en[2]);
  return malla;
}

/** @type {(base: Tinta) => { grupo: THREE.Group, lejos: THREE.Color, pon: (base: Tinta) => void, letrero: () => number, alza: (cm: number) => void }} */
export function cielo(base) {
  const g = lienzo(BARDA.px[0], BARDA.px[1]);
  const map = textura(g);
  const barda = new THREE.Mesh(
    new THREE.PlaneGeometry(BARDA.cm[0], BARDA.cm[1]),
    entinta(new THREE.MeshLambertMaterial({ map }), UMBRAL.mate),
  );
  barda.position.set(BARDA.en[0], BARDA.en[1], BARDA.en[2]);
  barda.receiveShadow = true;
  const letrero = titulo();
  let puesto = "";
  /** @type {(base: Tinta) => void} */
  function pon(base) {
    const suyo = base === "papel" ? CIELO.solDePapel : CIELO.sol;
    if (suyo.join() === puesto) return;
    puesto = suyo.join();
    for (const _ of pinta(g, suyo));
    map.needsUpdate = true;
  }
  pon(base);
  return {
    grupo: new THREE.Group().add(barda, letrero),
    lejos: new THREE.Color(CIELO.lejos),
    pon,
    /** A qué altura va el letrero (cm). */
    letrero: () => letrero.position.y,
    alza(cm) {
      letrero.position.y = LETRERO.en[1] + cm;
    },
  };
}
