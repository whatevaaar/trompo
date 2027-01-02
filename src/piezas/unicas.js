// Las piezas de los trompos de los vecinos (ADR 0048). No están en el catálogo del
// taller: nacieron con su trompo y no se pasan a otro. Mismas unidades que
// `catalogo.js`.
/** @import { Cabeza, Cuerpo, Punta } from "./catalogo.js" */

/** @type {{ punta: Record<string, Punta>, cuerpo: Record<string, Cuerpo>, cabeza: Record<string, Cabeza> }} */
export const UNICAS = {
  punta: {
    // Gasta mucho giro: brinca, pero se cansa pronto.
    grillo: {
      id: "grillo",
      masa: 5,
      largo: 1.3,
      radio: 0.3,
      huella: 0.15,
      roce: 0.2,
    },
    yunque: {
      id: "yunque",
      masa: 14,
      largo: 0.9,
      radio: 0.94,
      huella: 0.062,
      roce: 0.45,
    },
  },
  cuerpo: {
    // Pesa la mitad que el común: sale el doble de rápido y el doble lo avientan.
    grillo: {
      id: "grillo",
      masa: 28,
      radio: 2.2,
      centro: 2,
      cm: 1.65,
      giro: 0.5,
      vuelco: 0.45,
    },
    // Pesa el doble que el común, y casi todo abajo: no hay quien lo mueva.
    yunque: {
      id: "yunque",
      masa: 135,
      radio: 3,
      centro: 2.5,
      cm: 1.4,
      giro: 0.42,
      vuelco: 0.34,
    },
  },
  cabeza: {},
};
