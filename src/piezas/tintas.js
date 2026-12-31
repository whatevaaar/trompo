// Las cuatro tintas de la caja de cerillos (docs/estetica/patio-dibujado.md).
// `azul` es también la tinta del contorno: nunca se usa para un nombre.
export const TINTAS = {
  rojo: "#cf2430",
  azul: "#244a9c",
  oro: "#f4b02c",
  papel: "#f8e9cb",
};
/** Contornos, sombras de las letras y rayas. */
export const TINTA = "#14265c";

// --- La paleta «Lotería» -----------------------------------------------------
// Con ella se pinta la caja de cerillos del menú (ADR 0025). Los nombres son los
// de siempre en tres tonos, y no cambian cuando la use el resto del juego.
/** @typedef {{ sombra: string, base: string, luz: string }} Escala */
export const rojo = { sombra: "#8f1626", base: "#c9202d", luz: "#f0604a" };
export const azul = { sombra: "#1b4a9c", base: "#2765c4", luz: "#8fb8ee" };
export const oro = { sombra: "#9c5414", base: "#f4b02c", luz: "#ffd978" };
export const papel = { sombra: "#d9a56c", base: "#f8e9cb", luz: "#fff6e2" };
export const tinta = { sombra: "#0b1438", base: "#14205a", luz: "#46558f" };
export const nopal = { sombra: "#174f38", base: "#23754c", luz: "#9ad3a6" };
export const rosa = { sombra: "#8c1650", base: "#c4216d", luz: "#f48fb8" };
export const turquesa = { sombra: "#0a4d56", base: "#0e7079", luz: "#7fd3cf" };

/** El oficio de cada tinta: un color dice siempre lo mismo. */
export const OFICIOS = {
  juega: rojo.base,
  mio: azul.sombra,
  rival: rosa.base,
  puesto: oro.base,
  peligro: rojo.sombra,
  fondo: papel.base,
  texto: tinta.base,
  lugar: nopal.base,
  tesoro: turquesa.base,
};

// Un canal: dónde empieza cada uno en «#rrggbb».
const HEX = 16;
const CANALES = [1, 3, 5];
const CUARTOS = 4;
/** `n` cuartos de `b` sobre `a`. @type {(a: string, b: string, n: number) => string} */
function mezcla(a, b, n) {
  /** @type {(c: string, i: number) => number} */
  const canal = (c, i) => parseInt(c.slice(i, i + 2), HEX);
  const suma = CANALES.map((i) => {
    const v = canal(a, i) + ((canal(b, i) - canal(a, i)) * n) / CUARTOS;
    return Math.round(v).toString(HEX).padStart(2, "0");
  });
  return `#${suma.join("")}`;
}
/** Un cuarto de `b` sobre `a`. @type {(a: string, b: string) => string} */
export const cuarto = (a, b) => mezcla(a, b, 1);
/** Mitad y mitad. @type {(a: string, b: string) => string} */
export const medio = (a, b) => mezcla(a, b, 2);
