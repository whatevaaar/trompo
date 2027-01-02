// El juego como texto, versión 3 (ADR 0039 y 0048). Al leer se rescata todo lo que sirva:
// una parte descompuesta no se lleva a las demás.
import { CAMPANAS, NIVELES, PUNTOS_JUNTA } from "./campanas.js";
import { LUGARES } from "./catalogo.js";
import { abre, listaDe, rescata } from "./cofre.js";
import { esEstado, origenDe, porLugar } from "./coleccion.js";
import { ESCENARIOS } from "./escenarios.js";
import { GANA, ROTA } from "./estados.js";
import { lee as leeArte, sePinta } from "./familias.js";
import { limpia } from "./ficha.js";
import {
  CAJA,
  RAPIDA,
  acomoda,
  activo,
  esElRenegado,
  busca,
  danoDe,
  destraba,
  nuevo,
  repuesto,
  seApuesta,
  trato,
} from "./juego.js";
import { PINTURAS, lee as leePinta } from "./pintado.js";
import { UNICOS } from "./unicos.js";
/** @import { Ejemplar, Estados } from "./coleccion.js" */
/** @import { Avance, Juego, Pendiente, Progreso, Rapida, Trompo } from "./juego.js" */

/**
 * @typedef {object} Lectura
 * @property {Juego} juego
 * @property {boolean} rescatado  algo no servía y se arregló o se quitó
 */

const VERSION = 3;
/** La de las apuestas de una pieza (ADR 0038): lo que se quedó un vecino regresa. */
const DE_PRENDAS = 2;
/** Cuántas muestras tiene la caja de Tesoros. */
export const MUESTRAS = 7;
/** El nombre de una muestra en la caja. @type {(n: number) => string} */
export const muestra = (n) => `m${n}`;

/** @type {(j: Juego) => string} */
export const escribe = (j) => JSON.stringify({ v: VERSION, ...j });
/** Si lo guardó una versión más nueva del juego. @type {(texto: string | null) => boolean} */
export const esFuturo = (texto) => abre(texto)?.v > VERSION;

/** Un número de los que se cuentan; si no, `si`.
 * @type {(n: unknown, desde: number, si?: number) => number} */
const entero = (n, desde, si = desde) =>
  Number.isSafeInteger(n) && Number(n) >= desde ? Number(n) : si;

/** Lo que va de una partida, si se entiende y es posible: alguien ya ganó algo, nadie
 * ha llegado a la meta y ninguna pieza se compuso sola; solo la que se rompió trae
 * repuesto. `entraron`: cómo llegó cada quien.
 * @type {(a: any, entraron: Estados[]) => Avance | null} */
export function avanceDe(a, entraron) {
  const n = entraron.length;
  const meta = n > 2 ? PUNTOS_JUNTA : GANA;
  const marcador = listaDe(a?.marcador);
  const posible =
    marcador.length === n &&
    marcador.every((x) => Number.isInteger(x) && x >= 0 && x < meta) &&
    marcador.some(Boolean);
  // En un duelo abre quien ganó la última; en una junta puede no llevar puntos.
  if (!posible || !(a.abre in marcador)) return null;
  if (!Number.isInteger(a.abre) || (n === 2 && !marcador[a.abre])) return null;
  /** @type {(antes: Estados, i: number) => boolean} */
  const sirve = (antes, i) =>
    LUGARES.every((l) => {
      const esta = a.piezas?.[i]?.[l];
      const peor = a.cuenta?.[i]?.[l];
      if (!esEstado(esta) || !esEstado(peor) || peor < antes[l]) return false;
      return peor === ROTA ? esta !== ROTA : esta === peor;
    });
  if (!entraron.every((antes, i) => sirve(antes, i))) return null;
  /** @type {(de: Estados[]) => Estados[]} */
  const copia = (de) => entraron.map((_, i) => porLugar((l) => de[i][l]));
  return {
    marcador: [...marcador],
    abre: a.abre,
    piezas: copia(a.piezas),
    cuenta: copia(a.cuenta),
  };
}
/** Cómo entran todos: lo tuyo como está y los vecinos, sanos.
 * @type {(j: Juego, vecinos: number) => Estados[]} */
export const entran = (j, vecinos) => [
  danoDe(j, activo(j)),
  ...Array.from({ length: vecinos }, () => porLugar(() => 0)),
];

/** Si ese paso se puede jugar: el que toca, o uno ya vencido que trae algo de por
 * medio. @type {(j: Juego, campana: string, paso: number) => boolean} */
function seJuega(j, campana, paso) {
  const va = j.campanas[campana].paso;
  return paso === va || (paso < va && trato(j, campana, paso).va);
}
/** La partida sigue en pie solo si es de un paso que se puede jugar. Si lo que no se entiende
 * es lo que iba, empieza de cero. @type {(j: Juego, p: any) => Pendiente | null} */
function partidaDe(j, p) {
  if (!Object.hasOwn(j.campanas, String(p?.campana))) return null;
  const paso = CAMPANAS[p.campana].pasos[p.paso];
  if (!seJuega(j, p.campana, p.paso)) return null;
  const rivales = listaDe(p.rivales).flatMap((r) => origenDe(r) ?? []);
  const son = rivales.map((r) => r.vecino).join();
  if (!paso || son !== paso.contra.join()) return null;
  // Lo apostado es el trompo con el que entraste, o nada.
  const { mia } = trato(j, p.campana, p.paso);
  if (p.mia !== mia) return null;
  return {
    n: entero(p.n, 1),
    campana: p.campana,
    paso: p.paso,
    rivales,
    mia,
    avance: avanceDe(p.avance, entran(j, rivales.length)),
  };
}

/** Cómo va una campaña. @type {(id: string, va: any) => Progreso} */
const progresoDe = (id, va) => ({
  paso: Math.min(entero(va?.paso, 0), CAMPANAS[id].pasos.length),
  suyos: Object.keys(UNICOS).filter((v) => listaDe(va?.suyos).includes(v)),
});

/** Las piezas; con las que se había quedado un vecino, si es de cuando se apostaban.
 * @type {(d: any) => { ganadas: Ejemplar[], sigue: number }} */
function piezasDe(d) {
  const prendas = Object.keys(CAMPANAS).flatMap((id) =>
    listaDe(d.campanas?.[id]?.prendas).map((p) => p?.pieza),
  );
  const { sanas, sigue } = rescata(
    [...listaDe(d.ganadas), ...prendas],
    d.sigue,
  );
  return { ganadas: sanas, sigue };
}

/** Los trompos. Uno que no se entiende se arma con las de siempre; si no hay ninguno,
 * el de quien empieza.
 * @type {(d: any, j: Juego, semilla: number) => Trompo[]} */
function trompos(d, j, semilla) {
  const crudos = listaDe(d.trompos).filter((t) => t && typeof t === "object");
  const numeros = crudos.map((t) => Number(/^t([1-9]\d*)$/.exec(t.id)?.[1]));
  let libre =
    Math.max(0, ...numeros.filter((n) => Number.isSafeInteger(n))) + 1;
  const vistos = new Set();
  // Una ganada va en un solo trompo: en el primero que la traiga.
  const usadas = new Set();
  const pintas = crudos.map((t) => ({ pinta: leePinta(t.pinta, semilla) }));
  const casa = pintas.findIndex(({ pinta }) => esElRenegado(pinta));
  /** @type {Trompo[]} */
  const suyos = crudos.map((t, i) => {
    const arte = leeArte(t);
    // Solo el tuyo lleva piezas ganadas; los de familia, las suyas.
    const esTuyo = i === Math.max(casa, 0);
    const sirve = Number.isSafeInteger(numeros[i]) && !vistos.has(t.id);
    const id = sirve ? t.id : `t${libre++}`;
    vistos.add(id);
    return {
      id,
      nombre: typeof t.nombre === "string" ? limpia(t.nombre) : "",
      mano: t.mano === "zurda" ? "zurda" : "derecha",
      ...arte,
      ...pintas[i],
      puestas: porLugar((l) => {
        const e = busca(j, t.puestas?.[l]);
        if (e?.lugar !== l || usadas.has(e.id)) return repuesto(j, l);
        if (!esTuyo && sePinta(arte)) return repuesto(j, l);
        if (esTuyo && e.estado === ROTA) return repuesto(j, l, e.modelo);
        if (!e.inicial) usadas.add(e.id);
        return e.id;
      }),
    };
  });
  return suyos.length ? suyos : nuevo(semilla).trompos;
}

/** Un trompo que no se desarma no pierde una pieza: a lo más, la trae rajada.
 * @type {(j: Juego) => Ejemplar[]} */
function enteras(j) {
  const fijas = j.trompos
    .filter((t) => seApuesta(j, t))
    .flatMap((t) => Object.values(t.puestas));
  return j.ganadas.map((e) =>
    e.estado === ROTA && fijas.includes(e.id) ? { ...e, estado: ROTA - 1 } : e,
  );
}
/** @type {(d: any, suyos: Trompo[]) => (string | null)[]} */
function cajaDe(d, suyos) {
  const conocidos = new Set([
    ...suyos.map((t) => t.id),
    ...Array.from({ length: MUESTRAS }, (_, i) => muestra(i + 1)),
  ]);
  const crudos = listaDe(d.caja);
  const caja = Array.from({ length: CAJA }, (_, i) => {
    // Cada quien una sola vez.
    return conocidos.delete(crudos[i]) ? crudos[i] : null;
  });
  return acomoda(caja, suyos);
}

/** Cómo juega la rápida; lo que no se entienda, como al principio.
 * @type {(r: any) => Rapida} */
export const rapidaDe = (r) => ({
  enemigos: [1, 2].includes(r?.enemigos) ? r.enemigos : RAPIDA.enemigos,
  nivel: NIVELES.includes(r?.nivel) ? r.nivel : RAPIDA.nivel,
  donde:
    typeof r?.donde === "string" && Object.hasOwn(ESCENARIOS, r.donde)
      ? r.donde
      : RAPIDA.donde,
});

/** Lee lo guardado; si no es un juego, nada. `semilla`: para la pinta que se haya
 * perdido. @type {(texto: string | null, semilla: number) => Lectura | null} */
export function lee(texto, semilla) {
  const d = abre(texto);
  if (d?.v !== VERSION && d?.v !== DE_PRENDAS) return null;
  const { ganadas, sigue } = piezasDe(d);
  /** @type {Juego} */
  const crudo = {
    // Ante la duda, las nueve: no se pierden.
    iniciales: d.iniciales === "tres" ? "tres" : "nueve",
    sigue,
    ganadas,
    trompos: [],
    activo: "",
    caja: [],
    pinturas: PINTURAS.filter((p) => listaDe(d.pinturas).includes(p)),
    regalaron: [
      ...new Set(
        listaDe(d.regalaron).filter((v) => v && typeof v === "string"),
      ),
    ],
    campanas: Object.fromEntries(
      Object.keys(CAMPANAS).map((id) => [id, progresoDe(id, d.campanas?.[id])]),
    ),
    partida: null,
    jugadas: entero(d.jugadas, 0),
    rapida: rapidaDe(d.rapida),
    viejo: entero(d.viejo, 1),
  };
  const j = destraba(crudo);
  j.trompos = trompos(d, j, semilla);
  j.ganadas = enteras(j);
  j.activo = (j.trompos.find((t) => t.id === d.activo) ?? j.trompos[0]).id;
  j.caja = cajaDe(d, j.trompos);
  j.partida = partidaDe(j, d.partida);
  j.jugadas = Math.max(j.jugadas, j.partida?.n ?? 0);
  // Lo que se guardó bien se vuelve a escribir idéntico.
  return { juego: j, rescatado: d.v === VERSION && escribe(j) !== texto };
}
