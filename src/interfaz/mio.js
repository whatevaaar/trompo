// Tu trompo (ADR 0013 y 0032): la ficha dice cómo se llama y cómo está pintado;
// la colección, qué piezas trae.
import { conTrofeos, pinta } from "../piezas/pinta.js";
import { armario } from "./armario.js";
import { guarda } from "./guardado.js";
/** @import { Escenario } from "../piezas/escenarios.js" */
/** @import { Reglas } from "./armario.js" */
/** @import { Bolita } from "../piezas/trofeos.js" */
/** @import { Eleccion } from "./opciones.js" */

// En la Azotea no se juega de a tres (ADR 0036).
const DE_A_DOS = "Aquí solo de a dos";

/** @param {Eleccion} elige @param {number} semilla  la de su pinta
 * @param {Reglas & { enBolita: (lugar: string) => boolean }} reglas */
export function tuTrompo(elige, semilla, reglas) {
  const suyo = armario(reglas);
  /** Cómo se veía la última vez que se preguntó. */
  let [pintado, armado] = ["", ""];
  /** La bolita: si se ofrece y, donde no se puede, por qué. @returns {Bolita} */
  const bolita = () => ({
    hay: suyo.conBolita(),
    falta: reglas.enBolita(elige.de("lugar")) ? "" : DE_A_DOS,
  });
  return {
    armario: suyo,
    bolita,
    pinta() {
      const p = pinta(semilla);
      const nombre = elige.nombre() || p.nombre;
      return conTrofeos({ ...p, nombre }, suyo.pintas());
    },
    /** @type {(otra: number) => void} */
    repinta: (otra) => void (semilla = otra),
    /** Qué le cambió desde la última vez: lo pintado, o algo de cómo está. */
    cambio() {
      const antes = [pintado, armado];
      pintado = JSON.stringify(this.pinta());
      armado = JSON.stringify([pintado, suyo.armado(), suyo.dano()]);
      return { pinta: pintado !== antes[0], algo: armado !== antes[1] };
    },
    /** Lo escogido, como lo pinta la caja de cerillos. */
    puesto() {
      const { nombre, colores } = this.pinta();
      return {
        ...suyo.armado(),
        mano: elige.de("mano"),
        rival: elige.de("rival"),
        va: elige.de("va"),
        lugar: /** @type {Escenario} */ (elige.de("lugar")),
        nombre,
        base: colores.base,
        cajon: suyo.cajon(),
        devis: suyo.devis(),
        bolita: bolita(),
      };
    },
    /** La ficha: con quién y dónde juegas, y cómo es. → el nombre de su pinta. */
    guarda() {
      const piezas = suyo.respaldo();
      const puesto = { ...elige.todo(), ...piezas };
      guarda({ semilla, nombre: elige.nombre(), elige: puesto });
      return pinta(semilla).nombre;
    },
  };
}
/** @typedef {ReturnType<typeof tuTrompo>} Mio */
