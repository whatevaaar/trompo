// Lo que suelta la cabeza al raspar: chispas de papel y oro, el chasquido de cada
// atorón, humo dibujado y la raya que se queda un rato en la lija. En cm.
import { mezcla, rampa } from "../../base/num.js";
import { rango, una } from "../../base/rng.js";
import { medio, oro, papel, rojo, tinta } from "../../piezas/tintas.js";
import { disco, polar, VUELTA } from "../lienzo.js";
import { chispea } from "./friccion.js";
import { chasquido, figura } from "./pincel.js";
/** @import { G, P } from "../lienzo.js" */

const CHISPA = {
  tope: 56,
  vida: [0.13, 0.42],
  // Se abren así (rad) alrededor de por donde ya pasó la cabeza.
  abre: [-0.35, 1.25],
  rapidez: [0.45, 1.25],
  cae: 70,
  frena: 2.2,
  // Lo que mide según su vuelo (s), y lo menos y lo más (cm).
  largo: [0.05, 0.4, 1.9],
  ancho: 0.15,
  orilla: 0.07,
};
const TONOS = [papel.luz, oro.luz, oro.base, rojo.luz];
const HUMO = {
  tope: 14,
  vida: [0.7, 1.15],
  sube: [3.2, 5.4],
  ladea: 1,
  ritmo: 5,
  deshace: 4,
  tam: [0.2, 0.62],
  orilla: 0.08,
  panzas: 5,
  // De a cuánto sale (s), tibia y al rojo.
  cada: [0.34, 0.085],
};
const CHASCA = { dura: 0.05, cada: 0.12 };
const RAYA = {
  tope: 220,
  // Los surcos: qué tan aparte va cada uno y qué tan gordo.
  surcos: [
    [-0.24, 0.13],
    [0, 0.24],
    [0.24, 0.1],
  ],
  tramo: 0.14,
  tiembla: [-0.05, 0.05],
  quema: 0.5,
  dura: 5,
};
const CLARA = medio(rojo.base, rojo.luz);

/** @typedef {{ x: number, y: number, vx: number, vy: number, t: number, dura: number, tono: string }} Chispa */
/** @typedef {{ x: number, y: number, sube: number, fase: number, t: number, dura: number }} Nube */
/** Un punto de la raya; `corta`, si ahí empieza otra.
 * @typedef {{ x: number, y: number, calor: number, t: number, corta: boolean }} Marca */

/** @type {(g: G, c: Chispa) => void} */
function aguja(g, c) {
  const k = 1 - c.t / c.dura;
  if (k <= 0) return;
  const { largo, ancho, orilla } = CHISPA;
  const v = Math.hypot(c.vx, c.vy) || 1;
  const mide = Math.min(largo[2], largo[1] + v * largo[0]) * Math.sqrt(k);
  const [dx, dy] = [c.vx / v, c.vy / v];
  for (const [mas, color] of /** @type {[number, string][]} */ ([
    [orilla, tinta.base],
    [0, c.tono],
  ])) {
    const [l, w] = [mide / 2 + mas, ancho * Math.sqrt(k) + mas];
    /** @type {P[]} */
    const pts = [
      [c.x - dx * l, c.y - dy * l],
      [c.x - dy * w, c.y + dx * w],
      [c.x + dx * l, c.y + dy * l],
      [c.x + dy * w, c.y - dx * w],
    ];
    figura(g, pts, color);
  }
}
/** @type {(g: G, c: Nube) => void} */
function nube(g, c) {
  const k = c.t / c.dura;
  if (k >= 1) return;
  const { ladea, ritmo, tam, deshace, panzas, orilla } = HUMO;
  const x = c.x + Math.sin(c.fase + c.t * ritmo) * ladea * k;
  // Crece, y al final se deshace de volada.
  const r = mezcla(tam[0], tam[1], k) * Math.min(1, (1 - k) * deshace);
  for (const [mas, color] of /** @type {[number, string][]} */ ([
    [orilla, tinta.base],
    [0, papel.luz],
  ]))
    for (let i = 0; i < panzas; i++) {
      const [dx, dy] = polar(r / 2, c.fase + (i * VUELTA) / panzas);
      disco(g, x + dx, c.y + dy, r / 2 + mas, color);
    }
}

/** @param {() => number} rand */
export function chispas(rand) {
  /** @type {Chispa[]} */
  let vuelan = [];
  /** @type {Nube[]} */
  let humean = [];
  /** @type {Marca[]} */
  let raya = [];
  let [debe, espera, luce, fuerza, gira, reloj] = [0, 0, 0, 0, 0, 0];
  let corta = true;

  /** @type {(x: number, y: number, vuela: number, hacia: number) => void} */
  function salta(x, y, vuela, hacia) {
    const a = rango(rand, CHISPA.abre);
    const v = vuela * rango(rand, CHISPA.rapidez);
    const [vx, vy] = [-hacia * Math.cos(a) * v, Math.sin(a) * v];
    const dura = rango(rand, CHISPA.vida);
    vuelan.push({ x, y, vx, vy, t: 0, dura, tono: una(rand, TONOS) });
    vuelan = vuelan.slice(-CHISPA.tope);
  }
  /** Los surcos de la raya: claros o, donde iba con ganas, quemados.
   * @type {(g: G, quemada: boolean) => void} */
  function surcos(g, quemada) {
    g.strokeStyle = quemada ? tinta.sombra : CLARA;
    for (const [aparte, grueso] of RAYA.surcos) {
      g.lineWidth = grueso;
      g.beginPath();
      for (const m of raya) {
        const salta = m.corta || (quemada && m.calor < RAYA.quema);
        if (salta) g.moveTo(m.x, m.y + aparte);
        else g.lineTo(m.x, m.y + aparte);
      }
      g.stroke();
    }
  }
  return {
    /** Las de ese tramo de lija: lo que corrió (cm, con signo) y a cuánto.
     * @type {(x: number, y: number, corrio: number, rapidez: number) => void} */
    raspa(x, y, corrio, rapidez) {
      const { cuantas, vuela } = chispea(rapidez);
      debe += Math.abs(corrio) * cuantas;
      const n = Math.floor(debe);
      debe -= n;
      for (let i = 0; i < n; i++) salta(x, y, vuela, Math.sign(corrio));
    },
    /** Un puño de una vez. @type {(x: number, y: number, n: number, vuela: number) => void} */
    truena(x, y, n, vuela) {
      for (let i = 0; i < n; i++) salta(x, y, vuela, i % 2 ? 1 : -1);
    },
    /** El chasquido de cuando se suelta. @type {(k: number) => void} */
    chasca(k) {
      if (k < 1 && luce > CHASCA.dura - CHASCA.cada) return;
      luce = CHASCA.dura;
      fuerza = k;
      gira = rand() * VUELTA;
    },
    /** La cabeza pasa por ahí. `calor`: qué tan quemada queda la lija.
     * @type {(x: number, y: number, calor: number) => void} */
    marca(x, y, calor) {
      const antes = raya.at(-1);
      if (!corta && antes && Math.hypot(x - antes.x, y - antes.y) < RAYA.tramo)
        return;
      const suya = y + rango(rand, RAYA.tiembla);
      raya.push({ x, y: suya, calor, t: reloj, corta });
      raya = raya.slice(-RAYA.tope);
      corta = false;
    },
    /** Otra lija: sin rayar y sin lo que volaba en la de antes. */
    limpia() {
      raya = [];
      vuelan = [];
      humean = [];
      corta = true;
    },
    /** Lo levantaron: la raya que siga no se junta con esta. */
    corta() {
      corta = true;
    },
    /** Si algo se mueve. */
    vivas: () => vuelan.length + humean.length > 0 || luce > -CHASCA.cada,
    /** `calor`: lo que humea la cabeza, que está ahí.
     * @type {(dt: number, x: number, y: number, calor: number) => void} */
    avanza(dt, x, y, calor) {
      reloj += dt;
      luce -= dt;
      espera -= dt;
      if (calor > 0 && espera <= 0) {
        espera = mezcla(HUMO.cada[0], HUMO.cada[1], calor);
        const [sube, dura] = [rango(rand, HUMO.sube), rango(rand, HUMO.vida)];
        humean.push({ x, y, sube, fase: rand() * VUELTA, t: 0, dura });
        humean = humean.slice(-HUMO.tope);
      }
      for (const c of vuelan) {
        c.t += dt;
        c.vx *= Math.exp(-CHISPA.frena * dt);
        c.vy -= CHISPA.cae * dt;
        c.x += c.vx * dt;
        c.y += c.vy * dt;
      }
      for (const c of humean) {
        c.t += dt;
        c.y += c.sube * dt;
      }
      vuelan = vuelan.filter((c) => c.t < c.dura);
      humean = humean.filter((c) => c.t < c.dura);
      raya = raya.filter((m) => reloj - m.t < RAYA.dura);
    },
    /** Lo de abajo del cerillo. @type {(g: G) => void} */
    atras(g) {
      surcos(g, false);
      surcos(g, true);
    },
    /** Y lo de encima, con la cabeza ahí. @type {(g: G, x: number, y: number) => void} */
    encima(g, x, y) {
      for (const c of humean) nube(g, c);
      if (luce > -CHASCA.dura) chasquido(g, x, y, gira, rampa(fuerza, 0, 1));
      for (const c of vuelan) aguja(g, c);
    },
  };
}
