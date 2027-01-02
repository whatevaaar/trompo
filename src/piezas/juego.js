// Todo lo tuyo en un solo lugar (ADR 0039): tus trompos, tus piezas, tu caja y cómo
// va la campaña. Nada de aquí cambia lo que recibe: devuelve un juego nuevo, o el
// motivo por el que no se pudo. Cómo se guarda está en `lectura.js`.
import { CAMPANAS, NIVELES, conEstampa } from "./campanas.js";
import { INICIALES, idInicial, inicialDe, porLugar } from "./coleccion.js";
import { LUGARES } from "./catalogo.js";
import { ROTA } from "./estados.js";
import { PATIO, sePinta } from "./familias.js";
import { limpia } from "./ficha.js";
import { deSemilla, repinta as cambiaPinta } from "./pintado.js";
/** @import { Armado, Lugar } from "./catalogo.js" */
/** @import { DeTrompo } from "./campanas.js" */
/** @import { Ejemplar, Estados, Origen } from "./coleccion.js" */
/** @import { Escenario } from "./escenarios.js" */
/** @import { Cambios, Guardada, NoPinta } from "./pintado.js" */

/**
 * @typedef {"derecha" | "zurda"} Cuerda  con qué mano se enreda
 * @typedef {object} Trompo
 * @property {string} id      «t1»: no se reutiliza
 * @property {string} nombre  el que le pusiste; vacío, el de su pinta
 * @property {Cuerda} mano
 * @property {string} familia  «patio» o una especial, con su arte fijo
 * @property {string} modelo   cuál de esa familia; en el patio, vacío
 * @property {Guardada} pinta
 * @property {Record<Lugar, string>} puestas  el número de cada pieza
 *
 * @typedef {object} Avance  una partida a la mitad, entre ronda y ronda. En todas las
 *   listas, primero lo tuyo
 * @property {number[]} marcador
 * @property {number} abre       quién lanza primero en la que sigue
 * @property {Estados[]} piezas  con qué siguen, ya con sus repuestos
 * @property {Estados[]} cuenta  lo peor que ha estado cada una: con esto se cobra
 *
 * @typedef {object} Pendiente  la partida de campaña que no ha terminado
 * @property {number} n         cuál es: no se repite
 * @property {string} campana
 * @property {number} paso      cuál se juega, desde 0. Con la campaña terminada es una
 *   revancha
 * @property {Origen[]} rivales  quiénes son y cómo van pintados
 * @property {string | null} mia  la pieza que te pidió; nada, si no hay apuesta
 * @property {Avance | null} avance  lo que va, si ya acabó alguna ronda
 *
 * @typedef {object} Progreso
 * @property {number} paso      el que toca, desde 0; con todos vencidos, cuántos son
 * @property {Prenda[]} prendas
 * @property {Record<string, Estampa>} estampas  de cada vecino vencido en duelo
 * @property {boolean} completa  ya dieron su trompo las doradas
 * @typedef {{ tiene: string, pieza: Ejemplar }} Prenda  una tuya que se quedó ese
 *   vecino: te la regresa cuando le ganes
 * @typedef {"normal" | "dorada"} Estampa  dorada: lo venciste con una ganada en juego
 *
 * @typedef {object} Rapida  cómo se juega una partida rápida
 * @property {number} enemigos
 * @property {string} nivel
 * @property {Escenario} donde
 *
 * @typedef {object} Juego
 * @property {"tres" | "nueve"} iniciales  cuáles de siempre tienes: quien ya jugaba
 *   antes de la campaña conserva las nueve
 * @property {number} sigue        el número de la próxima pieza: no se reutiliza
 * @property {Ejemplar[]} ganadas  las tengas puestas o en el cajón
 * @property {Trompo[]} trompos    siempre hay uno
 * @property {string} activo       con el que juegas
 * @property {(string | null)[]} caja  qué va en cada lugar: un trompo tuyo, una
 *   muestra («m1») o nada
 * @property {string[]} pinturas   las ganadas
 * @property {string[]} regalaron  los vecinos que ya te habían dado algo, antes de
 *   la campaña
 * @property {Record<string, Progreso>} campanas
 * @property {Pendiente | null} partida
 * @property {number} jugadas      cuántas partidas de campaña has empezado
 * @property {Rapida} rapida       la última que escogiste
 * @property {number} viejo        hasta qué pieza se trajo del guardado de antes
 *
 * @typedef {"no-existe" | "otro-lugar" | "rota" | "en-otro-trompo" | "hay-partida"
 *   | "lugar-invalido" | "arte-fijo" | NoPinta} NoSePudo
 * @typedef {{ ok: true, juego: Juego } | { ok: false, motivo: NoSePudo }} Resultado
 */

/** Cuántos trompos caben en la caja. */
export const CAJA = 12;
/** Las de siempre: las que trae quien empieza. @type {Armado} */
export const SIEMPRE = { punta: "bola", cuerpo: "panzon", cabeza: "plana" };
/** @type {Rapida} */
export const RAPIDA = { enemigos: 1, nivel: NIVELES[1], donde: "patio" };

/** @type {(motivo: NoSePudo) => Resultado} */
const no = (motivo) => ({ ok: false, motivo });
/** @type {(juego: Juego) => Resultado} */
const si = (juego) => ({ ok: true, juego });

const TRES = INICIALES.filter((e) => SIEMPRE[e.lugar] === e.modelo);
/** Las que tienes desde el principio. No se guardan, no se dañan y no se pierden; la
 * misma puede ir en varios trompos. @type {(j: Pick<Juego, "iniciales">) => readonly Ejemplar[]} */
export const inicialesDe = ({ iniciales }) =>
  iniciales === "tres" ? TRES : INICIALES;
/** La que ocupa el lugar de una que se fue: la de su mismo modelo, si la tienes.
 * @type {(j: Pick<Juego, "iniciales">, lugar: Lugar, modelo?: string) => string} */
export const repuesto = ({ iniciales }, lugar, modelo) =>
  iniciales === "tres"
    ? idInicial(lugar, SIEMPRE[lugar])
    : inicialDe(lugar, modelo);

/** Quien abre el juego por primera vez. `semilla`: la de su pinta.
 * @type {(semilla: number) => Juego} */
export const nuevo = (semilla) => ({
  iniciales: "tres",
  sigue: 1,
  ganadas: [],
  trompos: [
    {
      id: "t1",
      nombre: "",
      mano: "derecha",
      familia: PATIO,
      modelo: "",
      pinta: deSemilla(semilla),
      puestas: porLugar((l) => idInicial(l, SIEMPRE[l])),
    },
  ],
  activo: "t1",
  caja: ["t1", ...Array.from({ length: CAJA - 1 }, () => null)],
  pinturas: [],
  regalaron: [],
  campanas: Object.fromEntries(
    Object.keys(CAMPANAS).map((id) => [
      id,
      { paso: 0, prendas: [], estampas: {}, completa: false },
    ]),
  ),
  partida: null,
  jugadas: 0,
  rapida: { ...RAPIDA },
  viejo: 1,
});

// --- Preguntas --------------------------------------------------------------

/** Una pieza que tienes. La que se quedó un vecino no está aquí.
 * @type {(j: Pick<Juego, "iniciales" | "ganadas">, id: string) => Ejemplar | undefined} */
export const busca = (j, id) =>
  [...inicialesDe(j), ...j.ganadas].find((e) => e.id === id);
/** @type {(j: Juego, id: string) => Trompo | undefined} */
export const trompo = (j, id) => j.trompos.find((t) => t.id === id);
/** Con el que juegas. @type {(j: Juego) => Trompo} */
export const activo = (j) => trompo(j, j.activo) ?? j.trompos[0];
/** Las tres que trae un trompo: punta, cuerpo y cabeza.
 * @type {(j: Juego, t: Trompo) => Ejemplar[]} */
export const puestas = (j, t) =>
  LUGARES.flatMap((l) => busca(j, t.puestas[l]) ?? []);
/** Lo que lee la física. @type {(j: Juego, t: Trompo) => Armado} */
export const armadoDe = (j, t) =>
  porLugar((l) => busca(j, t.puestas[l])?.modelo ?? SIEMPRE[l]);
/** Cómo está cada una. @type {(j: Juego, t: Trompo) => Estados} */
export const danoDe = (j, t) =>
  porLugar((l) => busca(j, t.puestas[l])?.estado ?? 0);
/** En qué trompo anda una ganada; nada, si está en el cajón.
 * @type {(j: Juego, id: string) => Trompo | undefined} */
export const dondeAnda = (j, id) =>
  j.trompos.find((t) => Object.values(t.puestas).includes(id));
/** Las ganadas que no trae ningún trompo. @type {(j: Juego) => Ejemplar[]} */
export const cajon = (j) => j.ganadas.filter((e) => !dondeAnda(j, e.id));

/** Si ya se vencieron todos los pasos. @type {(j: Juego, cual: string) => boolean} */
export const terminada = (j, cual) =>
  j.campanas[cual].paso >= CAMPANAS[cual].pasos.length;
/** Los vecinos que todavía no dan la dorada.
 * @type {(j: Juego, cual: string) => string[]} */
export const sinDorada = (j, cual) =>
  conEstampa(CAMPANAS[cual]).filter(
    (v) => j.campanas[cual].estampas[v] !== "dorada",
  );
/** Una rota se compone al ganar. Si ya no hay a quién ganarle, o no queda con qué
 * apostar en una revancha, se compone sola: nadie se queda atorado. Jugando no se
 * llega aquí; sí con un guardado descompuesto o con piezas de una versión vieja.
 * @type {(j: Juego) => Juego} */
export function destraba(j) {
  const ids = Object.keys(CAMPANAS);
  if (!ids.every((id) => terminada(j, id))) return j;
  const util =
    j.ganadas.some((e) => e.estado !== ROTA) ||
    ids.some((id) => j.campanas[id].prendas.length);
  if (util && ids.some((id) => sinDorada(j, id).length)) return j;
  return { ...j, ganadas: j.ganadas.map((e) => ({ ...e, estado: 0 })) };
}

// --- Lo que se hace con un trompo --------------------------------------------

/** @type {(j: Juego, id: string, cambios: Partial<Trompo>) => Juego} */
const conTrompo = (j, id, cambios) => ({
  ...j,
  trompos: j.trompos.map((t) => (t.id === id ? { ...t, ...cambios } : t)),
});

/** Se escoge con cuál juegas. @type {(j: Juego, id: string) => Resultado} */
export function escoge(j, id) {
  if (j.partida) return no("hay-partida");
  return trompo(j, id) ? si({ ...j, activo: id }) : no("no-existe");
}
/** Le pone una pieza. La que traía, si era ganada, se va al cajón.
 * @type {(j: Juego, id: string, lugar: Lugar, pieza: string) => Resultado} */
export function pon(j, id, lugar, pieza) {
  if (j.partida) return no("hay-partida");
  const t = trompo(j, id);
  const e = busca(j, pieza);
  if (!t || !e) return no("no-existe");
  if (e.lugar !== lugar) return no("otro-lugar");
  if (e.estado === ROTA) return no("rota");
  const suyo = e.inicial ? undefined : dondeAnda(j, pieza);
  if (suyo && suyo.id !== id) return no("en-otro-trompo");
  return si(conTrompo(j, id, { puestas: { ...t.puestas, [lugar]: pieza } }));
}
/** Le quita la de ese lugar, y se queda con la de siempre.
 * @type {(j: Juego, id: string, lugar: Lugar) => Resultado} */
export const quita = (j, id, lugar) =>
  pon(j, id, lugar, idInicial(lugar, SIEMPRE[lugar]));

/** Le pone nombre; vacío, regresa al de su pinta.
 * @type {(j: Juego, id: string, nombre: string) => Resultado} */
export const nombra = (j, id, nombre) =>
  trompo(j, id)
    ? si(conTrompo(j, id, { nombre: limpia(nombre) }))
    : no("no-existe");
/** @type {(j: Juego, id: string, mano: Cuerda) => Resultado} */
export const enreda = (j, id, mano) =>
  trompo(j, id) ? si(conTrompo(j, id, { mano })) : no("no-existe");

/** Lo repinta por campos. A media partida no: el vecino escogió su color contra el
 * tuyo. @type {(j: Juego, id: string, cambios: Cambios) => Resultado} */
export function repinta(j, id, cambios) {
  if (j.partida) return no("hay-partida");
  const t = trompo(j, id);
  if (!t) return no("no-existe");
  if (!sePinta(t)) return no("arte-fijo");
  const r = cambiaPinta(t.pinta, cambios, j.pinturas);
  return r.ok ? si(conTrompo(j, id, { pinta: r.pinta })) : no(r.motivo);
}
/** «Otra pinta»: toda nueva, de una semilla. El nombre que le pusiste se queda.
 * @type {(j: Juego, id: string, semilla: number) => Resultado} */
export function otraPinta(j, id, semilla) {
  if (j.partida) return no("hay-partida");
  const t = trompo(j, id);
  if (!t) return no("no-existe");
  return sePinta(t)
    ? si(conTrompo(j, id, { pinta: deSemilla(semilla) }))
    : no("arte-fijo");
}

// --- La caja ----------------------------------------------------------------

/** Cambia entre sí lo que hay en dos lugares.
 * @type {(j: Juego, a: number, b: number) => Resultado} */
export function mueve(j, a, b) {
  if (![a, b].every((n) => Number.isInteger(n) && n >= 0 && n < CAJA))
    return no("lugar-invalido");
  return si({ ...j, caja: j.caja.with(a, j.caja[b]).with(b, j.caja[a]) });
}
/** Los que no están en la caja entran en orden: en un hueco y, si no hay, donde haya
 * una muestra. Si los doce son tuyos, el que sigue se queda afuera, pero no se pierde.
 * @type {(caja: (string | null)[], trompos: Pick<Trompo, "id">[]) => (string | null)[]} */
export function acomoda(caja, trompos) {
  const queda = [...caja];
  const suyos = new Set(trompos.map((t) => t.id));
  for (const { id } of trompos) {
    if (queda.includes(id)) continue;
    const hueco = queda.indexOf(null);
    const n = hueco < 0 ? queda.findIndex((x) => !suyos.has(x ?? "")) : hueco;
    if (n >= 0) queda[n] = id;
  }
  return queda;
}

// --- Lo que llega -------------------------------------------------------------

/** Entran piezas al cajón, cada una con su número.
 * @type {(j: Juego, piezas: (Pick<Ejemplar, "lugar" | "modelo" | "estado"> & { origen: Origen | null })[]) => Juego} */
export const mete = (j, piezas) => ({
  ...j,
  sigue: j.sigue + piezas.length,
  ganadas: [
    ...j.ganadas,
    ...piezas.map(({ lugar, modelo, estado, origen }, i) => ({
      id: `g${j.sigue + i}`,
      lugar,
      modelo,
      estado,
      origen,
      inicial: false,
    })),
  ],
});
/** Llega un trompo completo, con sus tres piezas. `origen`: de quién eran, si eran de
 * alguien. `semilla`: la de la pinta que lleva abajo de su arte.
 * @type {(j: Juego, suyo: DeTrompo, origen: Origen | null, semilla: number) => Juego} */
export function estrena(
  j,
  { nombre, armado, familia, modelo },
  origen,
  semilla,
) {
  const con = mete(
    j,
    LUGARES.map((lugar) => ({
      lugar,
      modelo: armado[lugar],
      estado: 0,
      origen,
    })),
  );
  const nuevas = con.ganadas.slice(j.ganadas.length);
  const mayor = Math.max(...j.trompos.map((t) => Number(t.id.slice(1))));
  /** @type {Trompo} */
  const t = {
    id: `t${mayor + 1}`,
    nombre: limpia(nombre),
    mano: "derecha",
    familia,
    modelo,
    pinta: deSemilla(semilla),
    puestas: porLugar((l) => nuevas[LUGARES.indexOf(l)].id),
  };
  const trompos = [...j.trompos, t];
  return { ...con, trompos, caja: acomoda(j.caja, trompos) };
}
/** Si un vecino la puede pedir: una punta o un cuerpo que hayas ganado. La cabeza es de
 * adorno (ADR 0037): arriesgarla no costaría nada.
 * @type {(e: Ejemplar) => boolean} */
export const seApuesta = ({ inicial, lugar }) => !inicial && lugar !== "cabeza";
