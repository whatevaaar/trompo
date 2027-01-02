// La caja de los tesoros: madera, bisagras, broche, tapa con su estampa y doce
// lugares con paño, cada uno con el hueco que dejó un trompo.
import * as THREE from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { lista } from "../base/num.js";
import { MADERA, TINTAS, cuarto, medio, oro, rojo } from "../piezas/tintas.js";
import { fieltro, estampa, sello, tabla } from "./madera.js";
import { textura } from "./lienzo.js";
import { contorno, entinta, GRUESO, redonda, UMBRAL } from "./tinta.js";
/** @import { P } from "./lienzo.js" */
/** @import { Pegada } from "./pegadas.js" */

// En cm. x, a la derecha; z, hacia quien mira; y, desde el piso.
const CAJA = {
  ancho: 26,
  hondo: 33.4,
  alto: 4.7,
  pared: 1,
  fondo: 0.5,
  // Las divisiones quedan un poco más abajo que las paredes.
  division: 0.5,
  baja: 0.55,
};
const TAPA = { alto: 2.3, pared: 0.8, tabla: 0.7, abre: 1.93, sobra: 0.15 };
// Lo que la estampa se despega de la tabla (cm).
const ESTAMPA = 0.02;
// La orilla de madera que se queda sin pintar, por fuera (cm).
const PINTADO = 0.75;
// Lo que se perdona al tocar junto a la caja (cm).
const PERDONA = 1.2;
export const COLUMNAS = 3;
export const RENGLONES = 4;
const LADO = {
  x: (CAJA.ancho - 2 * CAJA.pared - (COLUMNAS - 1) * CAJA.division) / COLUMNAS,
  z:
    (CAJA.hondo - 2 * CAJA.pared - (RENGLONES - 1) * CAJA.division) / RENGLONES,
};
/** El cojín: a qué altura queda, lo que baja en las orillas y el hueco de la
 * panza (radio, y altura de su centro). */
export const COJIN = {
  alto: 2.3,
  orilla: 0.75,
  curva: 6,
  hueco: 2.8,
  centro: 3.5,
  // El surco donde descansa la punta: medio ancho, hondo y hasta dónde llega.
  surco: { ancho: 1.1, hondo: 0.55, largo: 4.6 },
  malla: 26,
};
/** Hacia dónde apunta la cabeza de un trompo recostado (rad, desde el fondo de
 * la caja hacia la izquierda). */
export const RECUESTA = 0.66;
const COLOR = {
  pano: rojo.base,
  division: cuarto(rojo.luz, rojo.base),
  laton: medio(oro.base, oro.luz),
  laton2: medio(MADERA.oscura, oro.base),
  marco: TINTAS.oro,
};
const BISAGRA = { x: 7.4, ancho: 3.6, radio: 0.42, lados: 12, placa: 1.5 };
const BROCHE = { ancho: 4.4, alto: 2.2, grueso: 0.3, perilla: [0.62, 0.7] };
const ESQUINA = { lado: 2.3, grueso: 0.16 };
// Cada cuántos cm se repite la veta.
const VETA = 30;

/** Centro de un lugar, visto desde el centro de la caja (cm).
 * @type {(i: number) => { x: number, z: number }} */
export const centro = (i) => ({
  x: ((i % COLUMNAS) - (COLUMNAS - 1) / 2) * (LADO.x + CAJA.division),
  z:
    (Math.floor(i / COLUMNAS) - (RENGLONES - 1) / 2) * (LADO.z + CAJA.division),
});
/** En qué lugar cae un punto de la caja, o -1. @type {(x: number, z: number) => number} */
export function lugarDe(x, z) {
  const c = Math.floor(x / (LADO.x + CAJA.division) + COLUMNAS / 2);
  const r = Math.floor(z / (LADO.z + CAJA.division) + RENGLONES / 2);
  const cae = c >= 0 && c < COLUMNAS && r >= 0 && r < RENGLONES;
  return cae ? r * COLUMNAS + c : -1;
}
/** Medio lugar: lo que hay del centro a su orilla (cm). */
export const MEDIO = { x: LADO.x / 2, z: LADO.z / 2, y: CAJA.alto };
/** Las esquinas de la caja y, al final, las de la tapa abierta.
 * @type {() => { caja: THREE.Vector3[], tapa: THREE.Vector3[] }} */
export function esquinas() {
  const [x, z] = [CAJA.ancho / 2, CAJA.hondo / 2];
  const lejos = CAJA.hondo;
  const y = CAJA.alto + Math.sin(TAPA.abre) * lejos;
  const zt = -z + Math.cos(TAPA.abre) * lejos;
  return {
    caja: [-x, x].flatMap((a) =>
      [-z, z].map((b) => new THREE.Vector3(a, b > 0 ? 0 : CAJA.alto, b)),
    ),
    tapa: [-x, x].map((a) => new THREE.Vector3(a, y, zt)),
  };
}

/** @type {(o: THREE.MeshLambertMaterialParameters) => THREE.MeshLambertMaterial} */
const mate = (o) => entinta(new THREE.MeshLambertMaterial(o), UMBRAL.mate);

/** La veta corre a lo largo de la tabla, y no se estira.
 * @type {(g: THREE.BufferGeometry, medidas: number[], corre: number) => void} */
function veta(g, medidas, corre) {
  const { position: p, normal: n, uv } = g.attributes;
  const largo = medidas.indexOf(Math.max(...medidas));
  for (let i = 0; i < p.count; i++) {
    const en = [p.getX(i), p.getY(i), p.getZ(i)];
    const cara = [n.getX(i), n.getY(i), n.getZ(i)].findIndex((v) => v);
    const otro = [0, 1, 2].filter((e) => e !== largo && e !== cara);
    const u = cara === largo ? 0 : en[largo];
    uv.setXY(i, u / VETA + corre, en[otro[0]] / VETA + corre * COLUMNAS);
  }
}
/** Junta muchas piezas del mismo material en una malla y un contorno.
 * @type {(material: THREE.Material, grueso: number) => { tabla: (medidas: number[], en: number[]) => void, pieza: (g: THREE.BufferGeometry, en: number[], esquinas?: boolean) => void, acaba: (grupo: THREE.Object3D) => THREE.Mesh }} */
function taller(material, grueso) {
  /** @type {THREE.BufferGeometry[]} */
  const cuerpos = [];
  /** @type {THREE.BufferGeometry[]} */
  const filos = [];
  return {
    tabla(medidas, en) {
      const [w, h, d] = medidas;
      const g = new THREE.BoxGeometry(w, h, d);
      veta(g, medidas, cuerpos.length / (2 * RENGLONES + 1));
      this.pieza(g, en, true);
    },
    pieza(g, [x, y, z], esquinas = false) {
      filos.push((esquinas ? redonda(g, true) : g.clone()).translate(x, y, z));
      cuerpos.push(g.translate(x, y, z));
    },
    acaba(grupo) {
      const m = new THREE.Mesh(mergeGeometries(cuerpos), material);
      m.castShadow = m.receiveShadow = true;
      grupo.add(m, new THREE.Mesh(mergeGeometries(filos), contorno(grueso)));
      return m;
    },
  };
}

/** Lo alto del cojín en un punto, desde el centro del lugar.
 * @type {(x: number, z: number) => number} */
function cojin(x, z) {
  const { alto, orilla, curva, hueco, surco } = COJIN;
  const lejos = Math.max(Math.abs(x) / MEDIO.x, Math.abs(z) / MEDIO.z);
  const arriba = alto - orilla * lejos ** curva;
  const d = Math.hypot(x, z);
  const panza =
    d < hueco ? COJIN.centro - Math.sqrt(hueco ** 2 - d ** 2) : Infinity;
  // Hacia la punta: al revés de la cabeza.
  const u = x * Math.sin(RECUESTA) + z * Math.cos(RECUESTA);
  const v = x * Math.cos(RECUESTA) - z * Math.sin(RECUESTA);
  const k = u > 0 ? Math.max(0, 1 - (u / surco.largo) ** 2) : 0;
  const w = Math.max(0, 1 - (v / surco.ancho) ** 2);
  return Math.min(arriba - surco.hondo * k * w, panza);
}
/** @type {(grupo: THREE.Group, pano: THREE.Texture) => void} */
function panos(grupo, pano) {
  const partes = lista(COLUMNAS * RENGLONES, (i) => {
    const { x, z } = centro(i);
    const n = COJIN.malla;
    const g = new THREE.PlaneGeometry(LADO.x, LADO.z, n, n);
    g.rotateX(-Math.PI / 2);
    const p = g.attributes.position;
    for (let k = 0; k < p.count; k++) p.setY(k, cojin(p.getX(k), p.getZ(k)));
    g.computeVertexNormals();
    return g.translate(x, 0, z);
  });
  const m = new THREE.Mesh(mergeGeometries(partes), mate({ map: pano }));
  m.castShadow = m.receiveShadow = true;
  grupo.add(m);
}

/** @type {(grupo: THREE.Group, madera: THREE.Material) => void} */
function cuerpo(grupo, madera) {
  const { ancho, hondo, alto, pared, fondo, division, baja } = CAJA;
  const [x, z] = [(ancho - pared) / 2, (hondo - pared) / 2];
  const t = taller(madera, GRUESO.cosa);
  t.tabla([ancho, fondo, hondo], [0, fondo / 2, 0]);
  for (const s of [-1, 1]) {
    t.tabla([ancho, alto, pared], [0, alto / 2, s * z]);
    t.tabla([pared, alto, hondo - 2 * pared], [s * x, alto / 2, 0]);
  }
  t.acaba(grupo);
  const h = alto - baja;
  const d = taller(mate({ color: COLOR.division }), GRUESO.piedra);
  for (let i = 1; i < COLUMNAS; i++) {
    const en = (i - COLUMNAS / 2) * (LADO.x + division);
    d.tabla([division, h, hondo - 2 * pared], [en, h / 2, 0]);
  }
  for (let i = 1; i < RENGLONES; i++) {
    const en = (i - RENGLONES / 2) * (LADO.z + division);
    d.tabla([ancho - 2 * pared, h, division], [0, h / 2, en]);
  }
  d.acaba(grupo);
}
/** Lo de latón: esquinas, broche y bisagras.
 * @type {(grupo: THREE.Group) => void} */
function herrajes(grupo) {
  const { ancho, hondo, alto } = CAJA;
  const t = taller(mate({ color: COLOR.laton }), GRUESO.piedra);
  const { lado, grueso } = ESQUINA;
  for (const sx of [-1, 1])
    for (const sz of [-1, 1])
      t.pieza(
        new THREE.BoxGeometry(lado, lado + grueso, lado),
        [
          (sx * (ancho - lado)) / 2 + sx * grueso,
          alto - lado / 2 + grueso / 2,
          (sz * (hondo - lado)) / 2 + sz * grueso,
        ],
        true,
      );
  const { radio, lados, placa } = BISAGRA;
  for (const s of [-1, 1]) {
    const eje = new THREE.CylinderGeometry(radio, radio, BISAGRA.ancho, lados);
    t.pieza(eje.rotateZ(Math.PI / 2), [s * BISAGRA.x, alto, -hondo / 2]);
    t.pieza(
      new THREE.BoxGeometry(BISAGRA.ancho, grueso, placa),
      [s * BISAGRA.x, alto + grueso / 2, (placa - hondo) / 2],
      true,
    );
  }
  const frente = hondo / 2 + BROCHE.grueso / 2;
  t.pieza(
    new THREE.BoxGeometry(BROCHE.ancho, BROCHE.alto, BROCHE.grueso),
    [0, alto - BROCHE.alto / 2 - grueso, frente],
    true,
  );
  t.acaba(grupo);
  const [r, largo] = BROCHE.perilla;
  const p = taller(mate({ color: COLOR.laton2 }), GRUESO.piedra);
  const perilla = new THREE.CylinderGeometry(r, r, largo, lados);
  p.pieza(perilla.rotateX(Math.PI / 2), [
    0,
    alto - BROCHE.alto / 2 - grueso,
    frente + largo / 2,
  ]);
  p.acaba(grupo);
}
/** El latón de la tapa: sus cuatro esquinas y lo que cae sobre el broche.
 * @type {(grupo: THREE.Group) => void} */
function cantoneras(grupo) {
  const { ancho, hondo } = CAJA;
  const t = taller(mate({ color: COLOR.laton }), GRUESO.piedra);
  const { lado, grueso } = ESQUINA;
  const y = TAPA.alto + TAPA.sobra + TAPA.tabla;
  for (const sx of [-1, 1])
    for (const sz of [0, 1])
      t.pieza(
        new THREE.BoxGeometry(lado, lado + grueso, lado),
        [
          (sx * (ancho - lado)) / 2 + sx * grueso,
          y - lado / 2 + grueso / 2,
          sz * hondo + (1 - 2 * sz) * (lado / 2 - grueso),
        ],
        true,
      );
  const { grueso: hoja, ancho: w, alto } = BROCHE;
  t.pieza(
    new THREE.BoxGeometry(w, alto, hoja),
    [0, TAPA.sobra + alto / 2, hondo + hoja / 2],
    true,
  );
  t.acaba(grupo);
}
/** La tapa cuelga de sus bisagras: su origen es el eje, y cerrada se extiende
 * hacia el frente. Va pintada por dentro (`rotulo`) y por fuera (`afuera`).
 * @type {(madera: THREE.Material, rotulo: THREE.Texture, afuera: THREE.Texture) => THREE.Group} */
function cubierta(madera, rotulo, afuera) {
  const grupo = new THREE.Group();
  const { ancho, hondo } = CAJA;
  const { alto, pared, tabla: gruesa, sobra } = TAPA;
  const t = taller(madera, GRUESO.cosa);
  t.tabla([ancho, gruesa, hondo], [0, alto + gruesa / 2 + sobra, hondo / 2]);
  for (const s of [-1, 1]) {
    const x = (s * (ancho - pared)) / 2;
    t.tabla([pared, alto, hondo - 2 * pared], [x, alto / 2 + sobra, hondo / 2]);
    t.tabla(
      [ancho, alto, pared],
      [0, alto / 2 + sobra, hondo / 2 + (s * (hondo - pared)) / 2],
    );
  }
  t.acaba(grupo);
  const cara = new THREE.Mesh(
    new THREE.PlaneGeometry(ancho - 2 * pared, hondo - 2 * pared),
    mate({ map: rotulo }),
  );
  // Por dentro, con la cabeza hacia el borde de la tapa.
  cara.rotation.set(Math.PI / 2, 0, 0);
  cara.position.set(0, alto + sobra - ESTAMPA, hondo / 2);
  const lomo = new THREE.Mesh(
    new THREE.PlaneGeometry(ancho - 2 * PINTADO, hondo - 2 * PINTADO),
    mate({ map: afuera }),
  );
  lomo.rotation.set(-Math.PI / 2, 0, 0);
  lomo.position.set(0, alto + sobra + gruesa + ESTAMPA, hondo / 2);
  cara.receiveShadow = lomo.receiveShadow = true;
  grupo.add(cara, lomo);
  cantoneras(grupo);
  grupo.position.set(0, CAJA.alto, -hondo / 2);
  return grupo;
}
/** El marco que señala a dónde caería. @type {() => THREE.Group} */
function marco() {
  const grupo = new THREE.Group();
  const w = CAJA.division + ESQUINA.grueso;
  const t = taller(
    new THREE.MeshBasicMaterial({ color: COLOR.marco, toneMapped: false }),
    GRUESO.piedra,
  );
  for (const s of [-1, 1]) {
    t.pieza(
      new THREE.BoxGeometry(LADO.x + 2 * w, w, w),
      [0, 0, s * (MEDIO.z + w / 2)],
      true,
    );
    t.pieza(
      new THREE.BoxGeometry(w, w, LADO.z),
      [s * (MEDIO.x + w / 2), 0, 0],
      true,
    );
  }
  t.acaba(grupo).castShadow = false;
  grupo.position.y = CAJA.alto;
  grupo.visible = false;
  return grupo;
}

/**
 * @typedef {object} Estuche
 * @property {THREE.Group} grupo
 * @property {THREE.Texture[]} texturas
 * @property {(suyas: readonly Pegada[], timbre: (vecino: string) => HTMLCanvasElement | undefined) => void} pega
 *   las estampas de los vecinos, dentro de la tapa
 * @property {(k: number) => void} abre  0, cerrada; 1, abierta
 * @property {(i: number) => void} senala  marca un lugar; -1, ninguno
 * @property {(rayo: THREE.Ray) => THREE.Vector3 | null} tocaTapa  dónde la toca,
 *   desde su bisagra
 * @property {(v: THREE.Vector3, k: number) => THREE.Vector3} enTapa  a dónde va
 *   ese punto con la tapa así de abierta; cambia `v`
 * @property {(rayo: THREE.Ray) => boolean} toca  si toca la caja o casi
 */
/** @type {() => Estuche} */
export function estuche() {
  const grupo = new THREE.Group();
  const adentro = estampa();
  const texturas = [tabla(), fieltro(COLOR.pano), adentro, sello()].map((g) =>
    textura(g),
  );
  const [palo, pano, rotulo, afuera] = texturas;
  const madera = mate({ map: palo });
  cuerpo(grupo, madera);
  panos(grupo, pano);
  herrajes(grupo);
  const tapa = cubierta(madera, rotulo, afuera);
  const senal = marco();
  grupo.add(tapa, senal);
  const { ancho, hondo, alto } = CAJA;
  const cuerpoEntero = new THREE.Box3(
    new THREE.Vector3(-ancho / 2, 0, -hondo / 2),
    new THREE.Vector3(ancho / 2, alto, hondo / 2),
  ).expandByScalar(PERDONA);
  const tapaEntera = new THREE.Box3(
    new THREE.Vector3(-ancho / 2, 0, 0),
    new THREE.Vector3(ancho / 2, TAPA.alto + TAPA.sobra + TAPA.tabla, hondo),
  );
  const suyo = new THREE.Ray();
  const alReves = new THREE.Matrix4();
  /** @type {(rayo: THREE.Ray, o: THREE.Object3D) => THREE.Ray} */
  function desde(rayo, o) {
    o.updateWorldMatrix(true, false);
    return suyo.copy(rayo).applyMatrix4(alReves.copy(o.matrixWorld).invert());
  }
  const eje = new THREE.Vector3(1, 0, 0);
  return {
    grupo,
    texturas,
    pega(suyas, timbre) {
      estampa(suyas, timbre, adentro);
      rotulo.needsUpdate = true;
    },
    abre(k) {
      tapa.rotation.x = -TAPA.abre * k;
    },
    tocaTapa: (rayo) =>
      desde(rayo, tapa).intersectBox(tapaEntera, new THREE.Vector3()),
    enTapa(v, k) {
      v.applyAxisAngle(eje, -TAPA.abre * k).add(tapa.position);
      return grupo.localToWorld(v);
    },
    toca: (rayo) => desde(rayo, grupo).intersectsBox(cuerpoEntero),
    senala(i) {
      senal.visible = i >= 0;
      if (i < 0) return;
      const { x, z } = centro(i);
      senal.position.x = x;
      senal.position.z = z;
    },
  };
}
