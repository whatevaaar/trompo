// La pieza que cambió de manos (ADR 0034): cae al ruedo junto a la caja del
// remate, con la pintura y el daño del trompo del que salió.
import * as THREE from "three";
import { mezcla, rampa } from "../base/num.js";
import { BORDO } from "../fisica/relieve.js";
import { mide, pieza, suelta } from "./cerillera/trofeo.js";
import { asienta } from "./montones.js";
import { deCorrido } from "./pintura.js";
/** @import { Vec } from "../base/vec.js" */
/** @import { Relieve } from "../fisica/relieve.js" */
/** @import { Ejemplar } from "../piezas/coleccion.js" */

const PIEZA = {
  // Lo que mide lo más largo (cm): en su tamaño, una punta no se vería.
  mide: 8.4,
  // A dónde cae, desde la caja: a un lado, y un poco adelante o atrás (cm).
  lugares: [
    [12.6, 2.5],
    [-12.6, 2.5],
    [12.6, 9],
    [-12.6, 9],
    [12.6, -4],
    [-12.6, -4],
  ],
  // Más cerca que esto, a lo ancho, tapa lo escrito; y cuánto pesa.
  libre: 11.5,
  pesa: 4,
  orilla: 4,
  // Lo que un trompo tiene que estar lejos para no estorbarle (cm).
  aire: 9,
  mece: [0.24, 1.3],
};
const CAE = {
  desde: 34,
  dura: 0.25,
  bota: 0.2,
  alto: 2.6,
  ritmo: 11,
  calma: 0.16,
};
// Medio ancho de lo que se ve (cm) y a qué altura se mira, parado y acostado.
// La caja es más ancha: el centro se corre hacia ella.
const MIRA = { ancho: [14.6, 17], y: [7.6, 6], hacia: 0.63, ritmo: 5 };
const CHISPAS = 1;

/**
 * @typedef {object} Mundo
 * @property {(p: Vec, k: number) => void} aterriza
 * @property {(p: Vec, ancho: number, ritmo: number) => void} enfoca
 * @property {() => number} acostado
 * @property {(o: THREE.Object3D) => void} prepara
 * @property {() => Relieve} piso
 */
/** @typedef {{ x: number, z: number }} Punto */
/** Junto a la caja, donde quepa adentro del ruedo sin taparla ni caerle a un trompo.
 * @type {(caja: Punto, trompos: Punto[], rel: Relieve) => Punto} */
export function dondeQueda(caja, trompos, rel) {
  const tope = (rel.filo ?? rel.bordo ?? BORDO).radio - PIEZA.orilla;
  let mejor = { x: 0, z: 0, mal: Infinity };
  for (const [dx, dz] of PIEZA.lugares) {
    const [x, z] = [caja.x + dx, caja.z + dz];
    const k = Math.min(1, tope / (Math.hypot(x, z) || 1));
    const p = { x: x * k, z: z * k };
    // La que se arrima adentro puede quedar encima de la caja: eso pesa más.
    const tapa = Math.max(0, PIEZA.libre - Math.abs(p.x - caja.x));
    const mal = trompos.reduce(
      (m, t) => m + Math.max(0, PIEZA.aire - Math.hypot(t.x - p.x, t.z - p.z)),
      PIEZA.pesa * tapa,
    );
    if (mal < mejor.mal) mejor = { ...p, mal };
  }
  return { x: mejor.x, z: mejor.z };
}

/** @param {boolean} calma @param {Mundo} on */
export function premio(calma, { aterriza, enfoca, acostado, prepara, piso }) {
  const grupo = new THREE.Group();
  grupo.visible = false;
  /** @type {{ de: Ejemplar, grupo: THREE.Group, alto: number, pisa: number[] }[]} */
  let listas = [];
  let [t, cayo, bueno] = [0, false, true];
  /** @type {(e: Ejemplar) => void} */
  function arma(e) {
    const { grupo: que, pasos } = pieza(e, true);
    if (pasos) deCorrido(pasos);
    const { centro, tam } = mide(que);
    const k = PIEZA.mide / Math.max(tam.x, tam.y, tam.z);
    que.position.copy(centro).multiplyScalar(-k);
    que.scale.setScalar(k);
    const suya = new THREE.Group().add(que);
    suya.visible = false;
    grupo.add(suya);
    listas.push({
      de: e,
      grupo: suya,
      alto: (tam.y * k) / 2,
      pisa: [tam.x * k, tam.z * k],
    });
  }
  function quita() {
    for (const l of listas) {
      l.grupo.removeFromParent();
      suelta(l.grupo);
    }
    listas = [];
    grupo.visible = false;
  }
  const visible = () => listas.find((l) => l.grupo.visible);
  return {
    grupo,
    quita,
    /** Las arma antes de que caigan. @type {(cuales: Ejemplar[]) => void} */
    prepara(cuales) {
      quita();
      cuales.forEach(arma);
      if (cuales.length) prepara(grupo);
    },
    /** Cae la número `i`; la de antes se quita. `gana`: si es para ti.
     * @type {(i: number, gana: boolean, caja: Punto, trompos: Punto[]) => void} */
    sale(i, gana, caja, trompos) {
      listas.forEach((l, j) => (l.grupo.visible = i === j));
      const rel = piso();
      const { x, z } = dondeQueda(caja, trompos, rel);
      grupo.position.set(x, asienta({ x, z }, listas[i].pisa, rel), z);
      grupo.visible = true;
      bueno = gana;
      cayo = calma;
      t = calma ? CAE.dura : 0;
      const como = acostado();
      const { ancho, y, hacia, ritmo } = MIRA;
      const centro = {
        x: mezcla(x, caja.x, hacia),
        y: y[como],
        z: (z + caja.z) / 2,
      };
      enfoca(centro, ancho[como], ritmo);
    },
    /** @type {(dt: number, seg: number) => void} */
    avanza(dt, seg) {
      const suya = visible();
      if (!grupo.visible || !suya) return;
      t += dt;
      const falta = 1 - rampa(t, 0, CAE.dura);
      const pego = Math.max(0, t - CAE.dura);
      const bota = calma
        ? 0
        : CAE.alto *
          Math.exp(-pego / CAE.calma) *
          Math.abs(Math.sin(pego * CAE.ritmo));
      suya.grupo.position.y =
        suya.alto + CAE.desde * (1 - (1 - falta) ** 2) + bota;
      const [cuanto, ritmo] = PIEZA.mece;
      suya.grupo.rotation.y = calma ? 0 : cuanto * Math.sin(seg * ritmo);
      if (falta || cayo) return;
      cayo = true;
      aterriza(grupo.position, bueno ? CHISPAS : 0);
    },
  };
}
