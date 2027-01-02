// El paquete que llegó por correo: cartón con cuatro hojas, amarrado con el mecate. Por
// dentro, periódico, la carta y la cajita de cerillos (ADR 0044).
import * as THREE from "three";
import { entre, mezcla } from "../../base/num.js";
import { MADERA, TINTAS } from "../../piezas/tintas.js";
import { cerillo } from "../cerillos.js";
import { cosa } from "../cerillera/cosas.js";
import { llamas } from "../etiqueta.js";
import { textura } from "../lienzo.js";
import { GRUESO, delinea } from "../tinta.js";
import { cordel, liso, pintado, tablon } from "./hechura.js";
import {
  cajetilla,
  carton,
  diario,
  doblada,
  frente,
  lija,
  mecate,
} from "./papeles.js";

/** En cm: x a la derecha, y desde el piso, z hacia quien mira. */
export const CAJA = { ancho: 13, alto: 8.6, hondo: 11, pared: 0.34 };
// Dónde se cruza el mecate, y lo que se despega del cartón.
const CRUZ = { x: 2.55, z: 0.4, aire: 0.24 };
const HOJAS = { grueso: 0.26, abre: [3.5, 2.7], lados: 4.6, px: 40 };
const MONO = {
  // Las dos orejas: hacia dónde se abre cada una.
  orejas: [
    [
      [0, 0, 0],
      [-1.4, 1.5, -0.7],
      [-3.3, 1.3, -0.5],
      [-3.1, 0.4, 0.5],
      [-1.3, 0.2, 0.3],
      [0, 0, 0],
    ],
    [
      [0, 0, 0],
      [1.3, 1.6, -0.9],
      [3, 1.5, -1],
      [3.1, 0.5, 0.1],
      [1.4, 0.2, 0.2],
      [0, 0, 0],
    ],
  ],
  nudo: [0.62, 0.52, 0.6],
  encoge: 0.82,
};
// La punta que se jala: cuelga por el frente y crece hacia abajo.
const PUNTA = { cuelga: 2.2, crece: 5.2, sale: 1.5, x: 0.75 };
const CAE = { abre: 0.22, baja: 0.93 };
const DIARIO = { y: 4.4, hoyo: 2.3, ancho: 9, onda: 0.5, malla: 34, px: 44 };
const CARTA = { mide: [8, 5.4], en: [-0.6, 5.5, 0.5], ladea: 0.12 };
const CAJETILLA = { mide: [6.4, 1.7, 4.3], en: [1.7, 5.3, -0.5], ladea: -0.16 };
const CERILLO = { escala: 0.17, en: [0, 0.3, 2.3], va: 2.6 };
const LLAMA = { mide: [2.6, 4.3], cuadros: 9 };
const ROLLO = { radio: 1.75, en: [-3.7, 4.5, 0.2] };

/** Un aro de mecate alrededor de la caja, con las esquinas suaves.
 * @type {(a: number, b: number, h: number) => number[][]} */
function aro(a, b, h) {
  const q = 0.5;
  return [
    [-a, q],
    [-a, h - q],
    [-a + q, h],
    [b - q, h],
    [b, h - q],
    [b, q],
    [b - q, 0],
    [-a + q, 0],
  ];
}

/** @type {() => THREE.Group} */
function cuerpo() {
  const g = new THREE.Group();
  const { ancho, alto, hondo, pared } = CAJA;
  const crudo = pintado(ancho, alto, carton(1));
  const cara = pintado(ancho, alto, frente, 72);
  const canto = liso(MADERA.clara);
  // Las seis caras de la tabla del frente: la que se ve, la quinta.
  const caras = [canto, canto, canto, canto, cara, crudo];
  g.add(
    tablon([ancho, pared, hondo], crudo, [0, pared / 2, 0]),
    tablon([ancho, alto, pared], crudo, [0, alto / 2, (pared - hondo) / 2]),
    tablon([ancho, alto, pared], caras, [0, alto / 2, (hondo - pared) / 2]),
  );
  for (const s of [-1, 1])
    g.add(
      tablon([pared, alto, hondo - 2 * pared], crudo, [
        (s * (ancho - pared)) / 2,
        alto / 2,
        0,
      ]),
    );
  return g;
}
/** Las cuatro hojas de arriba, cada una en su doblez. */
function tapas() {
  const { ancho, alto, hondo } = CAJA;
  const { grueso, lados, px } = HOJAS;
  const grupo = new THREE.Group();
  const largas = [-1, 1].map((s) => {
    const eje = new THREE.Group();
    const m = pintado(ancho, hondo / 2, carton(5 + s), px);
    eje.add(
      tablon([ancho, grueso, hondo / 2], m, [0, grueso, (-s * hondo) / 4]),
    );
    eje.position.set(0, alto, (s * hondo) / 2);
    return { eje, s };
  });
  const cortas = [-1, 1].map((s) => {
    const eje = new THREE.Group();
    const m = pintado(lados, hondo, carton(9 + s), px);
    eje.add(
      tablon([lados, grueso, hondo - 1], m, [(-s * lados) / 2, -grueso / 4, 0]),
    );
    eje.position.set((s * ancho) / 2, alto, 0);
    return { eje, s };
  });
  grupo.add(...[...largas, ...cortas].map((h) => h.eje));
  return {
    grupo,
    /** 0, cerrada; 1, abierta. Primero las de encima. @type {(k: number) => void} */
    abre(k) {
      const [a, b] = HOJAS.abre;
      const [uno, dos] = [entre(k * 1.5, 0, 1), entre(k * 1.5 - 1 / 2, 0, 1)];
      for (const { eje, s } of largas) eje.rotation.x = s * a * uno;
      for (const { eje, s } of cortas) eje.rotation.z = -s * b * dos;
    },
  };
}
/** El mecate: dos vueltas, su moño y la punta que se jala. */
function amarre() {
  const { ancho, alto, hondo } = CAJA;
  const { x, z, aire } = CRUZ;
  const grupo = new THREE.Group();
  const m = pintado(1, 1, mecate, 64);
  m.map?.repeat.set(1, 1);
  if (m.map) m.map.wrapS = m.map.wrapT = THREE.RepeatWrapping;
  /** @type {(g: THREE.BufferGeometry, en: THREE.Object3D) => THREE.Mesh} */
  const ata = (g, donde) => {
    const malla = new THREE.Mesh(g, m);
    malla.castShadow = true;
    donde.add(malla);
    delinea(malla, GRUESO.fina);
    return malla;
  };
  const sobre = alto + 2 * HOJAS.grueso + aire;
  const [a, b] = [ancho / 2 + aire, hondo / 2 + aire];
  ata(
    cordel(
      aro(a, a, sobre).map(([u, v]) => [u, v, z]),
      true,
    ),
    grupo,
  );
  ata(
    cordel(
      aro(b, b, sobre).map(([u, v]) => [x, v, u]),
      true,
    ),
    grupo,
  );
  const mono = new THREE.Group();
  mono.position.set(x, sobre, z);
  grupo.add(mono);
  for (const pts of MONO.orejas) ata(cordel(pts), mono);
  const [q, r, s] = MONO.nudo;
  ata(new THREE.SphereGeometry(1, 16, 10).scale(q, r, s), mono);
  /** @type {THREE.Object3D[]} */
  let punta = [];
  /** @type {(k: number) => void} */
  function cuelga(k) {
    for (const o of punta) {
      o.removeFromParent();
      if (o instanceof THREE.Mesh) o.geometry.dispose();
    }
    const baja = PUNTA.cuelga + PUNTA.crece * k;
    const u = x + PUNTA.x;
    const fuera = b + 0.3;
    const pts = [
      [x, sobre + 0.2, z],
      [u, sobre + 0.5, z + 2.4],
      [u + 0.1, sobre + 0.15, fuera - 0.4],
      [u + 0.2, sobre - baja / 2, fuera + 0.3 + PUNTA.sale * k],
      [u + 0.1, sobre - baja, fuera + 0.3 + 2 * PUNTA.sale * k],
    ];
    const antes = grupo.children.length;
    ata(cordel(pts), grupo);
    const fin = pts[pts.length - 1];
    ata(
      new THREE.SphereGeometry(0.56, 14, 10)
        .scale(1, 1.25, 1)
        .translate(fin[0], fin[1], fin[2]),
      grupo,
    );
    punta = grupo.children.slice(antes);
  }
  cuelga(0);
  return {
    grupo,
    /** Cuánto se ha jalado, de 0 a 1. @type {(k: number) => void} */
    jala(k) {
      cuelga(k);
      mono.scale.setScalar(1 - MONO.encoge * k);
    },
    /** Ya suelto, cae alrededor de la caja. @type {(k: number) => void} */
    cae(k) {
      const ancha = 1 + CAE.abre * k;
      grupo.scale.set(ancha, 1 - CAE.baja * k * k, ancha);
      mono.visible = k === 0;
      for (const o of punta) o.visible = k === 0;
    },
  };
}
/** El periódico hecho bola, con el hueco que dejó el trompo. */
function relleno() {
  const { ancho, hondo, pared } = CAJA;
  const { malla: n, onda, y, hoyo, ancho: abre, px } = DIARIO;
  const [w, d] = [ancho - 2 * pared, hondo - 2 * pared];
  const g = new THREE.PlaneGeometry(w, d, n, n).rotateX(-Math.PI / 2);
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const [a, b] = [p.getX(i), p.getZ(i)];
    const arruga =
      Math.abs(Math.sin(a * 1.1 + b * 0.7)) +
      Math.abs(Math.sin(a * 0.6 - b * 1.3 + 1)) -
      1;
    const r2 = (a * a + b * b) / abre;
    p.setY(i, y + onda * arruga - hoyo * Math.exp(-r2));
  }
  g.computeVertexNormals();
  const plano = g.toNonIndexed();
  plano.computeVertexNormals();
  const m = new THREE.Mesh(plano, pintado(w, d, diario, px));
  m.receiveShadow = true;
  return m;
}
/** La cajita de cerillos y el suyo, que se raspa. */
function cerillos() {
  const [w, h, d] = CAJETILLA.mide;
  const grupo = new THREE.Group();
  const lado = pintado(w, h, lija);
  const canto = liso(TINTAS.azul);
  const tapa = pintado(w, d, cajetilla, 90);
  grupo.add(
    tablon([w, h, d], [canto, canto, tapa, canto, lado, lado], [0, 0, 0]),
  );
  const [x, y, z] = CAJETILLA.en;
  grupo.position.set(x, y, z);
  grupo.rotation.set(0.1, CAJETILLA.ladea, 0);
  const suyo = new THREE.Group();
  const palo = cosa([...cerillo([0, 0, 0]).que], GRUESO.fina);
  palo.scale.setScalar(CERILLO.escala);
  // Con la cabeza en el origen, para que se raspe ella.
  palo.position.y = -20.8 * CERILLO.escala;
  suyo.add(palo);
  suyo.rotation.set(-2.35, 0, -0.5);
  const cuadros = llamas().map((g) => textura(g));
  const fuego = new THREE.Mesh(
    new THREE.PlaneGeometry(...LLAMA.mide).translate(0, LLAMA.mide[1] / 2, 0),
    new THREE.MeshBasicMaterial({
      map: cuadros[0],
      transparent: true,
      toneMapped: false,
      depthTest: false,
    }),
  );
  fuego.renderOrder = 9;
  fuego.visible = false;
  const mano = new THREE.Group();
  mano.visible = false;
  mano.add(suyo, fuego);
  grupo.add(mano);
  return {
    grupo,
    /** Se ve hasta que se usa. Qué tan a la derecha va en la lija, de -1 a 1. @type {(k: number) => void} */
    raspa(k) {
      const [x, y, z] = CERILLO.en;
      mano.visible = true;
      mano.position.set(x + k * CERILLO.va, y, z);
      mano.rotation.z = -k * 0.14;
    },
    /** @type {(k: number, seg: number, ojo: THREE.Quaternion) => void} */
    arde(k, seg, ojo) {
      fuego.visible = k > 0;
      if (!k) return;
      const i = Math.floor(seg * LLAMA.cuadros) % cuadros.length;
      fuego.material.map = cuadros[i];
      fuego.scale.setScalar(0.3 + k * 1.1);
      grupo.getWorldQuaternion(fuego.quaternion).invert().multiply(ojo);
      mano.position.y = k;
    },
    suelta: () => cuadros.forEach((t) => t.dispose()),
  };
}

/** @type {() => ReturnType<typeof arma>} */
export const paquete = () => arma();
function arma() {
  const grupo = new THREE.Group();
  const [hojas, lazo, lumbre] = [tapas(), amarre(), cerillos()];
  const [w, h] = CARTA.mide;
  const carta = tablon(
    [w, 0.16, h],
    pintado(w, h, doblada, 72),
    CARTA.en,
    GRUESO.fina,
  );
  carta.rotation.y = CARTA.ladea;
  // Donde iba la cuerda: nada más quedó su marca.
  const marca = new THREE.Mesh(
    new THREE.TorusGeometry(ROLLO.radio, 0.2, 6, 30).rotateX(Math.PI / 2),
    liso(MADERA.oscura),
  );
  marca.position.fromArray(ROLLO.en);
  marca.scale.y = 0.3;
  const fondo = relleno();
  grupo.add(cuerpo(), fondo, marca, hojas.grupo, lazo.grupo);
  grupo.add(carta, lumbre.grupo);
  return {
    grupo,
    carta,
    cerillos: lumbre,
    jala: lazo.jala,
    /** De amarrado, 0, a abierto, 1. @type {(k: number) => void} */
    abre(k) {
      lazo.cae(entre(k * 2, 0, 1));
      hojas.abre(entre(k * 1.6 - 0.6, 0, 1));
    },
    /** La carta sale hacia quien mira. @type {(k: number) => void} */
    saca(k) {
      const [x, y, z] = CARTA.en;
      carta.position.set(x, mezcla(y, y + 16, k * k), mezcla(z, z + 7, k));
      carta.rotation.x = k * 0.7;
      carta.visible = k < 1;
    },
  };
}
