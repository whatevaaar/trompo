import { acabado } from "./escenarios.js";
/** @import { Acabado } from "./escenarios.js" */
// El piso del patio: tierra entintada y, encima, el círculo con su aro de cal y
// sus rayos de aserrín. El círculo se dibuja en centímetros, desde el centro.
import * as THREE from "three";
import { lista } from "../base/num.js";
import { azar, rango, una } from "../base/rng.js";
import { alturaPiso } from "../fisica/mundo.js";
import { TINTA, TINTAS } from "../piezas/tintas.js";
import { lienzo, polar, relieve, textura, traza, VUELTA } from "./lienzo.js";
import { achura, grieta, mancha, piedrita, trazo } from "./plumilla.js";
import { entinta, UMBRAL } from "./tinta.js";
/** @import { Azar } from "../base/rng.js" */
/** @import { G, P } from "./lienzo.js" */

/** @typedef {(a: number) => number} Orilla  el radio (cm) a cada ángulo */

const SUELO = { color: "#ac6a3a", hondo: "#6d381c", bulto: 5 };
// El disco con detalle: radio (cm), lado de sus lienzos (px) y malla.
const DISCO = { radio: 49, px: 2048, relieve: 1024, lados: 128, anillos: 34 };
// La tierra de afuera, que se repite. Empieza donde acaba el disco: debajo de él
// nadie la vería y costaría dibujarla.
const LEJOS = {
  dentro: 48.5,
  fuera: 137.5,
  lados: 96,
  anillos: 24,
  baja: -0.12,
  px: 1024,
  repite: 5,
};
const VIRUTA = {
  rojo: ["#d7282e", "#a9161f", "#f0524c"],
  oro: ["#f6b02c", "#d98a17", "#ffd062"],
  azul: ["#21407f", "#14265c", "#3c62ad"],
  cal: ["#fff3d8", "#e3cda0"],
};
// Radio (cm) de cada orilla, de fuera hacia dentro, y cuánto tiembla la
// mano. El aro de cal va sobre la orilla del círculo (`PISO.circulo`, 24).
const ORILLA = {
  aserrin: [39.4, 0.7],
  rayos: [37.2, 0.45],
  azul: [27.4, 0.4],
  cal: [25.6, 0.35],
  dentro: [23.5, 0.4],
  sombra: [22.7, 0.7],
};
/** @typedef {Record<keyof typeof ORILLA, Orilla>} Orillas */
const PULSO = {
  ondas: [7, 17, 41],
  pesa: [0.5, 0.32, 0.22],
  corre: [1, 3, 5],
};
const ARO = 720;
const FILO = { largo: [0.25, 1], paso: 40, w: [0.75, 1.45], punta: 0.35 };
const GRUESO = { filo: 0.42, linea: 0.3 };
// Alturas del relieve: qué tan claro, tan levantado.
const ALTURA = { tierra: "#606060", aserrin: "#c8c8c8", cal: "#e8e8e8" };

/** @type {(orilla: number[], f: number) => Orilla} */
const pulso =
  ([q, tiembla], f) =>
  (a) =>
    PULSO.ondas.reduce(
      (s, n, i) =>
        s + tiembla * PULSO.pesa[i] * Math.sin(a * n + f * PULSO.corre[i]),
      q,
    );
/** Relleno entre dos orillas, o hasta el centro.
 * @type {(g: G, fuera: Orilla, dentro: Orilla | null, color: string) => void} */
function aro(g, fuera, dentro, color) {
  const vuelta = lista(ARO + 1, (i) => (i * VUELTA) / ARO);
  const pts = vuelta.map((a) => polar(fuera(a), a));
  if (dentro) pts.push(...vuelta.reverse().map((a) => polar(dentro(a), a)));
  traza(g, pts);
  g.fillStyle = color;
  g.fill();
}
/** Arco de plumilla.
 * @type {(g: G, q: number, a: number, d: number, w: number, color: string) => void} */
const arco = (g, q, a, d, w, color) =>
  trazo(g, [polar(q, a), polar(q, a + d / 2), polar(q, a + d)], w, color);
/** Repasa una orilla con tinta, a tramos.
 * @type {(g: G, r: Azar, orilla: Orilla, w: number) => void} */
function filo(g, r, orilla, w) {
  for (let a = 0; a < VUELTA;) {
    const largo = rango(r, FILO.largo);
    const n = Math.ceil(largo * FILO.paso);
    const pts = lista(n + 1, (k) => {
      const t = a + (largo * k) / n;
      return polar(orilla(t), t);
    });
    trazo(g, pts, w * rango(r, FILO.w), TINTA, FILO.punta);
    a += largo;
  }
}

const RAYOS = {
  cuantos: 32,
  pasos: 12,
  // Cada rayo se tuerce un poco, como echado a mano.
  tuerce: [
    [0.012, 1.7],
    [0.005, 5],
  ],
  montones: { n: 7, oscuros: 4, q: [28, 37], tam: [0.7, 2] },
  virutas: { n: 34, q: [27.6, 37], largo: [0.3, 0.8], w: 0.17, oscura: 0.62 },
  achura: { q: 36.2, n: 9, largo: 1.7, paso: 0.62, w: 0.16 },
  borde: 0.34,
};
/** Un rayo de aserrín, de orilla a orilla.
 * @type {(g: G, r: Azar, i: number, fuera: Orilla, dentro: Orilla) => void} */
function rayo(g, r, i, fuera, dentro) {
  const { cuantos, pasos, tuerce, montones: m, virutas: v } = RAYOS;
  const paso = VUELTA / cuantos;
  const a0 = i * paso;
  /** @type {(k: number) => P[]} */
  const lado = (k) => {
    const a = k * paso;
    return lista(pasos + 1, (j) => {
      const q = dentro(a) + ((fuera(a) - dentro(a)) * j) / pasos;
      const d = tuerce.reduce(
        (s, [w, f]) => s + w * Math.sin(q * f + (k % cuantos)),
        a,
      );
      return polar(q, d);
    });
  };
  /** @type {(o: Orilla) => P[]} */
  const curva = (o) =>
    lista(pasos - 1, (j) => {
      const a = a0 + (paso * (j + 1)) / pasos;
      return polar(o(a), a);
    });
  const color = VIRUTA[i % 2 ? "rojo" : "oro"];
  const orilla = lado(i);
  g.save();
  traza(g, [
    ...orilla,
    ...curva(fuera),
    ...lado(i + 1).reverse(),
    ...curva(dentro).reverse(),
  ]);
  g.fillStyle = color[0];
  g.fill();
  g.clip();
  for (let k = 0; k < m.n; k++) {
    const [x, y] = polar(rango(r, m.q), a0 + r() * paso);
    mancha(g, r, x, y, rango(r, m.tam), color[k < m.oscuros ? 1 : 2]);
  }
  for (let k = 0; k < v.n; k++) {
    const [x, y] = polar(rango(r, v.q), a0 + r() * paso);
    const [dx, dy] = polar(rango(r, v.largo), r() * VUELTA);
    /** @type {P[]} */
    const pts = [
      [x, y],
      [x + dx / 2 + v.w / 2, y + dy / 2],
      [x + dx, y + dy],
    ];
    trazo(g, pts, v.w, color[r() < v.oscura ? 1 : 2]);
  }
  const { q, ...rayas } = RAYOS.achura;
  const [x, y] = polar(q, a0 + paso / 2);
  achura(g, r, { x, y, a: a0 + Math.PI, ...rayas }, TINTA);
  g.restore();
  trazo(g, orilla, RAYOS.borde, TINTA, FILO.punta);
}

const HEBRAS = {
  azul: {
    n: 420,
    fuera: [37.4, 39.1],
    dentro: [25.8, 27.1],
    d: [0.024, 0.064],
  },
  w: 0.2,
  clara: 0.45,
  cal: { n: 170, q: [23.9, 25.2], d: 0.028, w: 0.16 },
  corre: [0.7, 0.6],
};
/** El fondo azul, sus rayos y el aro de cal.
 * @type {(g: G, r: Azar, o: Orillas) => void} */
function aserrin(g, r, o) {
  const { azul, cal, corre } = HEBRAS;
  g.save();
  g.translate(corre[0], corre[1]);
  aro(g, o.aserrin, null, SUELO.hondo);
  g.restore();
  aro(g, o.aserrin, null, VIRUTA.azul[0]);
  for (let i = 0; i < RAYOS.cuantos; i++) rayo(g, r, i, o.rayos, o.azul);
  aro(g, o.azul, o.cal, VIRUTA.azul[0]);
  for (let i = 0; i < azul.n; i++) {
    const q = rango(r, i % 2 ? azul.fuera : azul.dentro);
    const color = VIRUTA.azul[r() < HEBRAS.clara ? 2 : 1];
    arco(g, q, r() * VUELTA, rango(r, azul.d), HEBRAS.w, color);
  }
  aro(g, o.cal, null, VIRUTA.cal[0]);
  for (let i = 0; i < cal.n; i++)
    arco(g, rango(r, cal.q), r() * VUELTA, cal.d, cal.w, VIRUTA.cal[1]);
}

// Dentro va claro y limpio: ahí se pelea.
const DENTRO = {
  color: "#edbd82",
  sombra: "#cf955b",
  manchas: { n: 26, q: 21, tam: [1, 3.6], colores: ["#e2ac6f", "#f6cf98"] },
  escoba: { n: 24, q: [6, 20], cerdas: 4, abre: 0.42, d: [0.12, 0.24] },
  cerda: { w: 0.12, color: "#bf8048" },
  grietas: { n: 6, q: [15, 21], abre: [2, 3], largo: [3, 6], w: 0.24 },
  grieta: "#6b3216",
  piedras: { n: 46, q: 22, tam: [0.12, 0.42], curva: 4 },
};
/** @type {(g: G, r: Azar, o: Orillas) => void} */
function cancha(g, r, o) {
  const { manchas, escoba, cerda, grietas, piedras } = DENTRO;
  /** @type {(q: number) => P} */
  const donde = (q) => polar(Math.sqrt(r()) * q, r() * VUELTA);
  g.save();
  aro(g, o.dentro, null, DENTRO.color);
  g.clip();
  aro(g, o.dentro, o.sombra, DENTRO.sombra);
  for (let i = 0; i < manchas.n; i++) {
    const [x, y] = donde(manchas.q);
    const color = manchas.colores[i % 2];
    mancha(g, r, x, y, rango(r, manchas.tam), color, 1 / 2);
  }
  for (let i = 0; i < escoba.n; i++) {
    const [a, q] = [r() * VUELTA, rango(r, escoba.q)];
    for (let k = 0; k < escoba.cerdas; k++) {
      const d = rango(r, escoba.d);
      arco(g, q + k * escoba.abre, a, d, cerda.w, cerda.color);
    }
  }
  for (let i = 0; i < grietas.n; i++) {
    const a = i + r();
    const [x, y] = polar(rango(r, grietas.q), a);
    const raja = { x, y, w: grietas.w, largo: rango(r, grietas.largo) };
    const va = a + rango(r, grietas.abre);
    grieta(g, r, { ...raja, a: va }, DENTRO.grieta);
  }
  const colores = [VIRUTA.rojo[0], VIRUTA.oro[0], TINTAS.papel, "#c98d55"];
  const [min, max] = piedras.tam;
  for (let i = 0; i < piedras.n; i++) {
    const [x, y] = donde(piedras.q);
    const q = min + (max - min) * r() ** piedras.curva;
    piedrita(g, r, x, y, q, una(r, colores));
  }
  g.restore();
}

const REGADO = {
  piedras: { n: 150, q: [40, 47], cerca: 2.4, tam: [0.14, 0.49], curva: 3 },
  sombras: { n: 40, q: [41.5, 44.5], a: 0.6 },
  achura: { n: 5, largo: 1.8, paso: 0.45, w: 0.16 },
};
/** Lo que se salió del círculo. @type {(g: G, r: Azar) => void} */
function regado(g, r) {
  const { piedras: p, sombras: s } = REGADO;
  const colores = [VIRUTA.azul[0], VIRUTA.rojo[0], VIRUTA.oro[0]];
  for (let i = 0; i < p.n; i++) {
    const lejos = p.q[0] + (p.q[1] - p.q[0]) * r() ** p.cerca;
    const [x, y] = polar(lejos, r() * VUELTA);
    const q = p.tam[0] + (p.tam[1] - p.tam[0]) * r() ** p.curva;
    piedrita(g, r, x, y, q, una(r, colores));
  }
  for (let i = 0; i < s.n; i++) {
    const [x, y] = polar(rango(r, s.q), ((i + r()) * VUELTA) / s.n);
    achura(g, r, { x, y, a: s.a, ...REGADO.achura });
  }
}
/** Un lienzo de `px` que se dibuja en cm. @type {(px: number, color: string) => G} */
function enCm(px, color) {
  const g = lienzo(px);
  g.fillStyle = color;
  g.fillRect(0, 0, px, px);
  g.translate(px / 2, px / 2);
  g.scale(px / 2 / DISCO.radio, px / 2 / DISCO.radio);
  return g;
}
/** El círculo pintado y su relieve. @type {() => { color: G, bulto: G }} */
function circulo() {
  const r = azar(DISCO.px);
  const o = /** @type {Orillas} */ (
    Object.fromEntries(
      Object.entries(ORILLA).map(([k, v], i) => [k, pulso(v, i + 1)]),
    )
  );
  const color = enCm(DISCO.px, SUELO.color);
  aserrin(color, r, o);
  cancha(color, r, o);
  for (const cual of [o.aserrin, o.dentro]) filo(color, r, cual, GRUESO.filo);
  for (const cual of [o.rayos, o.azul, o.cal])
    filo(color, r, cual, GRUESO.linea);
  regado(color, r);
  const bulto = enCm(DISCO.relieve, ALTURA.tierra);
  aro(bulto, o.aserrin, null, ALTURA.aserrin);
  aro(bulto, o.cal, null, ALTURA.cal);
  aro(bulto, o.dentro, null, ALTURA.tierra);
  return { color, bulto };
}

// La tierra que se repite: todo cae lejos de la orilla para que no se corte.
const TIERRA = {
  libre: [0.14, 0.86],
  manchas: { n: 9, tam: [51, 136], colores: ["#9b5b30", "#bb7845"] },
  grietas: { n: 7, largo: [85, 204], w: 5 },
  sombras: { n: 10, a: [0.5, 0.8], rayas: 6, largo: 32, paso: 7, w: 2.7 },
  piedras: { n: 16, tam: [3.4, 17], curva: 4 },
  colores: ["#d49a62", "#c08050", "#e3b27c"],
};
/** @type {() => G} */
function tierra() {
  const g = lienzo(LEJOS.px);
  const r = azar(LEJOS.px);
  g.fillStyle = SUELO.color;
  g.fillRect(0, 0, LEJOS.px, LEJOS.px);
  const libre = () => LEJOS.px * rango(r, TIERRA.libre);
  const { manchas, grietas, sombras, piedras } = TIERRA;
  for (let i = 0; i < manchas.n; i++) {
    const color = una(r, manchas.colores);
    mancha(g, r, libre(), libre(), rango(r, manchas.tam), color);
  }
  for (let i = 0; i < grietas.n; i++) {
    const raja = { x: libre(), y: libre(), a: r() * VUELTA, w: grietas.w };
    grieta(g, r, { ...raja, largo: rango(r, grietas.largo) });
  }
  for (let i = 0; i < sombras.n; i++) {
    const { rayas: n, largo, paso, w } = sombras;
    const a = rango(r, sombras.a);
    achura(g, r, { x: libre(), y: libre(), a, n, largo, paso, w });
  }
  const [min, max] = piedras.tam;
  for (let i = 0; i < piedras.n; i++) {
    const q = min + (max - min) * r() ** piedras.curva;
    piedrita(g, r, libre(), libre(), q, una(r, TIERRA.colores));
  }
  return g;
}

/** Acuesta una geometría plana sobre el hoyito.
 * @type {(g: THREE.BufferGeometry, alza?: number) => THREE.BufferGeometry} */
function amolda(g, alza = 0) {
  g.rotateX(-Math.PI / 2);
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++)
    p.setY(i, alturaPiso(p.getX(i), p.getZ(i)) + alza);
  g.computeVertexNormals();
  return g;
}
/** @type {(g: THREE.BufferGeometry, o: THREE.MeshLambertMaterialParameters) => THREE.Mesh} */
function suelo(g, o) {
  const mat = new THREE.MeshLambertMaterial(o);
  const m = new THREE.Mesh(g, entinta(mat, UMBRAL.piso));
  m.receiveShadow = true;
  return m;
}
/** @type {(lugar?:Acabado) => THREE.Mesh[]} */
export function piso(lugar) {
  const { color, bulto } = lugar
    ? { color: enCm(DISCO.px, lugar.base), bulto: null }
    : circulo();
  if (lugar) acabado(color, azar(DISCO.px), lugar, DISCO.radio);
  const { radio, lados, anillos } = DISCO;
  const { baja, repite } = LEJOS;
  const afuera = new THREE.RingGeometry(
    LEJOS.dentro,
    lugar ? 2 * LEJOS.fuera : LEJOS.fuera,
    LEJOS.lados,
    LEJOS.anillos,
  );
  return [
    suelo(amolda(new THREE.RingGeometry(0, radio, lados, anillos)), {
      map: textura(color),
      bumpMap: bulto ? relieve(bulto) : null,
      bumpScale: SUELO.bulto,
    }),
    suelo(amolda(afuera, baja), {
      map: lugar ? null : textura(tierra(), repite),
      color: lugar?.base ?? "white",
    }),
  ];
}
