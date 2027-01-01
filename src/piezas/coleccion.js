// La colección (ADR 0031): qué piezas son tuyas, cómo están y cuáles traes
// puestas. Nada de aquí cambia lo que recibe: devuelve una colección nueva o
// el motivo por el que no se pudo.
import { CABEZAS, CUERPOS, LUGARES, PUNTAS } from "./catalogo.js";
import { ROTA } from "./estados.js";
/** @import { Armado, Lugar } from "./catalogo.js" */

/**
 * @typedef {object} Pieza
 * @property {Lugar} lugar
 * @property {string} modelo  del catálogo
 * @property {number} estado  de 0, sana, a ROTA
 *
 * @typedef {Pieza & { id: string, inicial: boolean }} Ejemplar
 *
 * @typedef {object} Reta     una partida de a devis que no ha terminado
 * @property {string} mia     el ejemplar que te escogió el rival
 * @property {Pieza} suya     la que le escogiste, como estaba al empezar
 *
 * @typedef {object} Coleccion
 * @property {number} sigue   el número del próximo ejemplar: no se reutiliza
 * @property {Ejemplar[]} ganadas  las iniciales no van aquí: no se pueden perder
 * @property {Record<Lugar, string>} puestas
 * @property {Reta | null} reta
 * @property {Ejemplar | null} espera  ganada que no cupo: falta escoger cuál se va
 *
 * @typedef {"no-existe" | "pieza-invalida" | "otro-lugar" | "rota" | "puesta"
 *   | "hay-reta" | "sin-reta" | "falta-escoger" | "nada-que-escoger"
 *   | "puras-iniciales" | "dano-invalido"
 *   | "inicial" | "sana" | "precio" | "pago-repetido" | "se-paga-sola"} Motivo
 * @typedef {{ ok: true, coleccion: Coleccion }
 *   | { ok: false, motivo: Motivo }} Resultado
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

/** La inicial de ese modelo; si no existe, la de entrada.
 * @type {(lugar: Lugar, modelo?: string) => string} */
export const inicialDe = (lugar, modelo) =>
  idInicial(
    lugar,
    modelo !== undefined && existe({ lugar, modelo })
      ? modelo
      : DE_ENTRADA[lugar],
  );
/** @type {(f: (l: Lugar) => string) => Record<Lugar, string>} */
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
  espera: null,
});

/** Las iniciales y las ganadas. La que espera todavía no cuenta.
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
export const pendiente = (c) =>
  c.reta ? "hay-reta" : c.espera ? "falta-escoger" : null;

/** Si ya hay lugar, entra la que esperaba. @type {(c: Coleccion) => Coleccion} */
export const acomoda = (c) =>
  c.espera && c.ganadas.length < LIMITE
    ? { ...c, ganadas: [...c.ganadas, c.espera], espera: null }
    : c;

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

/** Entra una pieza, con número propio. Si no cabe, se queda en `espera` y hay
 * que escoger cuál se va.
 * @type {(c: Coleccion, pieza: Pieza) => Resultado} */
export function recibe(c, pieza) {
  const falta = pendiente(c);
  if (falta) return no(falta);
  if (!existe(pieza) || !esEstado(pieza.estado)) return no("pieza-invalida");
  const { lugar, modelo, estado } = pieza;
  const id = `g${c.sigue}`;
  return si(
    acomoda({
      ...c,
      sigue: c.sigue + 1,
      espera: { id, lugar, modelo, estado, inicial: false },
    }),
  );
}

/** La caja está llena: se va la que digas, aunque sea la que esperaba.
 * @type {(c: Coleccion, id: string) => Resultado} */
export function escoge(c, id) {
  if (!c.espera) return no("nada-que-escoger");
  if (id === c.espera.id) return si({ ...c, espera: null });
  const e = busca(c, id);
  if (!e) return no("no-existe");
  if (e.inicial) return no("inicial");
  if (estaPuesta(c, id)) return no("puesta");
  return si(acomoda({ ...c, ganadas: c.ganadas.filter((g) => g.id !== id) }));
}
