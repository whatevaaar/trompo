// La azotea: una losa sin bordo a media altura (ADR 0026), las casas de junto
// con su ropa tendida y su tinaco, y la ciudad con sus volcanes al fondo.
import { BARRO } from "../piezas/tintas.js";
import { ciudad } from "./ciudad.js";
import { LADOS, manzana, techo } from "./losa.js";
import { GERANIO } from "./tendido.js";
import { VECINOS } from "./vecinos.js";
/** @import { Acabado } from "./escenarios.js" */

/** @type {Acabado} */
export const AZOTEA = {
  suelo: { repite: 17, loseta: manzana, circulo: techo },
  surco: BARRO.base,
  telon: ciudad,
  alcance: 50,
  mesa: VECINOS,
  vacio: LADOS,
  portada: [{ que: GERANIO, en: [9.2, -6], escala: 0.62 }],
};
