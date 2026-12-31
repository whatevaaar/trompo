// Hornea una receta: la vuelve muestras. Se hace una vez y luego solo se toca,
// así un golpe cuesta casi nada a media pelea (ADR 0023). Puro: recibe el azar.
import { rango } from "../base/rng.js";
import { SUENA } from "./recetas.js";
/** @import { Azar } from "../base/rng.js" */
/** @import { Capa, Parte, Receta } from "./recetas.js" */

const HORNO = {
  ataque: 0.0012,
  // Cuánto cambian la nota y la fuerza de una versión a otra.
  nota: [0.965, 1.035],
  fuerza: [0.8, 1.2],
  // Los últimos segundos se apagan solos, para que no truene al cortar.
  apaga: 0.02,
  // Al pasar tantas veces su decaimiento ya no se oye.
  fondo: 8,
  // Cada cuántas muestras se mueve una nota que cambia, y cada cuántas se
  // puede dejar para el siguiente cuadro.
  paso: 32,
  tanda: 4096,
};

// Un tronco: su nota, y las de más arriba, que se apagan antes. Cada renglón:
// cuántas veces la nota, el decaimiento y el nivel.
const MADERA = [
  [1, 1, 1],
  [1.62, 0.72, 0.75],
  [2.71, 0.45, 0.55],
  [4.13, 0.27, 0.3],
];
// Una tecla de marimba, igual; la última es el mazo al pegar.
const TECLA = [
  [1, 1, 1],
  [3.93, 0.3, 0.34],
  [9.2, 0.055, 0.2],
];
// El chasquido del contacto.
const TAC = { q: 0.8, decae: 0.006 };

/** Una parte, en capas. @type {(p: Parte) => Capa[]} */
export function desarma(p) {
  if ("tac" in p)
    return [{ ...TAC, hz: p.tac[0], nivel: p.tac[1], veces: p.veces }];
  if ("madera" in p) {
    const [hz, decae, nivel] = p.madera;
    return MADERA.map(([k, d, n]) => ({
      hz: hz * k,
      decae: decae * d,
      nivel: nivel * n,
      veces: p.veces,
    }));
  }
  if ("teclas" in p)
    return p.teclas.flatMap(
      ([hz, en, nivel = SUENA.nivel, decae = SUENA.decae]) =>
        TECLA.map(([k, d, n]) => ({
          hz: hz * k,
          decae: decae * d,
          nivel: nivel * n,
          veces: [en],
        })),
    );
  return [p];
}

/** Suma una capa, desde la muestra `i0`. `varia`: si la nota puede moverse.
 * @type {(out: Float32Array, c: Capa, i0: number, hz: number, rand: Azar, varia: boolean) => Generator<void>} */
function* suma(out, c, i0, hz, rand, varia) {
  const { q, decae, ataque = HORNO.ataque } = c;
  const nota = c.hz * (varia ? rango(rand, HORNO.nota) : 1);
  const nivel = c.nivel * rango(rand, HORNO.fuerza);
  const sube = (c.a ?? c.hz) / c.hz;
  const en = c.en ?? out.length / hz;
  const n = Math.min(out.length - i0, Math.ceil(decae * HORNO.fondo * hz));
  const baja = Math.exp(-1 / (decae * hz));
  let cola = nivel;
  let fase = 0;
  let gira = 0;
  // El filtro que le da color al ruido: su afinación y su estado.
  let [g, k] = [0, 0];
  let [a, b] = [0, 0];
  for (let i = 0; i < n; i++) {
    if (i % HORNO.tanda === 0) yield;
    if (i % HORNO.paso === 0) {
      const f = nota * sube ** Math.min(1, i / hz / en);
      gira = (2 * Math.PI * f) / hz;
      if (q) {
        g = Math.tan(gira / 2);
        k = 1 / (1 + g * (g + 1 / q));
      }
    }
    let s;
    if (q) {
      const v = (a + g * (2 * rand() - 1 - b)) * k;
      const w = b + g * v;
      a = 2 * v - a;
      b = 2 * w - b;
      s = v / q;
    } else {
      fase += gira;
      s = Math.sin(fase);
    }
    out[i0 + i] += s * cola * Math.min(1, i / hz / ataque);
    cola *= baja;
  }
}

/** Las muestras de un sonido, con su pico en 1. Se hace por tandas, para que
 * quepa entre dos cuadros.
 * @type {(r: Receta, hz: number, rand: Azar) => Generator<void, Float32Array<ArrayBuffer>>} */
export function* porTandas({ dura, capas, varias }, hz, rand) {
  const out = new Float32Array(Math.ceil(dura * hz));
  for (const c of capas.flatMap(desarma))
    for (const t of c.veces ?? [0])
      yield* suma(out, c, Math.round(t * hz), hz, rand, !!varias);
  let pico = 0;
  for (const v of out) pico = Math.max(pico, Math.abs(v));
  const cola = HORNO.apaga * hz;
  for (let i = 0; i < out.length; i++)
    out[i] *= Math.min(1, (out.length - 1 - i) / cola) / pico;
  return out;
}
/** Lo mismo, de una vez.
 * @type {(r: Receta, hz: number, rand: Azar) => Float32Array<ArrayBuffer>} */
export function hornea(r, hz, rand) {
  const tandas = porTandas(r, hz, rand);
  for (;;) {
    const { done, value } = tandas.next();
    if (done) return value;
  }
}
