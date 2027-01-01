// Con qué se daña una pieza (ADR 0030): morder, sumir, doblar y perforar. Qué le toca
// a cada una lo dicen los datos de su material; lo talla `talla.js`.
import { lista, mezcla, rampa } from "../base/num.js";
import { rango } from "../base/rng.js";
import { punto, renglones } from "./talla.js";
/** @import { Azar } from "../base/rng.js" */
/** @import { P } from "./lienzo.js" */
/** @import { Mordida, Raja, V3 } from "./talla.js" */

/** Cuántos estados se tallan: marcada, rajada y rota. */
export const ESTADOS = 3;
// Cuántos quiebres se sortean: con más no se nota.
const QUIEBRES = 32;
// De qué está hecho el filo de un corte: uno fino y otro ancho, y cuánto pesa.
const SIERRA = { fina: 0.6, ancha: 0.4, veces: 3 };
// A esta distancia del corte (cm) su filo ya no importa.
const LEJOS = -0.6;
// Lo que se ve claro en la orilla de una cara oscura, al doble (cm).
const RIBETE = 0.16;
// Lo más oscuro de una abolladura: menos que un fondo, que ya no deja ver pintura.
const SOMBRA = 0.4;
// Y una orilla doblada, apenas.
const DOBLEZ = 0.08;
/** Un quebrado que no se repite, de -1 a 1: cada `cada` cambia de rumbo.
 * @type {(r: Azar, cada: number) => (x: number) => number} */
export function quebrado(r, cada) {
  const v = lista(QUIEBRES, () => rango(r, [-1, 1]));
  return (x) => {
    const q = x / cada + QUIEBRES * QUIEBRES;
    const i = Math.floor(q);
    return mezcla(v[i % QUIEBRES], v[(i + 1) % QUIEBRES], q - i);
  };
}
/** Hacia afuera en ese ángulo, y tanto hacia arriba (rad).
 * @type {(a: number, mira: number) => V3} */
export const rumbo = (a, mira) => [
  Math.sin(a) * Math.cos(mira),
  Math.sin(mira),
  Math.cos(a) * Math.cos(mira),
];
/** Un punto de la orilla. @typedef {{ a: number, r: number, y: number }} En */
/** @type {(en: En) => V3} */
const aCm = ({ a, r, y }) => [r * Math.sin(a), y, r * Math.cos(a)];
/** Lo corre tantos cm. @type {(p: V3, n: V3, k: number) => void} */
function corre(p, n, k) {
  p[0] += n[0] * k;
  p[1] += n[1] * k;
  p[2] += n[2] * k;
}

/**
 * Un golpe de la tabla de un material. `hondo` y lo demás, en cm.
 * @typedef {object} Como
 * @property {number} mira   hacia dónde da, del eje hacia arriba (rad)
 * @property {number} hondo
 * @property {number[]} [filo]  qué tan quebrada queda la orilla y cada cuánto
 * @property {number} [tapa]  hasta qué hondo sigue con su color: solo se abolló
 * @property {number} [bola]  de qué radio fue la bola que lo sumió
 * @property {number} [oscura]  desde qué hondo ya se ve hasta adentro
 * @property {number[]} [labio]  lo ancho de la orilla que se levantó, y cuánto
 * @property {number} [gira]  cuánto se dobló la orilla (rad)
 * @property {number} [lados]  de cuántos lados es el hoyo
 * @property {number} [nucleo]  el radio de lo que se asoma en él
 */
/** @typedef {(r: Azar, en: En, como: Como) => Mordida} Golpea */

/** Un plano se lleva lo que quede del otro lado. @type {Golpea} */
export function muerde(
  r,
  en,
  { mira, hondo, filo = [0, 1], tapa = 0, oscura },
) {
  const n = rumbo(en.a, mira);
  const d = punto(aCm(en), n) - hondo;
  const [cuanto, cada] = filo;
  const [fina, ancha] = [quebrado(r, cada), quebrado(r, cada * SIERRA.veces)];
  return (v) => {
    const { p } = v;
    let q = punto(p, n) - d;
    if (q > LEJOS) {
      const t = p[0] * Math.cos(en.a) - p[2] * Math.sin(en.a);
      q -=
        cuanto * (SIERRA.fina * fina(t) + SIERRA.ancha * ancha(p[1] + 2 * t));
    }
    v.e = Math.max(v.e, q - tapa);
    if (q <= 0) return;
    if (oscura !== undefined) v.h = Math.max(v.h, (q - oscura) / RIBETE);
    corre(p, n, -q * v.cabe());
  };
}
/** Lo sume, como si le hubieran pegado con una bola. @type {Golpea} */
export function abolla(r, en, como) {
  const {
    mira,
    hondo,
    bola = 1,
    tapa = 0,
    filo = [0, 1],
    oscura,
    labio,
  } = como;
  const n = rumbo(en.a, mira);
  const de = aCm(en);
  corre(de, n, bola - hondo);
  const arruga = quebrado(r, filo[1]);
  return (v) => {
    const { p } = v;
    const suyo = /** @type {V3} */ (p.map((q, i) => q - de[i]));
    const lejos = Math.hypot(...suyo);
    if (lejos > bola + 1) return;
    const a = Math.atan2(suyo[1], suyo[0] * n[2] - suyo[2] * n[0]);
    const radio = bola + filo[0] * arruga(a);
    if (lejos >= radio) {
      // La orilla que se levantó alrededor.
      const k = labio ? 1 - (lejos - radio) / labio[0] : 0;
      if (k > 0 && labio) corre(p, n, labio[1] * k * v.cabe());
      v.e = Math.max(v.e, radio - lejos - tapa);
      return;
    }
    const por = punto(suyo, n);
    const q = por + Math.sqrt(por * por + radio * radio - lejos * lejos);
    v.e = Math.max(v.e, q - tapa);
    // Lo sumido agarra sombra, también donde sigue pintado.
    const sombra = SOMBRA * rampa(q, 0, hondo) * v.cabe();
    const fondo = oscura === undefined ? 0 : (q - oscura) / RIBETE;
    v.h = Math.max(v.h, sombra, fondo);
    corre(p, n, -q * v.cabe());
  };
}
/** Dobla la orilla por una línea; en el doblez se despinta. @type {Golpea} */
export function pliega(
  r,
  en,
  { mira, hondo, gira = 1, tapa = 0, filo = [0, 1] },
) {
  const n = rumbo(en.a, 0);
  const d = punto(aCm(en), n) - hondo;
  const ondea = quebrado(r, filo[1]);
  // `mira`: si la orilla se va para arriba o para abajo.
  const [dentro, sube] = [1 - Math.cos(gira), Math.sin(gira) * Math.sign(mira)];
  return (v) => {
    const { p } = v;
    const t = p[0] * Math.cos(en.a) - p[2] * Math.sin(en.a);
    const q = punto(p, n) - d - filo[0] * ondea(t);
    v.e = Math.max(v.e, tapa - Math.abs(q));
    if (q <= 0) return;
    corre(p, n, -q * dentro * v.cabe());
    p[1] += q * sube * v.cabe();
    v.h = Math.max(v.h, DOBLEZ);
  };
}
// Qué tan derechas son las paredes de un hoyo, cuánto cambia cada punta, y desde
// qué tan al fondo se ve lo de adentro: 1 es oscuro, y de 2 en adelante es él.
const HOYO = { pared: 3.2, punta: [0.72, 1.12], nucleo: 2 };
/** Un pedazo que se fue, de orillas rectas; al fondo se asoma lo que trae adentro.
 * @type {Golpea} */
export function perfora(
  r,
  en,
  { mira, hondo, bola = 1, lados = 1, nucleo = 0 },
) {
  const n = rumbo(en.a, mira);
  const de = aCm(en);
  const puntas = lista(lados, (i) => {
    const a = ((i + rango(r, HOYO.punta) / 2) * 2 * Math.PI) / lados;
    const q = bola * rango(r, HOYO.punta);
    return [q * Math.cos(a), q * Math.sin(a)];
  });
  const [cx, cz] = [Math.cos(en.a), -Math.sin(en.a)];
  const sube = rumbo(en.a, mira + Math.PI / 2);
  return (v) => {
    const suyo = /** @type {V3} */ (v.p.map((q, i) => q - de[i]));
    // Del otro lado de la pieza no pega.
    if (punto(suyo, n) < -bola) return;
    const x = suyo[0] * cx + suyo[2] * cz;
    const y = punto(suyo, sube);
    let q = Infinity;
    for (const [i, [ax, ay]] of puntas.entries()) {
      const [bx, by] = puntas[(i + 1) % lados];
      const largo = Math.hypot(bx - ax, by - ay);
      q = Math.min(q, ((bx - ax) * (y - ay) - (by - ay) * (x - ax)) / largo);
    }
    v.e = Math.max(v.e, q);
    if (q <= 0) return;
    const lejos = nucleo * nucleo - x * x - y * y;
    const asoma = lejos > 0 ? hondo - Math.sqrt(lejos) : hondo;
    const baja = Math.min(q * HOYO.pared, hondo);
    v.h = baja > asoma ? HOYO.nucleo : Math.max(v.h, rampa(baja, 0, hondo));
    corre(v.p, n, -Math.min(baja, asoma) * v.cabe());
  };
}
export const GOLPES = { muerde, abolla, pliega, perfora };

// Donde no hay raja, sus columnas casi se juntan (cm).
export const CERRADA = 0.012;
/** @type {Raja} */
export const SIN_RAJA = () => ({ fi: 0, w: CERRADA, hondo: 0 });
/** @type {(pts: P[]) => number} */
export const ancho = (pts) => Math.max(...pts.map(([r]) => r));
/** El perfil, recorrido a lo largo: `en` da su punto en esa parte (0, abajo).
 * @type {(pts: P[]) => { largo: number, en: (t: number) => { r: number, y: number } }} */
export function porLargo(pts) {
  const filas = renglones({ pts }, Infinity);
  const largo = pts
    .slice(1)
    .reduce((s, [r, y], i) => s + Math.hypot(r - pts[i][0], y - pts[i][1]), 0);
  return {
    largo,
    en(t) {
      const i = Math.max(
        1,
        filas.findIndex((f) => f.t >= t),
      );
      const [a, b] = [filas[i - 1], filas[i]];
      const k = rampa(t, a.t, b.t);
      return { r: mezcla(a.r, b.r, k), y: mezcla(a.y, b.y, k) };
    },
  };
}
