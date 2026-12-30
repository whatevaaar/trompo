// La mesa en Three.js: piso, círculo de gis, luz, cámara y chispas.
import * as THREE from "three";
import { alturaPiso, PISO } from "../fisica/mundo.js";
/** @import { Vec } from "../base/vec.js" */

/**
 * @typedef {object} Escena
 * @property {THREE.Scene} escena
 * @property {() => void} mide      ajusta al tamaño de la ventana
 * @property {(dt: number) => void} pinta
 * @property {(m: { x: number, z: number } | null) => void} meta
 * @property {(donde: Vec, fuerza: number) => void} chispa
 * @property {(p: Vec[]) => void} sigue  acerca la cámara a estos puntos
 */

const COLOR = {
  cielo: "#241c19",
  piso: "#8d8378",
  gis: "#f5efe0",
  luz: "#fff1d8",
};
// `de` es la dirección desde la que mira; `cabe`, el medio ancho (cm) que se ve
// quieta y el mínimo al acercarse; `sigue`, qué tan rápido va (1/s).
const CAMARA = {
  fov: 36,
  de: [0, 0.6, 0.8],
  cerca: 1,
  lejos: 600,
  cabe: [27, 11],
  aire: 6,
  sigue: 3,
};
const SUELO = { radio: 90, anillos: 40, lados: 72 };
const LUZ = {
  de: [-30, 70, 25],
  fuerza: 2.6,
  ambiente: 1.1,
  sombra: 2048,
  area: 40,
};
const GIS = { ancho: 0.45, alza: 0.05, opaco: 0.8 };
const META = { dentro: 1.6, fuera: 2.1, alza: 0.15 };
const CHISPA = {
  cuantas: 60,
  vida: 0.35,
  rapidez: 50,
  tam: 0.5,
  por: 1500,
  tope: 14,
};
const DPR = 2;
const GRANO = { lado: 256, puntos: 5000, repite: 12 };

/** Acuesta una geometría plana sobre el hoyito.
 * @type {(g: THREE.BufferGeometry, alza: number) => void} */
function amolda(g, alza) {
  g.rotateX(-Math.PI / 2);
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++)
    p.setY(i, alturaPiso(p.getX(i), p.getZ(i)) + alza);
  g.computeVertexNormals();
}
/** @type {() => THREE.CanvasTexture} */
function grano() {
  const c = document.createElement("canvas");
  c.width = c.height = GRANO.lado;
  const g = c.getContext("2d");
  if (g) {
    g.fillStyle = "white";
    g.fillRect(0, 0, GRANO.lado, GRANO.lado);
    for (let i = 0; i < GRANO.puntos; i++) {
      g.fillStyle = i % 2 ? "rgb(0 0 0 / 14%)" : "rgb(90 60 40 / 12%)";
      g.fillRect(Math.random() * GRANO.lado, Math.random() * GRANO.lado, 2, 2);
    }
  }
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(GRANO.repite, GRANO.repite);
  return t;
}
/** @type {() => THREE.DirectionalLight} */
function sol() {
  const l = new THREE.DirectionalLight(COLOR.luz, LUZ.fuerza);
  l.position.set(LUZ.de[0], LUZ.de[1], LUZ.de[2]);
  l.castShadow = true;
  l.shadow.mapSize.set(LUZ.sombra, LUZ.sombra);
  const s = l.shadow.camera;
  s.left = s.bottom = -LUZ.area;
  s.right = s.top = LUZ.area;
  return l;
}
/** @type {() => THREE.Mesh[]} */
function patio() {
  const suelo = new THREE.RingGeometry(
    0,
    SUELO.radio,
    SUELO.lados,
    SUELO.anillos,
  );
  amolda(suelo, 0);
  const piso = new THREE.Mesh(
    suelo,
    new THREE.MeshStandardMaterial({
      color: COLOR.piso,
      roughness: 1,
      map: grano(),
    }),
  );
  piso.receiveShadow = true;
  const aro = new THREE.RingGeometry(
    PISO.circulo - GIS.ancho,
    PISO.circulo + GIS.ancho,
    SUELO.lados,
  );
  amolda(aro, GIS.alza);
  const gis = new THREE.MeshBasicMaterial({
    color: COLOR.gis,
    transparent: true,
    opacity: GIS.opaco,
  });
  return [piso, new THREE.Mesh(aro, gis)];
}
function nubeDeChispas() {
  const chispas = Array.from({ length: CHISPA.cuantas }, () => ({
    pos: new THREE.Vector3(0, -CAMARA.lejos, 0),
    vel: new THREE.Vector3(),
    vida: 0,
  }));
  const nube = new THREE.BufferGeometry().setFromPoints(
    chispas.map((c) => c.pos),
  );
  const puntos = new THREE.Points(
    nube,
    new THREE.PointsMaterial({ color: COLOR.gis, size: CHISPA.tam }),
  );
  puntos.frustumCulled = false;
  let sigue = 0;
  return {
    puntos,
    /** @type {Escena["chispa"]} */
    salta(donde, fuerza) {
      const n = Math.min(CHISPA.tope, Math.floor(fuerza / CHISPA.por));
      for (let i = 0; i < n; i++) {
        const c = chispas[sigue++ % chispas.length];
        c.pos.set(donde.x, donde.y, donde.z);
        c.vel.randomDirection().multiplyScalar(CHISPA.rapidez * Math.random());
        c.vida = CHISPA.vida;
      }
    },
    /** @type {(dt: number) => void} */
    avanza(dt) {
      const p = nube.attributes.position;
      chispas.forEach((c, i) => {
        c.vida -= dt;
        if (c.vida > 0) c.pos.addScaledVector(c.vel, dt);
        else c.pos.y = -CAMARA.lejos;
        p.setXYZ(i, c.pos.x, c.pos.y, c.pos.z);
      });
      p.needsUpdate = true;
    },
  };
}

/** @type {(canvas: HTMLCanvasElement) => Escena} */
export function creaEscena(canvas) {
  const render = new THREE.WebGLRenderer({ canvas, antialias: true });
  render.shadowMap.enabled = true;
  const escena = new THREE.Scene();
  escena.background = new THREE.Color(COLOR.cielo);
  const { fov, cerca, lejos } = CAMARA;
  const camara = new THREE.PerspectiveCamera(fov, 1, cerca, lejos);
  const marca = new THREE.Mesh(
    new THREE.RingGeometry(META.dentro, META.fuera, SUELO.lados),
    new THREE.MeshBasicMaterial({ color: COLOR.gis }),
  );
  marca.rotation.x = -Math.PI / 2;
  marca.visible = false;
  const chispas = nubeDeChispas();
  const cielo = new THREE.HemisphereLight(COLOR.luz, COLOR.piso, LUZ.ambiente);
  escena.add(sol(), cielo, ...patio(), marca, chispas.puntos);
  const [todo, minimo] = CAMARA.cabe;
  // Lo que encuadra ahora y lo que quiere encuadrar.
  const ve = { x: 0, z: 0, ancho: todo };
  let quiere = { ...ve };

  /** @type {(dt: number) => void} */
  function encuadra(dt) {
    const k = 1 - Math.exp(-CAMARA.sigue * dt);
    ve.x += (quiere.x - ve.x) * k;
    ve.z += (quiere.z - ve.z) * k;
    ve.ancho += (quiere.ancho - ve.ancho) * k;
    const medio = Math.tan((fov * Math.PI) / 360) * Math.min(1, camara.aspect);
    const largo = ve.ancho / medio;
    const [x, y, z] = CAMARA.de;
    camara.position.set(ve.x + x * largo, y * largo, ve.z + z * largo);
    camara.lookAt(ve.x, 0, ve.z);
  }

  return {
    escena,
    chispa: chispas.salta,
    mide() {
      const { clientWidth: w, clientHeight: h } = canvas;
      render.setPixelRatio(Math.min(DPR, devicePixelRatio));
      render.setSize(w, h, false);
      camara.aspect = w / h;
      camara.updateProjectionMatrix();
    },
    sigue(p) {
      quiere = { x: 0, z: 0, ancho: todo };
      if (!p.length) return;
      const x = p.reduce((s, q) => s + q.x, 0) / p.length;
      const z = p.reduce((s, q) => s + q.z, 0) / p.length;
      const lejos = Math.max(...p.map((q) => Math.hypot(q.x - x, q.z - z)));
      const ancho = Math.min(todo, Math.max(minimo, lejos + CAMARA.aire));
      quiere = { x, z, ancho };
    },
    pinta(dt) {
      chispas.avanza(dt);
      encuadra(dt);
      render.render(escena, camara);
    },
    meta(m) {
      marca.visible = !!m;
      if (m) marca.position.set(m.x, alturaPiso(m.x, m.z) + META.alza, m.z);
    },
  };
}
