// Las grietas de tinta de un trompo (ADR 0030): cintas pegadas a la madera, con
// su orilla de papel. Todas se arman al empezar la ronda; un golpe solo escoge
// cuáles se ven, así que no cuesta nada en ese momento.
import * as THREE from "three";
import { entre, lista, mezcla } from "../base/num.js";
import { LUGARES } from "../piezas/catalogo.js";
import { papel, TINTA } from "../piezas/tintas.js";
import { TEX } from "./pintura.js";
import { barridas, ESTADOS, rajas } from "./rajas.js";
/** @import { Forma, Lugar } from "../piezas/catalogo.js" */
/** @import { P } from "./lienzo.js" */
/** @import { Raya } from "./rajas.js" */

/** De 0, sana, a 3, rota. Lo que falte está sano.
 * @typedef {Partial<Record<Lugar, number>>} Estados */
/**
 * @typedef {object} Grietas
 * @property {(e: Estados) => void} pon
 * @property {(k: number) => void} barre  de 0, quieto, a 1, a giro rápido
 * @property {() => void} libera
 */
/** De un punto de la pintura al trompo, con su normal y cuántos cm mide ahí
 * cada unidad. @typedef {(x: number, y: number) => { en: number[], n: number[], cm: P }} Mapa */

// Cada cuánto se amolda la cinta a la madera (cm), y de qué tan largo se ve en
// la orilla de papel. `alza`: la orilla y la tinta, sobre la madera.
const CINTA = { paso: 0.09, orilla: 0.15, alza: [0.014, 0.026], curva: 0.6 };
// Por dónde se ve barrida la de la punta: un faldón al aire bajo la panza, en
// partes de su radio y de cara a la cámara de la mesa.
const FALDA = { radio: 1.1, baja: 0.7, mira: 0.66 };
// Dónde está cada color en su textura, de dos pixeles.
const TONO = lista(2, (i) => (i + 1 / 2) / 2);
const DIM = 3;
// De dónde para abajo se raja la punta (px de la pintura).
const FILETE = 440;

/** Papel y tinta. La comparten todos los trompos.
 * @type {THREE.DataTexture | undefined} */
let tonos;
/** @type {() => THREE.DataTexture} */
function dosTonos() {
  if (tonos) return tonos;
  const BYTE = 255;
  const c = new THREE.Color();
  const datos = [papel.luz, TINTA].flatMap((color) => {
    const { r, g, b } = c.set(color).getRGB({ r: 0, g: 0, b: 0 }, "srgb");
    return [r, g, b, 1].map((v) => Math.round(v * BYTE));
  });
  tonos = new THREE.DataTexture(new Uint8Array(datos), 2, 1);
  tonos.colorSpace = THREE.SRGBColorSpace;
  tonos.needsUpdate = true;
  tonos.userData.comun = true;
  return tonos;
}

/** Un perfil torneado, recorrido a lo largo (cm).
 * @type {(pts: P[]) => { largo: number, en: (s: number) => { r: number, y: number, nr: number, ny: number } }} */
function perfil(pts) {
  const hasta = [0];
  for (let i = 1; i < pts.length; i++)
    hasta.push(
      hasta[i - 1] +
        Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]),
    );
  const largo = hasta[hasta.length - 1];
  // Una cinta avanza de a poco: se busca desde donde iba.
  let i = 1;
  return {
    largo,
    en(s) {
      while (i < pts.length - 1 && hasta[i] < s) i++;
      while (i > 1 && hasta[i - 1] >= s) i--;
      const [[ar, ay], [br, by]] = [pts[i - 1], pts[i]];
      const d = hasta[i] - hasta[i - 1] || 1;
      const k = entre((s - hasta[i - 1]) / d, 0, 1);
      return {
        r: mezcla(ar, br, k),
        y: mezcla(ay, by, k),
        nr: (by - ay) / d,
        ny: (ar - br) / d,
      };
    },
  };
}
/** En la panza y el cono: las medidas de la pintura, desde `arriba`.
 * @type {(pts: P[], arriba?: number) => Mapa} */
function enCuerpo(pts, arriba = 0) {
  const p = perfil(pts);
  const mide = TEX.alto - arriba;
  return (x, y) => {
    const { r, y: alto, nr, ny } = p.en(((TEX.alto - y) / mide) * p.largo);
    const a = (x / TEX.ancho) * 2 * Math.PI;
    const [s, c] = [Math.sin(a), Math.cos(a)];
    return {
      en: [r * s, alto, r * c],
      n: [nr * s, ny, nr * c],
      cm: [(2 * Math.PI * r) / TEX.ancho, p.largo / mide],
    };
  };
}
/** En la cabeza: desde su centro, en partes de su radio.
 * @type {(pts: P[], radio: number) => Mapa} */
function enTapa(pts, radio) {
  const p = perfil(pts);
  return (x, y) => {
    const q = Math.hypot(x, y);
    const { r, y: alto, nr, ny } = p.en(p.largo - q * radio);
    const [s, c] = q ? [x / q, y / q] : [0, 0];
    return {
      en: [r * s, alto, r * c],
      n: [nr * s, ny, nr * c],
      cm: [radio, radio],
    };
  };
}

/** Alrededor y por debajo de la panza, sin tocarla: a lo ancho, como la pintura;
 * hacia abajo, en cm. @type {(f: Forma) => Mapa} */
function enFalda({ esferas: [, panza], radio }) {
  const [s0, c0] = [Math.sin(FALDA.mira), Math.cos(FALDA.mira)];
  const r0 = radio * FALDA.radio;
  const alto = panza.z - radio * FALDA.baja;
  return (x, y) => {
    const a = (x / TEX.ancho) * 2 * Math.PI;
    const [s, c] = [Math.sin(a), Math.cos(a)];
    const r = r0 + y * s0;
    return {
      en: [r * s, alto - y * c0, r * c],
      n: [c0 * s, s0, c0 * c],
      cm: [(2 * Math.PI * r) / TEX.ancho, 1],
    };
  };
}

/** Las cintas de un trompo, en una sola malla.
 * @typedef {{ puntos: number[], normales: number[], tonos: number[], caras: number[] }} Bulto */
/** La cinta de una raya, pegada a la madera y en punta a los dos lados. `capa`:
 * 0, la orilla; 1, la tinta. `gorda`: cuántas veces su grueso.
 * @type {(b: Bulto, mapa: Mapa, raya: Raya, capa: number, gorda?: number) => void} */
function pega(b, mapa, { pts, w }, capa, gorda = 1) {
  /** @type {P[]} */
  const van = [pts[0]];
  for (let i = 1; i < pts.length; i++) {
    const [[ax, ay], [bx, by]] = [pts[i - 1], pts[i]];
    const { cm } = mapa((ax + bx) / 2, (ay + by) / 2);
    const largo = Math.hypot((bx - ax) * cm[0], (by - ay) * cm[1]);
    const n = Math.max(1, Math.ceil(largo / CINTA.paso));
    for (let k = 1; k <= n; k++)
      van.push([mezcla(ax, bx, k / n), mezcla(ay, by, k / n)]);
  }
  const fin = van.length - 1;
  const ancho = gorda * (capa ? w : w + CINTA.orilla);
  const base = b.puntos.length / DIM;
  van.forEach(([x, y], i) => {
    const { cm } = mapa(x, y);
    const [ax, ay] = van[Math.max(0, i - 1)];
    const [bx, by] = van[Math.min(fin, i + 1)];
    const [dx, dy] = [(bx - ax) * cm[0], (by - ay) * cm[1]];
    const gordo = Math.max(0, Math.sin((Math.PI * i) / fin)) ** CINTA.curva;
    const medio = (ancho * gordo) / 2 / (Math.hypot(dx, dy) || 1);
    for (const lado of [-1, 1]) {
      const { en, n } = mapa(
        x - (lado * dy * medio) / cm[0],
        y + (lado * dx * medio) / cm[1],
      );
      b.puntos.push(...en.map((v, j) => v + n[j] * CINTA.alza[capa]));
      b.normales.push(...n);
      b.tonos.push(TONO[capa], 1 / 2);
    }
    if (!i) return;
    const v = base + 2 * i;
    b.caras.push(v - 2, v - 1, v, v, v - 1, v + 1);
  });
}

/** @type {(b: Bulto) => THREE.BufferGeometry} */
function geometria(b) {
  const g = new THREE.BufferGeometry();
  /** @type {(n: string, datos: number[], de: number) => void} */
  const pon = (n, datos, de) =>
    void g.setAttribute(n, new THREE.Float32BufferAttribute(datos, de));
  pon("position", b.puntos, DIM);
  pon("normal", b.normales, DIM);
  pon("uv", b.tonos, 2);
  return g;
}
/** Las de una pieza suelta y quieta, para verla en chico: mismas rayas, más
 * gordas. `pts`: su perfil. De la punta, solo el pedazo de cono que trae.
 * @type {(semilla: number, lugar: Lugar, estado: number, pts: P[], gorda: number) => THREE.Mesh} */
export function grietaSuelta(semilla, lugar, estado, pts, gorda) {
  const ancho = Math.max(...pts.map(([r]) => r));
  const mapa =
    lugar === "cabeza"
      ? enTapa(pts, ancho)
      : enCuerpo(pts, lugar === "punta" ? FILETE : 0);
  /** @type {Bulto} */
  const b = { puntos: [], normales: [], tonos: [], caras: [] };
  for (const capa of [0, 1])
    for (const raya of rajas(semilla, lugar, estado))
      pega(b, mapa, raya, capa, gorda);
  const g = geometria(b);
  g.setIndex(b.caras);
  return new THREE.Mesh(
    g,
    new THREE.MeshBasicMaterial({
      map: dosTonos(),
      toneMapped: false,
      side: THREE.DoubleSide,
      polygonOffset: true,
      polygonOffsetFactor: -2,
    }),
  );
}

/** Una malla con todos los estados de las tres piezas, y cómo escoger.
 * @type {(mapas: Record<Lugar, Mapa>, cuales: (l: Lugar, estado: number) => Raya[], m: THREE.Material) => { malla: THREE.Mesh, pon: (e: Estados) => void }} */
function juego(mapas, cuales, m) {
  /** @type {Bulto} */
  const b = { puntos: [], normales: [], tonos: [], caras: [] };
  const tramos = LUGARES.map((l) =>
    lista(ESTADOS, (i) => {
      const desde = b.caras.length;
      const rayas = cuales(l, i + 1);
      for (const capa of [0, 1])
        for (const raya of rayas) pega(b, mapas[l], raya, capa);
      return b.caras.slice(desde);
    }),
  );
  const g = geometria(b);
  // Lo más que se ve a la vez: cada pieza en un solo estado.
  const tope = tramos.reduce(
    (s, suyos) => s + Math.max(...suyos.map((t) => t.length)),
    0,
  );
  const caras = new THREE.Uint16BufferAttribute(new Uint16Array(tope), 1);
  g.setIndex(caras);
  g.setDrawRange(0, 0);
  const malla = new THREE.Mesh(g, m);
  malla.receiveShadow = true;
  return {
    malla,
    pon(e) {
      let n = 0;
      LUGARES.forEach((l, i) => {
        const estado = entre(e[l] ?? 0, 0, ESTADOS);
        if (!estado) return;
        caras.array.set(tramos[i][estado - 1], n);
        n += tramos[i][estado - 1].length;
      });
      g.setDrawRange(0, n);
      caras.needsUpdate = true;
    },
  };
}

/** Las de un trompo. `gira` da vueltas con él; `grupo` solo se ladea.
 * @param {(l: Lugar) => number} semilla  la del trompo del que salió cada pieza
 * @param {Forma} f
 * @param {{ cuerpo: P[], cabeza: P[] }} forma  sus perfiles
 * @param {(o: THREE.MeshStandardMaterialParameters) => THREE.Material} material
 * @param {{ gira: THREE.Group, grupo: THREE.Group }} en
 * @returns {Grietas} */
export function grietas(semilla, f, forma, material, { gira, grupo }) {
  const pintura = enCuerpo(forma.cuerpo);
  const mapas = {
    punta: pintura,
    cuerpo: pintura,
    cabeza: enTapa(forma.cabeza, f.cara.r),
  };
  // Las mismas opciones que el barrido: así comparten su programa y no se
  // compila nada. Sin brillo, porque en lo oscuro se vería como un pedazo blanco.
  const tinta = () =>
    material({
      map: dosTonos(),
      roughness: 1,
      envMapIntensity: 0,
      transparent: true,
      polygonOffset: true,
      polygonOffsetFactor: -2,
    });
  const quietas = juego(mapas, (l, n) => rajas(semilla(l), l, n), tinta());
  const alAire = { ...mapas, punta: enFalda(f) };
  const rapidas = juego(alAire, (l, n) => barridas(semilla(l), l, n), tinta());
  gira.add(quietas.malla);
  grupo.add(rapidas.malla);
  for (const { malla } of [quietas, rapidas]) {
    malla.position.y = -f.cm;
    // Encima del barrido, que también es transparente.
    malla.renderOrder = 1;
  }
  return {
    pon(e) {
      quietas.pon(e);
      rapidas.pon(e);
    },
    libera() {
      for (const { malla } of [quietas, rapidas]) {
        malla.removeFromParent();
        malla.geometry.dispose();
        /** @type {THREE.Material} */ (malla.material).dispose();
      }
    },
    barre(k) {
      /** @type {[THREE.Mesh, number][]} */
      const dos = [
        [quietas.malla, 1 - k],
        [rapidas.malla, k],
      ];
      for (const [malla, cubre] of dos) {
        /** @type {THREE.Material} */ (malla.material).opacity = cubre;
        malla.visible = cubre > 0;
      }
    },
  };
}
