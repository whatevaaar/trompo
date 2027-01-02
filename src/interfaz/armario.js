// Las piezas de tu trompo en el taller (ADR 0032 y 0039): qué tienes, qué traes
// puesto y por qué algo no se puede. Todo sale del juego guardado, que se vuelve a
// leer antes de cada acción.
import { CUADRA } from "../piezas/campanas.js";
import { LUGARES } from "../piezas/catalogo.js";
import { idInicial, porLugar } from "../piezas/coleccion.js";
import { ROTA } from "../piezas/estados.js";
import {
  activo,
  armadoDe,
  busca,
  danoDe,
  dondeAnda,
  inicialesDe,
  pon,
  puestas,
  seApuesta,
} from "../piezas/juego.js";
import { pintaDeTrompo } from "../piezas/sello.js";
import { VECINOS, valorDe } from "../piezas/trofeos.js";
/** @import { Lugar } from "../piezas/catalogo.js" */
/** @import { Ejemplar, Estados } from "../piezas/coleccion.js" */
/** @import { Archivo } from "./archivo.js" */

const O = { punta: "a", cuerpo: "o", cabeza: "a" };
/** «Don Clavo», o «Chispa y La Seño». @type {(quienes: string[]) => string} */
export const seLlaman = (quienes) => quienes.map((q) => VECINOS[q]).join(" y ");

/** @param {Pick<Archivo, "juego" | "haz">} archivo */
export function armario(archivo) {
  /** La que tocaste. */
  let mira = "";
  let dice = "";
  const { juego } = archivo;
  const suyo = () => activo(juego());
  /** @type {(lugar: Lugar, valor: string) => string} */
  const idDe = (lugar, valor) =>
    busca(juego(), valor)?.id ?? idInicial(lugar, valor);
  const trae = (/** @type {string} */ id) =>
    Object.values(suyo().puestas).includes(id);

  /** Lo que no deja mover nada. */
  function aMedias() {
    const { partida } = juego();
    return partida
      ? `Primero acaba con ${seLlaman(partida.rivales.map((r) => r.vecino))}`
      : "";
  }
  /** Lo que se quedó algún vecino. */
  function prestada() {
    const [p] = juego().campanas[CUADRA].prendas;
    return p ? `${VECINOS[p.tiene]} tiene tu ${p.pieza.lugar}: gánale` : "";
  }
  /** @type {(e: Ejemplar | undefined) => string} */
  function explica(e) {
    if (!e) return prestada();
    const otro = e.inicial ? undefined : dondeAnda(juego(), e.id);
    if (otro && otro.id !== suyo().id)
      return `La trae ${pintaDeTrompo(otro).nombre}`;
    if (e.estado === ROTA)
      return `Está rot${O[e.lugar]}: se compone cuando ganes`;
    return e.estado ? "Se compone cuando ganes" : "";
  }
  return {
    /** Se abrió el cajón: nada queda escogido. */
    abre() {
      mira = "";
      dice = aMedias() || prestada();
    },
    /** Si hay una partida a medias, nada se mueve, y dice por qué. */
    detenida() {
      dice = aMedias();
      return !!dice;
    },
    armado: () => armadoDe(juego(), suyo()),
    /** Cómo está cada pieza puesta; nada, si todo está sano.
     * @returns {Estados | undefined} */
    dano() {
      const estados = danoDe(juego(), suyo());
      return LUGARES.some((l) => estados[l]) ? estados : undefined;
    },
    /** La trae puesta. @type {(lugar: Lugar, valor: string) => boolean} */
    trae: (lugar, valor) => trae(idDe(lugar, valor)),
    /** La tocó: dice lo que hay que saber. @type {(lugar: Lugar, valor: string) => void} */
    toca(lugar, valor) {
      mira = idDe(lugar, valor);
      dice = aMedias() || explica(busca(juego(), mira));
    },
    /** Se la pone. → si se pudo. @type {(lugar: Lugar, valor: string) => boolean} */
    pon(lugar, valor) {
      const id = idDe(lugar, valor);
      const ya = archivo.haz((j) => pon(j, activo(j).id, lugar, id)).ok;
      this.toca(lugar, valor);
      return ya;
    },
    /** La que se tocó, como se llama su botón. */
    mirada() {
      const e = busca(juego(), mira);
      return e ? `${e.lugar}:${valorDe(e)}` : "";
    },
    /** Lo que se ve en el cajón. */
    cajon() {
      const j = juego();
      return {
        puestas: porLugar((l) => {
          const e = busca(j, suyo().puestas[l]);
          return e ? valorDe(e) : "";
        }),
        iniciales: porLugar((l) =>
          inicialesDe(j)
            .filter((e) => e.lugar === l)
            .map((e) => e.modelo),
        ),
        ganadas: j.ganadas,
        mirada: busca(j, mira) ?? null,
        dice,
      };
    },
    /** Si trae algo que apostar, o lo tiene guardado. */
    conQueApostar: () => ({
      puesta: puestas(juego(), suyo()).some(seApuesta),
      hay: juego().ganadas.some((e) => seApuesta(e) && e.estado !== ROTA),
    }),
  };
}
/** @typedef {ReturnType<typeof armario>} Armario */
/** @typedef {ReturnType<Armario["cajon"]>} Cajon */
