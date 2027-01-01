// Lo que rodea a la caja de cerillos: el carrete donde se para tu trompo, el
// ladrillo de los Tesoros y las corcholatas del sonido y la vibración.
import * as THREE from "three";
import { azul, oro, OFICIOS, papel, rojo, tinta } from "../../piezas/tintas.js";
import { corcholata } from "../juguetes.js";
import { disco } from "../lienzo.js";
import { cara, carton, CARTON, cosa, en, escribe, traza } from "./cosas.js";
import { resorte } from "./resorte.js";
/** @import { Blanco } from "./casilla.js" */
/** @import { Dibuja, Trazo } from "./cosas.js" */

const { fondo, texto, tesoro } = OFICIOS;

/** El carrete de hilo; `CARRETE`, lo que mide de alto (cm). */
export const CARRETE = 2.3;
const HILO = [0.85, 1.35];
export const carrete = () =>
  cosa([
    { palo: [2.3, 2.4, 0.5, 26], en: [0, 0.25, 0], color: oro.base },
    { palo: [1.5, 1.5, 1.4, 22], en: [0, 1.15, 0], color: rojo.base },
    ...HILO.map((y) => ({
      palo: [1.6, 1.6, 0.16, 22],
      en: [0, y, 0],
      color: papel.base,
      sinFilo: true,
    })),
    { palo: [2.4, 2.3, 0.45, 26], en: [0, 2.08, 0], color: oro.base },
  ]);
/** Donde se asienta la caja de Tesoros; `LADRILLO`, su alto (cm). */
export const LADRILLO = 1.6;
export const ladrillo = () =>
  cosa([
    {
      caja: [7.4, LADRILLO, 9],
      en: [0, LADRILLO / 2, 0],
      color: CARTON.crudo,
    },
  ]);
/** Donde va todo lo de atrás, para que la caja no lo tape; `TARIMA`, su alto (cm). */
export const TARIMA = 2.3;
export const tarima = () =>
  cosa([
    {
      caja: [22, TARIMA, 13.6],
      en: [0, TARIMA / 2, -2.2],
      color: CARTON.crudo,
    },
  ]);
export const escalon = () =>
  cosa([
    { caja: [4.2, 2.2, 3.6], en: [0, 1.1, 1.9], color: CARTON.crudo },
    { caja: [4.2, 4.4, 3.4], en: [0, 2.2, -1.7], color: CARTON.viejo },
  ]);

const LETRERO = {
  mide: [5.6, 1.7],
  px: 72,
  carton: { orilla: 0.08, radio: 0.14, raya: 0.16 },
  letra: { px: 1.2, y: 0.53 },
  // Lo que mide, dónde va en la caja y qué tan de cara.
  k: 0.74,
  en: [0, 5.4, 18.6],
  ladea: -0.35,
};
/** El letrero de la caja de Tesoros, que va a esa escala.
 * @type {(escala: number) => THREE.Mesh} */
export function letreroTesoros(escala) {
  const { mide, px: fino, letra, k, en: donde, ladea } = LETRERO;
  const { malla } = cara(
    mide[0],
    mide[1],
    (g, w, h) => {
      carton(g, w, h, tesoro, LETRERO.carton);
      escribe(g, "Tesoros", w / 2, h * letra.y, {
        px: letra.px,
        color: fondo,
      });
    },
    { px: fino, plana: true },
  );
  malla.scale.setScalar(k / escala);
  malla.position.set(donde[0], donde[1], donde[2]);
  malla.rotation.x = ladea;
  return malla;
}

const BOCINA = "M-.85 -.28H-.45L0 -.7V.7L-.45 .28H-.85Z";
/** El dibujo de cada una: lo de siempre y lo de cuando está prendida.
 * @type {Record<"sonido" | "vibra", { siempre: [string, boolean], prendida: string }>} */
const SENAS = {
  sonido: {
    siempre: [BOCINA, true],
    prendida: "M.33 -.29A.38 .38 0 0 1 .33 .29M.58 -.56A.75 .75 0 0 1 .58 .56",
  },
  vibra: {
    siempre: [
      "M-.22 -.72H.22Q.36 -.72 .36 -.58V.58Q.36 .72 .22 .72H-.22Q-.36 .72 -.36 .58V-.58Q-.36 -.72 -.22 -.72Z",
      false,
    ],
    prendida: "M-.66 -.4V.4M.66 -.4V.4M-.98 -.1V.1M.98 -.1V.1",
  },
};
const TACHA = "M-.95 .95L.95 -.95";
const CHAPA = {
  mide: 3.1,
  aro: [1.5, 1.36],
  trazo: 0.2,
  tacha: 0.24,
  alto: 1.16,
  escala: 0.82,
  toca: [2, 1.1],
  jala: 90,
  frena: 9,
  brinca: 2.2,
};
/** @type {(que: "sonido" | "vibra", si: boolean) => Dibuja} */
const sena = (que, si) => (g, w, h) =>
  en(g, w / 2, h / 2, 1, 1, () => {
    const { siempre, prendida } = SENAS[que];
    const color = si ? texto : fondo;
    disco(g, 0, 0, CHAPA.aro[0], texto);
    disco(g, 0, 0, CHAPA.aro[1], si ? fondo : tinta.luz);
    const [camino, lleno] = siempre;
    /** @type {Trazo[]} */
    const trazos = [
      [camino, lleno ? color : null, color, CHAPA.trazo],
      si
        ? [prendida, null, color, CHAPA.trazo]
        : [TACHA, null, color, CHAPA.tacha],
    ];
    traza(g, trazos);
  });
/** Una corcholata que se voltea: al revés, está apagada.
 * @type {(que: "sonido" | "vibra", calma: boolean) => { grupo: THREE.Group, blanco: Blanco, pon: (si: boolean) => void, avanza: (dt: number) => void }} */
export function ficha(que, calma) {
  const { mide, alto, escala, toca } = CHAPA;
  /** @type {(si: boolean) => THREE.Group} */
  const lado = (si) => {
    const g = cosa(corcholata(si ? azul.base : tinta.luz, papel.base));
    const { malla } = cara(mide, mide, sena(que, si), { plana: true });
    malla.rotation.x = -Math.PI / 2;
    malla.position.y = alto;
    return g.add(malla);
  };
  const [arriba, abajo] = [lado(true), lado(false)];
  abajo.rotation.x = Math.PI;
  const dos = new THREE.Group().add(arriba, abajo);
  const grupo = new THREE.Group().add(dos);
  grupo.scale.setScalar(escala);
  const giro = resorte(0, CHAPA.jala, CHAPA.frena, calma);
  const [r, h] = toca;
  return {
    grupo,
    blanco: { de: grupo, caja: [-r, 0, -r, r, h, r] },
    pon(si) {
      giro.meta = si ? 0 : 1;
    },
    avanza(dt) {
      giro.avanza(dt);
      dos.rotation.x = giro.x * Math.PI;
      const vuela = Math.sin(Math.min(1, Math.max(0, giro.x)) * Math.PI);
      dos.position.y = vuela * CHAPA.brinca;
    },
  };
}
