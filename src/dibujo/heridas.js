// Qué le pasa a cada pieza cuando se marca, se raja o se rompe (ADR 0030). Sale de
// la semilla del trompo, de la pieza y de su material: la misma se daña siempre
// igual. Aquí está la madera de siempre; las familias traen su tabla con su arte.
import { mezcla, rampa } from "../base/num.js";
import { azar, rango } from "../base/rng.js";
import { LUGARES } from "../piezas/catalogo.js";
import { VUELTA } from "./lienzo.js";
import { LETRERO, TEX } from "./pintura.js";
import {
  ancho,
  CERRADA,
  GOLPES,
  porLargo,
  quebrado,
  SIN_RAJA,
} from "./filo.js";
import { enPunta } from "./mellas.js";
/** @import { Azar } from "../base/rng.js" */
/** @import { Lugar } from "../piezas/catalogo.js" */
/** @import { Adentro } from "./adentro.js" */
/** @import { Como } from "./filo.js" */
/** @import { P } from "./lienzo.js" */
/** @import { Golpe, Raja, V3 } from "./talla.js" */

/**
 * Un golpe. `pega`: de qué lado (0 o 1, entre un nombre y el otro), qué tan corrido
 * (rad), a qué altura, hacia dónde mira (rad) y qué tan hondo. En el cuerpo la altura
 * va de 0, abajo, a 1, y lo hondo en cm; en la cabeza, qué tan lejos del centro, y
 * las dos en partes del radio. Sin `como`, muerde; sin `filo`, el de su estado.
 * @typedef {Partial<Como> & { como?: keyof typeof GOLPES, pega: number[] }} Pega
 *
 * Una raja, de un lado. En el cuerpo `w` es su medio ancho (cm) y va `de` una altura
 * `a` otra; en la cabeza, cuánto de la vuelta abre (rad). `clara`: no se le ve fondo.
 * @typedef {{ w: number, hondo: number, de?: number, a?: number, clara?: boolean }} Abre
 *
 * Lo estrellado: su centro, como el de un golpe, y hasta dónde llega (cm).
 * @typedef {{ lado: number, corre: number, t: number, radio: number }} Estrella
 *
 * @typedef {{ filo?: number[], golpes: Pega[], rajas?: (Abre | null)[], estrella?: Estrella }} Estado
 * @typedef {object} Dano  cómo se daña un material: marcado, rajado y roto
 * @property {Adentro} adentro
 * @property {Estado[]} cuerpo
 * @property {Estado[]} cabeza
 */

/** Qué tan fina se talla cada una: cada cuántos cm, cuántas columnas de orilla a
 * orilla, y hasta qué largo de perfil (cm). */
export const CADA = {
  punta: { paso: 0.05, cols: 10, largo: 1.6 },
  cuerpo: { paso: 0.15, cols: 12, largo: Infinity },
  cabeza: { paso: 0.09, cols: 13, largo: Infinity },
};

/** Los de siempre, de madera pintada. @type {Omit<Dano, "adentro">} */
const PATIO = {
  cuerpo: [
    {
      filo: [0.1, 0.24],
      golpes: [
        { pega: [0, -0.1, 0.9, 0.75, 0.12] },
        { pega: [0, 0.4, 0.84, 0.5, 0.025] },
        { pega: [1, 0.2, 0.92, 0.8, 0.05] },
      ],
    },
    {
      filo: [0.1, 0.24],
      golpes: [
        { pega: [0, -0.12, 0.93, 0.95, 0.32] },
        { pega: [1, 0.16, 0.9, 0.8, 0.12] },
        { pega: [1, -0.2, 0.36, -0.5, 0.07] },
      ],
      rajas: [{ w: 0.15, hondo: 0.55, de: 0.14, a: 0.98 }, null],
    },
    {
      filo: [0.1, 0.24],
      golpes: [
        { pega: [0, -0.16, 0.93, 0.78, 0.72] },
        { pega: [1, 0.14, 0.93, 0.85, 0.42] },
        { pega: [0, 0.1, 0.34, -0.5, 0.3] },
        { pega: [1, -0.1, 0.37, -0.45, 0.1] },
      ],
      rajas: [
        { w: 0.3, hondo: 1.1, de: 0.06, a: 0.99 },
        { w: 0.17, hondo: 0.7, de: 0.2, a: 0.98 },
      ],
    },
  ],
  cabeza: [
    { filo: [0.1, 0.2], golpes: [{ pega: [0, 0.5, 1, 0.35, 0.16] }] },
    {
      filo: [0.15, 0.2],
      golpes: [
        { pega: [0, 0.34, 1, 0.4, 0.3] },
        { pega: [1, -0.6, 1, 0.3, 0.12] },
      ],
      rajas: [{ w: 0.15, hondo: 0.42 }, null],
    },
    {
      filo: [0.2, 0.2],
      golpes: [
        { pega: [0, 0.1, 1, 0.5, 0.78] },
        { pega: [1, -0.9, 1, 0.4, 0.2] },
      ],
      rajas: [null, { w: 0.19, hondo: 0.5 }],
    },
  ],
};

// Lo que se aparta del nombre (cm) y cuánto tiembla esa orilla, para que lo pelado
// no acabe recto.
const AIRE = { cm: 0.21, tiembla: 0.11, cada: 0.045, sesga: 3 };
/** Cuánto falta (cm) para la letra de un nombre; adentro, menos de 0.
 * @type {(r: Azar, radio: number, largo: number) => (u: number, t: number) => number} */
function delNombre(r, radio, largo) {
  const tiembla = quebrado(r, AIRE.cada);
  const [x0, y0] = [(VUELTA * radio) / TEX.ancho, largo / TEX.alto];
  const [arriba, abajo] = LETRERO.y;
  return (u, t) => {
    const x = u * TEX.ancho;
    const y = (1 - t) * TEX.alto;
    const lados = LETRERO.x.map((c) => {
      const d = (((x - c) % TEX.ancho) + TEX.ancho) % TEX.ancho;
      return Math.min(d, TEX.ancho - d) - LETRERO.medio;
    });
    const dx = Math.min(...lados) * x0;
    const dy = Math.max(arriba - y, y - abajo) * y0;
    const aire = AIRE.cm + AIRE.tiembla * tiembla(t + AIRE.sesga * u);
    return Math.max(dx, dy) - aire;
  };
}
/** @type {(rajas: (Abre | null)[] | undefined, abre: (q: Abre) => Raja) => [Raja, Raja]} */
const deCadaLado = ([a, b] = [], abre) => [
  a ? abre(a) : SIN_RAJA,
  b ? abre(b) : SIN_RAJA,
];

// --- El cuerpo ---------------------------------------------------------------

// Cuánto cambia de un trompo a otro dónde cae cada golpe: la altura y el ángulo.
const AZAR = { sube: [-0.01, 0.01], corre: [-0.06, 0.06] };
// La raja del cuerpo baja con la veta: qué tan corrida va hacia el nombre (rad),
// cuánto se quiebra (cm) y cada cuánto, y cómo empieza y acaba en punta.
const VETA = {
  corre: -0.22,
  quiebra: 0.34,
  cada: 0.075,
  gorda: 0.35,
  engorda: 0.05,
  punta: [0.3, -0.06],
  sale: 0.02,
  // De aquí para abajo el cono es angosto: entra menos (cm).
  delgado: 1.4,
};
/** @type {(r: Azar, raja: Abre, voltea: number) => Raja} */
function conLaVeta(r, { w, hondo, de = 0, a = 1, clara }, voltea) {
  const va = quebrado(r, VETA.cada);
  const gorda = quebrado(r, VETA.engorda);
  const tope = a + VETA.sale;
  const sale = Math.min(VETA.punta[0], (a - de) / 2);
  return (t, aqui) => {
    const k =
      rampa(t, de, de + sale) * (1 - rampa(t, tope + VETA.punta[1], tope));
    return {
      fi: voltea * VETA.corre + (VETA.quiebra * va(t)) / Math.max(aqui, 1),
      w: Math.max(CERRADA, w * k * (1 + VETA.gorda * gorda(t))),
      hondo: hondo * k * Math.min(1, aqui / VETA.delgado),
      clara,
    };
  };
}
/** @type {(r: Azar, estado: Estado, pts: P[]) => Golpe} */
function enCuerpo(r, { filo, golpes, rajas, estrella }, pts) {
  const voltea = r() < 1 / 2 ? 1 : -1;
  const { en, largo } = porLargo(pts);
  const radio = ancho(pts);
  const mordidas = golpes.map(({ como = "muerde", pega, ...q }) => {
    const [lado, corre, t, mira, hondo] = pega;
    const a = lado * Math.PI + voltea * corre + rango(r, AZAR.corre);
    const donde = { a, ...en(t + rango(r, AZAR.sube)) };
    return GOLPES[como](r, donde, { filo, ...q, mira, hondo });
  });
  /** @type {Golpe} */
  const golpe = {
    mordidas,
    rajas: deCadaLado(rajas, (q) => conLaVeta(r, q, voltea)),
    respeta: delNombre(r, radio, largo),
    corazon: true,
  };
  if (!estrella) return golpe;
  const { lado, corre, t: alto } = estrella;
  const gira = voltear(r, estrella.radio);
  const medio = lado * Math.PI + voltea * corre;
  const q0 = en(alto).r;
  golpe.estrella = (a, t, _, cabe) => {
    const d = a - medio;
    const suyo = d - 2 * Math.PI * Math.round(d / (2 * Math.PI));
    return gira(suyo * q0, (t - alto) * largo, cabe);
  };
  return golpe;
}
/** Cada trompo lo estrella hacia otro lado.
 * @type {(r: Azar, radio: number) => (x: number, y: number, cabe: number) => V3} */
function voltear(r, radio) {
  const a = rango(r, [0, 2 * Math.PI]);
  const [s, c] = [Math.sin(a), Math.cos(a)];
  return (x, y, cabe) => [
    (x * c - y * s) / radio,
    (x * s + y * c) / radio,
    radio * cabe,
  ];
}

// --- La cabeza -----------------------------------------------------------------

// Se abre del canto al centro, como la madera al secarse: cada cuánto se quiebra
// (cm), cuánto (rad), qué parte abre ya en el centro y dónde empieza.
const CANTO = {
  corre: [-0.4, 0.4],
  cada: 0.2,
  quiebra: 0.2,
  centro: 0.6,
  labio: [0.02, 0.2],
  acaba: 0.5,
  // Parte el labio hacia el centro y hacia abajo.
  hacia: /** @type {P} */ ([-0.5, -0.86]),
};
/** @type {(r: Azar, estado: Estado, pts: P[]) => Golpe} */
function enCabeza(r, { filo, golpes, rajas, estrella }, pts) {
  const radio = ancho(pts);
  const y = Math.max(...pts.map(([, alto]) => alto));
  const abajo = pts[0][1];
  const de = rango(r, CANTO.corre);
  const mordidas = golpes.map(({ como = "muerde", pega, ...q }) => {
    const [lado, corre, t, mira, hondo] = pega;
    const donde = { a: de + lado * Math.PI + corre, r: t * radio, y };
    return GOLPES[como](r, donde, { filo, ...q, mira, hondo: hondo * radio });
  });
  /** @type {Golpe} */
  const golpe = {
    mordidas,
    rajas: deCadaLado(rajas, ({ w, hondo }) => {
      const va = quebrado(r, CANTO.cada);
      return (t, aqui) => ({
        fi: de + CANTO.quiebra * va(aqui),
        w: Math.max(
          CERRADA,
          w * aqui * mezcla(CANTO.centro, 1, rampa(aqui, 0, radio)),
        ),
        hondo:
          hondo *
          rampa(t, CANTO.labio[0], CANTO.labio[1]) *
          rampa(aqui, 0, CANTO.acaba),
        hacia: CANTO.hacia,
      });
    }),
    // Lo que se abre no se sale por debajo.
    dobla: ([x, alto, z]) => [x, Math.max(abajo, alto), z],
  };
  if (!estrella) return golpe;
  const a = de + estrella.lado * Math.PI + estrella.corre;
  const gira = voltear(r, estrella.radio);
  const [x0, z0] = [Math.sin(a), Math.cos(a)].map(
    (q) => q * estrella.t * radio,
  );
  golpe.estrella = (_, t, [x, , z], cabe) => gira(x - x0, z - z0, cabe);
  return golpe;
}

/** El azar de una pieza: ni otra ni otro trompo lo repiten.
 * @type {(semilla: number, lugar: Lugar) => Azar} */
const suyo = (semilla, lugar) =>
  azar(semilla * LUGARES.length + LUGARES.indexOf(lugar));
/** Lo que trae una pieza en ese estado, desde 1. `pts`: su perfil.
 * @type {(semilla: number, lugar: Lugar, estado: number, pts: P[], dano?: Omit<Dano, "adentro">) => Golpe} */
export function herida(semilla, lugar, estado, pts, dano = PATIO) {
  const r = suyo(semilla, lugar);
  if (lugar === "punta") return enPunta(r, estado, pts);
  const cual = dano[lugar][estado - 1];
  return lugar === "cuerpo" ? enCuerpo(r, cual, pts) : enCabeza(r, cual, pts);
}
