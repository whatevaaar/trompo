// La colección (ADR 0031): qué piezas son tuyas, cómo están y cuáles traes
// puestas. Nada de aquí cambia lo que recibe: devuelve una colección nueva o
// el motivo por el que no se pudo.
import { CABEZAS, CUERPOS, LUGARES, PUNTAS } from "./catalogo.js";
import { ESCENARIOS } from "./escenarios.js";
import { GANA, ROTA } from "./estados.js";
/** @import { Armado, Lugar } from "./catalogo.js" */
/** @import { Escenario } from "./escenarios.js" */

/**
 * @typedef {object} Pieza
 * @property {Lugar} lugar
 * @property {string} modelo  del catálogo
 * @property {number} estado  de 0, sana, a ROTA
 *
 * @typedef {object} Origen   con qué se dibuja siempre igual; no juega (ADR 0010)
 * @property {string} vecino  de quién era
 * @property {number} semilla  de la pinta que traía
 *
 * @typedef {Pieza & { id: string, origen: Origen | null, inicial: boolean }} Ejemplar
 *
 * @typedef {object} Rival    con quién se juega y qué trae puesto
 * @property {string} vecino
 * @property {number} semilla
 * @property {Record<Lugar, { modelo: string, estado: number }>} piezas
 *
 * @typedef {{ donde: Escenario, nivel: string }} Cancha  en qué lugar se juega y qué
 *   tan bien juega él: lo que se escogió en La reta
 *
 * @typedef {object} Jugada   una partida de a devis que no ha terminado
 * @property {string} mia     el ejemplar que te escogió el rival
 * @property {Lugar} quiero   cuál de las suyas le escogiste
 * @property {Rival} rival    completo, como estaba al empezar: así se reanuda
 * @property {Avance | null} avance  lo que va, si ya acabó alguna ronda
 * @typedef {Jugada & Cancha} Reta
 *
 * @typedef {Record<Lugar, number>} Estados  cómo está cada pieza de un trompo
 *
 * @typedef {object} Avance   una partida a la mitad, entre ronda y ronda
 * @property {[number, number]} marcador
 * @property {number} abre    quién lanza primero en la que sigue
 * @property {[Estados, Estados]} piezas  con qué siguen, ya con sus repuestos
 * @property {[Estados, Estados]} cuenta  lo peor que ha estado cada una: con esto
 *   se cobra
 *
 * @typedef {object} Coleccion
 * @property {number} sigue   el número del próximo ejemplar: no se reutiliza
 * @property {Ejemplar[]} ganadas  las iniciales no van aquí: no se pueden perder
 * @property {Record<Lugar, string>} puestas
 * @property {Reta | null} reta
 * @property {Ejemplar[]} espera  las que no cupieron: falta escoger cuáles se van
 * @property {string[]} regalaron  los vecinos que ya dieron su regalo
 *
 * @typedef {"no-existe" | "pieza-invalida" | "rival-invalido" | "sin-cancha" | "otro-lugar" | "rota" | "puesta"
 *   | "hay-reta" | "sin-reta" | "falta-escoger" | "nada-que-escoger"
 *   | "puras-iniciales" | "dano-invalido"
 *   | "inicial" | "sana" | "precio" | "pago-repetido" | "se-paga-sola"} Motivo
 * @typedef {{ ok: true, coleccion: Coleccion, regalo?: string }
 *   | { ok: false, motivo: Motivo }} Resultado
 * `regalo` es el ejemplar que te dio el vecino, si te dio.
 */

/** Cuántas ganadas caben. */
export const LIMITE = 60;
/** @type {Record<Lugar, Record<string, unknown>>} */
const CATALOGO = { punta: PUNTAS, cuerpo: CUERPOS, cabeza: CABEZAS };
/** Con lo que empieza quien no ha escogido: lo mismo que el taller.
 * @type {Armado} */
const DE_ENTRADA = { punta: "bola", cuerpo: "panzon", cabeza: "plana" };

/** @type {(motivo: Motivo) => Resultado} */
export const no = (motivo) => ({ ok: false, motivo });
/** @type {(coleccion: Coleccion) => Resultado} */
export const si = (coleccion) => ({ ok: true, coleccion });

/** @type {(lugar: Lugar, modelo: string) => string} */
export const idInicial = (lugar, modelo) => `inicial-${lugar}-${modelo}`;
/** Una de cada modelo, siempre sanas. @type {readonly Ejemplar[]} */
export const INICIALES = LUGARES.flatMap((lugar) =>
  Object.keys(CATALOGO[lugar]).map((modelo) => ({
    id: idInicial(lugar, modelo),
    lugar,
    modelo,
    estado: 0,
    origen: null,
    inicial: true,
  })),
);

/** Si es de un lugar y un modelo que existen. @type {(p: any) => boolean} */
export const existe = (p) =>
  LUGARES.includes(p?.lugar) &&
  typeof p.modelo === "string" &&
  Object.hasOwn(CATALOGO[/** @type {Lugar} */ (p.lugar)], p.modelo);
/** @type {(n: unknown) => boolean} */
export const esEstado = (n) =>
  Number.isInteger(n) && Number(n) >= 0 && Number(n) <= ROTA;

/** El origen, si se entiende. @type {(o: any) => Origen | null} */
export const origenDe = (o) =>
  typeof o?.vecino === "string" && o.vecino && Number.isSafeInteger(o.semilla)
    ? { vecino: o.vecino, semilla: o.semilla }
    : null;
/** El rival, si se entiende completo y no trae nada roto.
 * @type {(r: any) => Rival | null} */
export function rivalDe(r) {
  const origen = origenDe(r);
  const vale = LUGARES.every((lugar) => {
    const p = r?.piezas?.[lugar];
    return (
      existe({ lugar, modelo: p?.modelo }) &&
      esEstado(p.estado) &&
      p.estado !== ROTA
    );
  });
  if (!origen || !vale) return null;
  /** @type {(l: Lugar) => { modelo: string, estado: number }} */
  const pieza = (l) => ({
    modelo: r.piezas[l].modelo,
    estado: r.piezas[l].estado,
  });
  return { ...origen, piezas: porLugar(pieza) };
}

/** Dónde y a qué nivel, si se entiende. @type {(r: any) => Cancha | null} */
export const canchaDe = (r) =>
  typeof r?.donde === "string" &&
  Object.hasOwn(ESCENARIOS, r.donde) &&
  typeof r.nivel === "string" &&
  r.nivel
    ? { donde: r.donde, nivel: r.nivel }
    : null;

/** Lo que va de una partida, si se entiende y es posible: con alguna ronda ganada y
 * sin decidir; la que sigue la abre quien ganó la última, y ninguna pieza se
 * compuso sola: solo la que se rompió trae repuesto. `entraron`: cómo llegaron.
 * @type {(a: any, entraron: [Estados, Estados]) => Avance | null} */
export function avanceDe(a, entraron) {
  const [mio, suyo] = Array.isArray(a?.marcador) ? a.marcador : [];
  const va = [mio, suyo].every(
    (n) => Number.isInteger(n) && n >= 0 && n < GANA,
  );
  if (!va || (a.abre ? a.abre !== 1 || !suyo : a.abre !== 0 || !mio))
    return null;
  const sirve = entraron.every((antes, i) =>
    LUGARES.every((l) => {
      const [n, peor] = [a.piezas?.[i]?.[l], a.cuenta?.[i]?.[l]];
      if (!esEstado(n) || !esEstado(peor) || peor < antes[l]) return false;
      return peor === ROTA ? n !== ROTA : n === peor;
    }),
  );
  if (!sirve) return null;
  /** @type {(de: Estados[]) => [Estados, Estados]} */
  const copia = (de) => [porLugar((l) => de[0][l]), porLugar((l) => de[1][l])];
  return {
    marcador: [mio, suyo],
    abre: a.abre,
    piezas: copia(a.piezas),
    cuenta: copia(a.cuenta),
  };
}
/** Cómo entraron los dos a la reta. @type {(c: Coleccion, rival: Rival) => [Estados, Estados]} */
export const comoEntraron = (c, rival) => [
  porLugar((l) => busca(c, c.puestas[l])?.estado ?? 0),
  porLugar((l) => rival.piezas[l].estado),
];

/** La inicial de ese modelo; si no existe, la de entrada.
 * @type {(lugar: Lugar, modelo?: string) => string} */
export const inicialDe = (lugar, modelo) =>
  idInicial(
    lugar,
    modelo !== undefined && existe({ lugar, modelo })
      ? modelo
      : DE_ENTRADA[lugar],
  );
/** @type {<T>(f: (l: Lugar) => T) => Record<Lugar, T>} */
export const porLugar = (f) => ({
  punta: f("punta"),
  cuerpo: f("cuerpo"),
  cabeza: f("cabeza"),
});

/** Solo el juego inicial, con el armado de antes puesto.
 * @type {(puesto?: Partial<Record<string, string>>) => Coleccion} */
export const nueva = (puesto = {}) => ({
  sigue: 1,
  ganadas: [],
  puestas: porLugar((l) => inicialDe(l, puesto[l])),
  reta: null,
  espera: [],
  regalaron: [],
});

/** Las iniciales y las ganadas. Las que esperan todavía no cuentan.
 * @type {(c: Coleccion) => Ejemplar[]} */
export const ejemplares = (c) => [...INICIALES, ...c.ganadas];
/** @type {(c: Coleccion, id: string) => Ejemplar | undefined} */
export const busca = (c, id) => ejemplares(c).find((e) => e.id === id);
/** @type {(c: Coleccion, id: string) => boolean} */
export const estaPuesta = (c, id) => Object.values(c.puestas).includes(id);
/** Las tres puestas: punta, cuerpo y cabeza. @type {(c: Coleccion) => Ejemplar[]} */
export const puestas = (c) =>
  LUGARES.map((l) => /** @type {Ejemplar} */ (busca(c, c.puestas[l])));
/** Lo que lee la física. @type {(c: Coleccion) => Armado} */
export const armadoDe = (c) =>
  porLugar((l) => busca(c, c.puestas[l])?.modelo ?? "");

/** Lo que no deja empezar nada nuevo. @type {(c: Coleccion) => Motivo | null} */
export function pendiente(c) {
  if (c.reta) return "hay-reta";
  return c.espera.length ? "falta-escoger" : null;
}

/** Entran las que esperaban, en orden y hasta donde quepan.
 * @type {(c: Coleccion) => Coleccion} */
export function acomoda(c) {
  const todas = [...c.ganadas, ...c.espera];
  return {
    ...c,
    ganadas: todas.slice(0, LIMITE),
    espera: todas.slice(LIMITE),
  };
}
/** Entra una pieza con número propio, o se queda en `espera` si no cabe.
 * @type {(c: Coleccion, pieza: Pieza, origen: Origen | null) => Coleccion} */
export const mete = (c, { lugar, modelo, estado }, origen) =>
  acomoda({
    ...c,
    sigue: c.sigue + 1,
    espera: [
      ...c.espera,
      { id: `g${c.sigue}`, lugar, modelo, estado, origen, inicial: false },
    ],
  });

/** Se pone una pieza en su lugar.
 * @type {(c: Coleccion, lugar: Lugar, id: string) => Resultado} */
export function pon(c, lugar, id) {
  const e = busca(c, id);
  if (c.reta) return no("hay-reta");
  if (!e) return no("no-existe");
  if (e.lugar !== lugar) return no("otro-lugar");
  if (e.estado === ROTA) return no("rota");
  return si({ ...c, puestas: { ...c.puestas, [lugar]: id } });
}

/** Entra una pieza que no viene de una partida.
 * @type {(c: Coleccion, pieza: Pieza & { origen?: Origen | null }) => Resultado} */
export function recibe(c, pieza) {
  const falta = pendiente(c);
  if (falta) return no(falta);
  if (!existe(pieza) || !esEstado(pieza.estado)) return no("pieza-invalida");
  return si(mete(c, pieza, origenDe(pieza.origen)));
}

/** La caja está llena: se va la que digas, aunque sea de las que esperan.
 * @type {(c: Coleccion, id: string) => Resultado} */
export function escoge(c, id) {
  if (!c.espera.length) return no("nada-que-escoger");
  /** @type {(l: Ejemplar[]) => Ejemplar[]} */
  const sin = (l) => l.filter((e) => e.id !== id);
  if (c.espera.some((e) => e.id === id))
    return si({ ...c, espera: sin(c.espera) });
  const e = busca(c, id);
  if (!e) return no("no-existe");
  if (e.inicial) return no("inicial");
  if (estaPuesta(c, id)) return no("puesta");
  return si(acomoda({ ...c, ganadas: sin(c.ganadas) }));
}
