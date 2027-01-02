// «Échalo» en el taller (ADR 0042): el trompo que estás armando, solo, con la física de
// verdad y el mismo tiro siempre. Así lo que camina y lo que se ladea es lo suyo, y se
// puede comparar con otro.
import { giro, inclina, trompo } from "../fisica/cuerpo.js";
import { mundo, paso } from "../fisica/mundo.js";
import { armar } from "../piezas/catalogo.js";
import { lanza } from "./lanzar.js";
/** @import { Vec } from "../base/vec.js" */
/** @import { Armado } from "../piezas/catalogo.js" */
/** Cómo se ve en ese momento. @typedef {{ pos: Vec, eje: Vec, fase: number, giro: number }} Pose */

// Un buen jalón, a medio ruedo, sin azar.
const TIRO = { x: 0, z: 0, fuerza: 0.35, jalon: 0.6, ladeo: 0.6 };
const PUESTO = { x: 0, z: 1 };
// Lo que tarda en caer y lo que se ve (s).
const CAE = 0.66;
const DURA = 8;
// Ya se está cayendo (rad): hasta ahí.
const CAIDO = 0.62;
// Cuánto de lo que camina se ve, y hasta dónde (cm): el ruedo entero no cabe en el sol.
const CABE = { escala: 0.24, hasta: 1.9 };

/** Cerca del centro, parejo; hacia la orilla, cada vez menos.
 * @type {(cm: number) => number} */
const achica = (cm) => CABE.hasta * Math.tanh((cm * CABE.escala) / CABE.hasta);
/** @type {(armado: Armado, zurda: boolean) => { avanza: (dt: number) => Pose | null }} */
export function prueba(armado, zurda) {
  const t = trompo(armar(armado));
  const m = mundo([t]);
  lanza(t, { ...TIRO, mano: zurda ? -1 : 1 }, PUESTO);
  /** @type {(hasta: number) => void} */
  const corre = (hasta) => {
    while (m.t < hasta) paso(m);
  };
  corre(CAE);
  const de = { x: t.pos.x, z: t.pos.z };
  return {
    /** → cómo va; nada, si ya acabó. */
    avanza(dt) {
      corre(m.t + dt);
      if (m.t > CAE + DURA || inclina(t) > CAIDO) return null;
      const { eje, forma } = t;
      const [x, z] = [achica(t.pos.x - de.x), achica(t.pos.z - de.z)];
      return {
        eje,
        // Parado en su punta: el ruedo está hondo y aquí no.
        pos: {
          x: x + eje.x * forma.cm,
          y: eje.y * forma.cm,
          z: z + eje.z * forma.cm,
        },
        fase: t.fase,
        giro: giro(t),
      };
    },
  };
}
