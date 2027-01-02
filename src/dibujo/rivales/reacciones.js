// Qué cara pone un vecino con lo que pasa en la mesa: poco y a tiempo.
/** @import { Suceso } from "../../partida/ronda.js" */
/** @import { Cual } from "./muecas.js" */

// Un golpe así de fuerte (g·cm/s) le duele aunque no lo marque.
const FUERTE = 4500;
// Lo que se le nota cada cosa (s).
const DURA = { golpe: 0.75, trama: 0.6, asoma: 0.8, caida: 1.4, saca: 1.7 };
// En reposo: cada cuánto voltea y cuánto se queda, y cada cuánto parpadea (s).
const SOLO = {
  reojo: { cada: 5.3, desde: 3.9 },
  parpadeo: { cada: 3.1, dura: 0.13 },
};

/** Lo que le hizo un suceso, si le hizo algo: que avise su jugada, que le peguen
 * de verdad, que se le vaya la orilla o que saque a alguien. `suyo`: su lado.
 * @type {(s: Suceso, suyo?: number) => { cual: Cual, dura: number } | null} */
export function alPasar(s, suyo = 1) {
  const golpe = { cual: /** @type {const} */ ("golpe"), dura: DURA.golpe };
  if (s.que === "golpe") {
    const { a, b, fuerza } = s.golpe;
    return fuerza > FUERTE && (a === suyo || b === suyo) ? golpe : null;
  }
  if (s.que === "fuera")
    return s.saco === suyo ? { cual: "gana", dura: DURA.saca } : null;
  if (s.que === "marca" || s.que === "rompe")
    return s.lado === suyo ? golpe : null;
  if (s.que === "asoma" || s.que === "caida")
    return s.lado === suyo ? { cual: "apuro", dura: DURA[s.que] } : null;
  if (s.que !== "embestida" && s.que !== "picada") return null;
  if (s.lado !== suyo)
    return s.como === "acierta" && s.a === suyo ? golpe : null;
  if (s.como === "avisa") return { cual: "trama", dura: DURA.trama };
  return s.como === "rebota" || s.como === "choca" ? golpe : null;
}
/** La cara de este instante. Manda cómo acabó; luego, lo que acaba de pasar. Al que
 * ya sacaron se le queda la de perder.
 * @type {(t: number, gana: number | null, pasa: Cual | undefined, apurado: boolean, suyo?: number, fuera?: boolean) => Cual} */
export function mueca(t, gana, pasa, apurado, suyo = 1, fuera = false) {
  if (gana === suyo) return "gana";
  // Mientras va cayendo al vacío, todavía no se resigna.
  if (gana !== null) return pasa === "apuro" ? pasa : "pierde";
  if (pasa) return pasa;
  if (fuera) return "pierde";
  if (apurado) return "apuro";
  const { reojo, parpadeo } = SOLO;
  if (t % parpadeo.cada > parpadeo.cada - parpadeo.dura) return "parpadea";
  return t % reojo.cada > reojo.desde ? "reojo" : "reposo";
}
