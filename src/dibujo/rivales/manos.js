// Z avanza desde la muñeca hacia las yemas. Las cuatro siluetas comparten
// palma y falanges. El objeto y sus dedos se sueldan en el mismo segmento.
import { TINTA } from "../../piezas/tintas.js";
/** @import { Pieza } from "../bulto.js" */
/** @typedef {"suelta"|"puño"|"pinza"|"palma"} Agarre */
const FALANGES = [
  { y: 0.224, largo: 0.29 },
  { y: 0.079, largo: 0.33 },
  { y: -0.073, largo: 0.301 },
  { y: -0.207, largo: 0.23 },
];
const MANO = {
  espesor: 0.126,
  media: 0.5,
  base: 0.43,
  cierra: 0.221,
  hueco: 0.091,
  ancho: 0.102,
};
const pinzado = { largo: 0.342, centro: 0.5 },
  libre = { largo: 0.268, centro: 0.364 };
const DORSO = {
  suelta: { dobla: 0.13, separa: 1, altura: 0.218, angulo: 0.59 },
  puño: { dobla: 0.81, separa: 0.94, altura: 0.19, angulo: -0.63 },
  pinza: { dobla: 0.66, separa: 1, altura: 0.22, angulo: 0.12 },
  palma: { dobla: -0.12, separa: 1.14, altura: 0.28, angulo: 0.37 },
};
/** @type {(color:string,s:number,agarre:Agarre)=>Pieza[]} */
export function dedos(color, s, agarre) {
  const { dobla, separa, altura, angulo } = DORSO[agarre];
  const { base, espesor, media, cierra, hueco, ancho } = MANO;
  const pinza = agarre === "pinza";
  const forma = pinza ? pinzado : libre;
  const pulgar = {
    color,
    bola: [0.137, 0.121, forma.largo],
    en: [s * espesor, altura, forma.centro],
    gira: [angulo, 0, 0],
  };
  /** @type {Pieza[]} */
  const partes = [
    { color, caja: [0.438, 0.576, 0.605], radio: 0.19, en: [0, 0, 0.246] },
    pulgar,
  ];
  for (const [i, { y, largo }] of FALANGES.entries()) {
    const curva = pinza && !i ? 0 : dobla;
    const z = base + largo * media;
    const lado = -s * Math.sin(curva);
    // El nudillo sale del dorso y la punta se recoge hacia la palma.
    const nudillo = {
      color,
      bola: [0.157, hueco, largo],
      en: [s * ancho, y * separa, z],
      gira: [0, lado, 0],
      sinFilo: true,
    };
    partes.push(nudillo);
    if (curva > media)
      partes.push({
        color,
        bola: [0.19, hueco, 0.119],
        en: [-s * ancho, y * separa, z + espesor],
        sinFilo: true,
      });
    if (i)
      partes.push({
        color: TINTA,
        bola: [0.012, 0.014, 0.147],
        en: [s * cierra, y * separa + hueco * media, z],
        gira: [0, lado, 0],
        sinFilo: true,
      });
  }
  return partes;
}
// Perfil torneado del antebrazo. El codo es ancho y la muñeca se estrecha
// hasta quedar dentro de la palma incluso cuando está flexionada.
const PERFIL = [
  [0, -0.39],
  [0.229, -0.318],
  [0.36, -0.184],
  [0.414, 0.034],
  [0.421, 0.39],
  [0.385, 0.82],
  [0.311, 1.46],
  [0.246, 1.9],
  [0.217, 2.08],
  [0, 2.16],
];
/** @type {(color:string)=>Pieza} */
export const antebrazo = (color) => ({
  color,
  torno: PERFIL,
  gira: [Math.PI / 2, 0, 0],
});
