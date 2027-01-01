// Lo que vuelve dibujo a la escena 3D: la luz partida en semitono, el contorno
// que tiembla y las líneas de aire. La luz y las sombras son de verdad.
import * as THREE from "three";
import { TINTA } from "../piezas/tintas.js";

/** @typedef {THREE.MeshStandardMaterial | THREE.MeshLambertMaterial} Pintable */

// Lo comparten todos los materiales: tamaño del punto (px) y el reloj a saltos.
const U = {
  celda: { value: 6.4 },
  t: { value: 0 },
  tinta: { value: new THREE.Color(TINTA) },
};
const PUNTO = 6.4;
// Cuadros por segundo del temblor.
const TIEMBLA = 8;
/** Grueso del contorno, en partes de la pantalla. */
export const GRUESO = {
  trompo: 0.0134,
  cosa: 0.0095,
  fina: 0.0066,
  piedra: 0.0048,
};
/** Desde cuánta luz empieza la sombra. Los trompos reflejan el cielo; lo mate
 * no, y recibe menos. */
export const UMBRAL = { trompo: 0.72, mate: 0.46, piso: 0.36 };

/** @type {(dpr: number) => void} */
export const ponPunto = (dpr) => {
  U.celda.value = PUNTO * dpr;
};
/** @type {(t: number) => void} */
export const late = (t) => {
  U.t.value = Math.floor(t * TIEMBLA);
};

// Lo mate nunca se llena de sombra: siempre le quedan sus puntos de luz.
const PUNTEADA = ".8";
// `nivel`: 0 es un juguete real y 1, una caricatura.
const PARTE_LA_LUZ = `{
  const float nivel = .68;
  vec3 pesa = vec3(.3, .55, .15);
  float base = max(dot(diffuseColor.rgb, pesa), .02);
  float luz = dot(outgoingLight, pesa) / base;
  vec2 q = mat2(.7071, -.7071, .7071, .7071) * gl_FragCoord.xy / celda;
  float r = length(fract(q) - .5);
  float k = smoothstep(UMBRAL + .32, UMBRAL - .3, luz);
  float lleno = min(k, TOPE) * .76;
  // Con pocos pixeles la orilla del punto se suaviza: si no, se ve mordida.
  float orilla = max(.08, .9 / celda);
  float punto = 1. - smoothstep(lleno + .02 - orilla, lleno + .02, r);
  vec3 claro = diffuseColor.rgb * vec3(1.42, 1.3, 1.1);
  vec3 sombra = mix(diffuseColor.rgb * vec3(.62, .44, .5), tinta, .12);
  vec3 c = mix(claro, sombra, punto * step(.02, k));
  if (luz > UMBRAL * 3.6 + .1 / base) c = vec3(1.5, 1.42, 1.22);
  outgoingLight = mix(outgoingLight, c, nivel);
}
#include <opaque_fragment>`;

/** Parte la luz del material en luz, semitono y sombra.
 * @type {<T extends Pintable>(m: T, umbral?: number) => T} */
export function entinta(m, umbral = UMBRAL.trompo) {
  m.onBeforeCompile = (s) => {
    s.uniforms.celda = U.celda;
    s.uniforms.tinta = U.tinta;
    s.fragmentShader = `#define UMBRAL ${umbral.toFixed(2)}
      #define TOPE ${m instanceof THREE.MeshLambertMaterial ? PUNTEADA : "1."}
      uniform float celda;
      uniform vec3 tinta;
      ${s.fragmentShader.replace("#include <opaque_fragment>", PARTE_LA_LUZ)}`;
  };
  m.customProgramCacheKey = () => `tinta ${umbral}`;
  return m;
}

// Los colores tal cual, y una sola sombra de orilla limpia: para lo que se ve en
// chico, donde los puntos se leen como mugre.
const SOMBRA_LISA = `{
  vec3 pesa = vec3(.3, .55, .15);
  float luz = dot(outgoingLight, pesa) / max(dot(diffuseColor.rgb, pesa), .02);
  float filo = fwidth(luz);
  vec3 sombra = mix(diffuseColor.rgb * vec3(.8, .64, .62), tinta, .07);
  outgoingLight = mix(sombra, diffuseColor.rgb,
    smoothstep(UMBRAL - filo, UMBRAL + filo, luz));
}
#include <opaque_fragment>`;
/** Parte la luz en dos, sin puntos. @type {<T extends Pintable>(m: T, umbral: number) => T} */
export function alisa(m, umbral) {
  m.onBeforeCompile = (s) => {
    s.uniforms.tinta = U.tinta;
    s.fragmentShader = `#define UMBRAL ${umbral.toFixed(2)}
      uniform vec3 tinta;
      ${s.fragmentShader.replace("#include <opaque_fragment>", SOMBRA_LISA)}`;
  };
  m.customProgramCacheKey = () => `lisa ${umbral}`;
  return m;
}

/** Lo que algo tape se ve encima de eso, sobre una sombra redonda de puntos:
 * así se lee con cualquier pintura.
 * @type {(m: THREE.MeshBasicMaterial) => THREE.MeshBasicMaterial} */
export function trasluce(m) {
  m.depthFunc = THREE.GreaterDepth;
  m.onBeforeCompile = (s) => {
    s.uniforms.celda = U.celda;
    s.uniforms.tinta = U.tinta;
    s.fragmentShader = `uniform float celda;
      uniform vec3 tinta;
      ${s.fragmentShader.replace(
        "#include <opaque_fragment>",
        `vec2 q = mat2(.7071, -.7071, .7071, .7071) * gl_FragCoord.xy / celda;
        float punto = step(length(fract(q) - .5), .41);
        float redonda = step(length(vMapUv - .5), .44);
        outgoingLight = mix(tinta, outgoingLight, diffuseColor.a);
        diffuseColor.a = max(diffuseColor.a, punto * redonda);
        #include <opaque_fragment>`,
      )}`;
  };
  m.customProgramCacheKey = () => "trasluce";
  return m;
}

/** El mismo cuerpo, inflado y al revés; el grueso cambia como a mano.
 * @type {(grueso: number) => THREE.ShaderMaterial} */
export const contorno = (grueso) =>
  new THREE.ShaderMaterial({
    side: THREE.BackSide,
    uniforms: { t: U.t, tinta: U.tinta, grueso: { value: grueso } },
    vertexShader: `uniform float grueso, t;
      void main() {
        vec4 p = vec4(position, 1.);
        vec3 m = normal;
        #ifdef USE_INSTANCING
          p = instanceMatrix * p;
          m = mat3(instanceMatrix) * m;
        #endif
        float mano = 1. + .38
          * sin(position.x * 1.7 + position.y * 2.3 + t * 5.)
          * sin(position.z * 1.9 - position.y * 1.1 + t * 3.);
        p = modelViewMatrix * p;
        vec3 n = normalize(normalMatrix * m);
        p.xy += normalize(n.xy + 1e-5) * -p.z * grueso * mano
          / projectionMatrix[1][1];
        gl_Position = projectionMatrix * p;
      }`,
    fragmentShader: `uniform vec3 tinta;
      void main() {
        gl_FragColor = vec4(tinta, 1.);
        #include <colorspace_fragment>
      }`,
  });
/** Las aristas vivas romperían el contorno: aquí la normal sale del centro.
 * @type {(g: THREE.BufferGeometry, esquinas: boolean) => THREE.BufferGeometry} */
export function redonda(g, esquinas) {
  const otra = g.clone();
  const { position: p, normal } = otra.attributes;
  /** @type {(v: number) => number} */
  const eje = (v) => (esquinas ? Math.sign(v) : v);
  for (let i = 0; i < p.count; i++)
    normal.setXYZ(i, eje(p.getX(i)), eje(p.getY(i)), eje(p.getZ(i)));
  return otra;
}
/** Le pone contorno a una malla, junto a ella.
 * @type {(m: THREE.Mesh, grueso: number, forma?: "lisa" | "caja") => THREE.Mesh} */
export function delinea(m, grueso, forma = "lisa") {
  const g =
    forma === "lisa" ? m.geometry : redonda(m.geometry, forma === "caja");
  const mat = contorno(grueso);
  /** @type {THREE.Mesh} */
  let o;
  if (m instanceof THREE.InstancedMesh) {
    const varias = new THREE.InstancedMesh(g, mat, m.count);
    varias.instanceMatrix = m.instanceMatrix;
    varias.frustumCulled = false;
    o = varias;
  } else o = new THREE.Mesh(g, mat);
  o.position.copy(m.position);
  o.quaternion.copy(m.quaternion);
  m.parent?.add(o);
  return o;
}

/** Solo asoma a los lados: por delante taparía el nombre.
 * @type {(color: string, radio: number) => THREE.ShaderMaterial} */
export const aire = (color, radio) =>
  new THREE.ShaderMaterial({
    side: THREE.DoubleSide,
    uniforms: {
      color: { value: new THREE.Color(color) },
      radio: { value: radio },
    },
    vertexShader: `varying float x;
      void main() {
        vec4 p = modelViewMatrix * vec4(position, 1.);
        vec4 eje = modelViewMatrix * vec4(0., position.y, 0., 1.);
        x = (p.x - eje.x) / length(modelMatrix[0].xyz);
        gl_Position = projectionMatrix * p;
      }`,
    fragmentShader: `uniform vec3 color;
      uniform float radio;
      varying float x;
      void main() {
        if (abs(x) < radio * 1.02) discard;
        gl_FragColor = vec4(color, 1.);
        #include <colorspace_fragment>
      }`,
  });
const EJES = 3;
const COMA = { pasos: 36, cola: 0.45, alto: 0.35, ancho: 0.9 };
/** Una cinta alrededor del trompo que se adelgaza hacia la cola.
 * @type {(radio: number, arco: number, grueso: number) => THREE.BufferGeometry} */
export function coma(radio, arco, grueso) {
  /** @type {number[]} */
  const puntos = [];
  /** @type {number[]} */
  const caras = [];
  for (let i = 0; i <= COMA.pasos; i++) {
    const t = i / COMA.pasos;
    const w = (grueso * Math.sin(Math.PI * t ** COMA.cola)) / 2;
    for (const s of [-w, w]) {
      const r = radio + s * COMA.ancho;
      const a = t * arco;
      puntos.push(r * Math.cos(a), s * COMA.alto, r * Math.sin(a));
    }
    if (i === COMA.pasos) break;
    const [a, b] = [2 * i, 2 * i + 1];
    caras.push(a, b, a + 2, b, b + 2, a + 2);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(puntos, EJES));
  g.setIndex(caras);
  return g;
}
