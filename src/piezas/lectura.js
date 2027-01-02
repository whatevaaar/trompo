// El juego como texto, versión 2 (ADR 0039). Al leer se rescata todo lo que sirva:
// una parte descompuesta no se lleva a las demás.
import {
  CAMPANAS,
  NIVELES,
  PUNTOS_JUNTA,
  conEstampa,
  dueloDe,
} from "./campanas.js";
import { LUGARES } from "./catalogo.js";
import { abre, listaDe, rescata } from "./cofre.js";
import { esEstado, origenDe, porLugar } from "./coleccion.js";
import { ESCENARIOS } from "./escenarios.js";
import { GANA, ROTA } from "./estados.js";
import { lee as leeArte } from "./familias.js";
import { limpia } from "./ficha.js";
import {
  CAJA,
  RAPIDA,
  acomoda,
  activo,
  busca,
  danoDe,
  destraba,
  nuevo,
  repuesto,
  sinDorada,
  terminada,
  seApuesta,
} from "./juego.js";
import { PINTURAS, lee as leePinta } from "./pintado.js";
/** @import { Ejemplar, Estados } from "./coleccion.js" */
/** @import { Avance, Estampa, Juego, Pendiente, Progreso, Rapida, Trompo } from "./juego.js" */

/**
 * @typedef {object} Lectura
 * @property {Juego} juego
 * @property {boolean} rescatado  algo no servía y se arregló o se quitó
 */

const VERSION = 2;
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

/** Si ese paso se puede jugar: el que toca o, ya terminada, la revancha de quien no ha
 * dado la dorada. @type {(j: Juego, campana: string, paso: number) => boolean} */
function seJuega(j, campana, paso) {
  if (!terminada(j, campana)) return paso === j.campanas[campana].paso;
  return sinDorada(j, campana).some(
    (v) => dueloDe(CAMPANAS[campana], v) === paso,
  );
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
  const mia = p.mia === null ? null : busca(j, p.mia);
  const trae = mia && Object.values(activo(j).puestas).includes(mia.id);
  if (mia !== null && (!trae || !seApuesta(mia) || rivales.length > 1))
    return null;
  // En una revancha siempre hay una tuya en juego.
  const { prendas } = j.campanas[p.campana];
  const enJuego = mia || prendas.some((q) => q.tiene === son);
  if (terminada(j, p.campana) && !enJuego) return null;
  return {
    n: entero(p.n, 1),
    campana: p.campana,
    paso: p.paso,
    rivales,
    mia: mia?.id ?? null,
    avance: avanceDe(p.avance, entran(j, rivales.length)),
  };
}

/** Cómo va una campaña, sin las piezas que se quedaron.
 * @type {(id: string, va: any) => Progreso} */
function progresoDe(id, va) {
  const c = CAMPANAS[id];
  const paso = Math.min(entero(va?.paso, 0), c.pasos.length);
  /** @type {(v: string) => [string, Estampa][]} */
  const estampa = (v) => {
    const suya = va?.estampas?.[v];
    if (suya === "dorada") return [[v, "dorada"]];
    // Ya le ganaste: por lo menos, la normal.
    return suya === "normal" || dueloDe(c, v) < paso ? [[v, "normal"]] : [];
  };
  return {
    paso,
    prendas: [],
    estampas: Object.fromEntries(conEstampa(c).flatMap((v) => estampa(v))),
    completa: va?.completa === true,
  };
}

/** Las piezas: las tuyas y las que se quedó cada vecino. Ninguna está en dos lados.
 * @type {(d: any) => { ganadas: Ejemplar[], sigue: number, campanas: Record<string, Progreso> }} */
function piezasDe(d) {
  const ids = Object.keys(CAMPANAS);
  const campanas = Object.fromEntries(
    ids.map((id) => [id, progresoDe(id, d.campanas?.[id])]),
  );
  const mias = listaDe(d.ganadas);
  const prendas = ids.flatMap((id) =>
    listaDe(d.campanas?.[id]?.prendas).map((p) => ({ id, ...p })),
  );
  const { sanas, sigue } = rescata(
    [...mias, ...prendas.map((p) => p.pieza)],
    d.sigue,
  );
  const enMano = new Set(mias.map((e) => e?.id));
  const ganadas = sanas.filter((e) => {
    if (enMano.has(e.id)) return true;
    const p = prendas.find((q) => q.pieza?.id === e.id);
    // Si a ese vecino ya no hay cómo ganarle, lo suyo es tuyo.
    if (!p || !leFalta(p.id, campanas[p.id], p.tiene)) return true;
    campanas[p.id].prendas.push({ tiene: p.tiene, pieza: e });
    return false;
  });
  return { ganadas, sigue, campanas };
}
/** Si todavía te toca jugar contra él, y te regresaría lo tuyo.
 * @type {(id: string, va: Progreso, vecino: unknown) => boolean} */
function leFalta(id, { paso, estampas }, vecino) {
  const c = CAMPANAS[id];
  const suyo = conEstampa(c).find((v) => v === vecino);
  if (!suyo) return false;
  return paso < c.pasos.length
    ? dueloDe(c, suyo) === paso
    : estampas[suyo] !== "dorada";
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
  /** @type {Trompo[]} */
  const suyos = crudos.map((t, i) => {
    const sirve = Number.isSafeInteger(numeros[i]) && !vistos.has(t.id);
    const id = sirve ? t.id : `t${libre++}`;
    vistos.add(id);
    return {
      id,
      nombre: typeof t.nombre === "string" ? limpia(t.nombre) : "",
      mano: t.mano === "zurda" ? "zurda" : "derecha",
      ...leeArte(t),
      pinta: leePinta(t.pinta, semilla),
      puestas: porLugar((l) => {
        const e = busca(j, t.puestas?.[l]);
        if (e?.lugar !== l || usadas.has(e.id)) return repuesto(j, l);
        if (e.estado === ROTA) return repuesto(j, l, e.modelo);
        if (!e.inicial) usadas.add(e.id);
        return e.id;
      }),
    };
  });
  return suyos.length ? suyos : nuevo(semilla).trompos;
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
  if (d?.v !== VERSION) return null;
  const { ganadas, sigue, campanas } = piezasDe(d);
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
    campanas,
    partida: null,
    jugadas: entero(d.jugadas, 0),
    rapida: rapidaDe(d.rapida),
    viejo: entero(d.viejo, 1),
  };
  const j = destraba(crudo);
  j.trompos = trompos(d, j, semilla);
  j.activo = (j.trompos.find((t) => t.id === d.activo) ?? j.trompos[0]).id;
  j.caja = cajaDe(d, j.trompos);
  j.partida = partidaDe(j, d.partida);
  j.jugadas = Math.max(j.jugadas, j.partida?.n ?? 0);
  // Lo que se guardó bien se vuelve a escribir idéntico.
  return { juego: j, rescatado: escribe(j) !== texto };
}
