// Tu trompo, el que traes (ADR 0039): cómo se llama, cómo está pintado y qué le
// cambió. Lo demás de tus trompos, para la caja.
import {
  CAJA,
  activo,
  armadoDe,
  danoDe,
  elTuyo,
  enreda,
  escoge,
  mueve,
  nombra,
  repinta,
} from "../piezas/juego.js";
import { sePinta } from "../piezas/familias.js";
import { paraDibujar } from "../piezas/pintado.js";
import { pintaDeTrompo, sellosDe } from "../piezas/sello.js";
import { armario } from "./armario.js";
/** @import { Escenario } from "../piezas/escenarios.js" */
/** @import { Juego, Trompo } from "../piezas/juego.js" */
/** @import { Cambios } from "../piezas/pintado.js" */
/** @import { Archivo } from "./archivo.js" */

/** Izquierda o derecha. @typedef {-1 | 1} Giro */
const HUECO = -1;
/** @param {Archivo} archivo @param {() => Escenario} lugar  el que se ve */
export function tuTrompo(archivo, lugar) {
  const suyo = armario(archivo);
  const t = () => activo(archivo.juego());
  /** Cómo se veía la última vez que se preguntó. */
  let [pintado, armado] = ["", ""];
  /** @type {(accion: (j: Juego, id: string) => ReturnType<typeof nombra>) => boolean} */
  const haz = (accion) => archivo.haz((j) => accion(j, activo(j).id)).ok;
  const como = (/** @type {Juego} */ j, /** @type {Trompo} */ t) => ({
    pinta: pintaDeTrompo(t),
    armado: armadoDe(j, t),
    dano: danoDe(j, t),
    sellos: sellosDe(j, t),
  });
  return {
    armario: suyo,
    pinta: () => pintaDeTrompo(t()),
    /** Hacia dónde lo jalaste la última vez (ADR 0043). @type {() => Giro} */
    lado: () => (t().mano === "zurda" ? -1 : 1),
    /** El que le pusiste; vacío, el de su pinta. */
    nombre: () => t().nombre,
    /** Cómo se llama si no le pones otro. */
    deSuyo: () =>
      sePinta(t())
        ? paraDibujar(t().pinta).nombre
        : pintaDeTrompo({ ...t(), nombre: "" }).nombre,
    /** Si su pintura se puede cambiar. */
    sePinta: () => sePinta(t()),
    /** → si cambió. @type {(nombre: string) => boolean} */
    nombra(nombre) {
      const antes = t().nombre;
      haz((j, id) => nombra(j, id, nombre));
      return t().nombre !== antes;
    },
    /** @type {(lado: Giro) => boolean} */
    enreda: (lado) =>
      haz((j, id) => enreda(j, id, lado < 0 ? "zurda" : "derecha")),
    /** → si se pudo. @type {(cambios: Cambios) => boolean} */
    repinta: (cambios) => haz((j, id) => repinta(j, id, cambios)),
    /** Qué le cambió desde la última vez: lo pintado, o algo de cómo está. */
    cambio() {
      const antes = [pintado, armado];
      pintado = JSON.stringify(this.pinta());
      armado = JSON.stringify([
        pintado,
        suyo.armado(),
        suyo.dano(),
        suyo.sellos(),
      ]);
      return { pinta: pintado !== antes[0], algo: armado !== antes[1] };
    },
    /** Como lo pinta el menú. */
    puesto() {
      const { nombre, colores } = this.pinta();
      return {
        mano: t().mano,
        lugar: lugar(),
        nombre,
        base: colores.base,
      };
    },
    // --- Los demás ---
    cuantos: () => archivo.juego().trompos.length,
    /** Todos, como se ven. */
    todos() {
      const j = archivo.juego();
      return j.trompos.map((t) => como(j, t));
    },
    /** Lo que de ellos dice la caja. */
    enCaja() {
      const j = archivo.juego();
      return j.trompos.map((t) => ({
        nombre: pintaDeTrompo(t).nombre,
        armado: armadoDe(j, t),
        dano: danoDe(j, t),
        activo: t.id === j.activo,
      }));
    },
    /** Cuál va en cada lugar, por su número entre los tuyos. Las muestras de antes ya
     * no se enseñan. */
    orden() {
      const { caja, trompos } = archivo.juego();
      return Array.from({ length: CAJA }, (_, i) =>
        caja[i] ? trompos.findIndex((t) => t.id === caja[i]) : HUECO,
      );
    },
    /** → si quedó guardado. @type {(i: number, k: number) => boolean} */
    mueve(i, k) {
      const r = archivo.haz((j) => mueve(j, i, k));
      return r.ok && r.guardado;
    },
    /** Juegas con ése. → si se pudo. @type {(cual: number) => boolean} */
    usa: (cual) => archivo.haz((j) => escoge(j, j.trompos[cual]?.id ?? "")).ok,
    /** El que se arma. → si se pudo. */
    elMio: () => archivo.haz((j) => escoge(j, elTuyo(j).id)).ok,
    /** El que sigue. */
    otro() {
      const { trompos } = archivo.juego();
      return this.usa((trompos.indexOf(t()) + 1) % trompos.length);
    },
  };
}
/** @typedef {ReturnType<typeof tuTrompo>} Mio */
