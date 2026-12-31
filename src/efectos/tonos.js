// De lo que pasa en la mesa a cómo suena (ADR 0023). Puras cuentas: nada de
// aquí toca el navegador, y lo de aquí nunca regresa a la física.
import { mezcla, rampa } from "../base/num.js";
/** @import { Sonido } from "./recetas.js" */

export const ZUMBIDO = {
  // A este giro (rad/s) zumba en esta nota (Hz): la tuya y, más aguda, la suya.
  giro: 400,
  hz: [150, 224],
  // Qué tanto baja con el giro: 1 sería una octava por cada mitad.
  baja: 0.55,
  // Entre estos giros se apaga, y desde cuál ya va con todo.
  muere: [12, 48],
  lleno: 420,
  // Lo que conserva de fuerza y de brillo (Hz) cuando ya va muy lento.
  fuerza: [0.6, 1],
  brillo: [700, 1500],
  // Entre estas inclinaciones (rad) se va volviendo disparejo.
  bambolea: [0.08, 0.65],
  // Lo que sube y baja la nota con cada cabeceo (centésimas de semitono).
  vaiven: 260,
  // Cuánto tiembla, y cuántas veces por segundo: lento y a toda.
  tiembla: 0.6,
  ritmo: [4.5, 11],
  // Plantado roza más: baja la nota y raspa.
  planta: { hz: 0.88, fuerza: 1.3 },
};

/**
 * @typedef {object} Gira  cómo anda un trompo
 * @property {number} giro    rad/s, sin signo
 * @property {number} ladeo   su inclinación (rad)
 * @property {number} cabeceo  -1 a 1: hacia dónde cae ahora
 * @property {number} planta   0 a 1
 *
 * @typedef {object} Nota
 * @property {number} hz
 * @property {number} fuerza  0 a 1, o un poco más plantado
 * @property {number} brillo  hasta dónde se oyen sus armónicos (Hz)
 * @property {number} desvia  centésimas de semitono
 * @property {number} tiembla  0 a 1
 * @property {number} ritmo    Hz
 */
/** @type {(g: Gira, lado: number) => Nota} */
export function nota({ giro, ladeo, cabeceo, planta }, lado) {
  const z = ZUMBIDO;
  const va = rampa(giro, 0, z.lleno);
  const k = rampa(ladeo, z.bambolea[0], z.bambolea[1]);
  return {
    hz:
      z.hz[lado] *
      (Math.max(1, giro) / z.giro) ** z.baja *
      mezcla(1, z.planta.hz, planta),
    fuerza:
      mezcla(z.fuerza[0], z.fuerza[1], va) *
      rampa(giro, z.muere[0], z.muere[1]) *
      mezcla(1, z.planta.fuerza, planta),
    brillo: mezcla(z.brillo[0], z.brillo[1], va),
    desvia: z.vaiven * k * cabeceo,
    tiembla: z.tiembla * k,
    ritmo: mezcla(z.ritmo[0], z.ritmo[1], va),
  };
}

export const GOLPE = {
  // Impulso (g·cm/s) del más leve que se oye y del más fuerte.
  desde: 320,
  hasta: 12000,
  nivel: [0.14, 0.95],
  // Cuanto más fuerte, más grave y largo (los dos salen de ir más lento).
  tono: [1.3, 0.78],
  brillo: [1400, 7500],
  // De aquí para arriba (0 a 1) además retumba.
  retumba: 0.45,
  // Lo que el golpe más leve agacha al zumbido.
  tapa: 0.35,
  // La guarnición es seca: con lo mismo se oiría menos.
  bordo: 1.3,
};
/** Cuánto golpe es, de 0 a 1. El oído cuenta por veces, no por sumas.
 * @type {(fuerza: number) => number} */
export const cuanto = (fuerza) =>
  rampa(
    Math.log(Math.max(1, fuerza)),
    Math.log(GOLPE.desde),
    Math.log(GOLPE.hasta),
  );

/**
 * @typedef {object} Toque  un sonido listo para tocarse
 * @property {Sonido} cual
 * @property {number} nivel
 * @property {number} [tono]    1, como se hizo; menos, más grave y largo
 * @property {number} [brillo]  Hz
 * @property {number} [tapa]    0 a 1: cuánto se agacha el zumbido
 */
/** Lo que suena con un golpe así. Nada, si fue un roce.
 * @type {(fuerza: number, contra: "trompo" | "punta" | "bordo") => Toque[]} */
export function golpe(fuerza, contra) {
  if (fuerza < GOLPE.desde) return [];
  const k = cuanto(fuerza);
  const { nivel, tono, brillo, retumba } = GOLPE;
  const veces = contra === "bordo" ? GOLPE.bordo : 1;
  /** @type {Toque} */
  const seco = {
    cual: contra === "bordo" ? "bordazo" : "choque",
    nivel: mezcla(nivel[0], nivel[1], k) * veces,
    tono: mezcla(tono[0], tono[1], k),
    brillo: mezcla(brillo[0], brillo[1], k),
    tapa: mezcla(GOLPE.tapa, 1, k),
  };
  const suma = [seco];
  if (contra === "punta") suma.push({ ...seco, cual: "clavo", tapa: 0 });
  if (contra !== "bordo" && k > retumba)
    suma.push({ cual: "retumbo", nivel: rampa(k, retumba, 1), tapa: k });
  return suma;
}

/** @typedef {{ que: string, como?: string, lado?: number }} Paso */
// Lo tuyo ya lo sabes: suena más bajito. Lo del rival es un aviso.
/** @type {Record<string, Toque>} */
const VOCES = {
  marca: { cual: "raja", nivel: 0.8, tapa: 0.7 },
  rompe: { cual: "rompe", nivel: 1, tapa: 1 },
  "embestida avisa": { cual: "matraca", nivel: 1, tapa: 0.7 },
  "embestida sale": { cual: "sale", nivel: 0.5, tapa: 0.3 },
  "embestida falla": { cual: "derrape", nivel: 0.4 },
  "embestida rebota": { cual: "nones", nivel: 0.95, tapa: 1 },
  "picada avisa": { cual: "chifla", nivel: 0.62, tapa: 0.6 },
  "picada sale": { cual: "vuela", nivel: 0.55, tapa: 0.6 },
  "picada acierta": { cual: "picado", nivel: 1, tapa: 1 },
  "picada falla": { cual: "entierra", nivel: 0.8, tapa: 0.5 },
  "jalon corto": { cual: "jalonCorto", nivel: 0.55 },
  "jalon bueno": { cual: "jalonBueno", nivel: 0.75 },
  "jalon madre": { cual: "jalonMadre", nivel: 0.95 },
  planta: { cual: "planta", nivel: 1, tapa: 0.5 },
  cae: { cual: "entierra", nivel: 0.45 },
  tumba: { cual: "tumba", nivel: 0.75 },
  "remate ronda": { cual: "gana", nivel: 0.8, tapa: 0.5 },
  "remate partida": { cual: "ganaTodo", nivel: 1, tapa: 0.8 },
  "remate perdida": { cual: "pierde", nivel: 0.5, tapa: 0.5 },
  "remate adios": { cual: "pierdeTodo", nivel: 0.55, tapa: 0.5 },
  // El menú: la funda, una pieza que cae en su lugar, la brocha y el cerillo.
  "menu corre": { cual: "sale", nivel: 0.28, tono: 1.25 },
  "menu pieza": { cual: "choque", nivel: 0.4, tono: 1.2 },
  "menu toca": { cual: "planta", nivel: 0.4, tono: 1.4 },
  "menu pinta": { cual: "derrape", nivel: 0.35, tono: 1.5 },
  "menu gira": { cual: "jalonBueno", nivel: 0.35 },
  "menu prende": { cual: "prende", nivel: 0.7 },
  prueba: { cual: "choque", nivel: 0.6 },
};
const LADO = {
  // Los avisos y salidas tuyos, en partes de los del rival, y qué tan graves.
  nivel: 0.55,
  tono: 0.8,
  cuales: /avisa|sale/,
};
/** Qué suena con un suceso, o nada. Los golpes van aparte: dependen de su
 * fuerza. @type {(s: Paso) => Toque | null} */
export function vozDe({ que, como, lado = 1 }) {
  const cual = como ? `${que} ${como}` : que;
  const v = VOCES[cual];
  if (!v) return null;
  if (lado || !LADO.cuales.test(cual)) return v;
  return { ...v, nivel: v.nivel * LADO.nivel, tono: LADO.tono };
}
