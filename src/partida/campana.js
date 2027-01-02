// La campaña (ADR 0038 y 0048): qué paso toca, qué va de por medio y qué se gana o se
// pierde al acabar. Perder repite el paso; el trompo que apostaste no regresa.
// Nada de aquí cambia lo que recibe.
import { CAMPANAS, CUADRA } from "../piezas/campanas.js";
import { LUGARES } from "../piezas/catalogo.js";
import { esEstado, porLugar } from "../piezas/coleccion.js";
import { ROTA } from "../piezas/estados.js";
import {
  activo,
  armadoDe,
  busca,
  estrena,
  mete,
  pierde,
  puestas,
  repuesto,
  seApuesta,
  trato,
} from "../piezas/juego.js";
import { avanceDe, entran } from "../piezas/lectura.js";
import { PINTURAS } from "../piezas/pintado.js";
import { MANAS } from "./manas.js";
/** @import { Paso, Premio } from "../piezas/campanas.js" */
/** @import { Armado, Lugar } from "../piezas/catalogo.js" */
/** @import { Ejemplar, Estados, Origen } from "../piezas/coleccion.js" */
/** @import { Avance, Juego, Pendiente, Trato, Trompo } from "../piezas/juego.js" */
/** @import { Unico } from "../piezas/unicos.js" */

/**
 * @typedef {"hay-partida" | "sin-partida" | "otra-partida" | "terminada"
 *   | "rivales-invalidos" | "cambio-el-trato" | "dano-invalido"} NoVa
 * @typedef {{ ok: true, juego: Juego } | { ok: false, motivo: NoVa }} Resultado
 *
 * @typedef {object} Cambio  lo que cambió de manos, para enseñarlo ya guardado
 * @property {boolean} gano
 * @property {Ejemplar[]} gana      la del paso; las de un trompo van con él
 * @property {string | null} pintura  la que ganaste
 * @property {{ id: string, piezas: Ejemplar[] }[]} trompos   los que ganaste, en el
 *   orden en que se enseñan
 * @property {{ trompo: Trompo, armado: Armado } | null} pierde  el que se quedó
 * @property {Lugar[]} rotas  las que se rompieron y te quitaste
 * @property {boolean} termino  con ésta se acabó la campaña
 *
 * @typedef {{ campana?: string, repite?: number }} Cual  sin decir, el paso que toca en
 *   la cuadra; `repite`: uno ya vencido, desde 1
 * @typedef {Paso & { n: number, de: number }} PasoQueToca  `n`: cuál es, desde 1
 *
 * @typedef {object} Mesa  lo que necesita la pelea
 * @property {Paso} paso
 * @property {(Origen & { armado: Armado, unico: Unico | null })[]} rivales  `unico`:
 *   el trompo con el que se para, si es el que se puede ganar
 * @property {number[]} marcador
 * @property {number} [abre]  sin decir, se sortea
 * @property {Estados[]} piezas
 * @property {Estados[]} cuenta
 */

/** @type {(motivo: NoVa) => { ok: false, motivo: NoVa }} */
const no = (motivo) => ({ ok: false, motivo });

/** El paso número `i` de una campaña; nada, si no hay.
 * @type {(campana: string, i: number) => PasoQueToca | null} */
function pasoNumero(campana, i) {
  const { pasos } = CAMPANAS[campana];
  const paso = pasos[i];
  return paso ? { ...paso, n: i + 1, de: pasos.length } : null;
}
/** Contra quién se juega: el paso que toca o, si se dice, uno ya vencido. Nada, si la
 * campaña ya se terminó o si a ése todavía no le ganas.
 * @type {(j: Juego, cual?: Cual) => PasoQueToca | null} */
export function pasoDe(j, { campana = CUADRA, repite } = {}) {
  const { paso } = j.campanas[campana];
  if (repite === undefined) return pasoNumero(campana, paso);
  return repite <= paso ? pasoNumero(campana, repite - 1) : null;
}
/** Qué va de por medio contra ése, con el trompo que traes.
 * @type {(j: Juego, cual?: Cual) => Trato} */
export const tratoDe = (j, cual = {}) =>
  trato(j, cual.campana ?? CUADRA, (pasoDe(j, cual)?.n ?? 0) - 1);
/** Si se repite por puro gusto: ni se apuesta ni se guarda nada. Con otra a medias,
 * todas las repetidas son así. @type {(j: Juego, cual?: Cual) => boolean} */
export const porGusto = (j, cual = {}) =>
  cual.repite !== undefined && (!!j.partida || !tratoDe(j, cual).va);

/** Le entras. Se guarda antes del primer tiro: si se cierra el juego, al volver se
 * sigue esa misma. `semillas`: las de las pintas de los vecinos, en orden. `mia`: el
 * trompo que se enseñó que va de por medio; si ya no es ése, no se empieza.
 * @type {(j: Juego, semillas: number[], mia: string | null, cual?: Cual) => Resultado} */
export function empieza(j, semillas, mia, cual = {}) {
  if (j.partida) return no("hay-partida");
  const paso = pasoDe(j, cual);
  // La de por gusto no es de la campaña: no se empieza ni se cobra aquí.
  if (!paso || porGusto(j, cual)) return no("terminada");
  const valen =
    semillas.length === paso.contra.length &&
    semillas.every((n) => Number.isSafeInteger(n));
  if (!valen) return no("rivales-invalidos");
  if (tratoDe(j, cual).mia !== mia) return no("cambio-el-trato");
  const n = j.jugadas + 1;
  const rivales = paso.contra.map((vecino, i) => ({
    vecino,
    semilla: semillas[i],
  }));
  /** @type {Pendiente} */
  const partida = {
    n,
    campana: cual.campana ?? CUADRA,
    paso: paso.n - 1,
    rivales,
    mia,
    avance: null,
  };
  return { ok: true, juego: { ...j, partida, jugadas: n } };
}

/** Con qué se reconoce la partida guardada: cada avance la cambia. Otra pestaña pudo
 * acabarla o avanzarla. @type {(j: Juego) => string} */
export const sena = ({ partida }) => (partida ? JSON.stringify(partida) : "");

/** Con su trompo de por medio nadie juega de a mentiritas: si no, apostar sale gratis
 * (ADR 0048). Lo que afina el paso es para su nivel.
 * @type {(paso: Paso) => Paso} */
const enSerio = (paso) => ({ ...paso, nivel: "experto", mano: undefined });

/** Cómo se pone la mesa: desde cero o desde donde se quedó.
 * @type {(j: Juego) => Mesa | null} */
export function mesaDe(j) {
  const { partida } = j;
  const suPaso = partida && pasoNumero(partida.campana, partida.paso);
  if (!suPaso) return null;
  const paso = partida.mia ? enSerio(suPaso) : suPaso;
  const { suyo: unico } = trato(j, partida.campana, partida.paso);
  const rivales = partida.rivales.map((r) => ({
    ...r,
    armado: unico?.armado ?? MANAS[r.vecino].armado,
    unico,
  }));
  if (partida.avance) return { paso, rivales, ...partida.avance };
  const piezas = entran(j, rivales.length);
  const marcador = piezas.map(() => 0);
  return { paso, rivales, marcador, piezas, cuenta: piezas };
}

/** Por qué no se puede seguir con esa partida.
 * @type {(j: Juego, cual: string) => NoVa | null} */
function estorba(j, cual) {
  if (!j.partida) return "sin-partida";
  return sena(j) === cual ? null : "otra-partida";
}

/** Acabó una ronda y la partida sigue: se anota para volver ahí.
 * @type {(j: Juego, cual: string, avance: Avance) => Resultado} */
export function sigue(j, cual, avance) {
  const motivo = estorba(j, cual);
  const mesa = mesaDe(j);
  if (motivo || !mesa || !j.partida) return no(motivo ?? "sin-partida");
  const va = avanceDe(avance, mesa.cuenta);
  if (!va) return no("dano-invalido");
  return { ok: true, juego: { ...j, partida: { ...j.partida, avance: va } } };
}

/** @type {Cambio} */
const NADA = {
  gano: false,
  gana: [],
  pintura: null,
  trompos: [],
  pierde: null,
  rotas: [],
  termino: false,
};
/** @type {(e: Ejemplar) => Ejemplar} */
const compuesta = (e) => ({ ...e, estado: 0 });

/** El premio del paso. @type {(j: Juego, p: Pendiente, premio: Premio) => Juego} */
function premia(j, p, premio) {
  const [origen] = p.rivales;
  if (premio.que === "trompo")
    return estrena(j, premio, origen, origen.semilla);
  if (premio.que === "pieza") {
    const { lugar, modelo } = premio;
    return mete(j, [{ lugar, modelo, estado: 0, origen }]);
  }
  const tiene = [...j.pinturas, premio.cual];
  return { ...j, pinturas: PINTURAS.filter((q) => tiene.includes(q)) };
}

/** Le ganaste: todo se compone, llega el premio la primera vez y, si iba de por medio,
 * su trompo.
 * @type {(j: Juego, p: Pendiente, paso: PasoQueToca) => { juego: Juego, cambio: Cambio }} */
function vence(j, p, { premio, n, de }) {
  const antes = j.campanas[p.campana];
  const primera = p.paso === antes.paso;
  const { suyo, va } = trato(j, p.campana, p.paso);
  const [origen] = p.rivales;
  const sano = {
    ...j,
    partida: null,
    ganadas: j.ganadas.map((e) => compuesta(e)),
    campanas: {
      ...j.campanas,
      [p.campana]: {
        paso: Math.max(antes.paso, n),
        suyos: va ? [...antes.suyos, origen.vecino] : antes.suyos,
      },
    },
  };
  const con = primera ? premia(sano, p, premio) : sano;
  const juego =
    va && suyo
      ? // Sin nombre tuyo se ve con el de fábrica.
        estrena(con, { ...suyo, nombre: "" }, origen, origen.semilla)
      : con;
  return {
    juego,
    cambio: {
      ...NADA,
      gano: true,
      gana:
        primera && premio.que === "pieza"
          ? con.ganadas.slice(sano.ganadas.length)
          : [],
      pintura: primera && premio.que === "pintura" ? premio.cual : null,
      trompos: juego.trompos
        .slice(j.trompos.length)
        .map((t) => ({ id: t.id, piezas: puestas(juego, t) })),
      termino: primera && n === de,
    },
  };
}

/** Te ganó, o te rajaste. Si apostaste, tu trompo se va para siempre; si no, el daño se
 * queda y donde se rompió una va la de siempre. El paso se repite.
 * @type {(j: Juego, p: Pendiente, mias: Estados) => { juego: Juego, cambio: Cambio }} */
function repite(j, p, mias) {
  const t = activo(j);
  const sin = { ...j, partida: null };
  if (p.mia)
    return {
      juego: pierde(sin, p.mia),
      cambio: { ...NADA, pierde: { trompo: t, armado: armadoDe(j, t) } },
    };
  // Uno que no se desarma no pierde piezas: a lo más, las trae rajadas.
  const tope = seApuesta(j, t) ? ROTA - 1 : ROTA;
  const ganadas = j.ganadas.map((e) =>
    t.puestas[e.lugar] === e.id
      ? { ...e, estado: Math.min(tope, mias[e.lugar]) }
      : e,
  );
  const suyas = { iniciales: j.iniciales, ganadas };
  const puestas = porLugar((l) => {
    const e = busca(suyas, t.puestas[l]);
    if (e && e.estado !== ROTA) return e.id;
    return repuesto(j, l, e?.modelo);
  });
  const rotas = LUGARES.filter(
    (l) => busca(suyas, t.puestas[l])?.estado === ROTA,
  );
  return {
    juego: {
      ...sin,
      ganadas,
      trompos: j.trompos.map((o) => (o === t ? { ...t, puestas } : o)),
    },
    cambio: { ...NADA, rotas },
  };
}

/** Acabó la partida. `mias`: lo peor que llegó a estar cada una de las tuyas.
 * Rajarse es perder. @type {(j: Juego, cual: string, fin: { gano: boolean, mias: Estados }) =>
 *   { ok: true, juego: Juego, cambio: Cambio } | { ok: false, motivo: NoVa }} */
export function termina(j, cual, { gano, mias }) {
  const motivo = estorba(j, cual);
  const mesa = mesaDe(j);
  const { partida } = j;
  const paso = partida && pasoNumero(partida.campana, partida.paso);
  if (motivo || !mesa || !paso) return no(motivo ?? "sin-partida");
  // Una pelea no compone piezas.
  const [antes] = mesa.cuenta;
  if (!LUGARES.every((l) => esEstado(mias[l]) && mias[l] >= antes[l]))
    return no("dano-invalido");
  const acaba = gano ? vence(j, partida, paso) : repite(j, partida, mias);
  return { ok: true, ...acaba };
}
