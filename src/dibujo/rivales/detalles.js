import { tinta, TINTA, TINTAS } from "../../piezas/tintas.js";
/** @import { Pieza } from "../bulto.js" */
export const negro = tinta.sombra;
export const lados = [-1, 1];
/** El accesorio se monta en la muñeca y gira con la palma.
 * @type {(color: string, bocaAbajo?: boolean)=>Pieza[]} */
export function juguete(color, bocaAbajo = false) {
  const cono = { punta: 0.046, alto: 0.32 };
  const s = bocaAbajo ? -1 : 1;
  const h = {
    centro: 0.49,
    franja: 0.49,
    tapa: 0.8,
    cono: 0.13,
    punta: -0.048,
    radio: 0.32,
  };
  /** @type {Pieza[]} */
  const partes = [
    {
      color: TINTAS.papel,
      bola: [0.35, 0.34, 0.35],
      en: [0, h.centro * s, 0.56],
    },
    {
      color,
      palo: [0.357, 0.357, 0.115],
      en: [0, h.franja * s, 0.56],
      sinFilo: true,
    },
    {
      color: TINTAS.rojo,
      palo: [0.24, 0.24, 0.075],
      en: [0, h.tapa * s, 0.56],
    },
    {
      color: TINTAS.oro,
      palo: bocaAbajo
        ? [cono.punta, h.radio, cono.alto]
        : [h.radio, cono.punta, cono.alto],
      en: [0, h.cono * s, 0.56],
    },
    { color: TINTA, bola: [0.065, 0.085, 0.065], en: [0, h.punta * s, 0.56] },
  ];
  // En la palma la referencia es la punta. Dos motas de esmalte
  // permiten ver que gira aunque el trompo sea simétrico.
  if (!bocaAbajo) {
    const radio = 0.085,
      punta = radio - h.punta,
      rayita = 0.356;
    for (const p of partes)
      if (p.en) {
        p.en[1] += punta;
        p.en[2] = 0;
      }
    for (const lado of lados)
      partes.push({
        color: TINTAS.oro,
        en: [0, h.centro + punta, lado * rayita],
        bola: [0.064, 0.056, 0.016],
        sinFilo: true,
      });
  }
  return partes;
}
/** @type {(alto: number, ancho: number)=>Pieza[]} */
export function lentes(alto, ancho) {
  /** @type {Pieza[]} */
  const partes = [
    {
      color: TINTA,
      en: [0, alto, 1.08],
      caja: [0.29, 0.064, 0.06],
      sinFilo: true,
    },
  ];
  const marco = { centro: 0.454, grosor: 0.069 };
  for (const s of lados)
    for (const d of lados) {
      const x = marco.centro * s;
      partes.push(
        {
          color: TINTA,
          en: [x, alto + d * ancho, 1.044],
          caja: [0.81, marco.grosor, 0.077],
          sinFilo: true,
        },
        {
          color: TINTA,
          en: [x + d * marco.centro - d * marco.grosor, alto, 1.044],
          caja: [marco.grosor, ancho * 2, 0.077],
          sinFilo: true,
        },
      );
    }
  return partes;
}
