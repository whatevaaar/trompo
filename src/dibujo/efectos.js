// Lo que deja la pelea: polvo, el surco de la punta, astillas y estallidos.
import * as THREE from "three";
import { lista, rampa } from "../base/num.js";
import { rango } from "../base/rng.js";
import { alturaPiso } from "../fisica/mundo.js";
import { VUELTA } from "./lienzo.js";
import { estallidos, jugadas, nubes } from "./vinetas.js";
import { oro } from "../piezas/tintas.js";
/** @import { Jugada } from "./vinetas.js" */
/** @import { Relieve } from "../fisica/relieve.js" */
/** @import { Vec } from "../base/vec.js" */

/** @typedef {(dt: number) => void} Avanza */
/**
 * @typedef {object} Efectos
 * @property {(p: Vec, fuerza: number) => void} golpe
 * @property {(p: Vec) => void} arranca
 * @property {(lado: number, p: Vec | null, va?: number) => void} rastro  `va`: hacia
 *   dónde gira (-1 o 1), que es para donde avienta la tierra
 * @property {(cual: Jugada, p: Vec) => void} jugada
 * @property {(p: Vec, k: number) => void} aterriza  algo pesado que cae: tierra
 *   y, según k, chispas
 * @property {(p: Vec) => void} asoma  se le va la orilla
 * @property {(p: Vec) => void} azota  pegó hasta abajo
 * @property {() => THREE.Texture[]} prepara  arma lo que no hace falta al arrancar →
 *   lo que hay que subir antes de la pelea
 * @property {() => void} limpia
 * @property {(color: string) => void} raya  de qué color queda el surco
 * @property {Avanza} avanza
 */

// Un reloj ya vencido (s): lo que no se ve.
const VENCIDO = 99;
// Fuerza del golpe a tope y desde qué parte ya se grita.
const GOLPE = { tope: 9000, grita: 0.3 };
const POLVO = {
  cuantos: 34,
  vida: [0.34, 0.54],
  sube: 1.5,
  abre: 0.25,
  alza: 0.45,
  crece: 0.7,
  ladea: [-0.25, 0.25],
  // La de un trompo que gira sale de su orilla (cm) y se va con él (rad).
  lejos: 1.4,
  tuerce: 1.2,
  // Cuánto, tamaño (cm) y rapidez hacia afuera (cm/s) según qué lo levanta.
  cae: { n: 4, tam: 3.4, rapidez: 13 },
  // La grava que se va por la orilla, y el golpe allá abajo.
  orilla: { n: 4, tam: 1.8, rapidez: 9 },
  azota: { n: 9, tam: 9, rapidez: 22 },
  arranca: { n: 5, tam: 2.6, rapidez: 14 },
  jugada: { n: 10, tam: 3.6, rapidez: 26 },
  punta: { veces: 0.3, tam: [1.5, 2.5], rapidez: 3 },
  golpe: { n: [2, 5], tam: [2, 2.4], rapidez: [8, 16] },
};
const SURCO = {
  marcas: 520,
  lados: 10,
  paso: 0.28,
  alza: 0.05,
  largo: 0.75,
  ancho: [0.13, 0.23],
  encima: -8,
};
const VOZ = {
  vida: 0.55,
  // Una a la vez: mientras se lee una, no sale otra.
  libre: 0.5,
  cuadros: 24,
  // Entra chica, se pasa y se asienta: hasta cuándo (s) y cuánto.
  entra: [
    [0.05, 0.7],
    [0.13, 1.25],
  ],
  tam: [5.5, 5],
  alto: 0.8,
  sube: 4.5,
  // El que se asoma se sigue viendo debajo del grito, que se corre al centro:
  // en la esquina lo taparía la estampa del vecino.
  asoma: { sube: 7, k: 0.6, dentro: 0.8 },
  ladea: [-0.15, 0.15],
};
const ASTILLA = {
  cuantas: 48,
  tam: 0.2,
  color: oro.luz,
  n: [4, 18],
  rapidez: [20, 45],
  vida: [0.25, 0.6],
  cae: 90,
  crece: 2.4,
};
/** De un mínimo a un mínimo más un extra. @type {(par: number[], k: number) => number} */
const segun = ([a, extra], k) => a + extra * k;

/** @type {(mapa: THREE.Texture, orden: number, encima: boolean) => THREE.Sprite} */
function vineta(mapa, orden, encima) {
  const s = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: mapa,
      transparent: true,
      depthWrite: false,
      depthTest: !encima,
      toneMapped: false,
    }),
  );
  s.visible = false;
  s.renderOrder = orden;
  return s;
}

/** @type {(escena: THREE.Object3D) => { sale: (p: Vec, tam: number, rapidez: number, va?: number) => void, avanza: Avanza, limpia: () => void, mapas: THREE.Texture[] }} */
function polvareda(escena) {
  const cuadros = nubes();
  const todos = lista(POLVO.cuantos, () => ({
    s: vineta(cuadros[0], 1, false),
    t: VENCIDO,
    dura: 1,
    tam: 1,
    v: new THREE.Vector3(),
  }));
  escena.add(...todos.map((c) => c.s));
  let sigue = 0;
  return {
    mapas: cuadros,
    sale(p, tam, rapidez, va = 0) {
      const c = todos[sigue++ % todos.length];
      const a = Math.random() * VUELTA;
      Object.assign(c, { t: 0, dura: rango(Math.random, POLVO.vida), tam });
      const b = a - va * POLVO.tuerce;
      c.v.set(Math.cos(b), POLVO.abre, Math.sin(b)).multiplyScalar(rapidez);
      c.v.y += POLVO.sube;
      const q = Math.abs(va) * POLVO.lejos;
      const [x, z] = [p.x + q * Math.cos(a), p.z + q * Math.sin(a)];
      c.s.position.set(x, p.y + POLVO.alza, z);
      c.s.material.rotation = rango(Math.random, POLVO.ladea);
    },
    avanza(dt) {
      for (const c of todos) {
        c.t += dt;
        const k = c.t / c.dura;
        c.s.visible = k < 1;
        if (k >= 1) continue;
        c.s.position.addScaledVector(c.v, dt * (1 - k));
        c.s.material.map = cuadros[Math.floor(k * cuadros.length)];
        c.s.scale.setScalar(c.tam * POLVO.crece * (1 + k));
      }
    },
    limpia() {
      for (const c of todos) c.t = VENCIDO;
    },
  };
}
/** La raya que la punta va dejando en la tierra.
 * @type {(escena: THREE.Object3D, piso: () => Relieve) => { marca: (a: Vec, b: Vec, d: number) => void, limpia: () => void, raya: (color: string) => void }} */
function surcos(escena, piso) {
  const g = new THREE.CircleGeometry(1, SURCO.lados).rotateX(-Math.PI / 2);
  const mat = new THREE.MeshBasicMaterial({
    polygonOffset: true,
    polygonOffsetFactor: SURCO.encima,
    polygonOffsetUnits: SURCO.encima,
  });
  const m = new THREE.InstancedMesh(g, mat, SURCO.marcas);
  m.frustumCulled = false;
  m.count = 0;
  escena.add(m);
  const o = new THREE.Object3D();
  let sigue = 0;
  return {
    marca(a, b, d) {
      const [x, z] = [(a.x + b.x) / 2, (a.z + b.z) / 2];
      o.position.set(x, alturaPiso(x, z, piso()) + SURCO.alza, z);
      o.rotation.y = -Math.atan2(b.z - a.z, b.x - a.x);
      o.scale.set(d * SURCO.largo, 1, rango(Math.random, SURCO.ancho));
      o.updateMatrix();
      m.setMatrixAt(sigue++ % SURCO.marcas, o.matrix);
      m.count = Math.min(sigue, SURCO.marcas);
      m.instanceMatrix.needsUpdate = true;
    },
    limpia() {
      m.count = sigue = 0;
    },
    raya(color) {
      mat.color.set(color);
    },
  };
}
/** @type {(escena: THREE.Object3D) => { grita: (p: Vec, k: number, cual?: Jugada) => void, avanza: Avanza, mapas: THREE.Texture[] }} */
function gritos(escena) {
  const [chicos, suyas] = [estallidos(), jugadas()];
  const voces = chicos.map((m) => vineta(m, 2, true));
  const grandes = Object.fromEntries(
    Object.entries(suyas).map(([k, m]) => [k, vineta(m, 2, true)]),
  );
  escena.add(...voces, ...Object.values(grandes));
  let t = VENCIDO;
  let k = 1;
  let sigue = 0;
  let s = voces[0];
  return {
    mapas: [...chicos, ...Object.values(suyas)],
    // Una gran jugada calla a las demás.
    grita(p, fuerza, cual) {
      if (t < VOZ.libre && !cual) return;
      s.visible = false;
      s = cual ? grandes[cual] : voces[sigue++ % voces.length];
      t = 0;
      k = fuerza;
      const { sube, dentro } =
        cual === "asoma" ? VOZ.asoma : { sube: VOZ.sube, dentro: 1 };
      s.position.set(p.x * dentro, p.y + sube, p.z);
      s.material.rotation = rango(Math.random, VOZ.ladea);
    },
    avanza(dt) {
      t += dt;
      s.visible = t < VOZ.vida;
      const q = Math.floor(t * VOZ.cuadros) / VOZ.cuadros;
      const salto = VOZ.entra.find(([hasta]) => q < hasta)?.[1] ?? 1;
      const tam = salto * segun(VOZ.tam, k);
      s.scale.set(tam, tam * VOZ.alto, 1);
    },
  };
}
/** @type {(escena: THREE.Object3D) => { salta: (p: Vec, k: number) => void, avanza: Avanza }} */
function astillas(escena) {
  const { cuantas, tam, color, n, rapidez, vida, cae, crece } = ASTILLA;
  const m = new THREE.InstancedMesh(
    new THREE.IcosahedronGeometry(tam, 0),
    new THREE.MeshBasicMaterial({ color }),
    cuantas,
  );
  m.frustumCulled = false;
  escena.add(m);
  const o = new THREE.Object3D();
  const todas = lista(cuantas, () => ({
    p: new THREE.Vector3(),
    v: new THREE.Vector3(),
    t: 0,
  }));
  let sigue = 0;
  return {
    salta(p, k) {
      for (let i = 0; i < segun(n, k); i++) {
        const c = todas[sigue++ % cuantas];
        c.p.set(p.x, p.y, p.z);
        c.v.randomDirection().multiplyScalar(segun(rapidez, k));
        c.v.y = Math.abs(c.v.y);
        c.t = rango(Math.random, vida);
      }
    },
    avanza(dt) {
      todas.forEach((c, i) => {
        c.t -= dt;
        c.v.y -= cae * dt;
        c.p.addScaledVector(c.v, dt);
        o.position.copy(c.p);
        o.scale.setScalar(Math.max(0, c.t * crece));
        o.updateMatrix();
        m.setMatrixAt(i, o.matrix);
      });
      m.instanceMatrix.needsUpdate = true;
    },
  };
}

/** `piso`: el relieve de donde se juega.
 * @type {(escena: THREE.Object3D, piso: () => Relieve) => Efectos} */
export function efectos(escena, piso) {
  const polvo = polvareda(escena);
  const surco = surcos(escena, piso);
  /** Los gritos se dibujan cuando ya se ve el menú: antes, estorban al arranque.
   * @type {ReturnType<typeof gritos> | null} */
  let gritan = null;
  const voz = () => (gritan ??= gritos(escena));
  const astilla = astillas(escena);
  /** @type {(Vec | null)[]} */
  const antes = [null, null];
  const { cae, punta, golpe, orilla } = POLVO;
  /** @type {(p: Vec, nube: { n: number, tam: number, rapidez: number }) => void} */
  const levanta = (p, { n, tam, rapidez }) => {
    const suelo = { x: p.x, y: alturaPiso(p.x, p.z, piso()), z: p.z };
    for (let i = 0; i < n; i++) polvo.sale(suelo, tam, rapidez);
  };
  return {
    raya: surco.raya,
    arranca: (p) => levanta(p, POLVO.arranca),
    aterriza(p, k) {
      levanta(p, POLVO.jugada);
      if (k > 0) astilla.salta(p, k);
    },
    jugada(cual, p) {
      levanta(p, POLVO.jugada);
      astilla.salta(p, 1);
      voz().grita(p, 1, cual);
    },
    asoma(p) {
      astilla.salta(p, 0);
      for (let i = 0; i < orilla.n; i++)
        polvo.sale(p, orilla.tam, orilla.rapidez);
      voz().grita(p, VOZ.asoma.k, "asoma");
    },
    azota: (p) => levanta(p, POLVO.azota),
    golpe(p, fuerza) {
      const k = rampa(fuerza, 0, GOLPE.tope);
      const suelo = { x: p.x, y: alturaPiso(p.x, p.z, piso()), z: p.z };
      for (let i = 0; i < segun(golpe.n, k); i++)
        polvo.sale(suelo, segun(golpe.tam, k), segun(golpe.rapidez, k));
      astilla.salta(p, k);
      if (k > GOLPE.grita) voz().grita(p, k);
    },
    rastro(lado, p, va = 0) {
      const a = antes[lado];
      if (!p || !a) {
        antes[lado] = p;
        if (p)
          for (let i = 0; i < cae.n; i++)
            polvo.sale(p, cae.tam, cae.rapidez, va);
        return;
      }
      const d = Math.hypot(p.x - a.x, p.z - a.z);
      if (d < SURCO.paso) return;
      surco.marca(a, p, d);
      antes[lado] = p;
      if (Math.random() < Math.min(1, d) * punta.veces)
        polvo.sale(p, rango(Math.random, punta.tam), punta.rapidez, va);
    },
    prepara: () => [...polvo.mapas, ...voz().mapas],
    limpia() {
      antes.fill(null);
      surco.limpia();
      polvo.limpia();
    },
    avanza(dt) {
      polvo.avanza(dt);
      gritan?.avanza(dt);
      astilla.avanza(dt);
    },
  };
}
