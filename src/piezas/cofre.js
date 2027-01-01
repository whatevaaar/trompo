// La colección como texto (ADR 0031). Al leer se rescata lo que sirva; el
// juego inicial no se guarda, así que no se puede perder.
import {
  acomoda,
  avanceDe,
  busca,
  canchaDe,
  comoEntraron,
  esEstado,
  estaPuesta,
  existe,
  inicialDe,
  nueva,
  origenDe,
  porLugar,
  rivalDe,
} from "./coleccion.js";
import { LUGARES } from "./catalogo.js";
import { ROTA } from "./estados.js";
/** @import { Coleccion, Ejemplar, Pieza, Reta } from "./coleccion.js" */

/**
 * @typedef {object} Lectura
 * @property {Coleccion} coleccion  siempre se puede jugar con ella
 * @property {null | "rescatada" | "futura"} aviso  rescatada: algo no servía y
 *   se arregló o se quitó. futura: es de una versión más nueva y no se guarda
 */

const VERSION = 1;
// Nadie llega a tantas: un número mayor es un guardado descompuesto.
const TOPE = 1e9;

/** @type {(c: Coleccion) => string} */
export const escribe = (c) => JSON.stringify({ v: VERSION, ...c });

/** @type {(texto: string | null) => any} */
export function abre(texto) {
  try {
    return JSON.parse(texto ?? "");
  } catch {
    return null;
  }
}
/** @type {(texto: string | null) => boolean} */
export const esFutura = (texto) => abre(texto)?.v > VERSION;

/** @type {(x: unknown) => any[]} */
export const listaDe = (x) => (Array.isArray(x) ? x : []);

/** El número de un ejemplar ganado, o 0 si no se entiende.
 * @type {(id: unknown) => number} */
export function numero(id) {
  const n = typeof id === "string" ? Number(/^g([1-9]\d*)$/.exec(id)?.[1]) : 0;
  return n < TOPE ? n : 0;
}
/** Si no se sabe cómo estaba, rota: no se pierde ni se regala.
 * @type {(p: any) => Pieza} */
const limpia = ({ lugar, modelo, estado }) => ({
  lugar,
  modelo,
  estado: esEstado(estado) ? estado : ROTA,
});

/** Las piezas que existen, una por número. La que no trae uno que sirva
 * estrena el suyo. @type {(crudas: any[], sigue: unknown) => { sanas: Ejemplar[], sigue: number }} */
export function rescata(crudas, sigue) {
  const buenas = crudas.filter(existe);
  const mayor = Math.max(0, ...buenas.map((p) => numero(p.id)));
  const guardado = Number.isInteger(sigue) ? Number(sigue) : 0;
  let n = guardado > mayor && guardado < TOPE ? guardado : mayor + 1;
  const vistas = new Set();
  /** @type {Ejemplar[]} */
  const sanas = [];
  for (const p of buenas) {
    const id = numero(p.id) ? p.id : `g${n++}`;
    if (vistas.has(id)) continue;
    vistas.add(id);
    sanas.push({
      id,
      ...limpia(p),
      origen: origenDe(p.origen),
      inicial: false,
    });
  }
  return { sanas, sigue: n };
}

/** La reta sigue en pie solo si se entiende completa. Si lo que no se entiende es
 * lo que iba, empieza de 0 a 0.
 * @type {(c: Coleccion, r: any) => Reta | null} */
function retaDe(c, r) {
  const mia = busca(c, r?.mia);
  const rival = rivalDe(r?.rival);
  const cancha = canchaDe(r);
  if (c.espera.length || !rival || !cancha || !LUGARES.includes(r.quiero))
    return null;
  if (!mia || mia.inicial || !estaPuesta(c, mia.id)) return null;
  const avance = avanceDe(r.avance, comoEntraron(c, rival));
  return { mia: mia.id, quiero: r.quiero, rival, ...cancha, avance };
}

/** Lee lo guardado. `puesto` es el armado de la ficha: lo que se trae si no
 * hay colección, o si una pieza puesta ya no sirve.
 * @type {(texto: string | null, puesto?: Record<string, string>) => Lectura} */
export function lee(texto, puesto) {
  const base = nueva(puesto);
  if (texto === null) return { coleccion: base, aviso: null };
  if (esFutura(texto)) return { coleccion: base, aviso: "futura" };
  const d = abre(texto);
  // Las que esperaban van al final: entran si hay lugar; si no, esperan.
  const crudas = [...listaDe(d?.ganadas), ...listaDe(d?.espera)];
  const { sanas, sigue } = rescata(crudas, d?.sigue);
  const c = acomoda({
    ...base,
    sigue,
    ganadas: sanas,
    regalaron: [
      ...new Set(
        listaDe(d?.regalaron).filter((v) => v && typeof v === "string"),
      ),
    ],
  });
  c.puestas = porLugar((l) => {
    const e = busca(c, d?.puestas?.[l]);
    if (e?.lugar !== l) return base.puestas[l];
    return e.estado === ROTA ? inicialDe(l, e.modelo) : e.id;
  });
  c.reta = retaDe(c, d?.reta);
  // Lo que se guardó bien se vuelve a escribir idéntico.
  return { coleccion: c, aviso: escribe(c) === texto ? null : "rescatada" };
}
