// Cómo se compara una pieza con otra en el taller (ADR 0042). Las cifras y lo que dice
// cada una son de `caracter.js` (ADR 0037): aquí solo está cómo se leen juntas.
import { MEDIDAS, diceDe, medidasDe } from "./caracter.js";
/** @import { Lugar } from "./catalogo.js" */

/**
 * @typedef {object} Cambio
 * @property {string} mas    qué se dice si la nueva tiene más
 * @property {string} menos  y si tiene menos
 * @property {-1 | 0 | 1} conviene  1, más es mejor; -1, menos; 0, según cómo juegues
 */
/** Lo que entra en la frase. Lo demás solo se ve en su cuerda.
 * @type {Record<Lugar, Record<string, Cambio>>} */
export const CAMBIOS = {
  punta: {
    camina: { mas: "se pasea más", menos: "se pasea menos", conviene: 0 },
    inclina: { mas: "se ladea más", menos: "se ladea menos", conviene: -1 },
  },
  cuerpo: {
    sale: {
      mas: "embiste más rápido",
      menos: "embiste más lento",
      conviene: 1,
    },
    golpean: {
      mas: "los golpes lo avientan más",
      menos: "los golpes lo avientan menos",
      conviene: -1,
    },
  },
  cabeza: {},
};
// Lo que se tienen que separar (partes de la que más tiene) para decirlo.
const SE_NOTA = 0.08;
/** Las medidas de la que traes y de la nueva, de 0 a 1: 1 es la que más tiene de su
 * lugar. @type {(lugar: Lugar, de: string, a: string) => { id: string, rotulo: string, de: number, a: number }[]} */
export function compara(lugar, de, a) {
  const nuevas = medidasDe(lugar, a);
  return medidasDe(lugar, de).map(({ id, rotulo, parte }, i) => ({
    id,
    // «Embiste a 181 cm/s»: en la cuerda no va el número.
    rotulo: rotulo.replace(/ a$/, ""),
    de: parte,
    a: nuevas[i].parte,
  }));
}
/** @type {(frase: string) => string} */
const mayuscula = (frase) => frase.charAt(0).toUpperCase() + frase.slice(1);
/** Qué cambia si cambias una por la otra: primero lo que conviene, luego el pero.
 * @type {(lugar: Lugar, de: string, a: string) => string} */
export function queCambia(lugar, de, a) {
  if (de === a) return "Juega igual: solo cambia el sello.";
  if (!Object.keys(MEDIDAS[lugar]).length) return diceDe(lugar, a);
  const van = compara(lugar, de, a).flatMap((m) => {
    const cambio = CAMBIOS[lugar][m.id];
    if (!cambio || Math.abs(m.a - m.de) < SE_NOTA) return [];
    const dice = m.a > m.de ? cambio.mas : cambio.menos;
    return [{ dice, bien: Math.sign(m.a - m.de) * cambio.conviene >= 0 }];
  });
  if (!van.length) return "Casi no se siente la diferencia.";
  /** @type {(bien: boolean) => string} */
  const junta = (bien) =>
    van.flatMap((v) => (v.bien === bien ? v.dice : [])).join(" y ");
  const [buenas, malas] = [junta(true), junta(false)];
  if (!buenas || !malas) return `${mayuscula(buenas || malas)}.`;
  return `${mayuscula(buenas)}. Pero ${malas}.`;
}
