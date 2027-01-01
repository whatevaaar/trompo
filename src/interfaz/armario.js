// Lo que es tuyo, lo que traes puesto y el taller (ADR 0032). Manda la colección
// guardada: se vuelve a leer antes de cada acción, porque otra pestaña pudo
// cambiarla. Si no se puede guardar, se juega con lo que hay en la memoria.
import { LUGARES } from "../piezas/catalogo.js";
import {
  armadoDe,
  busca,
  idInicial,
  pon,
  porLugar,
  puestas,
} from "../piezas/coleccion.js";
import { ROTA } from "../piezas/estados.js";
import { pintasPuestas, valorDe, VECINOS } from "../piezas/trofeos.js";
import {
  guardaColeccion,
  recuerda,
  recuerdaColeccion,
  sabeDelCajon,
} from "./guardado.js";
/** @import { Lugar } from "../piezas/catalogo.js" */
/** @import { Coleccion, Ejemplar, Resultado } from "../piezas/coleccion.js" */
/** @import { Banca, Cajon, Devis } from "../piezas/trofeos.js" */

/**
 * @typedef {object} Reglas  las del taller: viven en `src/partida/`
 * @property {(e: Ejemplar) => number} precio
 * @property {(c: Coleccion, id: string) => Ejemplar[]} pagos
 * @property {(c: Coleccion, id: string, pago: string[]) => Resultado} repara
 */

/** Cómo se cuentan, y cómo se dice según la pieza. */
const DICE = {
  punta: { una: "punta", varias: "puntas", o: "a" },
  cuerpo: { una: "cuerpo", varias: "cuerpos", o: "o" },
  cabeza: { una: "cabeza", varias: "cabezas", o: "a" },
};
/** «2 puntas repetidas». @type {(l: Lugar, n: number) => string} */
export const repetidas = (l, n) => {
  const { una, varias, o } = DICE[l];
  return n === 1 ? `1 ${una} repetid${o}` : `${n} ${varias} repetid${o}s`;
};
/** Lo que no deja mover nada. @type {(c: Coleccion) => string} */
const enReta = ({ reta }) =>
  reta ? `Primero tu reta con ${VECINOS[reta.rival.vecino]}` : "";
const SIN_GANADA = {
  // No trae ninguna puesta; o ya no le queda ninguna que sirva.
  puesta: "Ponte una pieza ganada",
  util: "Gana una de a mentís",
  llena: "Primero haz lugar en tu caja",
};
const YA_NO = "Esa ya no la tienes";

/** @param {Reglas} reglas */
export function armario({ precio, pagos, repara }) {
  // Lo del taller de antes vivía en la ficha: se pasa a la colección, y la ficha
  // lo conserva hasta que ya quedó guardado.
  const { punta, cuerpo, cabeza } = recuerda()?.elige ?? {};
  const deAntes = Object.fromEntries(
    Object.entries({ punta, cuerpo, cabeza }).filter(([, v]) => v),
  );
  const { coleccion, aviso } = recuerdaColeccion();
  let c = coleccion;
  let seGuarda = guardaColeccion(c);
  /** La dañada que se escogió, y con cuáles se va a pagar. */
  let mira = "";
  /** @type {string[]} */
  let van = [];
  let paga = false;
  let dice = "";

  const lee = () => {
    if (seGuarda) c = recuerdaColeccion().coleccion;
    return c;
  };
  /** Hace algo con lo último que se guardó. → si se pudo.
   * @type {(accion: (c: Coleccion) => Resultado) => boolean} */
  function haz(accion) {
    const r = accion(lee());
    if (!r.ok) {
      dice = r.motivo === "hay-reta" ? enReta(c) : YA_NO;
      mira = "";
      return false;
    }
    c = r.coleccion;
    seGuarda = guardaColeccion(c);
    return true;
  }
  /** @type {(lugar: Lugar, valor: string) => string} */
  const idDe = (lugar, valor) => busca(c, valor)?.id ?? idInicial(lugar, valor);

  /** @returns {Banca | null} */
  function banca() {
    const pieza = busca(c, mira);
    if (!pieza?.estado) return null;
    const piden = precio(pieza);
    const sirven = c.reta ? [] : pagos(c, mira);
    van = van.filter((id) => sirven.some((e) => e.id === id));
    return { pieza, piden, sirven, van, alcanza: sirven.length >= piden };
  }
  /** Lo que hay que saber de la que se escogió. */
  function explica() {
    const b = banca();
    if (!b) return enReta(c);
    const { lugar, estado } = b.pieza;
    const faltan = b.piden - b.sirven.length;
    if (c.reta) return enReta(c);
    if (faltan > 0)
      return `Te falta${faltan > 1 ? "n" : ""} ${repetidas(lugar, faltan)}`;
    return estado === ROTA ? `Está rot${DICE[lugar].o}: así no se pone` : "";
  }
  return {
    /** Vuelve a leer: se abrió el cajón. Nada queda escogido. */
    abre() {
      lee();
      [mira, van, paga, dice] = ["", [], false, enReta(c)];
    },
    lee,
    /** Lo de la apuesta: solo vale si quedó guardado. → null, si no se pudo.
     * @type {(accion: (c: Coleccion) => Resultado) => Resultado | null} */
    fija(accion) {
      if (!seGuarda) return null;
      const r = accion(lee());
      if (!r.ok) return r;
      if (!guardaColeccion(r.coleccion)) return null;
      c = r.coleccion;
      return r;
    },
    /** Si hay una reta pendiente, nada se mueve, y dice por qué. */
    detenida() {
      dice = enReta(lee());
      return !!c.reta;
    },
    /** De a devis: si se ofrece y, si no se puede, por qué. Se ofrece desde la
     * primera pieza que ganaste. @returns {Devis} */
    devis() {
      const espera = c.reta ? VECINOS[c.reta.rival.vecino] : "";
      const hay = seGuarda && c.sigue > 1;
      let falta = "";
      if (c.espera.length) falta = SIN_GANADA.llena;
      else if (puestas(c).every((e) => e.inicial))
        falta = c.ganadas.some((e) => e.estado !== ROTA)
          ? SIN_GANADA.puesta
          : SIN_GANADA.util;
      return { hay, falta, espera, dano: puestas(c).some((e) => e.estado) };
    },
    /** La bolita no apuesta nada, pero espera a tu primera pieza para no cargar al
     * que empieza. Si no hay dónde guardar, esa no llega: se ofrece de una vez. */
    conBolita: () => (seGuarda ? c.sigue > 1 : aviso !== "futura"),
    /** La última que ganaste, si todavía no sabe dónde quedan: así se llama su
     * botón. */
    estrena() {
      const e = [...c.ganadas, ...c.espera].at(-1);
      if (!e || sabeDelCajon.recuerda()) return "";
      dice = "Tu pieza ganada está en Tu trompo";
      return `${e.lugar}:${valorDe(e)}`;
    },
    armado: () => armadoDe(c),
    /** Las pintas de las ganadas que traes. */
    pintas: () => pintasPuestas(c),
    /** Cómo está cada pieza puesta; nada, si todo está sano.
     * @returns {Record<Lugar, number> | undefined} */
    dano() {
      const estados = puestas(c).map((e) => e.estado);
      return estados.some(Boolean)
        ? porLugar((l) => estados[LUGARES.indexOf(l)])
        : undefined;
    },
    /** La trae puesta. @type {(lugar: Lugar, valor: string) => boolean} */
    trae: (lugar, valor) => c.puestas[lugar] === idDe(lugar, valor),
    /** La escogió: si está dañada, se puede reparar.
     * @type {(lugar: Lugar, valor: string) => void} */
    toca(lugar, valor) {
      lee();
      mira = idDe(lugar, valor);
      van = [];
      dice = explica();
    },
    /** Se la pone. → si se pudo. @type {(lugar: Lugar, valor: string) => boolean} */
    pon(lugar, valor) {
      const ya = haz((c) =>
        pon(c, lugar, busca(c, valor)?.id ?? idInicial(lugar, valor)),
      );
      if (ya) this.toca(lugar, valor);
      return ya;
    },
    /** Empieza a pagar. → si alcanza. */
    empieza() {
      lee();
      van = [];
      dice = explica();
      paga = !!banca()?.alcanza;
      if (paga) dice = "";
      return paga;
    },
    deja() {
      if (!paga) return;
      paga = false;
      van = [];
      dice = explica();
    },
    /** La pone o la quita del pago. Si ya estaban completas, sale la primera.
     * @type {(id: string) => void} */
    aparta(id) {
      const piden = banca()?.piden ?? 0;
      if (van.includes(id)) van = van.filter((v) => v !== id);
      else van = [...van, id].slice(-piden);
    },
    /** Paga con las que escogiste. → si ya acabó: quedó reparada, o ya no se
     * puede. Con menos de las que son no pasa nada. */
    paga() {
      const b = banca();
      if (!b || van.length !== b.piden) return false;
      const [cual, con] = [mira, van];
      paga = false;
      van = [];
      if (haz((c) => repara(c, cual, con)))
        dice = `¡Quedó como nuev${DICE[b.pieza.lugar].o}!`;
      return true;
    },
    /** La que se escogió, como se llama su botón. */
    mirada() {
      const e = busca(c, mira);
      return e ? `${e.lugar}:${valorDe(e)}` : "";
    },
    /** Lo que se ve en el cajón. @returns {Cajon} */
    cajon: () => ({
      puestas: porLugar((l) => {
        const e = busca(c, c.puestas[l]);
        return e ? valorDe(e) : "";
      }),
      ganadas: c.ganadas,
      banca: banca(),
      paga,
      dice,
    }),
    /** Lo que la ficha tiene que conservar mientras la colección no se guarde. */
    respaldo: () => (seGuarda ? {} : deAntes),
  };
}
/** @typedef {ReturnType<typeof armario>} Armario */
