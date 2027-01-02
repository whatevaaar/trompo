// Lo que corre en la página de tools/familias.js: dibuja trompos con lo mismo que
// el juego y los acomoda en hojas.
import * as THREE from "three";
import { ojoDe, VISTA } from "../src/dibujo/camara.js";
import { adelanta, cargaGubia } from "../src/dibujo/dano.js";
import { cargaLetras, DATO } from "../src/dibujo/letras.js";
import { cargaFamilias } from "../src/dibujo/familias/familias.js";
import { lienzo } from "../src/dibujo/lienzo.js";
import {
  despinta,
  modelo,
  pintura,
  pinturaChica,
} from "../src/dibujo/modelo.js";
import { tarde } from "../src/dibujo/tarde.js";
import { entinta, late, ponPunto, UMBRAL } from "../src/dibujo/tinta.js";
import { armar } from "../src/piezas/catalogo.js";
import { modelos, pintaDe } from "../src/piezas/familias.js";
import { conTrofeos, pinta } from "../src/piezas/pinta.js";
import { ARENA, papel, TINTA } from "../src/piezas/tintas.js";

const SIEMPRE = { punta: "bola", cuerpo: "panzon", cabeza: "plana" };
// Un teléfono de los de ahora: así se ve en la partida, a la distancia de siempre.
const TELEFONO = { w: 390, h: 844, dpr: 2, ancho: 15 };
const FRENTE = Math.PI / 2;
// Por dónde se mira (rad sobre el piso), qué tan ancho (cm) y el ladeo.
const VISTAS = {
  frente: { sube: 0.5, campo: 8.6 },
  lado: { sube: 0.5, campo: 8.6, fase: 0 },
  arriba: { sube: 1.5, campo: 6.8 },
  abajo: { sube: -0.55, campo: 7.6 },
};

let render;
let escena;
let piso;
const cam = new THREE.PerspectiveCamera(20, 1, 1, 400);
function monta() {
  const canvas = document.createElement("canvas");
  render = new THREE.WebGLRenderer({
    canvas,
    antialias: true,
    preserveDrawingBuffer: true,
  });
  escena = new THREE.Scene();
  tarde(render, escena).modo("portada");
  escena.background = new THREE.Color(ARENA.ruedo);
  // Sin la sombra del árbol: aquí se comparan pinturas.
  for (const o of escena.children) if (o.isInstancedMesh) o.visible = false;
  piso = new THREE.Mesh(
    new THREE.PlaneGeometry(200, 200).rotateX(-Math.PI / 2),
    entinta(new THREE.MeshLambertMaterial({ color: ARENA.ruedo }), UMBRAL.piso),
  );
  piso.receiveShadow = true;
  escena.add(piso);
  late(0);
}

const hechas = new Map();
/** @returns la pintura de esa pinta, que se pinta una vez. */
function piel(p) {
  const clave = JSON.stringify(p);
  if (!hechas.has(clave)) hechas.set(clave, pintura(p));
  return hechas.get(clave);
}
function pon({
  p,
  armado = SIEMPRE,
  giro = 0,
  fase = FRENTE,
  seg = 0,
  ladea,
  roto,
}) {
  const forma = armar(armado);
  const m = modelo(forma, piel(p));
  const [x, z] = ladea ?? [0, 0];
  const eje = new THREE.Vector3(x, 1, z).normalize();
  const pos = eje.clone().multiplyScalar(forma.cm);
  if (roto) {
    m.raja(roto);
    // Aquí no hay cuadros: se talla de corrido.
    for (let falta = true; falta;) falta = adelanta(Infinity);
  }
  m.posa({ pos, eje, fase, giro }, seg);
  escena.add(m.grupo);
  return { m, forma };
}
function quita(m) {
  escena.remove(m.grupo);
  m.libera();
}
/** Uno solo, de cerca. */
function retrato(o, vista, px) {
  const v = VISTAS[vista];
  const { m, forma } = pon({ fase: v.fase ?? FRENTE, ...o });
  render.setPixelRatio(1);
  render.setSize(px, px, false);
  ponPunto(px / 300);
  piso.visible = v.sube > 0;
  const medio = new THREE.Vector3(
    0,
    (forma.alto / 2) * (v.sube > 1 ? 1.5 : 1.02),
    0,
  );
  cam.fov = 20;
  cam.aspect = 1;
  cam.updateProjectionMatrix();
  const largo = v.campo / 2 / Math.tan((10 * Math.PI) / 180);
  cam.position.set(
    0,
    medio.y + Math.sin(v.sube) * largo,
    Math.cos(v.sube) * largo,
  );
  cam.lookAt(medio);
  render.render(escena, cam);
  const g = lienzo(px);
  g.drawImage(render.domElement, 0, 0);
  quita(m);
  piso.visible = true;
  return g.canvas;
}
/** En la partida: la cámara de la mesa, y recortado a tamaño real. */
function enMesa(o, px) {
  const { w, h, dpr, ancho } = TELEFONO;
  const { m } = pon(o);
  render.setPixelRatio(1);
  render.setSize(w * dpr, h * dpr, false);
  ponPunto(dpr);
  cam.fov = VISTA.fov;
  cam.aspect = w / h;
  cam.updateProjectionMatrix();
  const ojo = ojoDe({ x: 0, y: 1.5, z: 0, ancho, sube: 0 }, w / h);
  cam.position.set(ojo.x, ojo.y, ojo.z);
  cam.lookAt(0, 1.5, 0);
  render.render(escena, cam);
  const g = lienzo(px);
  const lado = 100 * dpr;
  const de = [(w * dpr - lado) / 2, (h * dpr - lado) / 2 - 16 * dpr];
  g.drawImage(render.domElement, ...de, lado, lado, 0, 0, px, px);
  quita(m);
  return g.canvas;
}
function gris(c) {
  const g = lienzo(c.width, c.height);
  g.filter = "grayscale(1)";
  g.drawImage(c, 0, 0);
  return g.canvas;
}
/** Como lo ve quien no distingue el rojo del verde (Machado 2009). */
function daltonico(c) {
  const g = lienzo(c.width, c.height);
  g.drawImage(c, 0, 0);
  const d = g.getImageData(0, 0, c.width, c.height);
  const M = [0.367, 0.861, -0.228, 0.28, 0.673, 0.047, -0.012, 0.043, 0.969];
  for (let i = 0; i < d.data.length; i += 4) {
    const v = [0, 1, 2].map((k) => (d.data[i + k] / 255) ** 2.2);
    for (let k = 0; k < 3; k++) {
      const s = M[3 * k] * v[0] + M[3 * k + 1] * v[1] + M[3 * k + 2] * v[2];
      d.data[i + k] = 255 * Math.min(1, Math.max(0, s)) ** (1 / 2.2);
    }
  }
  g.putImageData(d, 0, 0);
  return g.canvas;
}
/** Junta cuadros en una hoja, con un letrero por columna y por fila. */
function hoja(filas, columnas, px) {
  const [izq, sube] = [150, 46];
  const g = lienzo(izq + columnas.length * px, sube + filas.length * px);
  g.fillStyle = papel.base;
  g.fillRect(0, 0, g.canvas.width, g.canvas.height);
  g.fillStyle = TINTA;
  g.textAlign = "center";
  g.textBaseline = "middle";
  g.font = DATO(24);
  columnas.forEach((t, i) => g.fillText(t, izq + (i + 1 / 2) * px, sube / 2));
  filas.forEach(([t, ...cuadros], j) => {
    g.fillText(t, izq / 2, sube + (j + 1 / 2) * px, izq - 8);
    cuadros.forEach((c, i) =>
      g.drawImage(c, izq + i * px, sube + j * px, px, px),
    );
  });
  return g.canvas.toDataURL("image/png");
}

const NOMBRE = "Doña Mari";
const actual = (nombre = NOMBRE) => ({ ...pinta(3), nombre });
const todos = (nombre = NOMBRE) => [
  ["Patio", actual(nombre)],
  ...modelos().map(({ familia, modelo: m }) => [
    m,
    pintaDe(familia, m, nombre),
  ]),
];
// Semilla y armado: entre todos salen los cinco adornos, las cuatro letras y los
// cuatro conos.
const EJEMPLOS = [
  [3, "bola", "panzon", "plana"],
  [7, "clavo", "alto", "domo"],
  [41, "chata", "ancho", "corona"],
  [53, "bola", "panzon", "corona"],
  [56, "clavo", "ancho", "plana"],
  [59, "bola", "alto", "plana"],
];
const RAPIDO = { giro: 90, seg: 0.34 };
const LADEADO = { ladea: [0.28, 0.2] };
const HOJAS = {
  todas(px) {
    const columnas = {
      "De frente": (p) => retrato({ p }, "frente", px),
      "De costado": (p) => retrato({ p }, "lado", px),
      "Desde arriba": (p) => retrato({ p }, "arriba", px),
      "Giro rápido": (p) => retrato({ p, ...RAPIDO }, "frente", px),
      "Giro, arriba": (p) => retrato({ p, ...RAPIDO }, "arriba", px),
      Bamboleo: (p) =>
        retrato({ p, giro: 30, seg: 0.1, ...LADEADO }, "frente", px),
      "En la mesa": (p) => enMesa({ p }, px),
      "Mesa, en giro": (p) => enMesa({ p, ...RAPIDO }, px),
      "En grises": (p) => gris(retrato({ p }, "arriba", px)),
      "Mesa, en grises": (p) => gris(enMesa({ p: { ...p, nombre: "" } }, px)),
      Daltonismo: (p) => daltonico(retrato({ p }, "frente", px)),
    };
    return hoja(
      todos().map(([t, p]) => [t, ...Object.values(columnas).map((f) => f(p))]),
      Object.keys(columnas),
      px,
    );
  },
  /** Sin nombre y como salen en la pantalla; agrandado, para verlo bien. */
  mesa(px) {
    const casos = {
      Arranque: { giro: 110, seg: 0 },
      Rápido: { giro: 60, seg: 0.4 },
      "Se cansa": { giro: 38, seg: 0.5, fase: 2.4 },
      Bamboleo: { giro: 10, fase: 1.9, ...LADEADO },
      Parado: {},
      Atrás: { fase: -FRENTE },
      Costado: { fase: 0 },
    };
    const filas = todos("").map(([t, p]) => {
      const c = Object.values(casos).map((o) => enMesa({ p, ...o }, px));
      return [t, ...c, gris(c[1]), gris(c[4]), daltonico(c[4])];
    });
    const titulos = [
      ...Object.keys(casos),
      "Gris, rápido",
      "Gris, parado",
      "Daltonismo",
    ];
    return hoja(filas, titulos, px);
  },
  armados(px) {
    const cuales = [
      ["clavo", "alto", "domo"],
      ["clavo", "alto", "plana"],
      ["bola", "panzon", "corona"],
      ["chata", "ancho", "domo"],
      ["chata", "ancho", "plana"],
      ["bola", "ancho", "corona"],
    ].map(([punta, cuerpo, cabeza]) => ({ punta, cuerpo, cabeza }));
    const filas = todos("La Tía Lolaa")
      .slice(1)
      .flatMap(([t, p]) =>
        ["frente", "arriba"].map((v) => [
          v === "frente" ? t : "",
          ...cuales.map((armado) => retrato({ p, armado }, v, px)),
        ]),
      );
    return hoja(
      filas,
      cuales.map((a) => Object.values(a).join(" · ")),
      px,
    );
  },
  letras(px) {
    const nombres = [
      "Yo",
      "El Ñoño",
      "MMMMMMMMMMMM",
      "Ángel Gómez",
      "illjjiilli",
    ];
    return hoja(
      todos().map(([t, p]) => [
        t,
        ...nombres.map((nombre) =>
          retrato({ p: { ...p, nombre } }, "frente", px),
        ),
        ...nombres
          .slice(2, 4)
          .map((nombre) => enMesa({ p: { ...p, nombre } }, px)),
      ]),
      [...nombres, "En la mesa", "En la mesa"],
      px,
    );
  },
  /** Lo que casi no se ve: por debajo, con daño, con piezas ganadas y cuadros
   * seguidos del giro, para buscar parpadeos. */
  detalle(px) {
    const roto = { punta: 3, cuerpo: 3, cabeza: 3 };
    const suya = pinta(8);
    const casos = {
      Abajo: (p) => retrato({ p }, "abajo", px),
      "Abajo, costado": (p) => retrato({ p, fase: 0 }, "abajo", px),
      Roto: (p) => retrato({ p, roto, fase: 0.8 }, "frente", px),
      "Roto, arriba": (p) => retrato({ p, roto }, "arriba", px),
      "Cabeza y punta ganadas": (p) =>
        retrato(
          { p: conTrofeos(p, { cabeza: suya, punta: suya }) },
          "frente",
          px,
        ),
      "Cuerpo ganado": (p) =>
        retrato({ p: conTrofeos(p, { cuerpo: suya }) }, "frente", px),
      ...Object.fromEntries(
        [0, 1, 2, 3].map((n) => [
          `Cuadro ${n + 1}`,
          (p) => enMesa({ p, giro: 90, seg: n / 12 + 0.01 }, px),
        ]),
      ),
    };
    return hoja(
      todos().map(([t, p]) => [t, ...Object.values(casos).map((f) => f(p))]),
      Object.keys(casos),
      px,
    );
  },
  /** La familia de siempre: los ejemplos de docs/estetica/familias/actual.md. */
  actual(px) {
    const casos = {
      "De frente": ["frente"],
      "De costado": ["lado"],
      "Desde arriba": ["arriba"],
      "Por debajo": ["abajo"],
      "En giro": ["frente", RAPIDO],
    };
    const filas = EJEMPLOS.map(([semilla, ...piezas]) => {
      const [punta, cuerpo, cabeza] = piezas;
      const o = { p: pinta(semilla), armado: { punta, cuerpo, cabeza } };
      return [
        `${semilla}`,
        ...Object.values(casos).map(([vista, mas]) =>
          retrato({ ...o, ...mas }, vista, px),
        ),
      ];
    });
    return hoja(filas, Object.keys(casos), px);
  },
  /** La pintura tal cual, sin trompo. */
  pliego(px, cual) {
    const p = todos()[cual][1];
    const c = piel(p).quieto.image;
    return hoja([["", c]], [`${c.width}x${c.height}`], px);
  },
};

window.hojas = async (pide) => {
  await Promise.all([cargaLetras(), cargaFamilias(), cargaGubia()]);
  if (!render) monta();
  return Object.fromEntries(
    pide.map(([id, px, ...mas]) => [
      [id, ...mas].join("-"),
      HOJAS[id](px, ...mas),
    ]),
  );
};
/** Cuánto tarda en pintarse cada uno y cuánto un cuadro con tres (ms). */
window.mide = async () => {
  await Promise.all([cargaLetras(), cargaFamilias(), cargaGubia()]);
  if (!render) monta();
  const medio = (v) => [...v].sort((a, b) => a - b)[Math.floor(v.length / 2)];
  const veces = 5;
  const gpu = render
    .getContext()
    .getParameter(
      render.getContext().getExtension("WEBGL_debug_renderer_info")
        .UNMASKED_RENDERER_WEBGL,
    );
  const out = { [gpu]: {} };
  const gl = render.getContext();
  const px = new Uint8Array(4);
  for (const [t, p] of todos()) {
    const pinta = [];
    for (let i = 0; i < veces; i++) {
      const ini = performance.now();
      const q = pintura(p);
      pinta.push(performance.now() - ini);
      despinta(q);
    }
    // Lo más que se tarda sin soltar la pantalla, al pintarlo a ratos.
    let paso = 0;
    const pasos = pinturaChica(p);
    let fin = false;
    while (!fin) {
      const ini = performance.now();
      fin = !!pasos.next().done;
      paso = Math.max(paso, performance.now() - ini);
    }
    const tres = [-6, 0, 6].map((x) => {
      const { m } = pon({ p, giro: 40, seg: 0.2 });
      m.grupo.position.x = x;
      return m;
    });
    const { w, h, dpr } = TELEFONO;
    render.setSize(w * dpr, h * dpr, false);
    cam.position.set(0, 30, 38);
    cam.lookAt(0, 1.5, 0);
    const cuadros = [];
    for (let i = 0; i < 20; i++) {
      const ini = performance.now();
      render.render(escena, cam);
      gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px);
      cuadros.push(performance.now() - ini);
    }
    out[t] = {
      pinta: medio(pinta).toFixed(0),
      paso: paso.toFixed(0),
      cuadro: medio(cuadros.slice(5)).toFixed(1),
      llamadas: render.info.render.calls,
      triangulos: render.info.render.triangles,
      programas: render.info.programs.length,
    };
    tres.forEach(quita);
  }
  return out;
};
