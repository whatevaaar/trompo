// La azotea: una losa sin bordo a media altura (ADR 0026), las casas de junto
// con su ropa tendida y su tinaco, y la ciudad con sus volcanes al fondo.
import { lista } from "../base/num.js";
import { azar, rango } from "../base/rng.js";
import { BARRO, CIELO, TINTA, TINTAS } from "../piezas/tintas.js";
import { TONO } from "./bulto.js";
import { ciudad } from "./ciudad.js";
import { LADOS, manzana, techo } from "./losa.js";
import { trazo } from "./plumilla.js";
import { AZULEJO, talavera } from "./talavera.js";
import { en } from "./telon.js";
import { GERANIO, NOPAL, pinza } from "./tendido.js";
import { VECINOS } from "./vecinos.js";
/** @import { Acabado } from "./escenarios.js" */

const CENEFA = { alto: 0.115, w: 9, pasos: 9, tiembla: [-2, 2] };
/** Abajo, la barda de la portada lleva su zoclo de azulejo.
 * @type {NonNullable<Acabado["barda"]["encima"]>} */
function zoclo(g, w, h) {
  const alto = h * CENEFA.alto;
  const r = azar(CENEFA.w);
  g.fillStyle = TINTAS.papel;
  g.fillRect(0, h - alto, w, alto);
  const n = Math.round(w / alto);
  const paso = w / n;
  for (let i = 0; i < n; i++) {
    if (i % 2) {
      g.fillStyle = TINTAS.azul;
      g.fillRect(i * paso, h - alto, paso, alto);
    }
    en(g, (i + 1 / 2) * paso, h - alto / 2, paso / AZULEJO.lado, () =>
      talavera(g, !(i % 2)),
    );
    g.fillStyle = TINTA;
    g.fillRect(i * paso, h - alto, CENEFA.w / 2, alto);
  }
  trazo(
    g,
    lista(CENEFA.pasos, (i) => [
      (i * w) / (CENEFA.pasos - 1),
      h - alto + rango(r, CENEFA.tiembla),
    ]),
    CENEFA.w,
    TINTA,
    1,
  );
}

/** @type {Acabado} */
export const AZOTEA = {
  suelo: { repite: 17, loseta: manzana, circulo: techo },
  surco: BARRO.base,
  barda: {
    rayos: CIELO.azotea.rayos,
    pelado: [BARRO.claro, BARRO.vivo],
    ladrillo: true,
    encima: zoclo,
  },
  telon: ciudad,
  alcance: 50,
  mesa: VECINOS,
  vacio: LADOS,
  portada: [
    { que: NOPAL, en: [-5.8, -5.6], gira: [0, 0.2, 0], escala: 0.52 },
    { que: GERANIO, en: [9.2, -6], escala: 0.62 },
    { que: pinza(TINTAS.rojo), en: [6, 2.8], gira: [0, 0.6, 0], escala: 0.6 },
    { que: pinza(TONO.palo), en: [-5, 3.8], gira: [0, -0.5, 0], escala: 0.6 },
  ],
};
