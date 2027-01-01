// Lo que suelta la cabeza al raspar: chispas de papel y oro, el chasquido de cada
// atorón y humo dibujado. Vuela en el plano de la lija, en cm.
import * as THREE from "three";
import { lista, mezcla } from "../../base/num.js";
import { rango } from "../../base/rng.js";
import { oro, papel, rojo, tinta } from "../../piezas/tintas.js";
import { polar, VUELTA } from "../lienzo.js";
import { chispea } from "./friccion.js";
import { reguero } from "./reguero.js";

const CHISPA = {
  n: 56,
  // Una aguja: gorda cerca de la punta y fina en la cola.
  figura: [
    [-0.72, 0],
    [0.12, 0.5],
    [0.5, 0],
    [0.12, -0.5],
  ],
  vida: [0.13, 0.42],
  // Se abren así (rad) alrededor de por donde ya pasó la cabeza.
  abre: [-0.35, 1.25],
  rapidez: [0.45, 1.25],
  cae: 70,
  frena: 2.2,
  // Lo que mide según su vuelo (s), y lo menos y lo más (cm).
  largo: [0.07, 0.6, 2.9],
  ancho: 0.36,
  orilla: 0.1,
  z: 0.9,
};
const TONOS = [papel.luz, oro.luz, oro.base, rojo.luz].map(
  (c) => new THREE.Color(c),
);
const HUMO = {
  n: 14,
  // Una nubecita: cuántas panzas, qué tan hondas y en cuántos lados se dibuja.
  panzas: 5,
  hondo: 0.13,
  lados: 40,
  vida: [0.7, 1.15],
  sube: [3.2, 5.4],
  ladea: 1.3,
  ritmo: 5,
  deshace: 4,
  tam: [0.6, 2],
  // La lija se ve de lado: así salen parejas.
  estira: 1.15,
  orilla: 0.1,
  // De a cuánto sale (s), tibia y al rojo.
  cada: [0.34, 0.085],
  z: 0.7,
};
const CHASCA = {
  orden: 8,
  picos: 9,
  dentro: 0.42,
  dura: 0.05,
  cada: 0.12,
  tam: [0.7, 1.7],
  z: 1,
};
// De afuera a adentro: su tamaño y su tinta.
const CAPAS = [
  { k: 1.28, color: tinta.base },
  { k: 1, color: oro.base },
  { k: 0.6, color: papel.luz },
];
/** @type {(pts: number[][]) => THREE.BufferGeometry} */
const plana = (pts) =>
  new THREE.ShapeGeometry(
    new THREE.Shape(pts.map(([x, y]) => new THREE.Vector2(x, y))),
  );
const nubecita = () =>
  plana(
    lista(HUMO.lados, (i) => {
      const a = (i * VUELTA) / HUMO.lados;
      const honda = Math.abs(Math.sin((a * HUMO.panzas) / 2));
      return polar(1 / 2 - HUMO.hondo * (1 - honda), a);
    }),
  );
/** Un chasquido de historieta, de papel y oro. */
function chasquido() {
  const g = new THREE.Group();
  const { picos, dentro } = CHASCA;
  const figura = plana(
    lista(2 * picos, (i) =>
      polar(i % 2 ? dentro : 1, (i * VUELTA) / (2 * picos)),
    ),
  );
  CAPAS.forEach(({ k, color }, i) => {
    const m = new THREE.Mesh(
      figura,
      new THREE.MeshBasicMaterial({
        color,
        toneMapped: false,
        transparent: true,
        depthTest: false,
      }),
    );
    m.scale.setScalar(k);
    m.renderOrder = CHASCA.orden + i;
    g.add(m);
  });
  g.visible = false;
  return g;
}

/** @param {() => number} rand */
export function chispas(rand) {
  const grupo = new THREE.Group();
  const agujas = reguero(plana(CHISPA.figura), CHISPA.n, {
    orilla: CHISPA.orilla,
    orden: 5,
  });
  const nube = reguero(nubecita(), HUMO.n, {
    orilla: HUMO.orilla,
    orden: 3,
  });
  const estalla = chasquido();
  grupo.add(nube.grupo, agujas.grupo, estalla);
  const vuelan = lista(CHISPA.n, () => ({
    x: 0,
    y: 0,
    vx: 0,
    vy: 0,
    t: 1,
    dura: 0,
    tono: TONOS[0],
  }));
  const humean = lista(HUMO.n, () => ({
    x: 0,
    y: 0,
    sube: 0,
    fase: 0,
    t: 1,
    dura: 0,
  }));
  let [una, otra, debe, espera, luce] = [0, 0, 0, 0, 0];

  /** @type {(x: number, y: number, vuela: number, hacia: number) => void} */
  function salta(x, y, vuela, hacia) {
    const a = rango(rand, CHISPA.abre);
    const v = vuela * rango(rand, CHISPA.rapidez);
    Object.assign(vuelan[una++ % CHISPA.n], {
      x,
      y,
      vx: -hacia * Math.cos(a) * v,
      vy: Math.sin(a) * v,
      t: 0,
      dura: rango(rand, CHISPA.vida),
      tono: TONOS[Math.floor(rand() * TONOS.length)],
    });
  }
  /** @type {(dt: number) => void} */
  function mueve(dt) {
    const { cae, frena, largo, ancho, z } = CHISPA;
    vuelan.forEach((c, i) => {
      if (c.t >= c.dura) return;
      c.t += dt;
      c.vx *= Math.exp(-frena * dt);
      c.vy -= cae * dt;
      c.x += c.vx * dt;
      c.y += c.vy * dt;
      const k = 1 - c.t / c.dura;
      const v = Math.hypot(c.vx, c.vy);
      const mide = Math.min(largo[2], largo[1] + v * largo[0]);
      agujas.copia(
        i,
        k > 0
          ? {
              x: c.x,
              y: c.y,
              z,
              gira: Math.atan2(c.vy, c.vx),
              largo: mide * Math.sqrt(k),
              ancho: ancho * Math.sqrt(k),
              color: c.tono,
            }
          : undefined,
      );
    });
    const { tam, ladea, ritmo } = HUMO;
    humean.forEach((c, i) => {
      if (c.t >= c.dura) return;
      c.t += dt;
      const k = c.t / c.dura;
      c.y += c.sube * dt;
      const x = c.x + Math.sin(c.fase + c.t * ritmo) * ladea * k;
      // Crece, y al final se deshace de volada.
      const mide =
        mezcla(tam[0], tam[1], k) * Math.min(1, (1 - k) * HUMO.deshace);
      nube.copia(
        i,
        k < 1
          ? {
              x,
              y: c.y,
              z: HUMO.z,
              largo: mide,
              ancho: mide * HUMO.estira,
              color: TONOS[0],
            }
          : undefined,
      );
    });
  }
  return {
    grupo,
    /** Las de ese tramo de lija: lo que corrió (cm, con signo) y a cuánto.
     * @type {(x: number, y: number, corrio: number, rapidez: number) => void} */
    raspa(x, y, corrio, rapidez) {
      const { cuantas, vuela } = chispea(rapidez);
      debe += Math.abs(corrio) * cuantas;
      for (; debe >= 1; debe--) salta(x, y, vuela, Math.sign(corrio));
    },
    /** Un puño de una vez. @type {(x: number, y: number, n: number, vuela: number) => void} */
    truena(x, y, n, vuela) {
      for (let i = 0; i < n; i++) salta(x, y, vuela, i % 2 ? 1 : -1);
    },
    /** El chasquido de cuando se suelta. @type {(k: number) => void} */
    chasca(k) {
      if (k < 1 && luce > CHASCA.dura - CHASCA.cada) return;
      luce = CHASCA.dura;
      estalla.rotation.z = rand() * VUELTA;
      estalla.scale.setScalar(mezcla(CHASCA.tam[0], CHASCA.tam[1], k));
    },
    /** `calor`: lo que humea la cabeza, que está ahí.
     * @type {(dt: number, x: number, y: number, calor: number) => void} */
    avanza(dt, x, y, calor) {
      // Primero se ve y luego se gasta: aunque el cuadro tarde, uno sale.
      estalla.visible = luce > 0;
      luce -= dt;
      estalla.position.set(x, y, CHASCA.z);
      espera -= dt;
      if (calor > 0 && espera <= 0) {
        espera = mezcla(HUMO.cada[0], HUMO.cada[1], calor);
        Object.assign(humean[otra++ % HUMO.n], {
          x,
          y,
          sube: rango(rand, HUMO.sube),
          fase: rand() * VUELTA,
          t: 0,
          dura: rango(rand, HUMO.vida),
        });
      }
      mueve(dt);
    },
  };
}
