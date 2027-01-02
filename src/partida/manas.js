// Las mañas de los siete vecinos (ADR 0029): a qué juega cada quien y con qué
// trompo. Es un estilo encima de la mano del nivel, que dice qué tan bien.
import { MANOS } from "./manos.js";
/** @import { Armado } from "../piezas/catalogo.js" */
/** @import { Mano } from "./manos.js" */

/**
 * @typedef {object} Mana
 * @property {Armado} armado
 * @property {Partial<Mano>} estilo
 * @property {Partial<Mano>} [novato]  lo que cambia en el nivel de bienvenida
 * @property {Partial<Record<keyof typeof MANOS, Partial<Mano>>>} [bolita]  y lo que
 *   cambia en cada nivel con más de dos (ADR 0035)
 */
/** @type {(punta: string, cuerpo: string, cabeza: string) => Armado} */
const trae = (punta, cuerpo, cabeza) => ({ punta, cuerpo, cabeza });

/** Por la clave que trae la ficha de cada vecino. @type {Record<string, Mana>} */
export const MANAS = {
  // Apenas aprende: jala flojito y casi nunca hace nada.
  chicharo: {
    armado: trae("bola", "ancho", "corona"),
    estilo: {
      jalon: [0.42, 0.1],
      madre: 0,
      embiste: "bien",
      reflejo: 0.06,
      osadia: 0.3,
      alcance: [4, 24],
      malicia: 0.004,
      planta: "nunca",
    },
  },
  // Andariego: embiste sin parar, hasta contra un plantado y cayéndose.
  cuete: {
    armado: trae("bola", "alto", "domo"),
    estilo: {
      embiste: "bien",
      pica: "nunca",
      coraje: 4,
      reflejo: 0.13,
      osadia: 0.3,
      alcance: [3, 30],
    },
    // Ligeros, él, Chispa y La Seño embisten rapidísimo (ADR 0037): entre tres
    // novatos casi todo lo sacaban ellos. Ahí jalan más flojito.
    bolita: { novato: { jalon: [0.15, 0.2], reflejo: 0.03 } },
  },
  // Dormilón: se planta y espera. Casi no se quita de una picada.
  clavo: {
    armado: trae("chata", "ancho", "plana"),
    estilo: {
      embiste: "bien",
      planta: "bien",
      pica: "bien",
      madre: 0,
      espera: 10,
      quita: 0,
      paciente: 0.15,
      reflejo: 0.06,
      osadia: 0.2,
      alcance: [5, 24],
      malicia: 0.07,
    },
  },
  // Siempre con madre: mientras le sobra giro no para, y luego se acaba.
  chispa: {
    armado: trae("clavo", "alto", "corona"),
    estilo: {
      embiste: "bien",
      pica: "nunca",
      madre: 1,
      coraje: 12,
      brio: [0.8, 5],
      reflejo: 0.03,
      osadia: 0.35,
      alcance: [5, 24],
    },
    // No siempre le sale con madre, trae menos prisa y se avienta ya ladeada.
    novato: { madre: 0.7, brio: [0.8, 2], osadia: 0.55 },
    // Con tres le sobraba giro: los demás no le pegan y se quedaba al último.
    bolita: {
      novato: { jalon: [0.15, 0.2], madre: 0.1, reflejo: 0.012 },
      aprendiz: { madre: 0.7 },
    },
  },
  // Picadora: guarda la picada para quien está plantado o rajado.
  aguja: {
    armado: trae("clavo", "panzon", "plana"),
    estilo: {
      embiste: "bien",
      pica: "bien",
      guarda: 0.25,
      malicia: 0.6,
      reflejo: 0.02,
      osadia: 0.2,
      alcance: [5, 24],
    },
  },
  // Empuja para afuera; para adentro casi no.
  paloma: {
    armado: trae("bola", "panzon", "domo"),
    estilo: {
      embiste: "bien",
      pica: "bien",
      empuja: [5, 0.2],
      contradice: "orilla",
      reflejo: 0.07,
      osadia: 0.25,
      alcance: [5, 24],
      malicia: 0.015,
    },
  },
  // La jefa: de todo, y contesta casi todo.
  seno: {
    armado: trae("bola", "alto", "plana"),
    estilo: {
      embiste: "bien",
      planta: "bien",
      pica: "bien",
      ojo: 0.97,
      choca: 0.4,
      contradice: "pesado",
      quita: 0.8,
      espera: 6,
      guarda: 1,
      reflejo: 0.035,
      osadia: 0.2,
      alcance: [5, 24],
      malicia: 0.11,
    },
    bolita: { novato: { jalon: [0.15, 0.2], malicia: 0.08 } },
  },
};

/** La mano del nivel, con la maña encima. `n`: cuántos juegan. `paso`: lo
 * que el de la campaña le cambia (ADR 0038).
 * @type {(nivel: keyof typeof MANOS, mana: Mana, n?: number, paso?: Partial<Mano>) => Mano} */
export const conMana = (nivel, { estilo, novato, bolita }, n = 2, paso) => ({
  ...MANOS[nivel],
  ...estilo,
  ...(nivel === "novato" && novato),
  ...(n > 2 && bolita?.[nivel]),
  ...paso,
});
