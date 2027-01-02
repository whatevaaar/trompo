// Todo lo tuyo en un solo lugar (ADR 0039): tus trompos, tus piezas, tu caja y cómo
// va la campaña. Nada de aquí cambia lo que recibe: devuelve un juego nuevo, o el
// motivo por el que no se pudo. Cómo se guarda está en `lectura.js`.
import { CAMPANAS, NIVELES } from "./campanas.js";
import { INICIALES, idInicial, inicialDe, porLugar } from "./coleccion.js";
import { LUGARES } from "./catalogo.js";
import { ROTA } from "./estados.js";
import { PATIO, sePinta } from "./familias.js";
import { limpia } from "./ficha.js";
import { deSemilla, repinta as cambiaPinta } from "./pintado.js";
import { unicoDe } from "./unicos.js";
/** @import { Armado, Lugar } from "./catalogo.js" */
/** @import { DeTrompo } from "./campanas.js" */
/** @import { Ejemplar, Estados, Origen } from "./coleccion.js" */
/** @import { Escenario } from "./escenarios.js" */
/** @import { Cambios, Guardada, NoPinta } from "./pintado.js" */
/** @import { Unico } from "./unicos.js" */

/**
 * @typedef {"derecha" | "zurda"} Cuerda  con qué mano se enreda
 * @typedef {object} Trompo
 * @property {string} id      «t1»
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
 * @property {number} paso      cuál se juega, desde 0: el que toca, o uno ya vencido si
 *   su trompo está de por medio
 * @property {Origen[]} rivales  quiénes son y cómo van pintados
 * @property {string | null} mia  el trompo tuyo que va de por medio; nada, si ninguno
 * @property {Avance | null} avance  lo que va, si ya acabó alguna ronda
 *
 * @typedef {object} Progreso
 * @property {number} paso      el que toca, desde 0; con todos vencidos, cuántos son
 * @property {string[]} suyos   los vecinos que ya te dieron su trompo, aunque luego lo
 *   hayas perdido: no hay otro igual
 *
 * @typedef {object} Trato  qué va de por medio contra alguien
 * @property {Unico | null} suyo  el trompo que todavía trae; nada, si no tiene o ya
 *   cambió de manos
 * @property {string | null} mia  el tuyo que se quedaría
 * @property {boolean} va         si ganándole te quedas el suyo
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
 *   | "lugar-invalido" | "arte-fijo" | "no-se-desarma" | NoPinta} NoSePudo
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
    Object.keys(CAMPANAS).map((id) => [id, { paso: 0, suyos: [] }]),
  ),
  partida: null,
  jugadas: 0,
  rapida: { ...RAPIDA },
  viejo: 1,
});

// --- Preguntas --------------------------------------------------------------

/** Una pieza que tienes.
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
/** Una rota se compone al ganar. Si ya no hay a quién ganarle, se compone sola: nadie
 * se queda atorado. @type {(j: Juego) => Juego} */
export function destraba(j) {
  if (!Object.keys(CAMPANAS).every((id) => terminada(j, id))) return j;
  return { ...j, ganadas: j.ganadas.map((e) => ({ ...e, estado: 0 })) };
}

// --- El tuyo y los que se apuestan (ADR 0048) --------------------------------

/** La semilla de El Renegado. Ninguna de las que salen al azar llega a ser negativa. */
export const HEREDADA = -1936;
/** @type {(p: { semilla: number }) => boolean} */
export const esElRenegado = ({ semilla }) => semilla === HEREDADA;
/** El que nunca se apuesta y el único que se arma: El Renegado o, si no está, el
 * primero. @type {(j: Pick<Juego, "trompos">) => Trompo} */
export const elTuyo = ({ trompos }) =>
  trompos.find((t) => esElRenegado(t.pinta)) ?? trompos[0];
/** Si se puede apostar: todos menos ése. Por lo mismo, no se desarma.
 * @type {(j: Juego, t: Trompo) => boolean} */
export const seApuesta = (j, t) => t.id !== elTuyo(j).id;

/** Qué va de por medio en ese paso, con el trompo que traes.
 * @type {(j: Juego, campana: string, paso: number) => Trato} */
export function trato(j, campana, paso) {
  const contra = CAMPANAS[campana].pasos[paso]?.contra ?? [];
  const [vecino] = contra;
  const tiene = contra.length === 1 ? unicoDe(vecino) : null;
  if (!tiene || j.campanas[campana].suyos.includes(vecino))
    return { suyo: null, mia: null, va: false };
  const t = activo(j);
  const mia = !tiene.regala && seApuesta(j, t) ? t.id : null;
  return { suyo: tiene, mia, va: tiene.regala || mia !== null };
}
/** Se va un trompo para siempre, con sus piezas, y sales con el tuyo.
 * @type {(j: Juego, id: string) => Juego} */
export function pierde(j, id) {
  const t = trompo(j, id);
  if (!t || !seApuesta(j, t)) return j;
  const suyas = Object.values(t.puestas);
  return {
    ...j,
    ganadas: j.ganadas.filter((e) => !suyas.includes(e.id)),
    trompos: j.trompos.filter((o) => o !== t),
    caja: j.caja.map((x) => (x === id ? null : x)),
    activo: elTuyo(j).id,
  };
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
/** Le pone una pieza a El Renegado. La que traía, si era ganada, se va al cajón.
 * @type {(j: Juego, id: string, lugar: Lugar, pieza: string) => Resultado} */
export function pon(j, id, lugar, pieza) {
  if (j.partida) return no("hay-partida");
  const t = trompo(j, id);
  const e = busca(j, pieza);
  if (!t || !e) return no("no-existe");
  if (seApuesta(j, t)) return no("no-se-desarma");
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
 * @type {(j: Juego, suyo: Omit<DeTrompo, "que">, origen: Origen | null, semilla: number) => Juego} */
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
