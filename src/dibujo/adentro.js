// Lo que enseña una pieza donde le falta un pedazo (ADR 0030): su mismo material, que
// ahí cambia de color. Va desde que se arma el trompo, aunque esté sano, para que un
// golpe no compile nada. Qué le falta lo talla `gubia.js`, que baja aparte.
import * as THREE from "three";
import { MADERA, papel, TINTA, tinta } from "../piezas/tintas.js";

/** La orilla de una herida, en su atributo: lo sano es 0, que es lo que lee una
 * pieza que no lo trae. */
export const ORILLA = 1;
/** Girando, desde aquí es la raya oscura que deja una raja. */
export const RAYA = 2;
/**
 * De qué está hecha por dentro. Los colores: la cara del corte, lo que se peló a la
 * orilla, la veta y el fondo. `pela`: cuánto se pela (cm); `filo`, la raya que la
 * cierra (cm); `fibra`, si se le ve la veta.
 * @typedef {object} Adentro
 * @property {string} cara
 * @property {string} pelada
 * @property {string} veta
 * @property {string} fondo
 * @property {number} pela
 * @property {number} filo
 * @property {number} fibra
 * @property {{ clave: string, tintas: Record<string, string>, trae: string, pinta: string }} [mas]
 *   lo que solo se ve en ese material: sus tintas y su pedazo de sombreador, con lo
 *   que recibe de la malla
 */
/** Madera pintada: los de siempre. @type {Adentro} */
export const PATIO = {
  cara: MADERA.clara,
  pelada: papel.base,
  veta: MADERA.parda,
  fondo: tinta.sombra,
  pela: 0.1,
  filo: 0.05,
  fibra: 1,
};
/** Las puntas. @type {Adentro} */
export const METAL = {
  cara: papel.luz,
  pelada: papel.sombra,
  veta: tinta.luz,
  fondo: TINTA,
  pela: 0,
  filo: 0,
  fibra: 0,
};

/** La normal de la vuelta, si trae. Una pieza sin tallar ya es su vuelta.
 * @type {(normal: string) => string} */
const enVuelta = (normal) =>
  `mix(${normal}, gira, barre * step(.01, dot(gira, gira)))`;
// Lo que va en los sombreadores viaja tal cual en la descarga: sin sangría ni notas.
const CORRE = `#include <begin_vertex>
transformed += hacia * barre;`;
const VERTICE = `attribute vec3 herida, hacia, gira;
uniform float barre;
varying vec3 vHerida, vEn;
`;
const FRAGMENTO = `uniform vec3 cara, pelada, veta, fondo;
uniform float pela, filo, fibra;
varying vec3 vHerida, vEn;
`;
// `e` va en centímetros sobre la pieza, vaya como vaya de inclinado el corte, y
// tiembla un poco. La veta corre a lo alto, y de lejos no se pinta: se vería sucia.
const ENSENA = `#include <color_fragment>
float a = vHerida.x - ${ORILLA.toFixed(1)}, g = atan(vEn.x, vEn.z);
float mano = sin(g * 23. + vEn.y * 5.) * sin(vEn.y * 17. - g * 9.);
float cm = length(dFdx(vEn)) + length(dFdy(vEn)) + 1e-6;
float e = a / clamp(fwidth(a) / cm, .5, 1.) + mano * pela * .45;
bool herido = e > -pela;
diffuseColor.rgb *= 1. - 1.3 * min(vHerida.y, .4);
if (herido) {
float q = g * 34. + sin(vEn.y * 6.) * 1.3;
float hilo = step(.86, sin(q) + .2 * mano) * step(fwidth(q), 1.1) * fibra;
diffuseColor.rgb = vHerida.y > .42 ? fondo : e > 0. ? mix(cara, veta, hilo) : pelada;
} else if (e > -pela - filo * (1.3 + mano)) diffuseColor.rgb = fondo;
`;
// La cara de un corte es plana: su luz sale de la malla, no de lo torneado.
const FACETA = `#include <normal_fragment_maps>
if (herido && e > 0.) normal = normalize(mix(normal, normalize(cross(dFdx(vViewPosition), dFdy(vViewPosition))), .8));
`;

const QUIETA = { value: 0 };
/** Deja que un material enseñe lo de adentro. Sin heridas se ve igual.
 * `barre`: de 0, quieta, a 1, girando tanto que solo se ve su vuelta.
 * @type {<T extends THREE.Material>(m: T, de: Adentro, barre?: THREE.IUniform) => T} */
export function danable(m, { mas, ...de }, barre = QUIETA) {
  /** @type {Record<string, THREE.IUniform>} */
  const suyos = { barre };
  for (const [n, v] of Object.entries({ ...de, ...mas?.tintas }))
    suyos[n] = { value: typeof v === "string" ? new THREE.Color(v) : v };
  const antes = m.onBeforeCompile.bind(m);
  const clave = m.customProgramCacheKey.bind(m);
  const trae = mas ? `varying vec3 v${mas.trae};\n` : "";
  m.onBeforeCompile = (s, r) => {
    antes(s, r);
    Object.assign(s.uniforms, suyos);
    s.vertexShader =
      VERTICE +
      (mas ? `attribute vec3 ${mas.trae};\n${trae}` : "") +
      s.vertexShader
        .replace(
          "#include <beginnormal_vertex>",
          `#include <beginnormal_vertex>
objectNormal = ${enVuelta("objectNormal")};`,
        )
        .replace(
          "#include <begin_vertex>",
          `${CORRE}
vHerida = mix(herida, vec3(herida.z, step(${RAYA.toFixed(1)}, herida.z), 0.), barre);
${mas ? `v${mas.trae} = ${mas.trae} * (1. - barre);` : ""}
vEn = transformed;`,
        );
    s.fragmentShader =
      FRAGMENTO +
      (mas ? `uniform vec3 ${Object.keys(mas.tintas).join()};\n${trae}` : "") +
      s.fragmentShader
        .replace("#include <color_fragment>", ENSENA + (mas?.pinta ?? ""))
        .replace("#include <normal_fragment_maps>", FACETA);
  };
  m.customProgramCacheKey = () => `${clave()} dano ${mas?.clave ?? ""}`;
  return m;
}
/** El contorno y la sombra siguen a la pieza cuando se barre.
 * @type {<T extends THREE.Material>(m: T, barre: THREE.IUniform) => T} */
export function sigue(m, barre) {
  m.onBeforeCompile = (s) => {
    s.uniforms.barre = barre;
    s.vertexShader = `attribute vec3 herida, hacia, gira; uniform float barre;
${s.vertexShader
  .replace("vec4(position, 1.)", "vec4(position + hacia * barre, 1.)")
  .replace("vec3 m = normal;", `vec3 m = ${enVuelta("normal")};`)
  // Donde está roto el contorno va más fino: si no, llena de tinta el hueco.
  .replace(
    "float mano = 1.",
    "float mano = 1. - .75 * step(1., herida.x + step(.05, herida.y)) * (1. - barre)",
  )
  .replace("#include <begin_vertex>", CORRE)}`;
  };
  m.customProgramCacheKey = () => "sigue";
  return m;
}
