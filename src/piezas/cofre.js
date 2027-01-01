// La colección como texto (ADR 0031). Al leer se rescata lo que sirva; el
// juego inicial no se guarda, así que no se puede perder.
import {
  LIMITE,
  acomoda,
  busca,
  esEstado,
  estaPuesta,
  existe,
  inicialDe,
  nueva,
  porLugar,
} from "./coleccion.js";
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
function abre(texto) {
  try {
    return JSON.parse(texto ?? "");
  } catch {
    return null;
  }
}
/** @type {(texto: string | null) => boolean} */
export const esFutura = (texto) => abre(texto)?.v > VERSION;

/** El número de un ejemplar ganado, o 0 si no se entiende.
 * @type {(id: unknown) => number} */
function numero(id) {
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
function rescata(crudas, sigue) {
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
    sanas.push({ id, ...limpia(p), inicial: false });
  }
  return { sanas, sigue: n };
}

/** La reta sigue en pie solo si se entiende completa.
 * @type {(c: Coleccion, r: any) => Reta | null} */
function retaDe(c, r) {
  const mia = busca(c, r?.mia);
  if (c.espera || !mia || mia.inicial || !estaPuesta(c, mia.id)) return null;
  if (!existe(r.suya) || !esEstado(r.suya.estado) || r.suya.estado === ROTA)
    return null;
  return { mia: mia.id, suya: limpia(r.suya) };
}

/** Lee lo guardado. `puesto` es el armado de la ficha: lo que se trae si no
 * hay colección, o si una pieza puesta ya no sirve.
 * @type {(texto: string | null, puesto?: Record<string, string>) => Lectura} */
export function lee(texto, puesto) {
  const base = nueva(puesto);
  if (texto === null) return { coleccion: base, aviso: null };
  if (esFutura(texto)) return { coleccion: base, aviso: "futura" };
  const d = abre(texto);
  const ganadas = Array.isArray(d?.ganadas) ? d.ganadas : [];
  // La que esperaba va al final: si hay lugar, entra; si no, sigue esperando.
  const { sanas, sigue } = rescata([...ganadas, d?.espera], d?.sigue);
  const c = acomoda({
    ...base,
    sigue,
    ganadas: sanas.slice(0, LIMITE),
    espera: sanas[LIMITE] ?? null,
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
