// La cara de un vecino, a tinta: ojos, cejas y boca dibujados a mano, una vez por
// mueca. Quedan juntas en una sola hoja, y cambiar de mueca es ver otro cuadro.
import { PIEL, TINTA, aguada, azul, papel, rojo } from "../../piezas/tintas.js";
import { lienzo, VUELTA } from "../lienzo.js";
import { MUECAS } from "./muecas.js";
/** @import { G } from "../lienzo.js" */
/** @import { Boca, Ceja, Mueca, Ojo, Rasgos } from "./muecas.js" */

/** La hoja: cuadros por lado, lo que mide cada uno (px) y lo que cabe en él, en
 * las medidas con que se dibuja: la cara va de -100 a 100. */
export const HOJA = { lado: 3, px: 340, cabe: 220 };
// Dónde va cada cosa, desde el centro de la cara.
const DONDE = { ojo: [43, -17], ceja: -54, boca: 55, gota: [84, -58] };
const OJO = { ancho: 28, alto: 30, tinta: 7, brillo: 4.2, corre: [-4, -5] };
const PARPADO = { tinta: 8, sobra: 40 };
const CERRADO = { ancho: 27, alto: 30, tinta: 9 };
const CEJA = { largo: 35, arco: 9 };
const CACHETE = { x: 66, y: 27, ancho: 17, alto: 11, cubre: 55 };
const TRAZO = 7;
const GOTA = "M0 -20C10 -4 14 3 14 10A14 14 0 0 1 -14 10C-14 3 -10 -4 0 -20Z";

/** Las bocas, alrededor de su centro. `abre` se llena de oscuro y `dientes` y
 * `lengua` se ven adentro; `raya` va encima, a tinta.
 * @type {Record<Boca, { abre?: string, dientes?: string, lengua?: string, raya?: string }>} */
const BOCAS = {
  serena: { raya: "M-25 -3Q0 13 25 -5M-29 -7L-22 -1M29 -9L22 -2" },
  terca: { raya: "M-27 9Q-2 -9 27 7M-10 20Q0 24 10 19" },
  apretada: { raya: "M-15 3Q-2 -5 14 0M14 0L20 -5M-9 13Q0 16 8 12" },
  ladina: {
    abre: "M-24 5Q8 8 33 -17Q33 12 6 17Q-12 18 -24 5Z",
    dientes: "M-24 5Q8 8 33 -17Q32 -4 25 3Q6 14 -24 5Z",
  },
  nervios: { raya: "M-25 1Q-17 -9 -9 1T7 1T23 0" },
  asoma: {
    abre: "M-17 -4Q0 -10 17 -4Q15 14 0 15Q-15 14 -17 -4Z",
    dientes: "M-10 -7Q0 -10 10 -7L9 2L-9 2Z",
  },
  chifla: {
    abre: "M-7 0A8 9 0 1 0 9 0A8 9 0 1 0 -7 0Z",
    raya: "M24 -11Q31 -3 26 7M36 -17Q46 -3 38 13",
  },
  trabada: {
    abre: "M-32 -11Q0 -5 32 -13Q36 8 25 14Q0 20 -25 15Q-36 8 -32 -11Z",
    dientes: "M-32 -11Q0 -5 32 -13Q36 8 25 14Q0 20 -25 15Q-36 8 -32 -11Z",
    raya: "M-16 -8L-15 17M0 -7L0 18M16 -9L15 17M-34 2Q0 8 34 1",
  },
  risa: {
    abre: "M-35 -14Q0 -4 35 -14Q33 28 0 29Q-33 28 -35 -14Z",
    dientes: "M-35 -14Q0 -4 35 -14L32 -1Q0 8 -32 -1Z",
    lengua: "M-20 22Q0 6 20 22Q10 30 0 30Q-10 30 -20 22Z",
  },
  chimuela: {
    abre: "M-33 -13Q0 -3 33 -16Q33 21 2 24Q-29 23 -33 -13Z",
    dientes: "M-33 -13L-7 -8L-6 3L-30 0ZM8 -8L33 -16L31 -1L8 4Z",
    lengua: "M-17 20Q0 8 18 18Q9 26 0 25Q-9 25 -17 20Z",
  },
  grito: {
    abre: "M-20 -15Q0 -24 20 -15Q27 14 14 26Q0 33 -14 26Q-27 14 -20 -15Z",
    dientes: "M-20 -15Q0 -24 20 -15L20 -7Q0 -13 -20 -7Z",
    lengua: "M-13 24Q0 10 13 24Q6 31 0 30Q-6 31 -13 24Z",
  },
  puchero: { raya: "M-19 10Q0 -13 19 10M-9 19Q0 14 9 19" },
  ni_modo: { raya: "M-23 4Q0 2 21 -4M21 -4L27 -10" },
};

/** @type {(g: G, o: Ojo, s: number, parpado: string) => void} */
function ojo(g, o, s, parpado) {
  g.save();
  g.translate(s * DONDE.ojo[0], DONDE.ojo[1]);
  g.strokeStyle = TINTA;
  if (!o.abre) {
    const { ancho, alto, tinta } = CERRADO;
    g.lineWidth = tinta;
    g.beginPath();
    g.moveTo(-ancho, 0);
    g.quadraticCurveTo(0, -alto * (o.curva ?? 1), ancho, 0);
    g.stroke();
    return g.restore();
  }
  const { ancho, alto, tinta, brillo, corre } = OJO;
  const ry = alto * o.abre;
  const bola = new Path2D();
  bola.ellipse(0, 0, ancho, ry, 0, 0, VUELTA);
  g.fillStyle = papel.luz;
  g.fill(bola);
  g.save();
  g.clip(bola);
  const [x, y] = [o.mira[0] * ancho, o.mira[1] * ry];
  g.fillStyle = TINTA;
  g.beginPath();
  g.arc(x, y, o.pupila, 0, VUELTA);
  g.fill();
  g.fillStyle = papel.luz;
  g.beginPath();
  g.arc(x + corre[0], y + corre[1], brillo, 0, VUELTA);
  g.fill();
  // El párpado baja de lado: por dentro de la nariz si `cae` es positivo.
  const { sobra } = PARPADO;
  g.fillStyle = parpado;
  g.lineWidth = PARPADO.tinta;
  for (const { tapa = 0, cae = 0, haciaAbajo } of [
    { tapa: o.tapa, cae: o.cae, haciaAbajo: 1 },
    { tapa: o.sube, haciaAbajo: -1 },
  ]) {
    if (!tapa) continue;
    const orilla = (2 * tapa - 1) * ry * haciaAbajo;
    g.beginPath();
    g.moveTo(-sobra, -haciaAbajo * sobra);
    g.lineTo(-sobra, orilla + s * cae);
    g.quadraticCurveTo(0, orilla - haciaAbajo * 2, sobra, orilla - s * cae);
    g.lineTo(sobra, -haciaAbajo * sobra);
    g.fill();
    g.stroke();
  }
  g.restore();
  g.lineWidth = tinta;
  g.stroke(bola);
  g.restore();
}
/** @type {(g: G, c: Ceja, s: number, r: Rasgos) => void} */
function ceja(g, c, s, r) {
  g.save();
  g.translate(s * DONDE.ojo[0], DONDE.ceja - c.sube);
  g.rotate(s * c.enojo * -1);
  const { largo, arco } = CEJA;
  const raya = new Path2D();
  raya.moveTo(-largo, arco / 2);
  raya.quadraticCurveTo(0, -arco * (c.arco ?? 1), largo, arco / 2);
  g.strokeStyle = TINTA;
  g.lineWidth = r.ceja;
  g.stroke(raya);
  if (r.canas) {
    g.strokeStyle = r.canas;
    g.lineWidth = r.ceja - TRAZO * 2;
    g.stroke(raya);
  }
  g.restore();
}
/** @type {(g: G, m: Mueca) => void} */
function boca(g, m) {
  const { abre, dientes, lengua, raya } = BOCAS[m.boca];
  g.save();
  g.translate(m.corre ?? 0, DONDE.boca);
  g.scale((m.volteada ? -1 : 1) * (m.ancha ?? 1), m.ancha ?? 1);
  g.strokeStyle = TINTA;
  g.lineWidth = TRAZO;
  if (abre) {
    const hueco = new Path2D(abre);
    g.fillStyle = rojo.sombra;
    g.fill(hueco);
    g.save();
    g.clip(hueco);
    g.fillStyle = rojo.luz;
    if (lengua) g.fill(new Path2D(lengua));
    g.fillStyle = papel.luz;
    if (dientes) g.fill(new Path2D(dientes));
    g.restore();
    g.stroke(hueco);
  }
  if (raya) g.stroke(new Path2D(raya));
  g.restore();
}
/** @type {(g: G, m: Mueca, r: Rasgos) => void} */
function mueca(g, m, r) {
  if (r.cachetes)
    for (const s of [-1, 1]) {
      const { x, y, ancho, alto, cubre } = CACHETE;
      g.fillStyle = aguada(rojo.luz, cubre);
      g.beginPath();
      g.ellipse(s * x, y, ancho, alto, 0, 0, VUELTA);
      g.fill();
    }
  g.strokeStyle = TINTA;
  g.lineWidth = TRAZO / 2;
  if (r.arrugas) g.stroke(new Path2D(r.arrugas));
  [m.izq, m.der].forEach((lado, i) => {
    const s = i ? 1 : -1;
    ojo(g, lado, s, PIEL[r.piel].sombra);
    ceja(g, lado.ceja, s, r);
  });
  boca(g, m);
  if (r.bigote) {
    const p = new Path2D(r.bigote);
    g.fillStyle = r.canas ?? TINTA;
    g.fill(p);
    g.lineWidth = TRAZO;
    g.stroke(p);
  }
  if (!m.suda) return;
  g.translate(DONDE.gota[0], DONDE.gota[1]);
  const gota = new Path2D(GOTA);
  g.fillStyle = azul.luz;
  g.fill(gota);
  g.lineWidth = TRAZO;
  g.stroke(gota);
}
/** Una hoja en blanco. @type {() => G} */
export const hoja = () => lienzo(HOJA.lado * HOJA.px);
/** Dibuja las muecas de un vecino, encima de las que hubiera.
 * @type {(g: G, r: Rasgos) => void} */
export function dibuja(g, r) {
  const { lado, px, cabe } = HOJA;
  g.clearRect(0, 0, lado * px, lado * px);
  MUECAS.forEach((cual, i) => {
    g.save();
    g.beginPath();
    const [x, y] = [(i % lado) * px, Math.floor(i / lado) * px];
    g.rect(x, y, px, px);
    g.clip();
    g.translate(x + px / 2, y + px / 2);
    g.scale(px / cabe, px / cabe);
    mueca(g, r.muecas[cual], r);
    g.restore();
  });
}
/** Dónde empieza una mueca en la hoja, de 0 a 1 y de abajo para arriba.
 * @type {(cual: import("./muecas.js").Cual) => [number, number]} */
export function cuadroDe(cual) {
  const i = MUECAS.indexOf(cual);
  const { lado } = HOJA;
  return [(i % lado) / lado, 1 - (Math.floor(i / lado) + 1) / lado];
}
