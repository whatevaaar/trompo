// Los Atómicos: plástico de los sesenta con un invento adentro. Lo de adentro está
// pintado: nada es transparente. La guía: docs/estetica/familias/atomicos.md.
import { ATOMICOS as DE_ATOMICOS } from "./danos.js";
import {
  ALTURA,
  ATOMICOS as A,
  TINTA,
  oro,
  papel,
} from "../../piezas/tintas.js";
import { disco, polar, VUELTA } from "../lienzo.js";
import { TEX } from "../pintura.js";
import { GRILLO } from "./grillo.js";
import { arco, en, recorte } from "./trazos.js";
/** @import { G } from "../lienzo.js" */
/** @import { Dibujo, Tonos } from "./pintor.js" */
/** @import { Taller } from "./arte.js" */

// Una canica roja, de radio 100: su sombra, su lumbre, el remolino y el reflejo.
const CANICA = {
  penumbra:
    "M71 -71C104 -32 110 26 76 66C40 106 -24 112 -66 76C-20 84 34 66 60 24C80 -8 84 -42 71 -71Z",
  // Como las de ojo de gato: dos hojas que se tuercen adentro.
  remolino:
    "M-70 34C-60 -14 -30 -26 -2 -28C24 -32 38 -46 46 -74C66 -40 50 -8 16 0C-18 8 -46 12 -70 34Z",
  hoja: "M-44 66C-38 34 -18 24 8 20C36 14 54 2 64 -22C76 10 58 36 26 44C0 50 -22 50 -44 66Z",
  lumbre:
    "M-84 -18C-80 -56 -48 -84 -10 -88C-34 -72 -58 -48 -66 -14C-72 -6 -82 -8 -84 -18Z",
  reflejo: "M14 -84C34 -80 52 -68 62 -52L48 -44C38 -58 26 -66 10 -70Z",
  tinta: 7,
};
/** @type {(g: G, x: number, y: number, k: number, c: Tonos) => void} */
function canica(g, x, y, k, c) {
  g.save();
  g.translate(x, y);
  g.scale(k, k);
  disco(g, 0, 0, 100 + CANICA.tinta, c.tinta);
  disco(g, 0, 0, 100, c.nucleo);
  for (const [d, color] of [
    [CANICA.penumbra, c.penumbra],
    [CANICA.remolino, c.oro],
    [CANICA.hoja, c.papel],
    [CANICA.lumbre, c.lumbre],
    [CANICA.reflejo, c.papel],
  ]) {
    g.fillStyle = color;
    g.fill(new Path2D(d));
  }
  g.restore();
}

// Canica 7, desde arriba: la canica en su domo, y alrededor una órbita partida en
// dos, con una mitad más afuera que la otra.
const ORBITA = {
  // El hueco donde vive la canica, visto por la pared.
  domo: [
    [238, "tinta"],
    [226, "pared"],
  ],
  canica: 1.64,
  // Lo que cruza por delante: el filo de la pared.
  pared:
    "M-226 84C-150 66 -70 96 14 128C90 156 160 152 218 118L204 168C140 196 60 190 -18 158C-90 130 -160 122 -214 140Z",
  destello:
    "M-196 -84C-178 -130 -146 -166 -106 -190L-90 -168C-126 -144 -152 -114 -168 -74Z",
  mitades: [
    { q: 352, de: [0.24, 1.12] },
    { q: 318, de: [1.28, 2.08] },
  ],
  w: 50,
  tinta: 74,
  sombra: { w: 14, dentro: 18 },
  electrones: [
    { q: 352, a: 0.62, r: 42 },
    { q: 318, a: 1.62, r: 42 },
  ],
  estrellas: "M0 -26L6 -6L26 0L6 6L0 26L-6 6L-26 0L-6 -6Z",
  cortes: [0.16, 1.2],
  lejos: 340,
  orilla: [
    [460, 106, "tinta"],
    [470, 102, "pared"],
  ],
};
/** @type {Dibujo["planta"]} */
function orbita(g, c) {
  const o = ORBITA;
  for (const [q, w, tono] of o.orilla)
    arco(g, Number(q), 0, VUELTA, Number(w), c[tono]);
  for (const { q, de } of o.mitades) {
    const [a, b] = de.map((v) => v * Math.PI);
    arco(g, q, a, b, o.tinta, c.tinta, "round");
    arco(g, q, a, b, o.w, c.papel, "round");
    arco(g, q - o.sombra.dentro, a, b, o.sombra.w, c.reflejo, "round");
  }
  for (const { q, a, r } of o.electrones) {
    const [x, y] = polar(q, a * Math.PI);
    disco(g, x, y, r + CANICA.tinta * 2, c.tinta);
    disco(g, x, y, r, c.oro);
  }
  for (const a of o.cortes)
    en(g, ...polar(o.lejos, a * Math.PI), 0, () => {
      g.fillStyle = c.pared;
      g.fill(new Path2D(o.estrellas));
    });
  for (const [q, tono] of o.domo) disco(g, 0, 0, Number(q), c[tono]);
  canica(g, 0, 0, o.canica, c);
  // Sin pasarse del domo: la orilla de la cabeza también es su cuello.
  g.beginPath();
  g.arc(0, 0, Number(o.domo[1][0]), 0, VUELTA);
  g.clip();
  g.fillStyle = c.pared;
  g.fill(new Path2D(o.pared));
  recorte(g, o.destello, c.papel, c.papel, { grueso: 2 });
}

// De frente: la carcasa turquesa deja ver la canica por los costados; el nombre va
// en una placa opaca.
const LADO = {
  placa:
    "M-300 -92C-200 -102 200 -102 300 -92C338 -60 338 70 300 102C200 110 -200 110 -300 102C-338 70 -338 -60 -300 -92Z",
  nombre: 281,
  costados: [0, TEX.ancho / 2, TEX.ancho],
  canica: { y: 262, k: 1.18 },
  barra: [
    [326, 46, "tinta"],
    [334, 12, "reflejo"],
  ],
  destellos: [
    "M-136 150L-104 150L-150 260L-160 252Z",
    "M-84 150L-70 150L-96 206L-104 200Z",
  ],
  siete: { y: 262, r: 47, px: 74 },
  cinturon: [
    [428, 12, "tinta"],
    [440, 20, "reflejo"],
    [460, 12, "tinta"],
  ],
  // Las costillas de abajo, que se juntan en la punta.
  costillas: 3,
  costilla: "M-150 480L150 480L118 780L-118 780Z",
  lomo: "M-112 486L-84 486L-66 780L-92 780Z",
};
/** @type {(g: G, c: Tonos, conSiete: boolean) => void} */
function ventana(g, c, conSiete) {
  canica(g, 0, LADO.canica.y, LADO.canica.k, c);
  if (conSiete) {
    const { y, r, px } = LADO.siete;
    disco(g, 0, y, r + CANICA.tinta, c.tinta);
    disco(g, 0, y, r, c.papel);
    g.fillStyle = c.tinta;
    g.textAlign = "center";
    g.textBaseline = "middle";
    g.font = `400 ${px}px "Chango", sans-serif`;
    g.fillText("7", 0, y);
  }
  for (const d of LADO.destellos) {
    g.fillStyle = c.papel;
    g.fill(new Path2D(d));
  }
}
/** @type {Dibujo["lado"]} */
function costado(g, c) {
  const { ancho, alto } = TEX;
  g.fillStyle = c.pared;
  g.fillRect(0, 0, ancho, alto);
  for (const [i, x] of LADO.costados.entries())
    en(g, x, 0, 0, () => ventana(g, c, i === 1));
  /** @type {(franjas: (string | number)[][]) => void} */
  const franjas = (todas) => {
    for (const [y, h, tono] of todas) {
      g.fillStyle = c[tono];
      g.fillRect(0, Number(y), ancho, Number(h));
    }
  };
  franjas(LADO.barra);
  for (const x of [1, 2 + 1])
    en(g, (x * ancho) / (2 + 2), LADO.nombre, 0, () => {
      recorte(g, LADO.placa, c.noche, c.tinta);
    });
  for (let i = 0; i <= LADO.costillas; i++)
    en(g, (i * ancho) / LADO.costillas, 0, 0, () => {
      recorte(g, LADO.costilla, c.noche, c.tinta);
      recorte(g, LADO.lomo, c.reflejo, c.reflejo, { grueso: 1 });
    });
  franjas(LADO.cinturon);
}

/** @type {Dibujo} */
const CANICA_7 = {
  tonos: {
    fondo: A.noche,
    noche: A.noche,
    pared: A.pared,
    reflejo: A.reflejo,
    nucleo: A.nucleo,
    penumbra: A.penumbra,
    lumbre: A.lumbre,
    oro: oro.base,
    papel: papel.base,
    cara: papel.base,
    tinta: TINTA,
  },
  altura: {
    fondo: ALTURA.filo,
    noche: ALTURA.filo,
    pared: ALTURA.plano,
    reflejo: ALTURA.plano,
    nucleo: ALTURA.plano,
    penumbra: ALTURA.plano,
    lumbre: ALTURA.plano,
    oro: ALTURA.plano,
    papel: ALTURA.plano,
    cara: ALTURA.cara,
    tinta: ALTURA.tinta,
  },
  lado: costado,
  planta: orbita,
  aros: [
    [490, "pared"],
    [412, "noche"],
    [368, "papel"],
    [300, "noche"],
    [238, "pared"],
    [170, "nucleo"],
  ],
};
/** Plástico liso: un brillo chico y muy duro. @type {Taller} */
export const ATOMICOS = {
  material: { roughness: 0.3, metalness: 0, envMapIntensity: 2, bumpScale: 3 },
  dano: DE_ATOMICOS,
  dibujos: { "canica-7": CANICA_7, grillo: GRILLO },
};
