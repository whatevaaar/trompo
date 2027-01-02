// El polvo que trae El Renegado, y el dedo que se lo quita (ADR 0044). Es una máscara
// sobre la pantalla: mientras está sucio, el trompo no se mueve.
import * as THREE from "three";
import { lista } from "../../base/num.js";
import { azar } from "../../base/rng.js";
import { MADERA, SIN_TINTE, cuarto, papel } from "../../piezas/tintas.js";
import { lienzo } from "../lienzo.js";

const POLVO = { px: 256, trapo: 0.12, cuadros: 20, motas: 0.5 };
const COLOR = {
  claro: cuarto(papel.sombra, papel.base),
  hondo: MADERA.media,
};
const CAPA = `{
vec2 en = (gl_FragCoord.xy - polvoEn.xy) / polvoEn.z;
float hay = texture2D(polvo, en * .5 + .5).a * polvoHay;
vec2 w = gl_FragCoord.xy / polvoEn.z;
float mugre = sin(w.x * 23. + sin(w.y * 17.) * 2.) * sin(w.y * 29. + w.x * 7.);
vec2 cz = mat2(.7071, -.7071, .7071, .7071) * gl_FragCoord.xy / celda;
float grano = step(length(fract(cz) - .5), .24 + .2 * mugre);
vec3 tierra = mix(polvoClaro, polvoHondo, grano);
float luzP = dot(outgoingLight, vec3(.33));
tierra *= mix(.72, 1.08, smoothstep(.05, .7, luzP));
float borde = step(.5 + .18 * mugre, hay);
outgoingLight = mix(outgoingLight, tierra, borde * .94);
}
#include <opaque_fragment>`;

/** Cada pasada deja varias manchas, para que la orilla salga dispareja. */
const MANCHAS = { cuantas: 5, mide: 0.8 };
/** @type {(trompo: THREE.Object3D) => ReturnType<typeof arma>} */
export const polvo = (trompo) => arma(trompo);
/** @param {THREE.Object3D} trompo */
function arma(trompo) {
  const { px, trapo, cuadros } = POLVO;
  const g = lienzo(px);
  g.fillStyle = SIN_TINTE;
  g.fillRect(0, 0, px, px);
  const mapa = new THREE.CanvasTexture(g.canvas);
  const u = {
    polvo: { value: mapa },
    polvoEn: { value: new THREE.Vector3(0, 0, 1) },
    polvoHay: { value: 1 },
    polvoClaro: { value: new THREE.Color(COLOR.claro) },
    polvoHondo: { value: new THREE.Color(COLOR.hondo) },
  };
  /** @type {Set<THREE.Material>} */
  const pieles = new Set();
  /** @type {THREE.Mesh[]} */
  const mallas = [];
  trompo.traverse((o) => {
    if (!(o instanceof THREE.Mesh)) return;
    if (!(o.material instanceof THREE.MeshStandardMaterial)) return;
    if (!o.visible) return;
    mallas.push(o);
    pieles.add(o.material);
  });
  for (const m of pieles) {
    const antes = m.onBeforeCompile.bind(m);
    const clave = m.customProgramCacheKey.bind(m);
    m.onBeforeCompile = (s, r) => {
      antes(s, r);
      Object.assign(s.uniforms, u);
      s.fragmentShader = `uniform sampler2D polvo;
uniform vec3 polvoEn, polvoClaro, polvoHondo;
uniform float polvoHay;
${s.fragmentShader.replace("#include <opaque_fragment>", CAPA)}`;
    };
    m.customProgramCacheKey = () => `${clave()} con polvo`;
    m.needsUpdate = true;
  }
  // De aquí en adelante, lo que se pinta se borra.
  g.globalCompositeOperation = "destination-out";
  /** @type {Set<number>} */
  let faltan = new Set();
  let eran = 1;
  const r = azar(px);
  return {
    /** Dónde está en la pantalla, de 0 a 1 desde arriba a la izquierda, y qué
     * cuadros lo tocan. `w`, `h`: del lienzo (px de verdad).
     * @type {(cam: THREE.PerspectiveCamera, centro: THREE.Vector3, radio: number, w: number, h: number) => void} */
    cae(cam, centro, radio, w, h) {
      const c = centro.clone().project(cam);
      const lado = centro
        .clone()
        .add(new THREE.Vector3(radio, 0, 0).applyQuaternion(cam.quaternion))
        .project(cam);
      const q = ((lado.x - c.x) / 2) * w;
      u.polvoEn.value.set(((c.x + 1) / 2) * w, ((c.y + 1) / 2) * h, q);
      const rayo = new THREE.Raycaster();
      const hay = lista(cuadros * cuadros, (i) => i).filter((i) => {
        const [x, y] = centroDe(i);
        const en = new THREE.Vector2(
          c.x + (x * 2 - 1) * (lado.x - c.x),
          c.y + ((1 - y * 2) * 2 * q) / h,
        );
        rayo.setFromCamera(en, cam);
        return rayo.intersectObjects(mallas, false).length > 0;
      });
      faltan = new Set(hay);
      eran = Math.max(1, hay.length);
    },
    /** El dedo, en partes de la pantalla. → qué parte ya está limpia.
     * @type {(x: number, y: number, w: number, h: number) => number} */
    frota(x, y, w, h) {
      const { x: cx, y: cy, z: q } = u.polvoEn.value;
      const a = (x * w - cx) / (2 * q) + 1 / 2;
      const b = ((1 - y) * h - cy) / (2 * -q) + 1 / 2;
      for (let i = 0; i < MANCHAS.cuantas; i++) {
        const [dx, dy] = [(r() - 1 / 2) * trapo, (r() - 1 / 2) * trapo];
        g.beginPath();
        g.arc(
          (a + dx) * px,
          (b + dy) * px,
          trapo * px * MANCHAS.mide,
          0,
          2 * Math.PI,
        );
        g.fill();
      }
      mapa.needsUpdate = true;
      for (const i of faltan) {
        const [u1, v1] = centroDe(i);
        if (Math.hypot(u1 - a, v1 - b) < trapo) faltan.delete(i);
      }
      return 1 - faltan.size / eran;
    },
    /** Lo que queda se va. @type {(k: number) => void} */
    queda(k) {
      u.polvoHay.value = k;
    },
    suelta: () => mapa.dispose(),
  };
}
/** @type {(i: number) => [number, number]} */
const centroDe = (i) => {
  const { cuadros } = POLVO;
  return [
    ((i % cuadros) + 1 / 2) / cuadros,
    (Math.floor(i / cuadros) + 1 / 2) / cuadros,
  ];
};
