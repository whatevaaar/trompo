// Vibración. Hoy, la del navegador (Android); en la app será la nativa, con
// esta misma puerta.
import { rampa } from "../base/num.js";

const GOLPE = { desde: 1200, hasta: 14000, ms: [6, 38] };
const PATRON = {
  marca: [18, 30, 18],
  rompe: [60, 40, 90],
  // El jalón se distingue sin ver: uno flojo, uno firme y uno que tiembla.
  corto: [8],
  bueno: [26],
  madre: [30, 25, 30, 25, 45],
  embiste: [10],
  rebota: [45, 30, 70],
  pica: [70, 25, 40],
  // En la caja: al levantar un trompo, al caer en su lugar y al pegar la tapa.
  toma: [6],
  cae: [16],
  tapa: [34],
};

/** @type {(p: number | number[]) => void} */
const vibra = (p) => {
  navigator.vibrate?.(p);
};
/** @type {(fuerza: number) => void} */
export function golpea(fuerza) {
  const k = rampa(fuerza, GOLPE.desde, GOLPE.hasta);
  if (k > 0) vibra(GOLPE.ms[0] + (GOLPE.ms[1] - GOLPE.ms[0]) * k);
}
/** @type {(cual: keyof typeof PATRON) => void} */
export const siente = (cual) => vibra(PATRON[cual]);
