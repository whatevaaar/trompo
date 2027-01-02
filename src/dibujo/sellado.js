// El sello de cada pieza ganada (ADR 0042): la marca del fierro de quien la traía. No es
// una calcomanía: se quema en la pintura misma, antes de la luz, y por eso agarra la
// trama, se barre con el nombre y lo que se raje se lleva su pedazo.
import * as THREE from "three";
import { MADERA, PLATA, papel } from "../piezas/tintas.js";
import { CUANTOS, cualDe, fierros } from "./fierros.js";
/** @import { Forma } from "../piezas/catalogo.js" */
/** @import { Pinta } from "../piezas/pinta.js" */
/** @import { Sellos } from "../piezas/sello.js" */

// Dónde va cada uno. El del cuerpo, en el hombro, entre la cabeza y el nombre: se ve de
// frente y desde la mesa. `queda`: qué parte del perfil es el hombro. El de la punta, en la madera donde se clava. El de la cabeza,
// en medio de su cara. Medio tamaño en cm.
const CUERPO = { mide: 0.62, parte: 0.47, queda: 0.2 };
const PUNTA = { alto: 0.52, mide: 0.3, tope: 0.46 };
/** El perfil que tornea `silueta`, en partes del radio de la panza y del de la cabeza. */
const CONO = { baja: 0.3, ancho: 0.95, boca: 0.82, largo: 1.05 };
const CABEZA = { mide: 0.56, tope: 0.95, afuera: 0.55, chica: 0.42 };
/** Lo que hay abajo de la pintura de cada familia; si no dice, su madera.
 * @type {Record<string, string>} */
const ABAJO = { ring: PLATA, atomicos: papel.sombra };

/** Sin sellos no hace falta dibujar ninguno. */
const LIMPIO = new THREE.DataTexture(new Uint8Array([0, 0, 0, 0]), 1, 1);

/** Lo que recibe el sombreador: cada `marca` dice cuál, a qué altura, cuánto se
 * inclina la pieza ahí y su medio tamaño; en la cabeza, a qué distancia del eje.
 * @typedef {Record<"sFierros" | "sMarca" | "sCorona" | "sAbajo" | "sQuemado" | "sFilo", THREE.IUniform>} Marcas */
/** @type {(f: Forma, p: Pinta, sellos: Sellos) => Marcas} */
export function marcasDe(f, p, sellos) {
  const [punta, panza] = f.esferas;
  const cuello = (f.cara.r * CONO.boca) / panza.r;
  const boca = Math.acos(Math.min(1, cuello));
  // El cono va de la punta a la panza, como lo tornea `silueta`.
  const abajo =
    punta.z + Math.max(punta.r / 2, (panza.z - panza.r - punta.z) / 2);
  const sube = panza.z - panza.r * CONO.baja - abajo;
  const abre = panza.r * CONO.ancho - punta.r;
  const familia = "familia" in p ? String(p.familia) : "";
  // La cabeza de una familia trae su dibujo en medio: ahí va a un lado, más chico.
  const aUnLado = familia ? CABEZA.afuera * f.cara.r : 0;
  const mide = familia ? CABEZA.chica : CABEZA.mide * CABEZA.tope;
  // Del cuello al nombre, lo que mide el hombro: ahí cabe (cm).
  const hombro =
    CUERPO.queda *
    (panza.r * (boca + CONO.baja) + CONO.largo * Math.hypot(sube, abre));
  const latitud = boca - hombro / 2 / panza.r;
  const color = (/** @type {string} */ c) => ({ value: new THREE.Color(c) });
  return {
    sFierros: { value: Object.keys(sellos).length ? fierros() : LIMPIO },
    sMarca: {
      value: [
        new THREE.Vector4(
          cualDe(sellos.cuerpo?.vecino),
          panza.z + panza.r * Math.sin(latitud),
          1 / Math.cos(latitud),
          Math.min(CUERPO.mide, hombro * CUERPO.parte),
        ),
        new THREE.Vector4(
          cualDe(sellos.punta?.vecino),
          abajo + sube * PUNTA.alto,
          Math.hypot(1, abre / sube),
          Math.min(PUNTA.tope, PUNTA.mide * Math.hypot(sube, abre)),
        ),
        new THREE.Vector4(cualDe(sellos.cabeza?.vecino), aUnLado, 1, mide),
      ],
    },
    // De aquí para arriba ya es cabeza.
    sCorona: { value: panza.z + panza.r * Math.sin(boca) },
    sAbajo: color(ABAJO[familia] ?? p.palo ?? p.madera),
    sQuemado: color(MADERA.quemada),
    sFilo: color(papel.luz),
  };
}

const VERTICE = `varying vec3 vSello;
`;
const FRAGMENTO = `uniform sampler2D sFierros;
uniform vec4 sMarca[3];
uniform float sCorona;
uniform vec3 sAbajo, sQuemado, sFilo;
varying vec3 vSello;
`;
// Sus nombres llevan `s`: otros sombreadores de la pieza se encadenan con éste.
// El frente, donde va un nombre, es +x; atrás, el otro: los dos llevan su marca.
const QUEMA = `#include <map_fragment>
{
float lado = vSello.x < 0. ? -1. : 1.;
float lejos = length(vSello.xz);
bool arriba = vSello.y > sCorona;
vec4 m = arriba ? sMarca[2] : vSello.y > (sMarca[0].y + sMarca[1].y) * .5 ? sMarca[0] : sMarca[1];
vec2 q = arriba ? vec2(-vSello.z, m.y - vSello.x) : vec2(asin(clamp(-vSello.z * lado / max(lejos, .01), -1., 1.)) * lejos, (vSello.y - m.y) * m.z);
q /= m.w;
vec2 dentro = clamp(q, -1., 1.);
vec3 s = texture2D(sFierros, vec2((m.x + .5 + dentro.x * .5) / ${CUANTOS}., .5 + dentro.y * .5)).rgb;
s *= step(0., m.x) * step(abs(q.x), .99) * step(abs(q.y), .99);
diffuseColor.rgb *= 1. - .3 * smoothstep(.08, .26, s.b);
diffuseColor.rgb = mix(diffuseColor.rgb, sAbajo, smoothstep(.5, .75, s.b) * .92);
diffuseColor.rgb = mix(diffuseColor.rgb, sFilo, s.g * .55);
diffuseColor.rgb = mix(diffuseColor.rgb, sQuemado * .55, s.r * .96);
}
`;
/** Le quema esas marcas a un material. Sin sellos se ve igual, con el mismo programa.
 * @type {<T extends THREE.Material>(m: T, marcas: Marcas) => T} */
export function sella(m, marcas) {
  const antes = m.onBeforeCompile.bind(m);
  const clave = m.customProgramCacheKey.bind(m);
  m.onBeforeCompile = (s, r) => {
    antes(s, r);
    Object.assign(s.uniforms, marcas);
    s.vertexShader =
      VERTICE +
      s.vertexShader.replace(
        "#include <begin_vertex>",
        "#include <begin_vertex>\nvSello = position;",
      );
    s.fragmentShader =
      FRAGMENTO + s.fragmentShader.replace("#include <map_fragment>", QUEMA);
  };
  m.customProgramCacheKey = () => `${clave()} sello`;
  return m;
}
