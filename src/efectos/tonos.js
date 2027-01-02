// De lo que pasa en la mesa a cómo suena (ADR 0023). Puras cuentas: nada de
// aquí toca el navegador, y lo de aquí nunca regresa a la física.
import { entre, mezcla, rampa } from "../base/num.js";
/** @import { Sonido } from "./recetas.js" */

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
  // Cuánto agacha al raspado uno de esta fuerza, o más.
  tapa: { tope: 7000, hondo: 0.7 },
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
 * @property {number} [tapa]    0 a 1: cuánto se agacha el raspado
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
    tapa: GOLPE.tapa.hondo * entre(fuerza / GOLPE.tapa.tope, 0, 1),
  };
  const suma = [seco];
  if (contra === "punta") suma.push({ ...seco, cual: "clavo", tapa: 0 });
  if (contra !== "bordo" && k > retumba)
    suma.push({ cual: "retumbo", nivel: rampa(k, retumba, 1) });
  return suma;
}

/** @typedef {{ que: string, como?: string, lado?: number }} Paso */
// Lo que un toque agacha al raspado, si no dice otra cosa.
const TAPA = 0.55;
// Lo tuyo ya lo sabes: suena más bajito. Lo del rival es un aviso.
/** @type {Record<string, Toque>} */
const VOCES = {
  marca: { cual: "raja", nivel: 0.8 },
  rompe: { cual: "rompe", nivel: 1 },
  "embestida avisa": { cual: "matraca", nivel: 1 },
  "embestida sale": { cual: "sale", nivel: 0.5 },
  "embestida falla": { cual: "derrape", nivel: 0.4 },
  "embestida rebota": { cual: "nones", nivel: 0.95 },
  "picada avisa": { cual: "chifla", nivel: 0.62 },
  "picada sale": { cual: "vuela", nivel: 0.55 },
  "picada acierta": { cual: "picado", nivel: 1 },
  "picada choca": { cual: "nones", nivel: 1, tono: 1.3 },
  "picada falla": { cual: "entierra", nivel: 0.8 },
  "jalon corto": { cual: "jalonCorto", nivel: 0.55 },
  "jalon bueno": { cual: "jalonBueno", nivel: 0.75 },
  "jalon madre": { cual: "jalonMadre", nivel: 0.95 },
  // El menú: la funda, una pieza que cae en su lugar, la brocha y el cerillo.
  "menu corre": { cual: "sale", nivel: 0.28, tono: 1.25 },
  "menu pieza": { cual: "choque", nivel: 0.4, tono: 1.2 },
  "menu toca": { cual: "planta", nivel: 0.4, tono: 1.4 },
  "menu pinta": { cual: "derrape", nivel: 0.35, tono: 1.5 },
  "menu gira": { cual: "jalonBueno", nivel: 0.35 },
  "menu chispa": { cual: "chispa", nivel: 0.55 },
  "menu prende": { cual: "prende", nivel: 0.8, tono: 1.12 },
  "menu llamarada": { cual: "prende", nivel: 1.1, tono: 0.9 },
  // La caja de tu abuelo (ADR 0044).
  "caja timbre": { cual: "timbre", nivel: 0.5 },
  "caja papel": { cual: "papel", nivel: 0.4 },
  "caja lluvia": { cual: "lluvia", nivel: 0.5 },
  "caja viento": { cual: "viento", nivel: 0.5 },
  "caja motor": { cual: "motor", nivel: 0.5 },
  "caja golpe": { cual: "choque", nivel: 0.8, tono: 0.8 },
  "caja nudo": { cual: "sale", nivel: 0.6 },
  "caja prende": { cual: "prende", nivel: 0.9 },
  planta: { cual: "planta", nivel: 1, tapa: 0 },
  cae: { cual: "entierra", nivel: 0.45, tapa: 0 },
  tumba: { cual: "tumba", nivel: 0.75, tapa: 0.2 },
  caida: { cual: "vacio", nivel: 0.6, tapa: 0.8 },
  azota: { cual: "azota", nivel: 0.8, tapa: 0.4 },
  "remate ronda": { cual: "gana", nivel: 0.8 },
  "remate partida": { cual: "ganaTodo", nivel: 1 },
  "remate perdida": { cual: "pierde", nivel: 0.5 },
  "remate adios": { cual: "pierdeTodo", nivel: 0.55 },
  // Una pieza que cae: la que te llevas y la que se llevan.
  "premio ganas": { cual: "premio", nivel: 0.85 },
  "premio pierdes": { cual: "seLleva", nivel: 0.6 },
  // La bolita: el que sale se va de lado, y el cerillo que prende un punto.
  fuera: { cual: "tumba", nivel: 0.6, tapa: 0.2 },
  "punto mio": { cual: "punto", nivel: 0.85 },
  "punto suyo": { cual: "punto", nivel: 0.5, tono: 0.84 },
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
  if (!VOCES[cual]) return null;
  const v = { tapa: TAPA, ...VOCES[cual] };
  if (lado || !LADO.cuales.test(cual)) return v;
  return { ...v, nivel: v.nivel * LADO.nivel, tono: LADO.tono };
}
