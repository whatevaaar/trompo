// El fondo de la cancha: la barda rotulada, sus murales y la malla.
import { lista } from "../base/num.js";
import { rango } from "../base/rng.js";
import { TINTA, TINTAS } from "../piezas/tintas.js";
import { rotula } from "./letras.js";
import { VUELTA } from "./lienzo.js";
import { mancha } from "./plumilla.js";
import { en, puntos, sello, TELON, TINTERO } from "./telon.js";
/** @import { G } from "./lienzo.js" */
/** @import { PintaTelon } from "./telon.js" */

const MURO = {
  zoclo: 4,
  alto: 27,
  colores: { muro: TINTAS.rojo, zoclo: "#2f7b60", sombra: "#a9161f" },
  puntos: { alto: 13, paso: 1.7 },
  // Las rayas blancas de arriba y de abajo.
  raya: 1.4,
};
const LETRERO = {
  texto: "Aquí nadie se raja",
  y: -11.4,
  px: 9,
  ancho: 60,
  grueso: 0.75,
  fondo: 1.3,
  letra: /** @type {const} */ ("bloque"),
  cara: TINTAS.oro,
};
const MURAL = {
  y: -16,
  ancho: 44,
  rayos: 15,
  // Dónde va cada uno y si lleva balón o estrella.
  lugares: [
    { x: -140, balon: true },
    { x: -62, balon: false },
    { x: 62, balon: false },
    { x: 140, balon: true },
  ],
  redondo: "M0 -8 A8 8 0 1 1 0 8 A8 8 0 1 1 0 -8Z",
  estrella:
    "M0 -6 L1.8 -1.9 L6 -1.8 L2.7 1 L3.8 5.2 L0 2.8 L-3.8 5.2 L-2.7 1 L-6 -1.8 L-1.8 -1.9Z",
  parche: "M0 -3 L2.8 -.9 L1.8 2.4 L-1.8 2.4 L-2.8 -.9Z",
  costura:
    "M0 -3 V-8 M2.8 -.9 L7.6 -2.5 M1.8 2.4 L4.7 6.5 M-1.8 2.4 L-4.7 6.5 M-2.8 -.9 L-7.6 -2.5",
};
const TARDE = { lejos: "#f7b765", cerca: "#fbd08a", alto: 9 };
const ARBOLES = {
  cuantos: 16,
  paso: 23,
  chueco: [-4, 4],
  copas: [
    [-6, -30, 7],
    [5, -31, 8],
    [0, -36, 7],
  ],
  color: "#2f7350",
};
const MALLA = {
  paso: 3.2,
  w: 0.24,
  postes: 15,
  entre: 24,
  poste: "M-.7 0 V-48 H.7 V0Z",
};
const PASTO = {
  cuantos: 70,
  alto: [0.25, 0.85],
  mata: "M-1 0 Q-1 -4 -1.8 -4 Q0 -4 0 0 Q.4 -5.6 1.4 -5.2 Q.8 -1 1 0Z",
  color: "#58ab7c",
};

/** Rayos con su sol o su balón al centro.
 * @type {(g: G, x: number, balon: boolean) => void} */
function mural(g, x, balon) {
  const { ancho, y, rayos } = MURAL;
  g.save();
  g.beginPath();
  g.rect(x - ancho / 2, -MURO.alto, ancho, MURO.alto - MURO.zoclo);
  g.clip();
  g.fillStyle = TINTAS.oro;
  g.fillRect(x - ancho / 2, -MURO.alto, ancho, MURO.alto);
  g.fillStyle = balon ? "#3f9273" : TINTAS.azul;
  for (let i = 0; i < rayos; i++) {
    g.beginPath();
    g.moveTo(x, y);
    g.arc(x, y, ancho, (i * VUELTA) / rayos, ((i + 1 / 2) * VUELTA) / rayos);
    g.fill();
  }
  en(g, x, y, 1, () => {
    sello(g, MURAL.redondo, TINTAS.papel, TINTERO.grueso);
    if (!balon) return sello(g, MURAL.estrella, TINTAS.rojo);
    sello(g, MURAL.parche, TINTA);
    sello(g, MURAL.costura, null, TINTERO.grueso);
  });
  g.restore();
}
/** La malla ciclónica, con sus postes. @type {(g: G) => void} */
function malla(g) {
  const { alto, ancho } = TELON;
  const { paso, w, postes, entre, poste } = MALLA;
  const sube = alto - MURO.alto;
  g.strokeStyle = TINTA;
  g.lineWidth = w;
  g.beginPath();
  for (let x = -ancho / 2 - sube; x < ancho / 2; x += paso) {
    g.moveTo(x, -MURO.alto);
    g.lineTo(x + sube, -alto);
    g.moveTo(x + sube, -MURO.alto);
    g.lineTo(x, -alto);
  }
  g.stroke();
  for (let i = 0; i < postes; i++)
    en(g, (i - (postes - 1) / 2) * entre, 0, 1, () =>
      sello(g, poste, TINTAS.papel, TINTERO.fino),
    );
}
/** @type {PintaTelon} */
export function* muro(g, r) {
  const { ancho, alto } = TELON;
  const lado = ancho / 2;
  g.fillStyle = TARDE.lejos;
  g.fillRect(-lado, -alto, ancho, alto);
  g.fillStyle = TARDE.cerca;
  g.fillRect(-lado, -MURO.alto - TARDE.alto, ancho, TARDE.alto);
  const { cuantos, paso, chueco, copas, color } = ARBOLES;
  const arboles = lista(
    cuantos,
    (i) => (i - (cuantos - 1) / 2) * paso + rango(r, chueco),
  );
  for (const x of arboles)
    for (const [dx, y, q] of copas) mancha(g, r, x + dx, y, q, color, 1);
  yield;
  malla(g);
  yield;
  const { zoclo, colores, raya } = MURO;
  g.fillStyle = colores.muro;
  g.fillRect(-lado, -MURO.alto, ancho, MURO.alto);
  const { alto: hasta, paso: punto } = MURO.puntos;
  puntos(g, [-lado, -zoclo, ancho, hasta], punto, colores.sombra);
  for (const { x, balon } of MURAL.lugares) mural(g, x, balon);
  yield;
  rotula(g, LETRERO.texto, 0, LETRERO.y, LETRERO);
  g.fillStyle = colores.zoclo;
  g.fillRect(-lado, -zoclo, ancho, zoclo);
  for (const y of [zoclo, MURO.alto]) {
    const d = `M${-lado} ${-y - raya / 2} h${ancho} v${raya} h${-ancho}Z`;
    sello(g, d, TINTAS.papel, TINTERO.fino);
  }
  for (let i = 0; i < PASTO.cuantos; i++)
    en(g, (r() - 1 / 2) * ancho, 0, rango(r, PASTO.alto), () =>
      sello(g, PASTO.mata, PASTO.color, TINTERO.fino),
    );
}
