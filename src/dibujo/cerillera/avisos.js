// Lo que la caja cerrada tiene que decir (ADR 0034): que te espera una reta y
// dónde quedó tu primera pieza ganada.
import { OFICIOS } from "../../piezas/tintas.js";
import { VE } from "./casilla.js";
import { espera } from "./cajon.js";
import { cara, carton, en, escribe, traza } from "./cosas.js";
import { FUNDA } from "./funda.js";
import { advertencia } from "./reta.js";
/** @import { Group } from "three" */
/** @import { Devis } from "../../piezas/trofeos.js" */

const { puesto, texto } = OFICIOS;
const { h: H, d: D } = FUNDA;
// Cuelga abajo de la lija, donde no tapa «Jugar».
const PENDIENTE = { y: 1.25, z: 0.12 };
const AQUI = {
  mide: [6.6, 2.5],
  px: 76,
  // Sobre la mitad de «Tu trompo»: a los lados, arriba y atrás (cm).
  en: [-3.5, 2.6, -2.3],
  // El cartón y, abajo, su flecha.
  alto: 1.65,
  dice: "¡Aquí está tu pieza!",
  letra: { px: 1, orilla: 0.6, baja: 0.53 },
  flecha: { d: "M-.7 -.12H.7L0 .7Z", raya: 0.28 },
};
/** Van pegados a la funda y corren con ella. @param {Group} funda */
export function avisos(funda) {
  const reta = advertencia();
  reta.malla.position.set(0, PENDIENTE.y, D / 2 + PENDIENTE.z);
  const { mide, px, en: donde, alto, dice, letra, flecha } = AQUI;
  const aqui = cara(
    mide[0],
    mide[1],
    (g, w) => {
      en(g, w / 2, alto, 1, 1, () =>
        traza(g, [[flecha.d, puesto, texto, flecha.raya]]),
      );
      carton(g, w, alto, puesto);
      escribe(g, dice, w / 2, alto * letra.baja, {
        px: letra.px,
        ancho: w - letra.orilla,
        color: texto,
      });
    },
    { px, plana: true },
  ).malla;
  aqui.rotation.x = VE;
  aqui.position.set(donde[0], H + donde[1], donde[2]);
  aqui.visible = reta.malla.visible = false;
  funda.add(reta.malla, aqui);
  return {
    /** @type {(d: Devis) => void} */
    espera(d) {
      reta.malla.visible = !!d.espera;
      reta.dice(d.espera && espera(d));
    },
    /** @type {(si: boolean) => void} */
    senala(si) {
      aqui.visible = si;
    },
  };
}
