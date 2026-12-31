// Los cerillos y su cajita: la firma del estilo. Son bultos como los demás; la
// etiqueta de la cajita va aparte porque lleva dibujo.
import * as THREE from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { alturaPiso } from "../fisica/mundo.js";
import { TONO } from "./bulto.js";
import { rotula } from "./letras.js";
import { disco, lienzo, rayos, textura } from "./lienzo.js";
import { entinta, UMBRAL } from "./tinta.js";
import { MADERA, rojo } from "../piezas/tintas.js";
/** @import { G } from "./lienzo.js" */
/** @import { Pieza, Puesta } from "./bulto.js" */

const PALO = { ancho: 2.3, largo: 40, escala: 0.18 };
/** @type {Pieza[]} */
const CERILLO = [
  { caja: [PALO.ancho, PALO.largo, PALO.ancho], color: TONO.palo },
  {
    // La silueta de la cabeza: radio y altura desde el centro del palo.
    torno: [
      [1.5, 16.9],
      [2, 18.4],
      [2.5, 20.8],
      [2.4, 21.9],
      [1.4, 23.8],
      [0, 24.4],
    ],
    color: TONO.rojo,
  },
];
/** Un cerillo tirado: x, z y hacia dónde apunta. @type {(donde: number[]) => Puesta} */
export const cerillo = ([x, z, a]) => ({
  que: CERILLO,
  en: [x, z, PALO.ancho * PALO.escala],
  gira: [Math.PI / 2, 0, a],
  escala: PALO.escala,
});

const CAJA = { ancho: 3.8, alto: 5.2, fondo: 1.5, encima: 0.02, lija: 3.88 };
/** Se pone desde su centro. @type {Pieza[]} */
export const CAJITA = [
  {
    caja: [CAJA.ancho, CAJA.alto, CAJA.fondo],
    color: MADERA.clara,
  },
  {
    caja: [CAJA.lija, 5, 1.3],
    color: MADERA.quemada,
    sinFilo: true,
  },
];
const RAYOS = { n: 28, claro: TONO.oro, oscuro: rojo.base };
const SOL = { radio: 270, papel: 252, puntos: 20, paso: 22, borde: 0.45 };
/** El sol de la etiqueta, con sus puntos de imprenta.
 * @type {(g: G, k: number, color: string) => void} */
function sol(g, k, color) {
  disco(g, 0, 0, SOL.radio * k, TONO.tinta);
  disco(g, 2, 2, SOL.papel * k, TONO.papel);
  for (let y = -SOL.puntos; y <= SOL.puntos; y++)
    for (let x = -SOL.puntos; x <= SOL.puntos; x++) {
      const lejos = (Math.hypot(x, y) * SOL.paso) / SOL.papel;
      if (lejos < SOL.borde || lejos > 1) continue;
      const q = (lejos - SOL.borde) * SOL.paso * k;
      disco(g, x * SOL.paso * k, y * SOL.paso * k, q, color);
    }
}

const ETIQUETA = {
  px: [380, 520],
  sol: 0.37,
  centro: 0.7,
  titulo: 0.2,
  letra: { px: 78, ancho: 310, grueso: 9, fondo: 5 },
  marco: { orilla: 15, w: 10 },
};
/** La cara de la caja de cerillos. @type {() => G} */
function etiqueta() {
  const [w, h] = ETIQUETA.px;
  const { orilla, w: grueso } = ETIQUETA.marco;
  const g = lienzo(w, h);
  g.save();
  g.translate(w / 2, h * ETIQUETA.centro);
  rayos(g, h, RAYOS.claro, RAYOS.oscuro, RAYOS.n);
  sol(g, ETIQUETA.sol, RAYOS.oscuro);
  g.restore();
  const letra = /** @type {const} */ ("bloque");
  const cara = TONO.papel;
  const y = h * ETIQUETA.titulo;
  rotula(g, "Trompo", w / 2, y, { ...ETIQUETA.letra, letra, cara });
  g.strokeStyle = TONO.papel;
  g.lineWidth = grueso;
  g.strokeRect(orilla, orilla, w - 2 * orilla, h - 2 * orilla);
  return g;
}

/** Las etiquetas de todas las cajitas que haya, en una sola malla.
 * @type {(cosas: Puesta[]) => THREE.Mesh[]} */
export function etiquetas(cosas) {
  const o = new THREE.Object3D();
  const caras = cosas
    .filter((c) => c.que === CAJITA)
    .flatMap(({ en = [0, 0], gira = [0, 0, 0], escala = 1 }) => {
      const [x, z, alto = 0] = en;
      o.position.set(x, alturaPiso(x, z) + alto, z);
      o.rotation.set(gira[0], gira[1], gira[2]);
      o.scale.setScalar(escala);
      o.updateMatrix();
      return [0, Math.PI].map((vuelta) =>
        new THREE.PlaneGeometry(CAJA.ancho, CAJA.alto)
          .translate(0, 0, CAJA.fondo / 2 + CAJA.encima)
          .rotateY(vuelta)
          .applyMatrix4(o.matrix),
      );
    });
  if (!caras.length) return [];
  const map = textura(etiqueta());
  const m = new THREE.Mesh(
    mergeGeometries(caras),
    entinta(new THREE.MeshLambertMaterial({ map }), UMBRAL.mate),
  );
  m.receiveShadow = true;
  return [m];
}
