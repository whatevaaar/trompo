// Cómo suena un trompo en la tierra (ADR 0023): granitos de ruido y toques de
// madera, puestos uno por uno según lo que hace. No hay ninguna nota
// sostenida: el giro se oye en cuántos granos caben, y el ladeo, en los toques.
// Puras cuentas: aquí se decide qué suena y a qué hora; `grano.js` lo hace.
import { entre, mezcla, rampa } from "../base/num.js";
import { rango } from "../base/rng.js";
/** @import { Azar } from "../base/rng.js" */
/** @import { Sonidito } from "./grano.js" */

export const TIERRA = {
  // Qué tan fuerte raspa sano y qué tan fuerte ya fallando.
  raspa: [0.17, 0.85],
  // Con cuántos granos por segundo, lo menos, y a este giro (rad/s) los de su
  // punta; un poco menos que parejo.
  menos: 9,
  giro: 400,
  curva: 1.1,
  // Ladeado de aquí a aquí (rad) y con el giro de aquí a aquí, va fallando.
  // Ladearse recién lanzado no es nada; ladearse sin giro es el final.
  ladeo: [0.3, 0.85],
  cansado: [335, 135],
  // Lo peor de hace un rato (s) todavía se oye, casi todo.
  recuerda: 0.12,
  queda: 0.8,
  // Correrse (cm/s) raspa más; caer en la tierra también, un momento (s).
  corre: { tope: 90, suma: 0.35 },
  llega: { dura: 0.28, suma: 0.315 },
  // Fallando, los granos se juntan en rachas: cuántas por segundo y qué hondas.
  racha: { cada: [2.2, 7.2], hondo: 0.85 },
  // Fallando se aclara, para que nunca se vaya para abajo.
  aclara: 0.35,
  // Una de tantas es piedrita.
  piedra: { parte: 0.07, veces: 1.9 },
};
/** Lo que raspa cada punta: de qué color (Hz), cuánto dura un grano (s) y
 * cuántos por segundo recién lanzada.
 * @type {Record<string, { color: number[], dura: number[], granos: number, q: number, nivel: number }>} */
const PUNTAS = {
  clavo: {
    color: [2300, 5200],
    dura: [0.0012, 0.003],
    granos: 72,
    q: 1,
    nivel: 1.575,
  },
  bola: {
    color: [750, 2100],
    dura: [0.004, 0.009],
    granos: 46,
    q: 0.6,
    nivel: 0.9375,
  },
  // La de El Grillo rasca agudo; la de El Yunque, grave y arrastrada.
  grillo: {
    color: [2700, 5600],
    dura: [0.001, 0.0025],
    granos: 80,
    q: 1,
    nivel: 1.4,
  },
  yunque: {
    color: [500, 1700],
    dura: [0.01, 0.024],
    granos: 60,
    q: 0.5,
    nivel: 0.7,
  },
  chata: {
    color: [900, 2800],
    dura: [0.008, 0.02],
    granos: 60,
    q: 0.5,
    nivel: 0.6,
  },
};
/** Qué tan aguda es la madera de cada cuerpo: el grande, más grave.
 * @type {Record<string, number>} */
const MADERA = {
  yunque: 0.7,
  ancho: 0.84,
  panzon: 0.9,
  alto: 1.12,
  grillo: 1.3,
};
const TOQUES = {
  // Desde aquí roza el piso, y no antes de esto (s) de haber caído.
  desde: 0.13,
  espera: 0.5,
  // Cuántos por segundo: sueltos y ya casi caído.
  ritmo: [1.8, 12.3],
  curva: 1.4,
  fuerza: [0.2, 0.52],
  aclara: 0.3,
  seco: [1, 1.5],
  // A veces pega dos veces seguidas (s).
  doble: { parte: 0.3, en: [0.055, 0.085] },
};
// El que pierde se acaba como moneda: toques que se atropellan, el último, y
// rueda. Todo en segundos desde que se decidió la ronda.
const MONEDA = {
  hasta: 0.72,
  cada: 0.12,
  apura: [0.86, 0.92],
  junto: 0.021,
  fuerza: [0.5, 0.16],
  aclara: 0.12,
  ultimo: { en: 0.79, fuerza: 0.55, tono: 0.85 },
  rueda: { de: 0.86, a: 1.3, cada: [0.014, 0.036], frena: 0.03, nivel: 0.2 },
  tierra: { color: [500, 1400], q: 0.8, dura: 0.007, fuerza: [0.4, 1.4] },
  // Un brinco así (s) es que tocaron para adelantar.
  salta: 0.2,
};
// Lo que cambia cada toque, cada grano y la espera entre dos.
const VARIA = {
  toque: [0.6, 1.2],
  moneda: [0.75, 1.15],
  grano: [0.35, 0.9],
  paso: [0.45, 1.55],
  pausa: [0.7, 1.3],
};
// Esto ya no se oye.
const NADA = 0.004;

/**
 * @typedef {object} Anda  cómo va un trompo
 * @property {number} giro     rad/s, sin signo
 * @property {number} ladeo    su inclinación (rad)
 * @property {number} corre    qué tan rápido se mueve (cm/s)
 * @property {boolean} piso    si toca la tierra
 * @property {number} fuerza   0 a 1
 * @property {number} [cae]    si perdió, hace cuánto (s)
 * @property {boolean} [acabo]  la ronda ya se decidió
 */

/** Qué tan mal va, de 0 a 1. @type {(giro: number, ladeo: number) => number} */
export const apuro = (giro, ladeo) =>
  rampa(ladeo, TIERRA.ladeo[0], TIERRA.ladeo[1]) *
  (1 - rampa(giro, TIERRA.cansado[1], TIERRA.cansado[0]));
/** Granos por segundo. @type {(punta: string, giro: number) => number} */
export const granos = (punta, giro) =>
  Math.max(
    TIERRA.menos,
    PUNTAS[punta].granos * (giro / TIERRA.giro) ** TIERRA.curva,
  );
/** Toques de madera por segundo. @type {(mal: number) => number} */
export const toques = (mal) =>
  mal < TOQUES.desde
    ? 0
    : mezcla(TOQUES.ritmo[0], TOQUES.ritmo[1], mal ** TOQUES.curva);

/** Cómo se acaba el que perdió. @type {(tono: number, rand: Azar) => Sonidito[]} */
export function moneda(tono, rand) {
  const m = MONEDA;
  /** @type {Sonidito[]} */
  const out = [];
  let cada = m.cada;
  for (let en = 0; en < m.hasta; en += cada) {
    const k = en / m.hasta;
    const nivel =
      mezcla(m.fuerza[0], m.fuerza[1], k) * rango(rand, VARIA.moneda);
    out.push({ en, nivel, tono: tono * (1 + m.aclara * k), seco: 1 });
    cada = Math.max(m.junto, cada * rango(rand, m.apura));
  }
  const { en, fuerza, tono: grave } = m.ultimo;
  out.push({ en, nivel: fuerza, tono: tono * grave, seco: 1 });
  const { de, a, cada: entreDos, frena, nivel } = m.rueda;
  for (let t = de; t < a; t += rango(rand, entreDos) + frena * (t - de))
    out.push({
      en: t,
      nivel: nivel * (1 - (t - de) / (a - de)) * rango(rand, m.tierra.fuerza),
      hz: rango(rand, m.tierra.color),
      q: m.tierra.q,
      dura: m.tierra.dura,
    });
  return out;
}

/** El sonido de un trompo, de a pedacitos. Se le pregunta seguido y da lo que
 * cae en ese rato (s), con su hora.
 * @type {(de: { punta: string, cuerpo: string }, rand: Azar) => (a: Anda, desde: number, hasta: number) => Sonidito[]} */
export function raspador({ punta, cuerpo }, rand) {
  const P = PUNTAS[punta];
  const tono = MADERA[cuerpo] ?? 1;
  /** A qué hora tocó la tierra, y a cuál van el grano y el toque que siguen. */
  let cayo = -1;
  let grano = 0;
  let toque = 0;
  let racha = 0;
  let doble = false;
  /** Qué tan mal iba, a cada hora. @type {[number, number][]} */
  let antes = [];
  /** La moneda, y a qué hora empezó. @type {{ que: Sonidito[], nace: number } | null} */
  let fin = null;

  /** @type {(a: Anda, t: number) => number} */
  function vaMal({ giro, ladeo }, t) {
    antes.push([t, apuro(giro, ladeo)]);
    while (antes.length > 1 && antes[1][0] <= t - TIERRA.recuerda)
      antes.shift();
    return Math.max(antes[antes.length - 1][1], TIERRA.queda * antes[0][1]);
  }
  /** @type {(a: Anda, mal: number) => Sonidito | null} */
  function raspa(a, mal) {
    const T = TIERRA;
    const paso = rango(rand, VARIA.paso) / granos(punta, a.giro);
    grano += paso;
    racha += paso * mezcla(T.racha.cada[0], T.racha.cada[1], mal);
    const hueco = (1 - Math.cos(2 * Math.PI * racha)) / 2;
    const base = mezcla(T.raspa[0], T.raspa[1], mal);
    const corre = 1 + T.corre.suma * entre(a.corre / T.corre.tope, 0, 1);
    const llega = T.llega.suma * Math.exp((cayo - grano) / T.llega.dura);
    const nivel =
      (base * corre + llega) *
      (1 - T.racha.hondo * mal * hueco) *
      a.fuerza *
      P.nivel;
    if (nivel < NADA || !a.piso) return null;
    const color = P.color[0] * (P.color[1] / P.color[0]) ** rand();
    const piedra = rand() < T.piedra.parte ? T.piedra.veces : 1;
    return {
      en: grano,
      nivel:
        nivel * piedra * (VARIA.grano[0] + VARIA.grano[1] * rand() * rand()),
      hz: color * (1 + T.aclara * mal),
      q: P.q,
      dura: rango(rand, P.dura),
    };
  }
  /** Un toque, y cuánto falta para el otro.
   * @type {(a: Anda, mal: number) => { toc: Sonidito, falta: number }} */
  function roza(a, mal) {
    const { fuerza, aclara, seco, doble: d } = TOQUES;
    doble = !doble && rand() < d.parte;
    const falta = doble
      ? rango(rand, d.en)
      : rango(rand, VARIA.pausa) / toques(mal);
    const toc = {
      en: toque,
      nivel:
        mezcla(fuerza[0], fuerza[1], mal) * rango(rand, VARIA.toque) * a.fuerza,
      tono: tono * (1 + aclara * mal),
      seco: mezcla(seco[0], seco[1], mal),
    };
    return { toc, falta };
  }

  /** @type {(cae: number, desde: number, hasta: number) => Sonidito[]} */
  function acaba(cae, desde, hasta) {
    fin ??= { que: moneda(tono, rand), nace: desde };
    // Si adelantaron el final, la moneda también se adelanta.
    if (cae - (desde - fin.nace) > MONEDA.salta) fin.nace = desde - cae;
    const { que, nace } = fin;
    return que
      .map((s) => ({ ...s, en: s.en + nace }))
      .filter((s) => s.en >= desde && s.en < hasta);
  }

  return (a, desde, hasta) => {
    if (a.cae !== undefined) return acaba(a.cae, desde, hasta);
    if (cayo < 0) {
      if (!a.piso) return [];
      cayo = grano = desde;
      toque = desde + TOQUES.espera;
    }
    const mal = vaMal(a, desde);
    /** @type {Sonidito[]} */
    const out = [];
    grano = Math.max(grano, desde);
    while (grano < hasta) {
      const s = raspa(a, mal);
      if (s) out.push(s);
    }
    toque = Math.max(toque, desde);
    if (!a.piso || a.acabo || !toques(mal)) return out;
    while (toque < hasta) {
      const { toc, falta } = roza(a, mal);
      out.push(toc);
      toque += falta;
    }
    return out;
  };
}
