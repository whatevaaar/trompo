// Le quita a una pieza torneada lo que le quitó un golpe (ADR 0030). Aquí no se
// decide qué le pasó, solo se talla: mordidas, rajas y dobleces, con la cara de
// adentro incluida. Lo de encima se deforma; nada se le pega.
import { entre, lista, mezcla } from "../base/num.js";
import { ORILLA, RAYA } from "./adentro.js";
/** @import { Molde } from "./dano.js" */
/** @import { P } from "./lienzo.js" */

/** @typedef {[number, number, number]} V3 */
/** Cómo va quedando un punto: `p`, dónde; `e`, qué tan adentro de la herida (cm, y
 * menos de 0 si está sano); `h`, qué tan al fondo; `cabe`, cuánto deja tocarlo el
 * nombre, de 0 a 1.
 * @typedef {{ p: V3, e: number, h: number, cabe: () => number }} Punto */
/** Un golpe que se lleva un pedazo, lo sume o lo dobla: cambia el punto.
 * @typedef {(v: Punto) => void} Mordida */
/** Una hendidura a lo largo del perfil. En `t` (0, abajo; 1, arriba) va por el
 * ángulo `fi`, mide `w` de medio ancho y entra `hondo` (cm); `hacia` dónde, si no
 * es derecho para adentro: lo que se aleja del eje y lo que sube. `clara`: no se le
 * ve fondo.
 * @typedef {(t: number, r: number) => { fi: number, w: number, hondo: number, hacia?: P, clara?: boolean }} Raja */
/**
 * @typedef {object} Golpe  lo que le pasó a una pieza
 * @property {Mordida[]} mordidas
 * @property {[Raja, Raja]} rajas  una de cada lado
 * @property {(p: V3) => V3} [dobla]
 * @property {(u: number, v: number) => number} [respeta]  cuánto (cm) falta para
 *   algo que no se toca, como el nombre
 * @property {boolean} [corazon]  arriba está hueca: se le pone su tapa
 * @property {(a: number, t: number, p: V3, cabe: number) => V3} [estrella]  dónde cae
 *   ese punto en un estrellado: con 1 de radio, desde su centro; y cuánto mide (cm),
 *   o menos donde no cabe
 */
/**
 * @typedef {object} Bulto  los vértices de una pieza, listos para la tarjeta
 * @property {Float32Array} position
 * @property {Float32Array} normal
 * @property {Float32Array} uv
 * @property {Float32Array} herida  qué tan adentro de la herida (1 es la orilla),
 *   qué tan hondo, y lo primero pero barrido
 * @property {Float32Array} hacia   a dónde se corre al girar rápido
 * @property {Float32Array} gira    y su normal
 * @property {Float32Array} [golpe]  dónde cae en el estrellado, y si ahí se vale
 * @property {number[]} caras
 */
/** Un renglón del perfil: a qué radio y altura, en qué parte de lo largo y, si lee
 * la planta, dónde. @typedef {{ r: number, y: number, t: number, q: number | null }} Renglon */
/** @typedef {{ c: number, f: number, lado: number }} Columna */
/** Cómo quedó un renglón al girar: su radio, su altura y qué tan herido.
 * @typedef {{ r: number, y: number, e: number }} Fila */

const DIM = 3;
// Las columnas de media vuelta: dentro de la raja, en partes de su medio ancho, y
// de su orilla al otro lado, más juntas cerca de ella.
const DENTRO = [-1, -0.62, -0.3, 0, 0.3, 0.62, 1];
const AFUERA = { curva: 1.45 };
const PARED = 0.8;
// A un cuarto de vuelta de las rajas va la costura: ahí casi nunca pega nada.
const COSTURA = -Math.PI / 2;
// Girando, qué parte de lo que le falta se ve hundida en toda la vuelta, y qué tan
// ancha queda la franja pelada: desde qué parte de lo más hondo, y su escala (cm).
const BARRE = { hunde: 0.5, desde: 0.62, mide: 1.4, raya: 0.995 };
// Dónde va el centro de un nombre, en vueltas.
const NOMBRE = 0.25;
// A esta distancia (cm) de lo que se respeta ya se talla completo.
const SUELTA = 0.3;
// Qué tan pronto se oscurece una raja hacia el fondo.
const OSCURO = 2;
// La tapa donde se clava la cabeza: más abajo que ella, para no asomarse.
const TAPON = { baja: 0.3, cabe: 0.97 };
// Todavía no se pregunta, y cuando no hay nada que respetar (cm).
const NUNCA = -Infinity;
const SOBRA = 100;
// Para no dividir entre nada (cm).
const MINIMO = 1e-6;
// De cuántos renglones, o de cuántas caras, es cada paso.
const TANDA = { filas: 6, caras: 1500 };

/** El perfil con renglones de más, para que una astilla quepa entre ellos.
 * @type {(molde: Molde, paso: number) => Renglon[]} */
export function renglones({ pts, qs }, paso) {
  const q = (/** @type {number} */ i) => qs?.[i] ?? null;
  const filas = [{ r: pts[0][0], y: pts[0][1], t: 0, q: q(0) }];
  let largo = 0;
  for (let i = 1; i < pts.length; i++) {
    const [[ar, ay], [br, by]] = [pts[i - 1], pts[i]];
    const mide = Math.hypot(br - ar, by - ay);
    const n = Math.max(1, Math.ceil(mide / paso));
    const [de, a] = [q(i - 1), q(i)];
    for (let k = 1; k <= n; k++)
      filas.push({
        r: mezcla(ar, br, k / n),
        y: mezcla(ay, by, k / n),
        t: largo + (mide * k) / n,
        q: de === null || a === null ? a : mezcla(de, a, k / n),
      });
    largo += mide;
  }
  return filas.map((f) => ({ ...f, t: f.t / largo }));
}
/** @type {(a: V3, b: V3) => number} */
export const punto = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
/** Hacia dónde da un renglón del perfil.
 * @type {(filas: { r: number, y: number }[], j: number) => P} */
function haciaFuera(filas, j) {
  const antes = filas[Math.max(0, j - 1)];
  const luego = filas[Math.min(filas.length - 1, j + 1)];
  const [x, y] = [luego.y - antes.y, antes.r - luego.r];
  const largo = Math.hypot(x, y) || 1;
  return [x / largo, y / largo];
}
/** Las columnas de una vuelta. @type {(cols: number) => Columna[]} */
function vuelta(cols) {
  const fuera = lista(cols, (i) => ((i + 1) / cols) ** AFUERA.curva);
  const media = [
    ...fuera.map((f) => ({ c: -1, f })).reverse(),
    ...DENTRO.map((c) => ({ c, f: 0 })),
    ...fuera.map((f) => ({ c: 1, f })),
  ];
  return [0, 1].flatMap((lado) =>
    media.slice(lado ? 1 : 0).map((q) => ({ ...q, lado })),
  );
}
/** @type {(n: number, estrella: boolean) => Bulto} */
function vacio(n, estrella) {
  const de = (/** @type {number} */ mide) => new Float32Array(n * mide);
  return {
    position: de(DIM),
    normal: de(DIM),
    uv: de(2),
    herida: de(DIM),
    hacia: de(DIM),
    gira: de(DIM),
    ...(estrella && { golpe: de(DIM) }),
    caras: [],
  };
}

/** Cuánto mide la malla de una pieza: es la misma en todos sus estados.
 * @type {(filas: Renglon[], cols: number, corazon: boolean) => { filas: number, cols: number }} */
export const mide = (filas, cols, corazon) => ({
  filas: (corazon ? conTapon(filas) : filas).length,
  cols: vuelta(cols).length,
});
/** Sus caras, de dos en dos. @type {(filas: number, cols: number) => number[]} */
export function caras(filas, cols) {
  /** @type {number[]} */
  const todas = [];
  for (let j = 1; j < filas; j++)
    for (let i = 1; i < cols; i++) {
      const a = (j - 1) * cols + i - 1;
      const d = a + cols;
      todas.push(a, a + 1, d, d, a + 1, d + 1);
    }
  return todas;
}
/** Talla una pieza, por pasos: uno entero se nota en un teléfono.
 * @type {(filas: Renglon[], molde: Molde, golpe: Golpe, cols: number) => Generator<void, Bulto>} */
export function* talla(filas, molde, golpe, cols) {
  const { rajas, corazon } = golpe;
  const tope = corazon ? filas.length : Infinity;
  const todas = corazon ? conTapon(filas) : filas;
  const columnas = vuelta(cols);
  const n = columnas.length;
  const b = vacio(todas.length * n, !!golpe.estrella);
  /** @type {Fila[]} */
  const barridas = [];
  for (const [j, fila] of todas.entries()) {
    const fuera = haciaFuera(todas, j);
    const suyas = rajas.map((raja) => raja(fila.t, fila.r));
    const donde = { b, i: j * n, tapon: j >= tope };
    barridas.push(renglon(donde, fila, fuera, suyas, columnas, molde, golpe));
    if (j % TANDA.filas === 0) yield;
  }
  b.caras = caras(todas.length, n);
  yield;
  yield* normales(b, todas, n);
  const abierta = rajas.some((raja) => raja(1 / 2, 1).hondo > 0);
  barre(b, barridas, n, abierta);
  return b;
}
/** @type {(filas: Renglon[]) => Renglon[]} */
function conTapon(filas) {
  const boca = filas[filas.length - 1];
  const y = boca.y - TAPON.baja;
  return [
    ...filas,
    { ...boca, r: boca.r * TAPON.cabe, y },
    { ...boca, r: 0, y },
  ];
}

/** Un renglón completo. → cómo queda cuando solo se ve su vuelta.
 * @type {(donde: { b: Bulto, i: number, tapon: boolean }, fila: Renglon, fuera: P, rajas: ReturnType<Raja>[], columnas: Columna[], molde: Molde, golpe: Golpe) => Fila} */
function renglon(
  { b, i: base, tapon },
  { r, y, t, q },
  [nr, ny],
  rajas,
  columnas,
  { en },
  { mordidas, dobla, respeta, estrella },
) {
  /** @type {Fila} */
  const peor = { r, y, e: -ORILLA };
  for (const [k, { c, f, lado }] of columnas.entries()) {
    const { fi, w, hondo, hacia = [-nr, -ny], clara } = rajas[lado];
    const centro = lado * Math.PI;
    const orilla = centro + fi + (c * w) / Math.max(r, w, MINIMO);
    const a = mezcla(orilla, centro - Math.sign(c) * COSTURA, f);
    const [s, co] = [Math.sin(a), Math.cos(a)];
    const u = a / (2 * Math.PI);
    const enRaja = hondo > 0 && !f;
    // Qué tanto lo deja el nombre. Solo se pregunta donde algo pegó.
    let libre = NUNCA;
    const cabe = () => {
      if (libre === NUNCA) libre = respeta ? respeta(u, t) : SOBRA;
      return entre(libre / SUELTA, 0, 1);
    };
    const entra = enRaja
      ? cabe() * hondo * (1 - Math.abs(c) ** (1 / PARED))
      : 0;
    const radio = r + hacia[0] * entra;
    const lejos = f ? Math.abs(a - orilla) * r : 0;
    /** @type {Punto} */
    const v = {
      p: [radio * s, y + hacia[1] * entra, radio * co],
      e: hondo ? w * (1 - Math.abs(c)) - lejos : -ORILLA,
      h: enRaja && !clara ? (1 - Math.abs(c)) * OSCURO * cabe() : 0,
      cabe,
    };
    for (const muerde of mordidas) {
      const [x0, y0, z0] = v.p;
      muerde(v);
      const quita = Math.hypot(v.p[0] - x0, v.p[1] - y0, v.p[2] - z0);
      if (quita > peor.e)
        Object.assign(peor, {
          r: Math.hypot(v.p[0], v.p[2]),
          y: v.p[1],
          e: quita,
        });
    }
    const i = base + k;
    if (b.golpe && estrella && !tapon)
      b.golpe.set(estrella(a, t, v.p, cabe()), i * DIM);
    if (v.e > -ORILLA) {
      cabe();
      v.e = Math.min(v.e, libre);
    }
    b.position.set(dobla ? dobla(v.p) : v.p, i * DIM);
    b.uv.set(en ? en(q, u, t) : [u, t], i * 2);
    b.herida[i * DIM] = tapon ? 2 * ORILLA : Math.max(0, ORILLA + v.e);
    b.herida[i * DIM + 1] = v.h;
    // Por ahora, para dónde va; con la fila completa, `barre` lo corrige.
    b.hacia[i * DIM] = s;
    b.hacia[i * DIM + 2] = co;
  }
  // Junto al nombre no se pela: barrido también se lee.
  const libre = respeta ? respeta(NOMBRE, t) : 1;
  return {
    r: mezcla(r, peor.r, BARRE.hunde),
    y: mezcla(y, peor.y, BARRE.hunde),
    e: libre > 0 ? peor.e : -ORILLA,
  };
}

/** Las normales, cerradas en la costura y donde dos renglones van en el mismo lugar.
 * @type {(b: Bulto, filas: Renglon[], cols: number) => Generator<void>} */
function* normales({ position: pos, normal: n, caras }, filas, cols) {
  /** @type {(q: number, x: number, y: number, z: number) => void} */
  const suma = (q, x, y, z) => {
    n[q] += x;
    n[q + 1] += y;
    n[q + 2] += z;
  };
  for (let i = 0; i < caras.length; i += DIM) {
    const [a, b, c] = [caras[i] * DIM, caras[i + 1] * DIM, caras[i + 2] * DIM];
    const ux = pos[b] - pos[a];
    const uy = pos[b + 1] - pos[a + 1];
    const uz = pos[b + 2] - pos[a + 2];
    const vx = pos[c] - pos[a];
    const vy = pos[c + 1] - pos[a + 1];
    const vz = pos[c + 2] - pos[a + 2];
    const x = uy * vz - uz * vy;
    const y = uz * vx - ux * vz;
    const z = ux * vy - uy * vx;
    suma(a, x, y, z);
    suma(b, x, y, z);
    suma(c, x, y, z);
    if (i % (TANDA.caras * DIM) === 0) yield;
  }
  /** @type {(a: number, b: number) => void} */
  const cose = (a, b) => {
    const [x, y, z] = [n[a], n[a + 1], n[a + 2]];
    suma(a, n[b], n[b + 1], n[b + 2]);
    suma(b, x, y, z);
  };
  for (const [j, { r, y }] of filas.entries()) {
    const va = j * cols;
    const antes = filas[j - 1];
    if (antes?.r === r && antes.y === y)
      for (let i = va; i < va + cols; i++) cose((i - cols) * DIM, i * DIM);
  }
  for (let j = 0; j < filas.length; j++)
    cose(j * cols * DIM, (j * cols + cols - 1) * DIM);
  for (let i = 0; i < n.length; i += DIM) {
    const largo = Math.hypot(n[i], n[i + 1], n[i + 2]) || 1;
    n[i] /= largo;
    n[i + 1] /= largo;
    n[i + 2] /= largo;
  }
}
/** A dónde se va cada punto cuando gira tanto que solo se ve su vuelta.
 * `abierta`: si trae una raja.
 * @type {(b: Bulto, barridas: Fila[], n: number, abierta: boolean) => void} */
function barre({ position, hacia, gira, herida }, barridas, n, abierta) {
  const tope = Math.max(...barridas.map(({ e }) => e));
  for (const [j, { r, y, e }] of barridas.entries()) {
    const [nr, ny] = haciaFuera(barridas, j);
    const k = e > 0 ? e / tope : -1;
    const suya = Math.max(0, ORILLA + (k - BARRE.desde) * BARRE.mide);
    const vale = abierta && k > BARRE.raya ? RAYA : suya;
    for (let i = j * n; i < (j + 1) * n; i++) {
      const q = i * DIM;
      const [s, c] = [hacia[q], hacia[q + 2]];
      hacia[q] = r * s - position[q];
      hacia[q + 1] = y - position[q + 1];
      hacia[q + 2] = r * c - position[q + 2];
      gira[q] = nr * s;
      gira[q + 1] = ny;
      gira[q + 2] = nr * c;
      herida[q + 2] = vale;
    }
  }
}
