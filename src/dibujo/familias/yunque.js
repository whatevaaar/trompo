// El Yunque, el trompo de Don Clavo (ADR 0047): un tronco ahumado que se ve pesado,
// fajado con cinchos de fierro y remaches, y el nombre en una placa atornillada.
import { ALTURA, TINTA, YUNQUE as Y, oro, papel } from "../../piezas/tintas.js";
import { disco, polar, VUELTA } from "../lienzo.js";
import { TEX } from "../pintura.js";
import { veta } from "./merced.js";
import { arco, en, recorte } from "./trazos.js";
/** @import { G } from "../lienzo.js" */
/** @import { Dibujo, Tonos } from "./pintor.js" */

const REMACHE = { tinta: 7, brilla: 0.35 };
/** @type {(g: G, x: number, y: number, q: number, c: Tonos) => void} */
function remache(g, x, y, q, c) {
  disco(g, x, y, q + REMACHE.tinta, c.tinta);
  disco(g, x, y, q, c.filo);
  const corre = q * REMACHE.brilla;
  disco(g, x + corre, y + corre, q - corre, c.fierro);
}

const LADO = {
  veta: { y: [0, 2048], x: [-60, 800], n: 70, w: [5, 16] },
  // De dónde a dónde va cada cincho, y cada cuánto lleva remache.
  cinchos: [
    { y: 122, alto: 56, q: 12, cada: 128 },
    { y: 396, alto: 64, q: 14, cada: 128 },
    { y: 566, alto: 40, q: 0, cada: 0 },
    { y: 668, alto: 100, q: 0, cada: 0 },
  ],
  canto: 9,
  placa: {
    y: 284,
    marco: "M-332 -52L-290 -94L290 -94L332 -52L332 52L290 94L-290 94L-332 52Z",
    brillo: "M-312 -46L-282 -76L282 -76L296 -62L-274 -62L-298 -38Z",
    tornillos: [-306, 306],
    q: 12,
  },
  // El yunque, entre nombre y nombre; encima, el golpe.
  yunque: {
    y: 300,
    d: "M-146 -44C-112 -30 -84 -28 -62 -34L-62 -58L128 -58L128 -18C90 -14 60 4 54 34L98 66L98 88L-74 88L-74 66L-34 34C-40 6 -92 -2 -146 -44Z",
    brillo: "M-54 -48L118 -48L118 -36L-54 -36Z",
    chispas:
      "M26 -76L34 -116L42 -76ZM-8 -80L-26 -112L10 -84ZM60 -84L92 -112L76 -78Z",
  },
};
/** @type {Dibujo["lado"]} */
function costado(g, c, r) {
  g.fillStyle = c.palo;
  g.fillRect(0, 0, TEX.ancho, TEX.alto);
  g.save();
  g.transform(0, 1, 1, 0, 0, 0);
  veta(g, r, LADO.veta, [c.veta, c.claro, c.veta]);
  g.restore();
  for (const { y, alto, q, cada } of LADO.cinchos) {
    g.fillStyle = c.tinta;
    g.fillRect(0, y - LADO.canto, TEX.ancho, alto + 2 * LADO.canto);
    g.fillStyle = c.fierro;
    g.fillRect(0, y, TEX.ancho, alto);
    g.fillStyle = c.filo;
    g.fillRect(0, y, TEX.ancho, LADO.canto);
    if (!q) continue;
    for (let x = cada / 2; x < TEX.ancho; x += cada)
      remache(g, x, y + alto / 2, q, c);
  }
  const { placa, yunque } = LADO;
  for (const x of [0, TEX.ancho / 2, TEX.ancho])
    en(g, x, yunque.y, 0, () => {
      recorte(g, yunque.chispas, c.lumbre, c.tinta, { grueso: 6 });
      recorte(g, yunque.d, c.fierro, c.tinta, { grueso: 10 });
      recorte(g, yunque.brillo, c.filo, c.filo, { grueso: 1 });
    });
  for (const x of [1, 2 + 1])
    en(g, (x * TEX.ancho) / (2 + 2), placa.y, 0, () => {
      recorte(g, placa.marco, c.hondo, c.tinta, { grueso: 11 });
      recorte(g, placa.brillo, c.filo, c.filo, { grueso: 1 });
      for (const t of placa.tornillos) remache(g, t, 0, placa.q, c);
    });
}

// Desde arriba: la tapa del tronco, con sus anillos, y una cruz de fierro que la
// amarra. En medio, la cabeza de un clavo.
const TAPA = {
  anillos: [
    [392, 10],
    [344, 7],
    [300, 12],
    [210, 8],
    [170, 6],
  ],
  cincho: { q: 452, w: 76, remaches: 16, mide: 14 },
  brazo: "M-52 -420L52 -420L52 420L-52 420Z",
  luz: "M-52 -420L-34 -420L-34 420L-52 420Z",
  clavos: [356, 276],
  clavo: [
    [122, "tinta"],
    [110, "filo"],
    [96, "fierro"],
  ],
  cabeza: "M-62 -36L0 -72L62 -36L62 36L0 72L-62 36Z",
};
/** @type {Dibujo["planta"]} */
function tapa(g, c) {
  disco(g, 0, 0, TEX.alto, c.palo);
  for (const [q, w] of TAPA.anillos) arco(g, q, 0, VUELTA, w, c.veta);
  const { q, w, remaches, mide } = TAPA.cincho;
  arco(g, q, 0, VUELTA, w + 2 * LADO.canto, c.tinta);
  arco(g, q, 0, VUELTA, w, c.fierro);
  arco(g, q + w / 2 - LADO.canto, 0, VUELTA, LADO.canto, c.filo);
  for (const a of [1, 2 + 1])
    en(g, 0, 0, (a * Math.PI) / (2 + 2), () => {
      recorte(g, TAPA.brazo, c.fierro, c.tinta);
      recorte(g, TAPA.luz, c.filo, c.filo, { grueso: 1 });
      for (const y of TAPA.clavos)
        for (const lado of [-1, 1]) remache(g, 0, y * lado, mide, c);
    });
  for (let i = 0; i < remaches; i++) {
    const [x, y] = polar(q, (i * VUELTA) / remaches);
    remache(g, x, y, mide, c);
  }
  for (const [radio, tono] of TAPA.clavo)
    disco(g, 0, 0, Number(radio), c[tono]);
  recorte(g, TAPA.cabeza, c.hondo, c.tinta, { grueso: 6 });
}

/** @type {Dibujo} */
export const YUNQUE = {
  tonos: {
    fondo: Y.palo,
    palo: Y.palo,
    claro: Y.claro,
    veta: Y.veta,
    fierro: Y.fierro,
    filo: Y.filo,
    hondo: Y.hondo,
    lumbre: oro.base,
    cara: papel.base,
    tinta: TINTA,
  },
  altura: {
    fondo: ALTURA.fondo,
    palo: ALTURA.fondo,
    claro: ALTURA.plano,
    veta: ALTURA.hondo,
    fierro: ALTURA.filo,
    filo: ALTURA.cara,
    hondo: ALTURA.tinta,
    lumbre: ALTURA.plano,
    cara: ALTURA.cara,
    tinta: ALTURA.hondo,
  },
  lado: costado,
  planta: tapa,
  aros: [
    [490, "fierro"],
    [414, "palo"],
    [300, "veta"],
    [236, "fierro"],
    [110, "filo"],
  ],
};
