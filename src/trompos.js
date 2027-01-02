// Los trompos de la partida: su pintura, su modelo, cómo se ven en cada cuadro y
// a cuáles sigue la cámara. Dos o, en la bolita, tres.
import { mezcla, rampa } from "./base/num.js";
import { aplasta, pisa } from "./dibujo/marcas.js";
import { trajeDe } from "./dibujo/familias/familias.js";
import { despinta, modelo, pintura } from "./dibujo/modelo.js";
import { vitrina } from "./dibujo/vitrina.js";
import { armar, nombre } from "./piezas/catalogo.js";
/** @import { Vec } from "./base/vec.js" */
/** @import { Escena } from "./dibujo/escena.js" */
/** @import { Modelo, Pintura } from "./dibujo/modelo.js" */
/** @import { Estados } from "./dibujo/dano.js" */
/** @import { Ronda } from "./partida/ronda.js" */
/** @import { Armado } from "./piezas/catalogo.js" */
/** @import { Pinta } from "./piezas/pinta.js" */

// Dónde se para cada quien antes de la partida rápida, a qué tamaño y qué tanto se
// mece (cm y rad): tú, de este lado.
const PARADOS = {
  en: [
    { x: 0, z: 27, k: 2.7 },
    { x: -13, z: -12, k: 2.5 },
    { x: 13, z: -12, k: 2.5 },
  ],
  // Contra uno solo, en medio.
  solo: { x: 0, z: -12, k: 2.7 },
  mece: [0.3, 0.7],
  ladea: 0.07,
  hunde: 0.3,
};
// Lo que tarda la cámara en soltar al que salió (s): de golpe, marea.
const SUELTA = 1.1;

/** A dónde mira la cámara: a los que siguen y a dónde va a caer una picada. El que
 * salió se va juntando con los demás. `hace`: cuánto lleva fuera cada quien (s).
 * @type {(r: Ronda, hace: number[]) => Vec[]} */
export function aLaVista(r, hace) {
  if (!r.lados.every((l) => l.lanzado)) return [];
  const van = r.lados.filter((l) => !l.fuera);
  const puntos = van.flatMap((l) => {
    const { x, z } = l.pica ?? l.trompo.pos;
    return [l.trompo.pos, { x, y: 0, z }];
  });
  const fuera = r.lados.flatMap(({ fuera }, i) => {
    const k = 1 - rampa(hace[i] ?? 0, 0, SUELTA);
    if (!fuera || !k) return [];
    const suave = (1 - Math.cos(Math.PI * k)) / 2;
    const [x, z] = /** @type {const} */ (["x", "z"]).map((e) => {
      const suyos = van.map((l) => l.trompo.pos[e]);
      const medio = (Math.min(...suyos) + Math.max(...suyos)) / 2;
      return mezcla(medio, fuera.donde[e], suave);
    });
    return [{ x, y: 0, z }];
  });
  return [...puntos, ...fuera];
}

/**
 * @param {object} on
 * @param {Escena} on.vista
 * @param {Armado[]} on.equipo
 * @param {() => Estados | undefined} on.dano  el de tu trompo, en el menú
 * @param {() => boolean} on.enMenu  si se ve el menú
 * @param {() => boolean} on.enEspera  si se ve el ruedo antes de jugar
 */
export function trompos({ vista, equipo, dano, enMenu, enEspera }) {
  /** @type {Pintura[]} */
  const pintas = [];
  /** @type {Modelo[]} */
  let modelos = [];
  /** Con qué se hizo cada uno. @type {{ piel: Pintura, armado: string }[]} */
  let hechos = [];
  const escaparate = vitrina();
  /** El tuyo, en el menú, se para en su carrete con una orilla de papel; esto la
   * quita. @type {(si: boolean) => void} */
  let orilla = () => {};
  /** Cuánto lleva fuera cada quien (s). @type {number[]} */
  let hace = [];
  /** Si los de la mesa se enseñan antes de jugar. */
  let parados = false;
  /** Parado en el ruedo, meciéndose. @type {(m: Modelo, i: number, seg: number) => void} */
  function para(m, i, seg) {
    const solo = i > 0 && modelos.length < PARADOS.en.length;
    const { x, z, k } = solo ? PARADOS.solo : PARADOS.en[i];
    const [cuanto, ritmo] = PARADOS.mece;
    const a = seg * ritmo + i * 2;
    const eje = { x: PARADOS.ladea * Math.sin(a), y: 1, z: 0 };
    const y = armar(equipo[i]).cm * k - PARADOS.hunde;
    const fase = -Math.PI / 2 + cuanto * Math.sin(a);
    m.posa({ pos: { x, y, z }, eje, fase, giro: 0 }, seg);
    m.grupo.scale.setScalar(k);
  }

  /** @type {(si: boolean) => void} */
  function acomoda(si) {
    if (si) {
      orilla = vista.menu.para(modelos[0].grupo);
      modelos[0].raja(dano());
    } else {
      orilla(false);
      for (const m of modelos) vista.escena.add(m.grupo);
    }
  }
  return {
    pintas,
    acomoda,
    /** @type {(si: boolean) => void} */
    parados: (si) => void (parados = si),
    echa: escaparate.echa,
    /** El tuyo, tal como se ve. */
    mio: () => modelos[0].grupo,
    /** @type {(lado: number, p: Pinta) => void} */
    repinta(lado, p) {
      const ya = pintas[lado];
      const igual = JSON.stringify(ya?.pinta) === JSON.stringify(p);
      // Uno de familia pudo pintarse antes de que llegara su arte.
      if (igual && !!ya.traje === !!trajeDe(p)) return;
      if (ya) despinta(ya);
      pintas[lado] = pintura(p);
    },
    /** Los que ya tienen pintura: en el menú, solo el tuyo. El que no cambió se
     * queda, con lo que ya lleva tallado (ADR 0030). */
    viste() {
      const [antes, eran] = [modelos, hechos];
      hechos = pintas.map((piel, i) => ({ piel, armado: nombre(equipo[i]) }));
      modelos = hechos.map(({ piel, armado }, i) => {
        const sigue = eran[i]?.piel === piel && eran[i].armado === armado;
        return sigue ? antes[i] : modelo(armar(equipo[i]), piel);
      });
      for (const m of antes) {
        if (modelos.includes(m)) continue;
        m.grupo.removeFromParent();
        m.libera();
      }
      acomoda(enMenu());
    },
    /** Suelta al tercero: los demás modos son de dos. */
    deja() {
      equipo.length = Math.min(equipo.length, 2);
      for (const p of pintas.splice(2)) despinta(p);
      hechos.length = Math.min(hechos.length, 2);
      for (const m of modelos.splice(2)) {
        m.grupo.removeFromParent();
        m.libera();
      }
    },
    /** @type {(piezas: Estados[]) => void} */
    raja: (piezas) => modelos.forEach((m, i) => m.raja(piezas[i])),
    /** @type {(r: Ronda, dt: number, seg: number) => void} */
    pon(r, dt, seg) {
      const arma = enMenu();
      if (enEspera())
        return modelos.forEach((m, i) => {
          m.grupo.visible = parados;
          if (parados) para(m, i, seg);
        });
      modelos.forEach((m, i) => {
        const { trompo, lanzado, planta, pica } = r.lados[i];
        m.grupo.visible = arma ? !i : trompo.dentro;
        if (arma) {
          if (!i) escaparate.pon(m, trompo.forma.cm, dt, seg);
          return;
        }
        m.grupo.scale.setScalar(1);
        m.pon(trompo, seg);
        aplasta(m.grupo, trompo, planta);
        vista.planta(i, trompo, planta);
        const lleva = pica
          ? (r.mundo.t - pica.empieza) / (pica.cae - pica.empieza)
          : 0;
        vista.cae(i, pica, lleva);
        if (lanzado) vista.rastro(i, pisa(trompo, r.mundo.relieve));
      });
      const [yo] = r.lados;
      const sena = !arma && modelos.length > 2 && yo.lanzado && !yo.fuera;
      const suyo = sena && r.gana === null ? yo.trompo : null;
      vista.tuyo(suyo, pintas[0].pinta.colores.base, seg);
    },
    /** La cámara sigue la pelea. @type {(r: Ronda, dt: number) => void} */
    sigue(r, dt) {
      hace = r.lados.map((l, i) => (l.fuera ? (hace[i] ?? 0) + dt : 0));
      vista.sigue(aLaVista(r, hace), r.lados.length > 2);
    },
  };
}
/** @typedef {ReturnType<typeof trompos>} Trompos */
