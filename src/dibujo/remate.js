// El remate de la ronda (ADR 0023): cae una caja de cerillos junto a tu trompo.
// Si ganaste, su cerillo prende; si no, se apagó. Ganar la partida los prende
// todos. Es una cosa del patio, con su sombra y su tinta, no un letrero.
import * as THREE from "three";
import { lista, mezcla } from "../base/num.js";
import { BORDO, CERCADO } from "../fisica/relieve.js";
import { SIN_TINTE, TINTA, TINTAS } from "../piezas/tintas.js";
import { TONO } from "./bulto.js";
import { ETIQUETA, etiqueta, humo, llamas } from "./etiqueta.js";
import { lienzo, textura } from "./lienzo.js";
import { VISTA } from "./camara.js";
import { hueco } from "./hueco.js";
import { asienta } from "./montones.js";
import { delinea, entinta, GRUESO, UMBRAL } from "./tinta.js";
/** @import { Vec } from "../base/vec.js" */
/** @import { Trompo } from "../fisica/cuerpo.js" */
/** @import { Relieve } from "../fisica/relieve.js" */
/** @import { Dice } from "./etiqueta.js" */
/** @import { Puesta } from "./hueco.js" */

export const CAJA = {
  // Ancho, alto y hondo (cm); la de la partida es más grande.
  cm: [13, 9.4, 3.4],
  grande: 1.2,
  // Se recarga hacia atrás (rad): de cara a la cámara.
  recarga: -0.3,
  // La charola asoma con los cerillos.
  charola: { asoma: 1.1, pared: 0.35 },
  lija: TINTA,
  carton: TINTAS.papel,
};
const CERILLO = {
  palo: [0.5, 9, 0.5],
  cabeza: 0.62,
  chata: 1.35,
  madera: TONO.palo,
  cuantos: 7,
  paso: 1.55,
  // Cuánto se abren en abanico (rad) y cuánto salen (cm): uno y todos.
  abre: 0.08,
  sale: [2.2, 3.6],
  // El apagado se dobla (rad) a esta altura desde el centro (cm).
  doblez: { a: 0.75, en: 2 },
  tizon: 2.6,
};
const LLAMA = {
  tam: [3.4, 4.6],
  alza: 1.9,
  // Cuadros por segundo, cuándo prende tras caer (s) y uno tras otro.
  cuadros: 9,
  prende: 0.07,
  cada: 0.07,
  // Entra grande y se asienta (s, veces).
  salto: [0.16, 0.7],
};
const HUMO = { tam: [2.2, 5.4], alza: 3.1, mece: 0.16, ritmo: 1.6 };
const CAIDA = {
  desde: 30,
  dura: 0.2,
  // Al pegar se aplasta y regresa: cuánto, qué tan seguido y en cuánto (s).
  aplasta: 0.16,
  ritmo: 26,
  calma: 0.09,
  gira: 0.5,
  chispas: [0.35, 1],
};
const DONDE = {
  // Dónde cae, desde tu trompo (cm): parado, atrás; acostado, a un lado. Si no
  // cabe ahí, en el que siga.
  lugares: [
    [
      [0, -11],
      [-12, -1],
      [12, -1],
      [-13, 6],
      [13, 6],
    ],
    [
      [-12, -1],
      [12, -1],
      [0, -11],
      [-13, 6],
      [13, 6],
    ],
  ],
  // Lo que le deja libre al bordo y a los trompos (cm). Por delante, más: ahí
  // taparían lo escrito. Y por detrás, lo que tapa la caja.
  orilla: 0.5,
  aire: 2.4,
  delante: 11.5,
  detras: 11,
  // El tuyo es el que se tiene que ver: estorbarle a él pesa más.
  tuyo: 3,
  gira: -0.09,
  // Tan adentro de la orilla se mira por donde se fue (cm).
  entra: 7,
};
// Parado y acostado: medio ancho (cm), a qué altura se mira y cuánto se corre a
// un lado, para que el marcador no tape la lumbre.
const ENCUADRE = {
  anchos: [10.6, 13.6],
  alto: [7.4, 7.7],
  corre: [0, 11.5],
  lado: 1.4,
  ritmo: 6,
};
// Arrimarse no va derecho a la esquina: un poco de más.
const ARRIMA = 1.15;

/** @typedef {{ x: number, z: number }} Lugar */
/** Dónde cae la caja (cm) para que se vea tu trompo, sin caerle a nadie y sin
 * montarse en el bordo. `como`: 0, parado; 1, acostado.
 * @type {(mio: Lugar, otro: Lugar, como: number, escala?: number, rel?: Relieve) => Lugar} */
export function dondeCae(mio, otro, como, escala = 1, rel = CERCADO) {
  const [w, , d] = CAJA.cm.map((cm) => cm * escala);
  const { orilla, aire, delante, detras, tuyo, lugares } = DONDE;
  const tope = (rel.filo ?? rel.bordo ?? BORDO).radio - orilla;
  /** Qué tanto estorba un trompo, de 0 a 1.
   * @type {(p: Lugar, q: Lugar) => number} */
  const estorba = (p, q) => {
    const hondo = q.z > p.z ? delante : detras;
    return (
      Math.max(0, 1 - Math.abs(q.x - p.x) / (w / 2 + aire)) *
      Math.max(0, 1 - Math.abs(q.z - p.z) / hondo)
    );
  };
  let mejor = { x: mio.x, z: mio.z, mal: Infinity };
  for (const [dx, dz] of lugares[como]) {
    const p = { x: mio.x + dx * escala, z: mio.z + dz * escala };
    // La esquina de más afuera se tiene que quedar adentro: si no, se arrima.
    const lejos = Math.hypot(Math.abs(p.x) + w / 2, Math.abs(p.z) + d / 2);
    const sobra = Math.max(0, lejos - tope);
    const q = Math.hypot(p.x, p.z) || 1;
    const k = Math.max(0, 1 - (sobra * ARRIMA) / q);
    const cabe = { x: p.x * k, z: p.z * k };
    const mal = tuyo * estorba(cabe, mio) + estorba(cabe, otro);
    if (mal < mejor.mal) mejor = { ...cabe, mal };
  }
  return { x: mejor.x, z: mejor.z };
}

/** Desde dónde se ve la caja si cae en `en`, junto a tu trompo.
 * @type {(en: Lugar, mio: Lugar, como: number, escala: number) => { centro: Vec, ancho: number }} */
function encuadre({ x, z }, mio, como, escala) {
  const { anchos, alto, corre, lado } = ENCUADRE;
  const junto = Math.abs(x - mio.x) > CAJA.cm[0] / 2;
  const centro = {
    x: como
      ? x + corre[1] * Math.sign(mio.x - x || 1)
      : mezcla(x, mio.x, 1 / 2),
    y: alto[como] * escala,
    z: como ? z : mezcla(z, mio.z, 1 / 2),
  };
  const lejos = junto && !como ? lado : 1;
  return { centro, ancho: anchos[como] * lejos * escala };
}
/** Con más de dos: cómo queda la caja en `en`, y dónde cae para que se lea (ADR
 * 0036). Cuentan todos los que siguen puestos, también los que ya habían salido.
 * @type {(on: { mio: Lugar, dice: Dice, trompos: Trompo[], aspecto: number, rel: Relieve }) => { puesta: (en: Lugar) => Puesta, en: () => Lugar }} */
export function entreVarios({ mio, dice, trompos, aspecto, rel }) {
  const escala = CAJA.grande;
  const como = VISTA.como(aspecto);
  /** @type {(en: Lugar) => Puesta} */
  const puesta = (en) => ({
    cm: CAJA.cm.map((cm) => cm * escala),
    gira: [CAJA.recarga, DONDE.gira],
    en,
    ...encuadre(en, mio, como, escala),
    aspecto,
    rel,
  });
  const tope = (rel.filo ?? rel.bordo ?? BORDO).radio - DONDE.orilla;
  return { puesta, en: () => hueco({ puesta, dice, trompos, mio, tope }) };
}

/** De quien se fue al vacío, la orilla por donde se fue: la caja se queda arriba.
 * @type {(p: Lugar, rel: Relieve) => Lugar} */
export function arriba({ x, z }, { filo }) {
  const q = Math.hypot(x, z);
  const k = filo && q > filo.radio ? (filo.radio - DONDE.entra) / q : 1;
  return { x: x * k, z: z * k };
}

/** @type {(color: string, map?: THREE.Texture) => THREE.MeshLambertMaterial} */
const mate = (color, map) =>
  entinta(
    new THREE.MeshLambertMaterial({ color, ...(map && { map }) }),
    UMBRAL.mate,
  );
/** @type {(grupo: THREE.Object3D, m: THREE.Mesh, forma?: "lisa" | "caja") => THREE.Mesh} */
function mete(grupo, m, forma = "caja") {
  m.castShadow = m.receiveShadow = true;
  grupo.add(m);
  delinea(m, GRUESO.cosa, forma);
  return m;
}
/** @type {(mapa: THREE.Texture) => THREE.Sprite} */
function dibujito(mapa) {
  const s = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: mapa,
      transparent: true,
      depthWrite: false,
      toneMapped: false,
    }),
  );
  s.renderOrder = 1;
  return s;
}

/** Un cerillo con su cabeza arriba. @type {() => { grupo: THREE.Group, punta: THREE.Group, cabeza: THREE.MeshLambertMaterial }} */
function cerillo() {
  const { palo, cabeza, chata, doblez } = CERILLO;
  const [w, h, d] = palo;
  const grupo = new THREE.Group();
  const abajo = h / 2 + doblez.en;
  const madera = mate(CERILLO.madera);
  const tronco = new THREE.Mesh(new THREE.BoxGeometry(w, abajo, d), madera);
  tronco.position.y = abajo / 2;
  mete(grupo, tronco);
  // De aquí para arriba se dobla el que se apagó.
  const punta = new THREE.Group();
  punta.position.y = abajo;
  const resto = h - abajo;
  const medio = new THREE.Mesh(new THREE.BoxGeometry(w, resto, d), madera);
  medio.position.y = resto / 2;
  mete(punta, medio);
  const rojo = mate(TINTAS.rojo);
  const bola = new THREE.Mesh(new THREE.IcosahedronGeometry(cabeza, 2), rojo);
  bola.scale.y = chata;
  bola.position.y = resto;
  mete(punta, bola, "lisa").parent?.children.at(-1)?.scale.copy(bola.scale);
  grupo.add(punta);
  return { grupo, punta, cabeza: rojo };
}

/**
 * @typedef {object} Remate
 * @property {THREE.Group} grupo
 * @property {(d: Dice) => void} prepara  pinta la etiqueta, antes de que caiga
 * @property {(mio: Vec, otro: Vec, todos: Trompo[]) => void} sale  `todos`:
 *   los que se ven
 * @property {() => Lugar} donde  dónde quedó
 * @property {() => void} quita
 * @property {(dt: number, seg: number) => void} avanza
 *
 * @typedef {object} Mundo
 * @property {(p: Vec, k: number) => void} aterriza
 * @property {(p: Vec, ancho: number, ritmo: number) => void} enfoca
 * @property {() => number} aspecto  ancho entre alto de la pantalla
 * @property {() => number} acostado  1 si la pantalla está acostada; 0, parada
 * @property {(o: THREE.Object3D) => void} prepara  que ya esté lista al salir
 * @property {() => Relieve} piso
 */
/** @type {(calma: boolean, on: Mundo) => Remate} */
export function remate(
  calma,
  { aterriza, enfoca, acostado, aspecto, prepara, piso },
) {
  const grupo = new THREE.Group();
  const caja = new THREE.Group();
  grupo.add(caja);
  grupo.visible = false;
  const g = lienzo(ETIQUETA.px[0], ETIQUETA.px[1]);
  const mapa = textura(g);
  const [w, h, d] = CAJA.cm;
  const [lija, carton] = [mate(CAJA.lija), mate(CAJA.carton)];
  const cara = mate(SIN_TINTE, mapa);
  const cuerpo = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), [
    lija,
    lija,
    carton,
    carton,
    cara,
    cara,
  ]);
  cuerpo.position.y = h / 2;
  mete(caja, cuerpo);
  // Las hojas del árbol taparían lo escrito.
  cuerpo.receiveShadow = false;
  const { asoma, pared } = CAJA.charola;
  const charola = new THREE.Mesh(
    new THREE.BoxGeometry(w - pared, h, d - pared),
    carton,
  );
  charola.position.y = h / 2 + asoma;
  mete(caja, charola);

  const fuego = llamas().map((c) => textura(c));
  const { cuantos, paso, abre } = CERILLO;
  const medio = (cuantos - 1) / 2;
  const todos = lista(cuantos, (i) => {
    const c = cerillo();
    const lado = i - medio;
    c.grupo.position.set(lado * paso, 0, 0);
    c.grupo.rotation.z = -lado * abre;
    const llama = dibujito(fuego[0]);
    c.punta.add(llama);
    caja.add(c.grupo);
    return { ...c, llama, orden: Math.abs(lado) * 2 + Number(lado > 0) };
  });
  const humito = dibujito(textura(humo()));
  todos[medio].punta.add(humito);

  let dice = /** @type {Dice} */ ({ gano: true, todo: false });
  /** Lo que lleva desde que se soltó (s). */
  let t = 0;
  let cayo = false;
  let escala = 1;

  /** La de la bolita, que tiene más que leer. */
  const deVarios = () => Array.isArray(dice.pie);
  /** Los pone como tocan: uno prendido, uno apagado, o todos. */
  function acomoda() {
    const { gano, todo } = dice;
    const { sale, doblez, palo } = CERILLO;
    todos.forEach((c, i) => {
      const uno = i === medio;
      c.grupo.visible = uno || (gano && todo);
      const fuera = h + asoma - palo[1] + sale[Number(todo && gano)];
      c.grupo.position.y = fuera;
      c.punta.rotation.z = gano ? 0 : -doblez.a;
      c.cabeza.color.set(gano ? TINTAS.rojo : TINTA);
      c.llama.visible = false;
    });
    humito.visible = false;
    escala = todo || deVarios() ? CAJA.grande : 1;
  }
  /** @type {(seg: number) => void} */
  function arde(seg) {
    const hace = t - CAIDA.dura - LLAMA.prende;
    const n = Math.floor(seg * LLAMA.cuadros);
    const alto = CERILLO.palo[1] / 2 - CERILLO.doblez.en;
    todos.forEach((c, i) => {
      const lleva = hace - c.orden * LLAMA.cada;
      c.llama.visible = dice.gano && c.grupo.visible && (calma || lleva > 0);
      const [en, mas] = LLAMA.salto;
      const k = calma ? 1 : 1 + mas * Math.max(0, 1 - lleva / en);
      c.llama.material.map = fuego[(n + i) % fuego.length];
      c.llama.scale.set(LLAMA.tam[0] * k, LLAMA.tam[1] * k, 1);
      c.llama.position.y = alto + LLAMA.alza * k;
    });
    humito.visible = !dice.gano && (calma || hace > 0);
    humito.scale.set(HUMO.tam[0], HUMO.tam[1], 1);
    humito.position.y = alto + HUMO.alza;
    humito.material.rotation = HUMO.mece * Math.sin(seg * HUMO.ritmo);
  }
  return {
    grupo,
    prepara(d) {
      dice = d;
      etiqueta(g, d);
      mapa.needsUpdate = true;
      acomoda();
      prepara(grupo);
    },
    sale(tuyo, otro, trompos) {
      const como = acostado();
      const rel = piso();
      const mio = arriba(tuyo, rel);
      const { x, z } = deVarios()
        ? entreVarios({ mio, dice, trompos, aspecto: aspecto(), rel }).en()
        : dondeCae(mio, otro, como, escala, rel);
      const [w, , d] = CAJA.cm.map((cm) => cm * escala);
      grupo.position.set(x, asienta({ x, z }, [w, d], rel), z);
      grupo.visible = true;
      t = calma ? CAIDA.dura : 0;
      cayo = calma;
      const { centro, ancho } = encuadre({ x, z }, mio, como, escala);
      enfoca(centro, ancho, ENCUADRE.ritmo);
    },
    donde: () => grupo.position,
    quita() {
      grupo.visible = false;
    },
    avanza(dt, seg) {
      if (!grupo.visible) return;
      t += dt;
      const falta = Math.max(0, 1 - t / CAIDA.dura);
      const pego = Math.max(0, t - CAIDA.dura);
      const { aplasta, ritmo, calma: baja, desde, gira } = CAIDA;
      const q = calma
        ? 0
        : aplasta * Math.exp(-pego / baja) * Math.cos(pego * ritmo);
      const plano = falta ? 0 : q;
      caja.scale.set(1 + plano / 2, 1 - plano, 1 + plano / 2);
      caja.scale.multiplyScalar(escala);
      caja.position.y = desde * (1 - (1 - falta) ** 2);
      caja.rotation.set(CAJA.recarga, DONDE.gira, falta * gira);
      if (!falta && !cayo) {
        cayo = true;
        aterriza(
          grupo.position,
          dice.gano ? CAIDA.chispas[Number(dice.todo)] : 0,
        );
      }
      arde(seg);
    },
  };
}
