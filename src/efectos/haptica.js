// Vibración. Hoy, la del navegador (Android); en la app será la nativa, con
// esta misma puerta.
import { mezcla, rampa } from "../base/num.js";

const GOLPE = { desde: 1200, hasta: 14000, ms: [6, 38], bordo: [18, 6] };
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
  // Lo del rival que se puede contestar: la matraca y el chiflido.
  aviso: [12, 22, 12, 14, 12],
  chifla: [8, 50, 14, 40, 22],
  planta: [14],
  // Asomarse son dos sustitos; caerse, el piso que falta y, luego, el golpe.
  asoma: [9, 40, 9],
  caida: [24, 700, 60],
  // El final: tres arriba, un redoble, y dos que se caen.
  gana: [18, 70, 18, 70, 50],
  ganaTodo: [18, 60, 18, 60, 40, 80, 18, 40, 18, 40, 18, 40, 90],
  pierde: [45, 90, 20],
  pierdeTodo: [30, 110, 30, 110, 60],
  // Una pieza que cae al ruedo: la tuya brinca; la que se llevan, no.
  premio: [46, 50, 16, 40, 16, 40, 70],
  seVa: [46, 120, 12],
  // La bolita: un punto tuyo, y que te sacaron.
  punto: [14, 40, 30],
  teSacan: [70, 50, 26],
  // En la caja: al levantar un trompo, al caer en su lugar y al pegar la tapa.
  toma: [6],
  cae: [16],
  tapa: [34],
  // En el menú: escoger algo, y el cerillo que prende.
  escoge: [12],
  chispa: [7],
  prende: [12, 18, 46],
  llamarada: [16, 14, 80],
};

// Raspando: un pulso cada tantos cm de lija, más largo si va aprisa (ms), y nunca
// más seguido que esto: encimados, se sienten como un zumbido.
const LIJA = { cada: 1.1, ms: [4, 11], rapidez: 60, espera: 36 };

/** Si la apagaron en el menú. */
let quieta = false;
/** @type {(p: number | number[]) => void} */
const vibra = (p) => {
  // Antes del primer toque el navegador la rechaza, y se queja.
  if (quieta || navigator.userActivation?.hasBeenActive === false) return;
  navigator.vibrate?.(p);
};
/** @type {(si: boolean) => void} */
export const aquieta = (si) => {
  quieta = si;
};
/** Contra el bordo son dos toques: el golpe y la tierra que le cae.
 * @type {(fuerza: number, bordo?: boolean) => void} */
export function golpea(fuerza, bordo = false) {
  const k = rampa(fuerza, GOLPE.desde, GOLPE.hasta);
  if (k <= 0) return;
  const ms = GOLPE.ms[0] + (GOLPE.ms[1] - GOLPE.ms[0]) * k;
  vibra(bordo ? [ms, ...GOLPE.bordo] : ms);
}
/** @type {(cual: keyof typeof PATRON) => void} */
export const siente = (cual) => vibra(PATRON[cual]);

let [lleva, toca] = [0, 0];
/** El cerillo va corriendo por la lija: a cuánto (cm/s) y lo que corrió (cm).
 * @type {(rapidez: number, corrio: number) => void} */
export function rasca(rapidez, corrio) {
  lleva += corrio;
  const ahora = performance.now();
  if (lleva < LIJA.cada || ahora < toca) return;
  lleva = 0;
  const k = rampa(rapidez, 0, LIJA.rapidez);
  const ms = Math.round(mezcla(LIJA.ms[0], LIJA.ms[1], k));
  toca = ahora + ms + LIJA.espera;
  vibra(ms);
}
