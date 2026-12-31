// El piso del patio: tierra entintada y, encima, el círculo con su aro de cal y
// sus rayos de aserrín. El círculo se dibuja en centímetros, desde el centro.
import { lista } from "../base/num.js";
import { rango, una } from "../base/rng.js";
import {
  MADERA,
  ARENA,
  TINTA,
  TINTAS,
  cuarto,
  medio,
  azul,
  oro,
  papel,
  rojo,
  tinta,
} from "../piezas/tintas.js";
import { polar, traza, VUELTA } from "./lienzo.js";
import { arco, aro, FILO, filo, orillas } from "./orillas.js";
import { achura, grieta, mancha, piedrita, trazo } from "./plumilla.js";
import { LOSETA } from "./terreno.js";
/** @import { Azar } from "../base/rng.js" */
/** @import { G, P } from "./lienzo.js" */
/** @import { Orilla } from "./orillas.js" */
/** @import { Pausado, Suelo } from "./terreno.js" */

const SUELO = {
  color: ARENA.suelo,
  hondo: MADERA.vieja,
};
const VIRUTA = {
  rojo: [rojo.base, medio(rojo.sombra, rojo.base), rojo.luz],
  oro: [oro.base, cuarto(oro.base, MADERA.oscura), cuarto(oro.luz, oro.base)],
  azul: [
    cuarto(azul.sombra, tinta.sombra),
    tinta.base,
    cuarto(azul.base, azul.sombra),
  ],
  cal: [cuarto(papel.luz, papel.base), MADERA.palida],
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
const GRUESO = { filo: 0.42, linea: 0.3 };

const RAYOS = {
  cuantos: 32,
  pasos: 12,
  // Cada rayo se tuerce un poco, como echado a mano.
  tuerce: [
    [0.012, 1.7],
    [0.005, 5],
  ],
  montones: { n: 7, oscuros: 4, q: [28, 37], tam: [0.7, 2] },
  virutas: { n: 24, q: [27.6, 37], largo: [0.3, 0.8], w: 0.17, oscura: 0.62 },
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
 * @type {(g: G, r: Azar, o: Orillas) => Pausado<void>} */
function* aserrin(g, r, o) {
  const { azul, cal, corre } = HEBRAS;
  g.save();
  g.translate(corre[0], corre[1]);
  aro(g, o.aserrin, null, SUELO.hondo);
  g.restore();
  aro(g, o.aserrin, null, VIRUTA.azul[0]);
  for (let i = 0; i < RAYOS.cuantos; i++) {
    rayo(g, r, i, o.rayos, o.azul);
    yield;
  }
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
  color: ARENA.ruedo,
  sombra: MADERA.media,
  manchas: {
    n: 26,
    q: 21,
    tam: [1, 3.6],
    colores: [MADERA.clara, ARENA.clara],
  },
  escoba: { n: 24, q: [6, 20], cerdas: 4, abre: 0.42, d: [0.12, 0.24] },
  cerda: { w: 0.12, color: MADERA.tostada },
  grietas: { n: 6, q: [15, 21], abre: [2, 3], largo: [3, 6], w: 0.24 },
  grieta: MADERA.vieja,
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
  const colores = [VIRUTA.rojo[0], VIRUTA.oro[0], TINTAS.papel, MADERA.media];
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
const o = orillas(ORILLA);
/** @type {Suelo["circulo"]} */
function* circulo(g, r) {
  // Aquí la tierra va lisa: lo regado se pinta aparte.
  g.fillStyle = SUELO.color;
  g.fillRect(-LOSETA, -LOSETA, 2 * LOSETA, 2 * LOSETA);
  yield* aserrin(g, r, o);
  cancha(g, r, o);
  yield;
  for (const cual of [o.aserrin, o.dentro]) filo(g, r, cual, GRUESO.filo);
  for (const cual of [o.rayos, o.azul, o.cal]) filo(g, r, cual, GRUESO.linea);
  yield;
  regado(g, r);
}
// La tierra que se repite, en partes de `px` por lado: todo cae lejos de la
// orilla para que no se corte.
const TIERRA = {
  px: 1024,
  libre: [0.14, 0.86],
  manchas: {
    n: 9,
    tam: [51, 136],
    colores: [MADERA.oscura, MADERA.tostada],
  },
  grietas: { n: 7, largo: [85, 204], w: 5 },
  sombras: { n: 10, a: [0.5, 0.8], rayas: 6, largo: 32, paso: 7, w: 2.7 },
  piedras: { n: 16, tam: [3.4, 17], curva: 4 },
  colores: [MADERA.media, MADERA.tostada, MADERA.clara],
};
/** @type {Suelo["loseta"]} */
function* tierra(g, r) {
  const { px } = TIERRA;
  g.scale(LOSETA / px, LOSETA / px);
  g.fillStyle = SUELO.color;
  g.fillRect(0, 0, px, px);
  const libre = () => px * rango(r, TIERRA.libre);
  const { manchas, grietas, sombras, piedras } = TIERRA;
  for (let i = 0; i < manchas.n; i++) {
    const color = una(r, manchas.colores);
    mancha(g, r, libre(), libre(), rango(r, manchas.tam), color);
  }
  for (let i = 0; i < grietas.n; i++) {
    const raja = { x: libre(), y: libre(), a: r() * VUELTA, w: grietas.w };
    grieta(g, r, { ...raja, largo: rango(r, grietas.largo) });
  }
  yield;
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
}
/** @type {Suelo} */
export const PISO_PATIO = { repite: 5, loseta: tierra, circulo };
