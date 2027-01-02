// Lo que vive en la caja de Tesoros mientras no hay trompos (ADR 0042): la cuerda de
// repuesto, canicas, corcholatas, gises y cerillos. Son adorno: se hacen a un lado. Y los
// apartados, que dicen de quién es el trompo que falta.
import * as THREE from "three";
import { TINTAS, azul, nopal, oro, papel, rojo } from "../piezas/tintas.js";
import { cara, cosa } from "./cerillera/cosas.js";
import { centro } from "./estuche.js";
import { corcholata } from "./juguetes.js";
import { DATO } from "./letras.js";
import { canica } from "./trastes.js";
import { GRUESO } from "./tinta.js";
/** @import { Pieza } from "./bulto.js" */
/** @import { G } from "./lienzo.js" */

/** Corre todas las piezas de una cosa. @type {(donde: number[], que: Pieza[]) => Pieza[]} */
const en = ([x, z], que) =>
  que.map((p) => {
    const [a, b, c] = p.en ?? [0, 0, 0];
    return { ...p, en: [a + x, b, c + z] };
  });
/** Un gis acostado: dónde y qué tan chueco. @type {(donde: number[], color: string) => Pieza} */
const gis = ([x, z, a], color) => ({
  palo: [0.48, 0.56, 4.4, 10],
  en: [x, 0.55, z],
  gira: [Math.PI / 2, 0, a],
  color,
});
/** Dónde va cada cosa en su lugar (cm), y en los gises, qué tan chueco. */
const EN = {
  canicas: [
    [-1.3, -0.7],
    [1.5, 0.1],
    [-0.2, 1.9],
  ],
  corcholatas: [
    [-1.1, -0.9],
    [1.2, 1.1],
  ],
  gises: [
    [-1.3, 0.2, 0.3],
    [0.1, -0.2, 0.05],
    [1.4, 0.3, -0.25],
  ],
};
const ACOSTADA = [Math.PI / 2, 0, 0];
const ROLLO = {
  radios: [2.35, 1.85, 2.15],
  grueso: 0.36,
  corre: 0.12,
  sube: 0.55,
};
/** La cuerda, enrollada, con su argolla. @type {Pieza[]} */
const CUERDA = [
  ...ROLLO.radios.map((r, i) => ({
    dona: [r, ROLLO.grueso],
    en: [ROLLO.corre * i, ROLLO.grueso + ROLLO.sube * i, 0],
    gira: ACOSTADA,
    color: i === 1 ? oro.base : papel.base,
  })),
  {
    dona: [0.75, 0.26],
    en: [2.5, 0.5, 2.1],
    gira: ACOSTADA,
    color: rojo.base,
  },
];
/** @type {Pieza[]} */
const CANICAS = [
  ...en(EN.canicas[0], canica(azul.base, papel.base)),
  ...en(EN.canicas[1], canica(nopal.luz, rojo.base)),
  ...en(EN.canicas[2], canica(oro.base, papel.base)),
];
/** @type {Pieza[]} */
const CORCHOLATAS = [
  ...en(EN.corcholatas[0], corcholata(TINTAS.turquesa, papel.base)),
  ...en(EN.corcholatas[1], corcholata(azul.base, oro.base)),
];
const GISES = [
  gis(EN.gises[0], papel.luz),
  gis(EN.gises[1], TINTAS.oro),
  gis(EN.gises[2], rojo.luz),
];
/** @type {Pieza[]} */
const CERILLOS = [
  { caja: [4.6, 1.3, 3], en: [0, 0.65, 0], color: azul.sombra },
  {
    caja: [3.5, 0.12, 2],
    en: [0, 1.36, 0],
    color: oro.base,
    sinFilo: true,
  },
  { caja: [4.1, 0.9, 1.5], en: [0.1, 0.62, 1.1], color: papel.base },
];
// De atrás para adelante, así se van quitando.
const COSAS = [CUERDA, CANICAS, CERILLOS, CORCHOLATAS, GISES];
const GIRA = [0.3, 0, 0.45, 0, 0.2];
// Cuántos lugares se dejan vacíos de todos modos: ahí caben más trompos.
const LIBRES = 3;
// Se asientan en el hueco del cojín, y los apartados, sobre él (cm).
const ASIENTO = { cosa: 1.5, nota: 3.1 };

const NOTA = {
  mide: [6, 4.1],
  px: 44,
  ladea: [0.07, -0.09],
  inclina: -1.25,
  hoyo: { y: 0.55, r: 0.2 },
  letra: [0.92, 1.18],
  y: [1.55, 2.85],
  raya: 0.14,
  orilla: 0.1,
};
/** Un papelito con quien lo apartó. @type {(quien: string) => (g: G, w: number, h: number) => void} */
const papelito = (quien) => (g, w, h) => {
  const { orilla, raya, hoyo, letra, y } = NOTA;
  g.beginPath();
  g.roundRect(orilla, orilla, w - 2 * orilla, h - 2 * orilla, hoyo.r * 2);
  g.fillStyle = papel.luz;
  g.fill();
  g.strokeStyle = g.fillStyle = TINTAS.rojo;
  g.lineWidth = raya;
  g.stroke();
  g.beginPath();
  g.arc(w / 2, hoyo.y, hoyo.r, 0, 2 * Math.PI);
  g.fill();
  g.textAlign = "center";
  g.textBaseline = "middle";
  ["Aquí va", quien].forEach((t, i) => {
    g.font = DATO(letra[i]);
    g.fillText(t, w / 2, y[i], w - 2 * hoyo.y);
  });
};

/** @param {THREE.Group} caja */
export function cachivaches(caja) {
  const grupo = new THREE.Group();
  caja.add(grupo);
  const cosas = COSAS.map((que, i) => {
    const g = cosa(que, GRUESO.fina);
    g.rotation.y = GIRA[i];
    grupo.add(g);
    return g;
  });
  /** @type {{ quien: string, malla: THREE.Mesh }[]} */
  let notas = [];
  /** Qué apartado hay en cada lugar. @type {Map<number, string>} */
  const donde = new Map();
  /** @type {(o: THREE.Object3D, i: number, y: number) => void} */
  function pon(o, i, y) {
    const { x, z } = centro(i);
    o.position.set(x, y, z);
    o.visible = true;
  }
  return {
    /** De quiénes son los que faltan. @type {(quienes: string[]) => void} */
    aparta(quienes) {
      if (quienes.join() === notas.map((n) => n.quien).join()) return;
      for (const { malla } of notas) {
        grupo.remove(malla);
        malla.geometry.dispose();
        const m = /** @type {THREE.MeshBasicMaterial} */ (malla.material);
        m.map?.dispose();
        m.dispose();
      }
      notas = quienes.map((quien, i) => {
        const [w, h] = NOTA.mide;
        const { malla } = cara(w, h, papelito(quien), {
          px: NOTA.px,
          plana: true,
        });
        malla.rotation.set(NOTA.inclina, 0, NOTA.ladea[i % 2]);
        grupo.add(malla);
        return { quien, malla };
      });
    },
    /** Se acomodan en lo que dejen los trompos: los apartados adelante y lo demás
     * atrás. `vacios`: los lugares libres, en orden. @type {(vacios: number[]) => void} */
    acomoda(vacios) {
      donde.clear();
      notas.forEach(({ quien, malla }, k) => {
        malla.visible = k < vacios.length;
        if (!malla.visible) return;
        pon(malla, vacios[k], ASIENTO.nota);
        donde.set(vacios[k], quien);
      });
      const quedan = vacios.slice(notas.length);
      cosas.forEach((g, k) => {
        g.visible = quedan.length > k + LIBRES;
        // Salteados: juntos parecerían tirados.
        const i = quedan[quedan.length - 1 - k];
        if (g.visible) pon(g, i, ASIENTO.cosa);
      });
    },
    /** De quién es el que va ahí, si alguien lo apartó. @type {(i: number) => string} */
    apartado: (i) => donde.get(i) ?? "",
  };
}
