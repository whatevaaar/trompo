// Fieras del Ring: lámina estampada con forma de máscara de lucha, vista desde
// arriba. La guía: docs/estetica/familias/ring.md.
import { RING as DE_RING } from "./danos.js";
import { ALTURA, RING as R, TINTA, oro, papel } from "../../piezas/tintas.js";
import { TEX } from "../pintura.js";
import { en, espejo, puntos, recorte } from "./trazos.js";
/** @import { G } from "../lienzo.js" */
/** @import { Dibujo, Tonos } from "./pintor.js" */
/** @import { Taller } from "./arte.js" */

// El Candado, desde arriba. El ojo de la derecha; el otro es su espejo: cuadrado
// por fuera y redondo por dentro. En medio, el candado: su arco rodea el eje.
const MASCARA = {
  marco:
    "M98 104C122 20 220 -40 306 -90L470 -186L560 -150L540 250L420 262C350 330 230 352 156 306C100 268 84 180 98 104Z",
  ojo: "M150 120C170 60 250 10 330 -40L432 -96C446 -20 430 110 392 196C340 262 250 300 190 262C150 236 138 170 150 120Z",
  // El grueso de la lámina: se ve que el ojo es un hueco.
  hondo:
    "M150 120C170 60 250 10 330 -40L432 -96L436 -40L340 16C270 56 204 100 190 150C182 200 200 240 214 272L190 262C150 236 138 170 150 120Z",
  brillo:
    "M150 30C190 -14 250 -44 310 -76L420 -140L430 -122L318 -56C262 -26 206 6 170 50Z",
  gancho:
    "M-152 60L-152 -92C-152 -296 152 -296 152 -92L152 60L76 60L76 -88C76 -196 -76 -196 -76 -88L-76 60Z",
  destello:
    "M-126 -96C-122 -214 -38 -244 20 -238L8 -212C-46 -212 -98 -180 -100 -96Z",
  caja: "M-164 8C-60 -6 60 -6 164 8C178 92 170 180 138 252C60 276 -60 276 -138 252C-170 180 -178 92 -164 8Z",
  corte: "M-138 36L-20 26L-92 232L-118 226C-140 168 -146 100 -138 36Z",
  chapa:
    "M0 66C34 66 54 92 54 120C54 142 42 156 28 166L44 226L-44 226L-28 166C-42 156 -54 142 -54 120C-54 92 -34 66 0 66Z",
  // Atrás, las llamas de la nuca y por donde se amarra.
  llama:
    "M40 -214L64 -560L150 -380L214 -560L262 -350L400 -480L372 -290L560 -330L420 -190L300 -128C230 -104 150 -150 40 -214Z",
  llamaDentro:
    "M84 -226L100 -400L156 -300L212 -430L240 -284L338 -376L318 -236L420 -258L330 -186C250 -150 160 -182 84 -226Z",
  nuca: "M-62 -520L62 -520L62 -262L-62 -262Z",
  tela: "M-38 -520L38 -520L38 -262L-38 -262Z",
  cruces: [-412, -318],
  // El candado va más chico que los ojos: son ellos los que se reconocen.
  candado: { y: -34, k: 0.7 },
  nariz: "M-96 120L96 120C86 210 60 300 0 372C-60 300 -86 210 -96 120Z",
};
const SATIN = { q: 486, filas: 7, paso: 25, radio: 9 };
const CORDON = "M-104 -32L-88 -48L104 34L88 50ZM104 -32L88 -48L-104 34L-88 50Z";
/** Una cruz de cordón. @type {(g: G, y: number, c: Tonos) => void} */
const cruz = (g, y, c) =>
  en(g, 0, y, 0, () => recorte(g, CORDON, c.papel, c.tinta));
/** @type {Dibujo["planta"]} */
function mascara(g, c) {
  puntos(g, SATIN, c.honda);
  espejo(g, () => {
    recorte(g, MASCARA.llama, c.oro, c.tinta, { grueso: 12 });
    recorte(g, MASCARA.llamaDentro, c.papel, c.tinta, { grueso: 7 });
  });
  recorte(g, MASCARA.nuca, c.papel, c.tinta);
  recorte(g, MASCARA.tela, c.costura, c.tinta, { grueso: 5 });
  for (const y of MASCARA.cruces) cruz(g, y, c);
  recorte(g, MASCARA.nariz, c.honda, c.tinta);
  espejo(g, () => {
    recorte(g, MASCARA.marco, c.oro, c.tinta, { grueso: 12 });
    recorte(g, MASCARA.brillo, c.brillo, c.brillo, { grueso: 1 });
    recorte(g, MASCARA.ojo, c.papel, c.tinta, { grueso: 12 });
    recorte(g, MASCARA.hondo, c.tinta, c.tinta, { grueso: 1 });
  });
  const { y, k } = MASCARA.candado;
  en(g, 0, y, 0, () => {
    g.scale(k, k);
    recorte(g, MASCARA.gancho, c.oro, c.tinta, { grueso: 16 });
    recorte(g, MASCARA.destello, c.papel, c.papel, { grueso: 1 });
    recorte(g, MASCARA.caja, c.oro, c.tinta, { grueso: 16 });
    recorte(g, MASCARA.corte, c.brillo, c.brillo, { grueso: 1 });
    recorte(g, MASCARA.chapa, c.tinta, c.tinta, { grueso: 2 });
  });
}

// De frente: las patillas de oro bajan por los costados y dejan el nombre en
// medio; sobre ellas va la costura, con sus cruces de cordón.
const LADO = {
  costados: [0, TEX.ancho / 2, TEX.ancho],
  patilla:
    "M-196 130L196 130C186 210 160 262 158 330C158 372 176 404 196 430L-196 430C-176 404 -158 372 -158 330C-160 262 -186 210 -196 130Z",
  filo: "M-164 130C-154 212 -132 262 -130 330C-130 366 -140 392 -152 414L-128 414C-112 388 -104 362 -104 330C-106 262 -128 212 -136 130Z",
  costura: "M-62 130L62 130L62 446L-62 446Z",
  tela: "M-38 130L38 130L38 446L-38 446Z",
  cruces: [196, 274, 352],
  // El cinturón, y abajo la V de lámina sobre papel.
  cinturon: [
    [400, 56, "tinta"],
    [409, 38, "oro"],
    [414, 8, "brillo"],
  ],
  cono: 452,
  uve: "M-512 470L512 470L512 500C380 520 190 610 0 752C-190 610 -380 520 -512 500Z",
  uveFilo:
    "M-512 496C-380 516 -190 606 0 748C190 606 380 516 512 496L512 536C390 556 200 640 0 790C-200 640 -390 556 -512 536Z",
  // La boca de la máscara: ahí va el nombre.
  boca: {
    y: 282,
    marco:
      "M-352 -58C-300 -126 -180 -128 0 -104C180 -128 300 -126 352 -58C358 -10 344 54 318 92C220 124 100 126 0 122C-100 126 -220 124 -318 92C-344 54 -358 -10 -352 -58Z",
    fondo:
      "M-328 -50C-284 -100 -170 -104 0 -82C170 -104 284 -100 328 -50C332 -8 320 42 300 74C210 100 96 104 0 100C-96 104 -210 100 -300 74C-320 42 -332 -8 -328 -50Z",
  },
  punto: { x: 24, y: [386, 370, 354], r: [9, 6.5, 4] },
};
/** @type {(g: G, c: Tonos) => void} */
function patilla(g, c) {
  recorte(g, LADO.patilla, c.oro, c.tinta, { grueso: 12 });
  recorte(g, LADO.filo, c.papel, c.papel, { grueso: 1 });
  recorte(g, LADO.costura, c.papel, c.tinta);
  recorte(g, LADO.tela, c.costura, c.tinta, { grueso: 5 });
  for (const y of LADO.cruces) cruz(g, y, c);
}
/** @type {Dibujo["lado"]} */
function costado(g, c) {
  const { ancho, alto } = TEX;
  g.fillStyle = c.lamina;
  g.fillRect(0, 0, ancho, alto);
  const { x: paso, y: filas, r } = LADO.punto;
  g.fillStyle = c.honda;
  g.beginPath();
  filas.forEach((y, f) => {
    for (let i = 0; i * paso < ancho; i++) {
      const x = (i + (f % 2) / 2) * paso;
      g.moveTo(x + r[f], y);
      g.arc(x, y, r[f], 0, 2 * Math.PI);
    }
  });
  g.fill();
  g.fillStyle = c.papel;
  g.fillRect(0, LADO.cono, ancho, alto);
  for (const x of [1, 2 + 1])
    en(g, (x * ancho) / (2 + 2), 0, 0, () => {
      recorte(g, LADO.uveFilo, c.oro, c.tinta);
      recorte(g, LADO.uve, c.lamina, c.tinta);
    });
  const { y: boca, marco, fondo } = LADO.boca;
  for (const x of [1, 2 + 1])
    en(g, (x * ancho) / (2 + 2), boca, 0, () => {
      recorte(g, marco, c.oro, c.tinta);
      recorte(g, fondo, c.costura, c.tinta, { grueso: 6 });
    });
  for (const x of LADO.costados) en(g, x, 0, 0, () => patilla(g, c));
  for (const [y, h, tono] of LADO.cinturon) {
    g.fillStyle = c[tono];
    g.fillRect(0, Number(y), ancho, Number(h));
  }
}

/** @type {Dibujo} */
const CANDADO = {
  tonos: {
    fondo: R.lamina,
    lamina: R.lamina,
    honda: R.honda,
    oro: oro.base,
    brillo: R.brillo,
    costura: R.costura,
    papel: papel.base,
    cara: papel.base,
    tinta: TINTA,
  },
  altura: {
    fondo: ALTURA.plano,
    lamina: ALTURA.plano,
    honda: ALTURA.plano,
    oro: ALTURA.cara,
    brillo: ALTURA.cara,
    costura: ALTURA.hondo,
    papel: ALTURA.fondo,
    cara: ALTURA.cara,
    tinta: ALTURA.hondo,
  },
  lado: costado,
  planta: mascara,
  aros: [
    [490, "oro"],
    [452, "papel"],
    [290, "oro"],
    [120, "lamina"],
    [60, "tinta"],
  ],
};
/** Lámina estampada: refleja y está repujada. @type {Taller} */
export const RING = {
  material: {
    roughness: 0.56,
    metalness: 0.25,
    envMapIntensity: 2.4,
    bumpScale: 9,
  },
  dano: DE_RING,
  dibujos: { candado: CANDADO },
};
