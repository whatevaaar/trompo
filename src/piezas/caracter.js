// Qué hace distinta a cada pieza (ADR 0042), para decirlo en el taller. Son medidas, no
// reglas: la física no lee nada de aquí.
//
// PROVISIONAL: los valores son los de la física de hoy, tomados de la propuesta de
// diseño (1 ene 2027). Cuando cierre la medición nueva se cambian aquí y en ningún otro
// lado: los números de `CARACTER`, las orillas de `MEDIDAS` y, si cambió, `dice`.
/** @import { Lugar } from "./catalogo.js" */

/**
 * @typedef {"camina" | "ladea" | "avientan" | "marcan"} Medida
 * @typedef {object} ComoSeLee
 * @property {string} rotulo   junto a su cuerda
 * @property {[number, number]} entre  los valores de las dos orillas de la cuerda
 * @property {string} mas      qué se dice si la nueva tiene más
 * @property {string} menos    y si tiene menos
 * @property {-1 | 0 | 1} conviene  1, más es mejor; -1, menos; 0, según cómo juegues
 *
 * @typedef {object} Caracter
 * @property {string} dice  la pieza, en una frase corta
 * @property {Partial<Record<Medida, number>>} mide  solo lo medido. Vacío: no cambia
 *   cómo juega
 */
/** En este orden se enseñan. @type {Record<Medida, ComoSeLee>} */
export const MEDIDAS = {
  // Cuánto recorre solo en 8 s (cm).
  camina: {
    rotulo: "Camina",
    entre: [40, 220],
    mas: "camina más",
    menos: "camina menos",
    conviene: 0,
  },
  // Qué tan fácil se ladea: 1, casi nada; 2, en medio; 3, fácil.
  ladea: {
    rotulo: "Se ladea",
    entre: [0.5, 3.5],
    mas: "se ladea más fácil",
    menos: "se ladea menos",
    conviene: -1,
  },
  // Cuánto lo mueve el mismo golpe (cm).
  avientan: {
    rotulo: "Lo avientan",
    entre: [11, 22],
    mas: "los golpes lo avientan más",
    menos: "los golpes lo avientan menos",
    conviene: -1,
  },
  // Cuántas veces más lo marcan al picarlo, contra el que menos.
  marcan: {
    rotulo: "Lo marcan",
    entre: [0.5, 3.5],
    mas: "se daña más si lo pican",
    menos: "se daña menos si lo pican",
    conviene: -1,
  },
};
/** @type {Record<Lugar, Record<string, Caracter>>} */
export const CARACTER = {
  punta: {
    clavo: {
      dice: "Casi no camina y se ladea fácil.",
      mide: { camina: 73, ladea: 3, marcan: 3 },
    },
    bola: {
      dice: "Ni muy quieta ni muy paseadora.",
      mide: { camina: 104, ladea: 2, marcan: 1 },
    },
    chata: {
      dice: "Pasea mucho y casi no se ladea.",
      mide: { camina: 194, ladea: 1, marcan: 1 },
    },
  },
  cuerpo: {
    // Del panzón solo se sabe que va en medio.
    panzon: {
      dice: "Los golpes ni lo avientan mucho ni poco.",
      mide: { avientan: 16.5, marcan: 2 },
    },
    alto: {
      dice: "Los golpes lo mueven poco.",
      mide: { avientan: 14, marcan: 1 },
    },
    ancho: {
      dice: "Los golpes lo avientan lejos.",
      mide: { avientan: 19, marcan: 3 },
    },
  },
  // Las tres juegan igual: no se les midió diferencia.
  cabeza: {
    domo: { dice: "Redondita. Es puro adorno.", mide: {} },
    plana: { dice: "Lisa. Es puro adorno.", mide: {} },
    corona: { dice: "Hundida. Es puro adorno.", mide: {} },
  },
};

// Lo que se tienen que separar dos marcas (partes de la cuerda) para decirlo.
const SE_NOTA = 0.1;
/** Dónde cae ese valor en su cuerda, de 0 a 1. @type {(m: Medida, valor: number) => number} */
export function enCuerda(m, valor) {
  const [a, b] = MEDIDAS[m].entre;
  return Math.min(1, Math.max(0, (valor - a) / (b - a)));
}
/** Las medidas de una, o de dos para compararlas. `de`: la que traes.
 * @type {(lugar: Lugar, de: string, a: string) => { medida: Medida, de: number, a: number }[]} */
export function compara(lugar, de, a) {
  const [x, y] = [de, a].map((m) => CARACTER[lugar][m].mide);
  return /** @type {Medida[]} */ (Object.keys(MEDIDAS)).flatMap((medida) => {
    const [vx, vy] = [x[medida], y[medida]];
    if (vx === undefined || vy === undefined) return [];
    return [{ medida, de: enCuerda(medida, vx), a: enCuerda(medida, vy) }];
  });
}
/** @type {(frase: string) => string} */
const mayuscula = (frase) => frase.charAt(0).toUpperCase() + frase.slice(1);
/** Qué cambia si cambias una por la otra: primero lo que conviene, luego el pero.
 * @type {(lugar: Lugar, de: string, a: string) => string} */
export function queCambia(lugar, de, a) {
  const suyas = compara(lugar, de, a);
  if (de === a) return "Juega igual: solo cambia el sello.";
  if (!suyas.length) return "Solo cambia cómo se ve: juega igual.";
  const notan = suyas.filter((s) => Math.abs(s.a - s.de) >= SE_NOTA);
  if (!notan.length) return "Casi no se siente la diferencia.";
  /** @type {(s: typeof suyas[0]) => number} */
  const bien = (s) => Math.sign(s.a - s.de) * MEDIDAS[s.medida].conviene;
  /** @type {(cuales: typeof suyas) => string} */
  const junta = (cuales) =>
    cuales
      .map((s) => MEDIDAS[s.medida][s.a > s.de ? "mas" : "menos"])
      .join(", ")
      .replace(/, ([^,]+)$/, " y $1");
  const buenas = junta(notan.filter((s) => bien(s) >= 0));
  const malas = junta(notan.filter((s) => bien(s) < 0));
  if (!buenas || !malas) return `${mayuscula(buenas || malas)}.`;
  return `${mayuscula(buenas)}. Pero ${malas}.`;
}
