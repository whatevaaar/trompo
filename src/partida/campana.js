// La campaña (ADR 0038): qué paso toca, qué te pide el vecino, y qué se queda, se
// regresa y se gana al acabar. Perder repite el paso y nada se pierde para siempre.
// Nada de aquí cambia lo que recibe.
import { azar as deSemilla, deTexto } from "../base/rng.js";
import { CAMPANAS, CUADRA, dueloDe } from "../piezas/campanas.js";
import { LUGARES } from "../piezas/catalogo.js";
import { esEstado, porLugar } from "../piezas/coleccion.js";
import { ROTA } from "../piezas/estados.js";
import {
  activo,
  busca,
  estrena,
  mete,
  puestas,
  repuesto,
  seApuesta,
  sinDorada,
  terminada,
} from "../piezas/juego.js";
import { avanceDe, entran } from "../piezas/lectura.js";
import { PINTURAS } from "../piezas/pintado.js";
import { MANAS } from "./manas.js";
/** @import { Paso, Premio } from "../piezas/campanas.js" */
/** @import { Armado, Lugar } from "../piezas/catalogo.js" */
/** @import { Ejemplar, Estados, Origen } from "../piezas/coleccion.js" */
/** @import { Avance, Estampa, Juego, Pendiente, Progreso } from "../piezas/juego.js" */

/**
 * @typedef {"hay-partida" | "sin-partida" | "otra-partida" | "terminada"
 *   | "no-hay-revancha" | "falta-apostar" | "rivales-invalidos" | "cambio-el-trato" | "dano-invalido"} NoVa
 * @typedef {{ ok: true, juego: Juego } | { ok: false, motivo: NoVa }} Resultado
 *
 * @typedef {object} Cambio  lo que cambió de manos, para enseñarlo ya guardado
 * @property {boolean} gano
 * @property {Ejemplar[]} regresan  las que se había quedado el vecino
 * @property {Ejemplar[]} gana      la del paso; las de un trompo van con él
 * @property {string | null} pintura  la que ganaste
 * @property {{ id: string, piezas: Ejemplar[] }[]} trompos   los que ganaste, en el
 *   orden en que se enseñan: si con el último paso llegan dos, primero el de la
 *   campaña y luego el de las doradas
 * @property {{ vecino: string, es: Estampa, estrena: boolean } | null} estampa  la que
 *   dejó. `estrena`: no la tenías, o era normal
 * @property {Ejemplar | null} pierde  la que se quedó, hasta que le ganes
 * @property {Lugar[]} rotas  las que se rompieron y te quitaste
 * @property {boolean} termino  con ésta se acabó la campaña
 *
 * @typedef {{ campana?: string, revancha?: string, repite?: number }} Cual  sin decir,
 *   el paso que toca en la cuadra; `revancha`: el vecino, ya con la campaña terminada;
 *   `repite`: un paso ya vencido, desde 1, por puro gusto: ni se apuesta ni se guarda
 * @typedef {Paso & { n: number, de: number }} PasoQueToca  `n`: cuál es, desde 1
 * @typedef {object} Revancha
 * @property {string} vecino
 * @property {PasoQueToca} paso   se juega donde su paso y con su nivel
 * @property {Ejemplar | null} tiene  la tuya que ya se quedó: con ésa se reintenta
 * @property {NoVa | null} falta  por qué no se puede todavía
 *
 * @typedef {object} Mesa  lo que necesita la pelea
 * @property {Paso} paso
 * @property {(Origen & { armado: Armado })[]} rivales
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
/** Contra quién se juega: el paso que toca o, si se dice, una revancha o uno ya
 * vencido. Nada, si la campaña ya se terminó, si ese vecino no da revancha o si a ése
 * todavía no le ganas.
 * @type {(j: Juego, cual?: Cual) => PasoQueToca | null} */
export function pasoDe(j, { campana = CUADRA, revancha, repite } = {}) {
  if (repite !== undefined)
    return repite <= j.campanas[campana].paso
      ? pasoNumero(campana, repite - 1)
      : null;
  if (revancha === undefined)
    return pasoNumero(campana, j.campanas[campana].paso);
  const hay = terminada(j, campana) && sinDorada(j, campana).includes(revancha);
  return hay ? pasoNumero(campana, dueloDe(CAMPANAS[campana], revancha)) : null;
}

/** La tuya que ya tiene ese vecino. @type {(va: Progreso, vecino: string) => Ejemplar | null} */
const loQueTiene = ({ prendas }, vecino) =>
  prendas.find((p) => p.tiene === vecino)?.pieza ?? null;

/** La que te pide el vecino, antes de aceptar. Solo puntas y cuerpos ganados:
 * la cabeza es de adorno. No hay, si no traes de ésas, si es una junta o si es una
 * revancha y ya tiene una tuya. A cada pieza le tiene unas ganas
 * fijas: echarse para atrás no le quita el antojo.
 * @type {(j: Juego, cual?: Cual) => Ejemplar | null} */
export function pide(j, cual = {}) {
  const paso = pasoDe(j, cual);
  if (cual.repite || paso?.contra.length !== 1) return null;
  const [vecino] = paso.contra;
  if (cual.revancha && loQueTiene(j.campanas[cual.campana ?? CUADRA], vecino))
    return null;
  /** @type {(e: Ejemplar) => number} */
  const ganas = (e) => deSemilla(deTexto(`${vecino} ${e.id}`))();
  const suyas = puestas(j, activo(j)).filter(seApuesta);
  return suyas.toSorted((a, b) => ganas(b) - ganas(a))[0] ?? null;
}

/** Por qué no se puede jugar ésa. A una revancha no se entra sin algo en juego: una
 * punta o un cuerpo ganado, puesto, o la que él ya tiene. @type {(j: Juego, cual?: Cual) => NoVa | null} */
export function falta(j, cual = {}) {
  if (j.partida) return "hay-partida";
  const paso = pasoDe(j, cual);
  if (!cual.revancha) return paso ? null : "terminada";
  if (!paso) return "no-hay-revancha";
  const va = j.campanas[cual.campana ?? CUADRA];
  return pide(j, cual) || loQueTiene(va, cual.revancha)
    ? null
    : "falta-apostar";
}

/** Las revanchas que quedan, en cualquier orden. Antes de terminar no hay.
 * @type {(j: Juego, campana?: string) => Revancha[]} */
export const revanchas = (j, campana = CUADRA) =>
  sinDorada(j, campana).flatMap((vecino) => {
    const cual = { campana, revancha: vecino };
    const paso = pasoDe(j, cual);
    const tiene = loQueTiene(j.campanas[campana], vecino);
    return paso ? [{ vecino, paso, tiene, falta: falta(j, cual) }] : [];
  });

/** Le entras. Se guarda antes del primer tiro: si se cierra el juego, al volver se
 * sigue esa misma. `semillas`: las de las pintas de los vecinos, en orden. `mia`: la
 * que se enseñó en el trato; si ya no es la que pide, no se empieza.
 * @type {(j: Juego, semillas: number[], mia: string | null, cual?: Cual) => Resultado} */
export function empieza(j, semillas, mia, cual = {}) {
  const motivo = falta(j, cual);
  const paso = pasoDe(j, cual);
  // La de por gusto no es de la campaña: no se empieza ni se cobra aquí.
  if (motivo || !paso || cual.repite) return no(motivo ?? "terminada");
  const valen =
    semillas.length === paso.contra.length &&
    semillas.every((n) => Number.isSafeInteger(n));
  if (!valen) return no("rivales-invalidos");
  if ((pide(j, cual)?.id ?? null) !== mia) return no("cambio-el-trato");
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

/** Cómo se pone la mesa: desde cero o desde donde se quedó.
 * @type {(j: Juego) => Mesa | null} */
export function mesaDe(j) {
  const { partida } = j;
  const paso = partida && pasoNumero(partida.campana, partida.paso);
  if (!paso) return null;
  const rivales = partida.rivales.map((r) => ({
    ...r,
    armado: MANAS[r.vecino].armado,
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
  regresan: [],
  gana: [],
  pintura: null,
  trompos: [],
  estampa: null,
  pierde: null,
  rotas: [],
  termino: false,
};
/** @type {(e: Ejemplar) => Ejemplar} */
const compuesta = (e) => ({ ...e, estado: 0 });

/** Cómo queda la campaña al ganar: avanza, sin lo que él tenía y con su estampa. Una
 * junta no da. @type {(j: Juego, p: Pendiente) => { va: Progreso, estampa: Cambio["estampa"] }} */
function avanza(j, p) {
  const antes = j.campanas[p.campana];
  const paso = Math.max(antes.paso, p.paso + 1);
  if (p.rivales.length > 1) return { va: { ...antes, paso }, estampa: null };
  const [{ vecino }] = p.rivales;
  const habia = antes.estampas[vecino];
  const enJuego = p.mia !== null || loQueTiene(antes, vecino) !== null;
  // Una dorada no regresa a normal.
  const es = enJuego || habia === "dorada" ? "dorada" : "normal";
  return {
    va: {
      ...antes,
      paso,
      prendas: antes.prendas.filter((q) => q.tiene !== vecino),
      estampas: { ...antes.estampas, [vecino]: es },
    },
    estampa: { vecino, es, estrena: habia !== es },
  };
}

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

/** Le ganaste: todo se compone, lo que él tenía regresa y llega lo ganado. En una
 * revancha, lo ganado es la estampa.
 * @type {(j: Juego, p: Pendiente, paso: PasoQueToca) => { juego: Juego, cambio: Cambio }} */
function vence(j, p, { premio, n, de }) {
  const revancha = terminada(j, p.campana);
  const { va, estampa } = avanza(j, p);
  const regresan = j.campanas[p.campana].prendas
    .filter((q) => !va.prendas.includes(q))
    .map((q) => compuesta(q.pieza));
  const sano = {
    ...j,
    partida: null,
    ganadas: [...j.ganadas.map((e) => compuesta(e)), ...regresan],
    campanas: { ...j.campanas, [p.campana]: va },
  };
  const con = revancha ? sano : premia(sano, p, premio);
  const todas = !va.completa && !sinDorada(con, p.campana).length;
  const juego = todas
    ? {
        ...estrena(
          con,
          CAMPANAS[p.campana].doradas,
          null,
          p.rivales[0].semilla,
        ),
        campanas: { ...con.campanas, [p.campana]: { ...va, completa: true } },
      }
    : con;
  const deCampana = con.trompos.slice(j.trompos.length);
  const deDoradas = juego.trompos.slice(con.trompos.length);
  return {
    juego,
    cambio: {
      ...NADA,
      gano: true,
      regresan,
      estampa,
      gana:
        premio.que === "pieza" ? con.ganadas.slice(sano.ganadas.length) : [],
      pintura: !revancha && premio.que === "pintura" ? premio.cual : null,
      trompos: [...deCampana, ...deDoradas].map((t) => ({
        id: t.id,
        piezas: puestas(juego, t),
      })),
      termino: !revancha && n === de,
    },
  };
}

/** Te ganó, o te rajaste: el daño se queda, él se queda con la que pidió y el paso se
 * repite. Donde falte una, va la de siempre.
 * @type {(j: Juego, p: Pendiente, mias: Estados) => { juego: Juego, cambio: Cambio }} */
function repite(j, p, mias) {
  const t = activo(j);
  const ganadas = j.ganadas.map((e) =>
    t.puestas[e.lugar] === e.id ? { ...e, estado: mias[e.lugar] } : e,
  );
  const pierde = ganadas.find((e) => e.id === p.mia) ?? null;
  const quedan = ganadas.filter((e) => e !== pierde);
  const suyas = { iniciales: j.iniciales, ganadas: quedan };
  const puestas = porLugar((l) => {
    const e = busca(suyas, t.puestas[l]);
    if (e && e.estado !== ROTA) return e.id;
    return repuesto(j, l, busca(j, t.puestas[l])?.modelo);
  });
  const rotas = LUGARES.filter(
    (l) => busca(suyas, t.puestas[l])?.estado === ROTA,
  );
  const va = j.campanas[p.campana];
  const [{ vecino }] = p.rivales;
  const prendas = pierde
    ? [...va.prendas, { tiene: vecino, pieza: pierde }]
    : va.prendas;
  return {
    juego: {
      ...j,
      partida: null,
      ganadas: quedan,
      trompos: j.trompos.map((o) => (o === t ? { ...t, puestas } : o)),
      campanas: { ...j.campanas, [p.campana]: { ...va, prendas } },
    },
    cambio: { ...NADA, pierde, rotas },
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
