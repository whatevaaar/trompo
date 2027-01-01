// Una hilera del cajón que se recorre con el dedo cuando no cabe (ADR 0032). Lo
// que llega a la orilla se achica y se mete; lo que no se ve, no existe.
import * as THREE from "three";
import { entre } from "../../base/num.js";
import { OFICIOS } from "../../piezas/tintas.js";
import { VE } from "./casilla.js";
import { cara, traza } from "./cosas.js";
import { resorte } from "./resorte.js";
/** @import { Ejemplar } from "../../piezas/coleccion.js" */
/** @import { Blanco, Casilla } from "./casilla.js" */
/** @import { Trofeo } from "./trofeo.js" */

/**
 * @typedef {object} Hueco  por dónde se ve, en cm del cajón
 * @property {number} x     la orilla izquierda
 * @property {number} z     el centro
 * @property {number} ancho
 * @property {number} hondo
 * @property {number} paso  lo que mide cada casilla si caben todas
 * @property {number} junta  …y si no: así se asoma la que sigue
 */
const RESORTE = [170, 21];
// Lo que cuenta el vuelo del dedo (s), y lo más lejos que llega (casillas).
const VUELO = { s: 0.22, tope: 6 };
// Con menos que esto a la vista (partes de su ancho) ya no se toca ni se dibuja.
const SE_VE = 0.16;
// La que se asoma va sin letrero, que en chico no se lee, y un poco más grande que
// su pedazo.
const ASOMA = { letrero: 0.8, crece: 0.7 };
// Las de junto se arman antes de que se vean.
const JUNTO = 1;
// Al abrir se mece: así se sabe que corre (cm/s).
const SE_MECE = 11;
const FLECHA = {
  mide: [0.8, 1.15],
  y: 1.9,
  fuera: 0.12,
  camino: "M-.24 -.42L.26 0L-.24 .42Z",
  raya: 0.2,
};

/**
 * @param {Hueco} h
 * @param {Casilla[]} fijas  las que están siempre, al principio
 * @param {(e: Ejemplar) => Trofeo} crea
 * @param {boolean} calma
 */
export function hilera(h, fijas, crea, calma) {
  const grupo = new THREE.Group();
  for (const c of fijas) grupo.add(c.grupo);
  const va = resorte(0, RESORTE[0], RESORTE[1], calma);
  /** @type {Ejemplar[]} */
  let ganadas = [];
  /** @type {Map<Ejemplar, Trofeo>} */
  const vivas = new Map();
  const flechas = [-1, 1].map((lado) => {
    const { mide, y, fuera, camino, raya } = FLECHA;
    const [w, alto] = mide;
    const f = cara(
      w,
      alto,
      (g) => {
        g.translate(w / 2, alto / 2);
        g.scale(lado, 1);
        traza(g, [[camino, OFICIOS.puesto, OFICIOS.texto, raya]]);
      },
      { plana: true },
    ).malla;
    f.rotation.x = VE;
    f.position.set(h.x + (lado > 0 ? h.ancho + fuera : -fuera), y, h.z);
    // Va encima de lo que se asoma.
    f.renderOrder = 1;
    /** @type {THREE.Material} */ (f.material).depthTest = false;
    f.visible = false;
    grupo.add(f);
    return f;
  });

  const cuantas = () => fijas.length + ganadas.length;
  const sobra = () => cuantas() * h.paso > h.ancho + SE_VE;
  const paso = () => (sobra() ? h.junta : h.paso);
  const tope = () => Math.max(0, cuantas() * paso() - h.ancho);
  /** En una casilla completa, o hasta el final. @type {(x: number) => number} */
  const para = (x) => entre(Math.round(x / paso()) * paso(), 0, tope());
  /** Qué tanto se ve la casilla `i`, de 0 a 1, y el centro de ese pedazo.
   * @type {(i: number) => { k: number, x: number }} */
  function seVe(i) {
    const p = paso();
    const de = entre(i * p - va.x, 0, h.ancho);
    const a = entre((i + 1) * p - va.x, 0, h.ancho);
    return { k: (a - de) / p, x: h.x + (de + a) / 2 };
  }
  /** @type {(c: Casilla, i: number) => void} */
  function pone(c, i) {
    const { k, x } = seVe(i);
    c.grupo.visible = k > SE_VE;
    c.grupo.position.x = x;
    c.grupo.scale.setScalar((k ** ASOMA.crece * paso()) / h.paso);
    c.rotula?.(k > ASOMA.letrero, paso() / h.paso);
  }
  /** Arma las que se van a ver y suelta las demás. → si nació alguna. */
  function revisa() {
    const p = paso();
    const [de, a] = [va.x / p - JUNTO, (va.x + h.ancho) / p + JUNTO];
    let nacio = false;
    const cerca = new Set(
      ganadas.filter((_, j) => {
        const i = fijas.length + j;
        return i + 1 > de && i < a;
      }),
    );
    for (const [e, t] of vivas)
      if (!cerca.has(e)) {
        t.libera();
        vivas.delete(e);
      }
    for (const e of cerca) {
      if (vivas.has(e)) continue;
      const t = crea(e);
      grupo.add(t.grupo);
      vivas.set(e, t);
      nacio = true;
    }
    return nacio;
  }
  return {
    grupo,
    /** Las que no cambiaron se quedan como están. @type {(nuevas: Ejemplar[]) => void} */
    pon(nuevas) {
      const antes = new Map(ganadas.map((e) => [e.id, e]));
      ganadas = nuevas.map((e) => {
        const ya = antes.get(e.id);
        return ya && JSON.stringify(ya) === JSON.stringify(e) ? ya : e;
      });
      va.meta = para(va.meta);
    },
    sobra,
    /** @returns {Casilla[]} */
    casillas: () => [...fijas, ...vivas.values()],
    /** Cuántas ganadas están armadas. */
    vivas: () => vivas.size,
    /** Por dónde se recorre. @returns {Blanco} */
    blanco: () => ({
      de: grupo,
      caja: [h.x, 0, h.z - h.hondo / 2, h.x + h.ancho, 1, h.z + h.hondo / 2],
    }),
    /** Corre hasta que se vea completa. `ya`: de una vez.
     * @type {(valor: string, ya?: boolean) => void} */
    asoma(valor, ya = false) {
      const i = [
        ...fijas.map((c) => c.clave.split(":")[1]),
        ...ganadas.map((e) => e.id),
      ].indexOf(valor);
      if (i < 0 || !sobra()) return;
      const p = paso();
      const x = entre(va.meta, (i + 1) * p - h.ancho, i * p);
      va.meta = i * p < va.meta ? para(x) : Math.min(tope(), x);
      if (ya) va.salta(va.meta);
    },
    mece() {
      if (sobra() && !calma) va.v += va.x < tope() / 2 ? SE_MECE : -SE_MECE;
    },
    /** El dedo la trae: cuánto más que hace rato (cm). @type {(dx: number) => void} */
    lleva(dx) {
      va.mano = true;
      va.x = entre(va.x - dx, 0, tope());
    },
    /** La suelta con ese vuelo (cm/s). @type {(vx: number) => void} */
    suelta(vx) {
      va.mano = false;
      const lejos = VUELO.tope * paso();
      va.meta = para(va.x + entre(-vx * VUELO.s, -lejos, lejos));
    },
    /** → si nació alguna. @type {(dt: number, seg: number) => boolean} */
    avanza(dt, seg) {
      va.avanza(dt);
      const nacio = revisa();
      for (const [i, c] of fijas.entries()) {
        pone(c, i);
        c.avanza(dt, seg);
      }
      for (const [j, e] of ganadas.entries()) {
        const t = vivas.get(e);
        if (!t) continue;
        pone(t, fijas.length + j);
        t.avanza(dt, seg);
      }
      const p = paso();
      flechas[0].visible = va.x > p * SE_VE;
      flechas[1].visible = va.x < tope() - p * SE_VE;
      return nacio;
    },
    /** Un paso de lo que falta por pintar. → si falta. */
    pinta() {
      for (const t of vivas.values()) if (t.pinta()) return true;
      return false;
    },
  };
}
/** @typedef {ReturnType<typeof hilera>} Hilera */
