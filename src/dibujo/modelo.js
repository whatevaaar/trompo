// El trompo en 3D: madera torneada y pintada, con contorno de tinta. Quieto
// enseña su pintura; girando, el nombre pasa barrido a doce cuadros.
import * as THREE from "three";
import { rampa } from "../base/num.js";
import { giro } from "../fisica/cuerpo.js";
import { TINTA, TINTAS, cuarto, oro, papel } from "../piezas/tintas.js";
import {
  danable,
  PATIO as DE_PATIO,
  METAL as DE_METAL,
  sigue,
} from "./adentro.js";
import { golpeada } from "./dano.js";
import { esmaltaCabeza, esmaltaPunta } from "./esmalte.js";
import { trajeDe } from "./familias/familias.js";
import { lienzo, relieve, textura } from "./lienzo.js";
import {
  deCorrido,
  girando,
  quietaPorPasos,
  relievePorPasos,
} from "./pintura.js";
import { marcasDe, sella } from "./sellado.js";
import { aire, coma, delinea, entinta, GRUESO } from "./tinta.js";
import { silueta, tornea } from "./torno.js";
/** @import { Vec } from "../base/vec.js" */
/** @import { Forma } from "../piezas/catalogo.js" */
/** @import { Pinta } from "../piezas/pinta.js" */
/** @import { Sellos } from "../piezas/sello.js" */
/** @import { Trompo } from "../fisica/cuerpo.js" */
/** @import { Estados, Golpeada } from "./dano.js" */
/** @import { Traje } from "./familias/arte.js" */
/** @import { Pintor } from "./familias/pintor.js" */

/** @typedef {{ pos: Vec, eje: Vec, fase: number, giro: number }} Pose */
/**
 * @typedef {object} Modelo
 * @property {THREE.Group} grupo
 * @property {(q: Pose, seg: number) => void} posa
 * @property {(t: Trompo, seg: number) => void} pon
 * @property {(grueso: number) => void} contorno
 * @property {(quieto: THREE.Texture, bulto: THREE.Texture) => void} viste
 *   cambia lo pintado, sin soltar lo anterior
 * @property {(p: Pintura) => void} repinta  lo mismo, con otra pintura de siempre
 * @property {(e?: Estados, fijo?: boolean) => void} raja  cómo está cada pieza; sin
 *   decir, regresa a lo sano. La primera vez se empieza a tallar, a ratos (`dano.js`).
 *   `fijo`: no va a cambiar, y con eso basta
 * @property {() => boolean} tallado  si ya se ve como está
 * @property {() => void} libera
 */

const PALO = { roughness: 0.4, metalness: 0, envMapIntensity: 1.6 };
const METAL = {
  color: cuarto(papel.base, oro.sombra),
  metalness: 1,
  roughness: 0.25,
};
const BULTO = 5;
// Lado de la pintura chica, en partes de la completa.
const CHICA = 1 / 2;
// Entre estos giros (rad/s) el dibujo pasa de quieto a barrido.
const FUNDE = [16, 60];
// El giro dibujado: cuadros por segundo y cuánto avanza el nombre en cada uno.
const CARICATURA = { cuadros: 12, paso: 0.62 };
// De quieto, 0, a barrido, 1: a dónde lo dañado ya quedó redondo, y desde dónde la
// punta gira con el dibujo.
const REDONDO = 0.7;
const A_PASOS = 0.5;
// Con la punta mala el trompo cojea al girar: cuánto (rad) en cada estado.
const COJEA = [0, 0.012, 0.06, 0.09];
const AIRE = {
  desde: 0.5,
  corre: 1.9,
  aparta: 2.3,
  // Cada cuántos cuadros descansa una línea.
  descansa: 5,
  // Radio (partes del trompo), arco, grueso (cm) y altura sobre la panza (cm).
  lineas: [
    { r: 1.24, arco: 2.2, w: 0.62, y: 0.9, color: TINTA },
    { r: 1.4, arco: 1.7, w: 0.5, y: -0.5, color: TINTAS.papel },
    { r: 1.22, arco: 1.6, w: 0.42, y: -1.5, color: TINTA },
  ],
};
const ARRIBA = new THREE.Vector3(0, 1, 0);

/** @type {(f: Forma, grupo: THREE.Group) => THREE.Mesh[]} */
const vientos = (f, grupo) =>
  AIRE.lineas.map(({ r, arco, w, y, color }) => {
    const m = new THREE.Mesh(coma(f.radio * r, arco, w), aire(color, f.radio));
    m.position.y = f.esferas[1].z - f.cm + y;
    grupo.add(m);
    return m;
  });

/**
 * Lo pintado de un trompo. Va aparte del modelo: cambiar de pieza no repinta.
 * @typedef {{ pinta: Pinta, quieto: THREE.Texture, bulto: THREE.Texture, barrido: THREE.Texture | null, traje: Traje | null }} Pintura
 *   `traje`: el de su familia, con el que se pintó
 */
/** El de siempre: sale de la semilla. @type {Pintor} */
const PATIO = {
  quieta: quietaPorPasos,
  relieve: relievePorPasos,
  gira: girando,
};
/** @type {(p: Pinta) => Pintura} */
export function pintura(p) {
  const traje = trajeDe(p);
  const { quieta, relieve: alturas, gira } = traje?.pintor ?? PATIO;
  const g = deCorrido(quieta(p));
  return {
    pinta: p,
    quieto: textura(g),
    bulto: relieve(deCorrido(alturas(p))),
    barrido: textura(gira(g, p.semilla)),
    traje,
  };
}
/** Un relieve liso: el que lo usa comparte programa con los demás.
 * @type {THREE.Texture | undefined} */
let liso;
/** La de los trompos de la caja, por pasos: chica, sin relieve y sin barrido,
 * porque están lejos y no giran.
 * @type {(p: Pinta) => Generator<void, Pintura>} */
export function* pinturaChica(p) {
  const traje = trajeDe(p);
  const g = yield* (traje?.pintor ?? PATIO).quieta(p, CHICA);
  liso ??= relieve(lienzo(1));
  return { pinta: p, quieto: textura(g), bulto: liso, barrido: null, traje };
}
/** La completa de uno que se mira de cerca, por pasos.
 * @type {(p: Pinta) => Generator<void, [THREE.Texture, THREE.Texture]>} */
export function* pinturaFina(p) {
  const pintor = trajeDe(p)?.pintor ?? PATIO;
  const quieto = textura(yield* pintor.quieta(p));
  yield;
  return [quieto, relieve(yield* pintor.relieve(p))];
}
/** @type {(p: Pintura) => void} */
export function despinta(p) {
  for (const t of [p.quieto, p.bulto, p.barrido]) t?.dispose();
}

/** `sellos`: de quién era cada pieza ganada que trae.
 * @type {(f: Forma, p: Pintura, sellos?: Sellos) => Modelo} */
export function modelo(f, p, sellos = {}) {
  const grupo = new THREE.Group();
  const cojea = new THREE.Group();
  const gira = new THREE.Group();
  grupo.add(cojea.add(gira));
  /** Qué tanto lo dañado se ve como su vuelta, de 0 a 1. Lo barrido, siempre. */
  const barre = { value: 0 };
  const redonda = { value: 1 };
  const forma = silueta(f);
  const { traje } = p;
  /** @type {(o: THREE.MeshStandardMaterialParameters) => THREE.MeshStandardMaterial} */
  const material = (o) =>
    entinta(new THREE.MeshStandardMaterial({ ...PALO, ...o }));
  const marcas = marcasDe(f, p.pinta, sellos);
  const adentro = traje?.dano.adentro ?? DE_PATIO;
  const pintado = danable(
    material({
      map: p.quieto,
      bumpMap: p.bulto,
      bumpScale: BULTO,
      ...traje?.material,
    }),
    adentro,
    barre,
  );
  const barrido = danable(
    material({
      map: p.barrido,
      ...traje?.material,
      transparent: true,
      polygonOffset: true,
      polygonOffsetFactor: -1,
    }),
    adentro,
    redonda,
  );
  const cuerpo = traje?.cuerpo(forma.cuerpo, f) ?? tornea(forma.cuerpo);
  /** @type {(g: THREE.BufferGeometry, m: THREE.Material) => THREE.Mesh} */
  const pieza = (g, m) => {
    const malla = new THREE.Mesh(g, m);
    malla.position.y = -f.cm;
    malla.castShadow = malla.receiveShadow = true;
    gira.add(malla);
    return malla;
  };
  // Una ganada se ve como el trompo del que salió (ADR 0032).
  const { semilla, colores, de = {} } = p.pinta;
  // La cabeza de una familia es parte del dibujo, y también se barre.
  const cabeza = de.cabeza ? null : (traje?.cabeza(forma.cabeza, f) ?? null);
  const tapa = cabeza
    ? pintado
    : danable(
        material(
          de.cabeza
            ? { map: esmaltaCabeza(de.cabeza) }
            : { color: TINTAS[colores.tapa] },
        ),
        DE_PATIO,
        barre,
      );
  const clavo = danable(
    material(de.punta ? { map: esmaltaPunta(de.punta) } : METAL),
    DE_METAL,
  );
  const mallas = [
    pieza(cuerpo, pintado),
    pieza(cabeza ?? tornea(forma.cabeza), tapa),
    pieza(tornea(forma.clavo), clavo),
  ];
  const filos = mallas.map((m) => delinea(m, GRUESO.trompo));
  // El sello se quema antes: lo herido se ve encima (ADR 0042).
  for (const m of new Set([pintado, barrido, tapa])) sella(m, marcas);
  const capas = [cuerpo, cabeza].flatMap((g) => (g ? pieza(g, barrido) : []));
  for (const c of capas) c.castShadow = false;
  const punta = [mallas[2], filos[2]];
  const sombra = sigue(
    new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking }),
    barre,
  );
  for (const i of [0, 1]) {
    mallas[i].customDepthMaterial = sombra;
    sigue(/** @type {THREE.Material} */ (filos[i].material), barre);
  }
  const lineas = vientos(f, grupo);
  /** @type {Golpeada | null} */
  let golpes = null;
  let cuanto = 0;
  /** Se ladea sobre lo que pisa, hacia donde va la punta.
   * @type {(k: number, a: number) => void} */
  function ladea(k, a) {
    cojea.rotation.set(k * Math.cos(a), 0, -k * Math.sin(a));
    cojea.position.set(0, f.cm, 0).applyEuler(cojea.rotation);
    cojea.position.y -= f.cm;
  }
  const eje = new THREE.Vector3();

  /** @type {Modelo["posa"]} */
  function posa(q, seg) {
    grupo.position.set(q.pos.x, q.pos.y, q.pos.z);
    eje.set(q.eje.x, q.eje.y, q.eje.z);
    grupo.quaternion.setFromUnitVectors(ARRIBA, eje);
    gira.rotation.y = q.fase;
    const k = rampa(Math.abs(q.giro), FUNDE[0], FUNDE[1]);
    const va = Math.sign(q.giro) || 1;
    const n = Math.floor(seg * CARICATURA.cuadros);
    barrido.opacity = k;
    barre.value = Math.min(1, k / REDONDO);
    const corre = va * n * CARICATURA.paso - q.fase;
    for (const c of capas) {
      c.visible = k > 0;
      c.rotation.y = corre;
    }
    const suyo = cuanto && k > A_PASOS ? corre : 0;
    for (const m of punta) m.rotation.y = suyo;
    ladea(k * cuanto, q.fase + suyo);
    lineas.forEach((l, i) => {
      l.visible = k > AIRE.desde && (n + i) % AIRE.descansa !== 0;
      l.rotation.y = va * (n * AIRE.corre + i * AIRE.aparta);
    });
  }
  return {
    grupo,
    posa,
    pon: (t, seg) =>
      posa({ pos: t.pos, eje: t.eje, fase: t.fase, giro: giro(t) }, seg),
    contorno(grueso) {
      for (const { material: m } of filos)
        if (m instanceof THREE.ShaderMaterial) m.uniforms.grueso.value = grueso;
    },
    viste(quieto, bulto) {
      pintado.map = quieto;
      pintado.bumpMap = bulto;
    },
    repinta(otra) {
      this.viste(otra.quieto, otra.bulto);
      barrido.map = otra.barrido;
      if (!cabeza && !de.cabeza)
        tapa.color.set(TINTAS[otra.pinta.colores.tapa]);
      marcas.sAbajo.value.set(otra.pinta.madera);
    },
    tallado: () => !golpes || golpes.listo(),
    raja(estados, fijo) {
      cuanto = COJEA[estados?.punta ?? 0];
      if (!estados) {
        golpes?.libera();
        golpes = null;
        return;
      }
      // Cada pieza se daña como en el trompo del que salió, y según de qué es.
      golpes ??= golpeada(
        (l) => de[l]?.semilla ?? semilla,
        {
          cuerpo: {
            molde: traje?.molde.cuerpo(forma.cuerpo, f) ?? {
              pts: forma.cuerpo,
            },
            mallas: [mallas[0], filos[0], capas[0]],
            dano: traje?.dano,
          },
          cabeza: {
            molde: (cabeza && traje?.molde.cabeza(forma.cabeza, f)) || {
              pts: forma.cabeza,
            },
            mallas: [mallas[1], filos[1], ...capas.slice(1)],
            dano: cabeza ? traje?.dano : undefined,
          },
          punta: { molde: { pts: forma.clavo }, mallas: punta },
        },
        fijo,
      );
      golpes.pon(estados);
    },
    libera() {
      golpes?.libera();
      sombra.dispose();
      grupo.traverse((o) => {
        if (!(o instanceof THREE.Mesh)) return;
        o.geometry.dispose();
        o.material.dispose();
      });
    },
  };
}
