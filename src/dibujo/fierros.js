// El fierro de cada vecino (ADR 0042): lo que su nombre dice, en un solo trazo, como los
// de marcar. Cada canal dice una cosa: rojo, lo quemado hasta lo negro; verde, el filo
// que agarra la luz; azul, lo chamuscado, y pegado al trazo, donde saltó la pintura.
import { lista } from "../base/num.js";
import { azar, rango } from "../base/rng.js";
import { SIN_TINTE, aguada } from "../piezas/tintas.js";
import { lienzo, polar, relieve, traza, VUELTA } from "./lienzo.js";
/** @import { Texture } from "three" */
/** @import { G, P } from "./lienzo.js" */

/** Cada uno en un cuadro de 100, con el centro en medio. `hueco`: lo que se le saca.
 * @type {Record<string, { d: string, hueco?: string }>} */
const FIERROS = {
  // Un clavo.
  clavo: {
    d: "M-19 -40Q0 -47 19 -40L20 -29Q12 -25 7 -25L6 18L0 44L-6 18L-7 -25Q-12 -25 -20 -29Z",
  },
  // Una vaina con sus chícharos.
  chicharo: {
    d: "M-44 -16Q-38 34 4 34Q38 32 45 -18L37 -14L36 -25L28 -17Q16 6 -4 6Q-26 4 -33 -14Z",
    hueco:
      "M-25 11a8 8 0 1 0 16 0a8 8 0 1 0 -16 0ZM-5 17a8 8 0 1 0 16 0a8 8 0 1 0 -16 0ZM15 10a7 7 0 1 0 14 0a7 7 0 1 0 -14 0Z",
  },
  // Una paloma volando.
  paloma: {
    d: "M-44 -8L-33 -12Q-30 -23 -19 -21Q-11 -19 -8 -9Q0 -38 26 -43Q20 -33 31 -33Q18 -22 24 -18Q12 -10 14 -2L44 8L36 15L42 24L14 21Q-2 34 -20 22Q-31 13 -32 -1Z",
  },
  // Un cuete que va subiendo.
  cuete: {
    d: "M14 -44Q24 -32 24 -14L36 -2L25 1L21 10L-3 -2L0 -12L-3 -24L8 -24ZM-6 4L13 14L7 23Q-4 20 -10 12ZM-14 19L0 28L-14 45L-16 33L-29 34Z",
  },
  // Una chispa.
  chispa: {
    d: "M0 -45L9 -14L32 -32L17 -7L45 0L17 8L31 32L8 16L0 45L-9 16L-32 31L-17 7L-45 0L-16 -8L-31 -32L-9 -15Z",
    hueco: "M-7 0a7 7 0 1 0 14 0a7 7 0 1 0 -14 0Z",
  },
  // Una aguja con su hilo.
  aguja: {
    d: "M30 -45Q46 -47 45 -31Q43 -19 33 -11L-27 41L-38 46L-34 35L12 -28Q20 -41 30 -45ZM14 -34Q-20 -48 -38 -22Q-46 -4 -30 6L-24 -3Q-32 -10 -26 -20Q-14 -34 8 -24Z",
    hueco: "M33 -35Q38 -34 35 -28L24 -16Q20 -14 20 -19L28 -32Q30 -35 33 -35Z",
  },
  // Los lentes.
  seno: {
    d: "M-45 -18Q-26 -24 -7 -17Q0 -22 7 -17Q26 -24 45 -18Q49 4 38 19Q22 26 11 18Q4 9 4 -4Q0 -8 -4 -4Q-4 9 -11 18Q-22 26 -38 19Q-49 4 -45 -18Z",
    hueco:
      "M-37 -10Q-25 -14 -12 -9Q-11 4 -17 11Q-25 16 -33 12Q-39 2 -37 -10ZM37 -10Q25 -14 12 -9Q11 4 17 11Q25 16 33 12Q39 2 37 -10Z",
  },
};
const QUIENES = Object.keys(FIERROS);
/** Cuántos van, a lo ancho. */
export const CUANTOS = QUIENES.length;
/** Su número; -1, si ese vecino no tiene. @type {(vecino?: string) => number} */
export const cualDe = (vecino = "") => QUIENES.indexOf(vecino);

const PX = 192;
const CUADRO = 100;
// De afuera hacia adentro, en el cuadro de cada uno.
const MARCA = { quema: 47, aro: [42, 5.5], dibujo: 0.72, filo: 2.6 };
// Lo chamuscado no es un círculo y la pintura no salta pareja: el fierro nunca pega
// igual. `salta`: cuánto, en varias pasadas corridas al azar.
const ORILLA = { puntas: 26, muerde: 0.12, pasadas: 5, salta: 7, corre: 2.4 };
/** Lo que pesa lo chamuscado en su canal (%). */
const CHAMUSCA = 30;
const RGBA = 4;
const OPACO = 255;

/** Por dentro: el aro y el dibujo. @type {(g: G, f: { d: string, hueco?: string }) => void} */
function marca(g, { d, hueco }) {
  const { aro, dibujo } = MARCA;
  g.lineWidth = aro[1];
  g.beginPath();
  g.arc(0, 0, aro[0], 0, VUELTA);
  g.stroke();
  g.save();
  g.scale(dibujo, dibujo);
  g.fill(new Path2D(d));
  if (hueco) {
    g.globalCompositeOperation = "destination-out";
    g.fill(new Path2D(hueco));
  }
  g.restore();
}
/** @type {(g: G, f: { d: string }, semilla: number) => void} */
function pelado(g, f, semilla) {
  const r = azar(semilla + 1);
  const { puntas, muerde } = ORILLA;
  /** @type {P[]} */
  const pts = lista(puntas, (i) =>
    polar(MARCA.quema * (1 - muerde * r()), (i * VUELTA) / puntas),
  );
  traza(g, pts);
  g.fillStyle = aguada(SIN_TINTE, CHAMUSCA);
  g.fill();
  const { aro, dibujo } = MARCA;
  const { pasadas, salta, corre } = ORILLA;
  const p = new Path2D(f.d);
  for (let i = 0; i < pasadas; i++) {
    g.save();
    g.translate(rango(r, [-corre, corre]), rango(r, [-corre, corre]));
    g.lineWidth = aro[1] + salta * r();
    g.beginPath();
    g.arc(0, 0, aro[0], 0, VUELTA);
    g.stroke();
    g.scale(dibujo, dibujo);
    g.lineWidth = salta;
    g.stroke(p);
    g.restore();
  }
}
/** Una capa con los siete, en blanco. @type {(pinta: (g: G, i: number) => void) => G} */
function capa(pinta) {
  const g = lienzo(PX * CUANTOS, PX);
  g.fillStyle = g.strokeStyle = SIN_TINTE;
  QUIENES.forEach((_, i) => {
    g.save();
    g.translate((i + 1 / 2) * PX, PX / 2);
    g.scale(PX / CUADRO, PX / CUADRO);
    pinta(g, i);
    g.restore();
  });
  return g;
}
/** @type {Texture | undefined} */
let hechos;
/** Todos en una textura, que comparten los trompos. @type {() => Texture} */
export function fierros() {
  if (hechos) return hechos;
  const suyo = (/** @type {number} */ i) => FIERROS[QUIENES[i]];
  const negro = capa((g, i) => marca(g, suyo(i)));
  const filo = capa((g, i) => {
    g.translate(MARCA.filo, MARCA.filo);
    marca(g, suyo(i));
  });
  filo.globalCompositeOperation = "destination-out";
  filo.drawImage(negro.canvas, 0, 0);
  const [w, h] = [PX * CUANTOS, PX];
  const datos = [negro, filo, capa((g, i) => pelado(g, suyo(i), i))].map(
    (g) => g.getImageData(0, 0, w, h).data,
  );
  const g = lienzo(w, h);
  const junta = g.createImageData(w, h);
  for (let i = 0; i < junta.data.length; i += RGBA) {
    datos.forEach((d, canal) => (junta.data[i + canal] = d[i + RGBA - 1]));
    junta.data[i + RGBA - 1] = OPACO;
  }
  g.putImageData(junta, 0, 0);
  hechos = relieve(g);
  return hechos;
}
