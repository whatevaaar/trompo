import { tender } from "./piola.js";
import { InstancedMesh } from "three";
// Un pivote por parte que cambia de pose. Las medidas se expresan en el
// espacio local del busto, con el eje Z hacia quien mira.
import { brazo, firme, impulso } from "./gestos.js";
import { Group, Mesh } from "three";
import { segmento } from "../bulto.js";
import { TINTA, TINTAS, MADERA } from "../../piezas/tintas.js";
/** @import {Pieza} from "../bulto.js" */
/**
 * @typedef {object} Ficha
 * @property {string} nombre
 * @property {string} piel
 * @property {boolean} [infantil]
 * @property {boolean} [piola]
 * @property {{ceja:number,sonrisa:number,giro:number,guiño:number,desafio:boolean}} [rasgos]
 * @property {string} camisa
 * @property {number[]} escala
 * @property {number[]} cabeza
 * @property {Pieza[]} pelo
 * @property {Pieza[]} ropa
 * @property {Pieza[]} frente
 * @property {number[]} actitud
 * @property {import("./gestos.js").Ademan} [gesto]
 * @property {Pieza[]} [izquierda]
 * @property {Pieza[]} [derecha]
 */
/** @type {(color:string,en:number[],bola:number[],sinFilo?:boolean)=>Pieza} */
export const ovalo = (color, en, bola, sinFilo = false) => ({
  color,
  en,
  bola,
  sinFilo,
});
/** @type {(color:string,en:number[],caja:number[],radio?:number)=>Pieza} */
export const bloque = (color, en, caja, radio) => ({ color, en, caja, radio });
const sorpresa = [0.145, 0.12, 0.045];
const craneo = [2.08, 2.04, 1.7];
const anchoCuello = [1.1, 1, 1];
const sien = 1.068;
const canal = 1.12;
const hombro = 1.39;
const inclinacion = 0.34;

const lados = [-1, 1];
const cuello = [0, 0.48, 0],
  base = [0, -1.28, 0],
  altura = 1.02;
const pecho = [3, 3.6, 1.48],
  grosor = 0.43;
const centro = [0, 0.54, 0],
  nariz = [0, 0.45, 0.89],
  punta = [0.247, 0.168, 0.224];
const raiz = [0, 0.45, 0],
  boca = [0, 0.012, 0.873];
const ojos = {
  x: 0.435,
  y: 0.675,
  z: 0.857,
  ancho: 0.324,
  blanco: 0.285,
  pupila: 0.078,
  relieve: 0.035,
};
const ceja = {
  alto: 0.92,
  largo: 0.71,
  ancho: 0.132,
  angulo: [0.32, 0.12, -0.24],
};
const ojosAltura = ojos.y;
const gestos = [
  { abre: 0.125, mira: -0.06 },
  { abre: 0.092, mira: 0.08 },
  { abre: 0.19, mira: 0 },
];
const severo = { ceja: 1, sonrisa: 0.79, giro: 0.24, guiño: 1, desafio: true };
const labios = [
  [
    [-0.47, -0.1],
    [-0.24, 0.074],
    [0.22, 0.074],
    [0.5, -0.1],
    [0.19, -0.01],
    [-0.2, -0.01],
  ],
  [
    [-0.46, 0.04],
    [0, -0.038],
    [0.45, 0.146],
    [0.24, -0.052],
    [0, -0.156],
  ],
];
/** @type {(i:number,f:Ficha)=>{mirada:Group,labios:Group}} */
function expresion(i, f) {
  const { infantil, rasgos = severo } = f;
  const sonrisa = i === 1 || (!rasgos.desafio && i === 0 && !infantil);
  const trazo = sonrisa ? labios[1] : labios[0];
  const { abre, mira } = gestos[i];
  const { x, y, z, ancho, blanco, pupila, relieve: r } = ojos;
  const a = infantil && i === 0 ? -ceja.angulo[1] : ceja.angulo[i];
  /** @type {Pieza[]} */
  const piezas =
    (i === 2 && !rasgos.desafio) || (infantil && i === 0)
      ? [ovalo(TINTA, boca, sorpresa, true)]
      : [
          {
            color: TINTA,
            en: boca,
            recorte: trazo.map(([x, y]) => [
              x * (sonrisa ? rasgos.sonrisa : 1),
              y * (sonrisa ? rasgos.sonrisa : 1),
            ]),
            grueso: 0.035,
            sinFilo: true,
          },
        ];
  for (const s of lados) {
    const alto = s === 1 && i === 1 ? abre * rasgos.guiño : abre;
    const en = [s * x, y, z],
      gira = [0, 0, (s * a) / 2];
    piezas.push(
      { ...ovalo(TINTA, en, [ancho, alto + r, r], true), gira },
      {
        ...ovalo(TINTAS.papel, [s * x, y, z + r / 2], [blanco, alto, r], true),
        gira,
      },
      ovalo(TINTA, [s * x + mira, y, z + r * 2], [pupila, alto, r], true),
      {
        color: TINTA,
        en: [s * x, ceja.alto - a * r, z + r],
        caja: [ceja.largo, ceja.ancho * rasgos.ceja, r],
        gira: [0, 0, s * a],
        sinFilo: true,
      },
    );
  }
  const [labio, ...resto] = piezas;
  return { mirada: segmento(resto), labios: segmento([labio]) };
}
/** @type {(f:Ficha)=>Group} */
function cabeza(f) {
  const piezas = [
    bloque(f.piel, centro, craneo, grosor),
    ovalo(f.piel, nariz, punta),
    ...f.pelo,
  ];
  for (const s of lados) {
    const oreja = [sien * s, raiz[1], 0],
      hueco = [canal * s, raiz[1], 0.18];
    const radio = [0.276, 0.357, 0.213],
      interior = [0.13, 0.184, 0.05];
    piezas.push(
      ovalo(f.piel, oreja, radio),
      ovalo(MADERA.vieja, hueco, interior, true),
    );
  }
  const cabeza = segmento(piezas);
  cabeza.position.y = altura;
  cabeza.scale.fromArray(f.cabeza);
  return cabeza;
}
/** Libera sólo las mallas creadas para este busto. @type {(raiz:Group)=>void} */
function soltar(raiz) {
  raiz.traverse((m) => {
    if (m instanceof Mesh) {
      if (m instanceof InstancedMesh) m.dispose();
      m.geometry.dispose();
      for (const material of [m.material].flat()) material.dispose();
    }
  });
}
const ritmo = {
  respira: 0.023,
  asiente: 0.04,
  parpadeo: 3.8,
  cierra: 2.64,
  duracion: 0.079,
  guiño: 0.92,
};
/** @type {(f:Ficha)=>{raiz:Group,animar:(t:number,estado:number)=>void,soltar:()=>void}} */
export function crearRival(f) {
  const piezas = [
    bloque(f.camisa, base, pecho, grosor),
    bloque(f.piel, cuello, anchoCuello, grosor),
    ...f.ropa,
  ];
  for (const s of lados)
    piezas.push({
      color: f.camisa,
      en: [s * hombro, -0.11, 0.41],
      caja: [1.04, 1.16, 1.2],
      radio: 0.37,
      gira: [0, 0, s * inclinacion],
    });
  const torso = segmento(piezas),
    cara = cabeza(f);
  const caras = gestos.map((_, i) => expresion(i, f));

  const estilo = f.gesto ?? firme;
  const brazos = [
    brazo(f.piel, 0, estilo, f.izquierda),
    brazo(f.piel, 1, estilo, f.derecha),
  ];
  torso.add(cara, ...brazos.map((b) => b.grupo));
  torso.scale.fromArray(f.escala);
  const muevePiola = f.piola
    ? tender(torso, brazos[0].mano, brazos[1].mano)
    : null;
  const raiz = new Group();
  raiz.add(torso);
  if (f.frente.length) raiz.add(segmento(f.frente));
  const poses = [
    f.actitud,
    [-estilo.orgullo, (f.rasgos ?? severo).giro, -0.12],
    [estilo.revés, -0.2, 0.14],
  ];
  let anterior = 0,
    inicio = 0;
  const ojos = new Group();
  ojos.position.y = ojosAltura;
  for (const c of caras) {
    c.mirada.position.y = -ojosAltura;
    ojos.add(c.mirada);
    cara.add(c.labios);
  }
  cara.add(ojos);
  /** @type {(t:number,estado:number)=>void} */
  function animar(t, estado) {
    if (estado !== anterior) {
      anterior = estado;
      inicio = t;
    }
    const desde = t - inicio;
    const [x, y, z] = poses[estado];
    const parpado = ((t % ritmo.parpadeo) - ritmo.cierra) / ritmo.duracion;
    ojos.scale.y = 1 - ritmo.guiño * Math.exp(-parpado * parpado);
    torso.position.y = ritmo.respira * Math.sin(t * 2);
    cara.rotation.set(
      x + ritmo.asiente * Math.sin(t) + ritmo.asiente * impulso(desde, 0),
      y,
      z,
    );
    caras.forEach(
      (c, i) => (c.mirada.visible = c.labios.visible = i === estado),
    );
    for (const b of brazos) b.mueve(t, desde, estado);
    muevePiola?.();
  }
  animar(0, 0);
  return { raiz, animar, soltar: () => soltar(raiz) };
}
