// El menú en 3D: tu trompo contra el cielo de etiqueta, la caja de Tesoros a un lado
// y, al abrir el taller, la caja de cerillos con sus piezas (ADR 0025 y 0041). Lo
// demás de cada pantalla es página, en `src/interfaz/`.
import * as THREE from "three";
import { entre } from "../../base/num.js";
import { cargaGubia } from "../dano.js";
import { enPantalla } from "./casilla.js";
import { cielo } from "./cielo.js";
import { FUNDA, funda } from "./funda.js";
import { halo } from "./halo.js";
import { CARRETE, carrete, ladrillo, tarima } from "./repisa.js";
import { resorte } from "./resorte.js";
import { acomoda } from "./vistas.js";
/** @import { Lugar } from "../../piezas/catalogo.js" */
/** @import { Ejemplar } from "../../piezas/coleccion.js" */
/** @import { Escenario } from "../../piezas/escenarios.js" */
/** @import { Tinta } from "../../piezas/pinta.js" */
/** @import { Mirada } from "../mirador.js" */
/** @import { Cajon, Recorre } from "./cajon.js" */
/** @import { Blanco } from "./casilla.js" */
/** @import { Acomodo } from "./vistas.js" */

/** @typedef {object} EnCajon  lo que se ve en el cajón del taller
 * @property {Record<Lugar, string>} puestas  el modelo de la de siempre, o el número
 *   de la ganada
 * @property {Record<Lugar, string[]>} iniciales  las de siempre que tienes
 * @property {Ejemplar[]} ganadas
 * @property {Ejemplar | null} mirada  la que tocaste
 * @property {string} dice  lo que hay que saber, en pocas palabras */
/** Lo tuyo, como se pinta aquí.
 * @typedef {{ mano: string, lugar: Escenario, nombre: string, base: Tinta, cajon: EnCajon }} Puesto */

const { smoothstep } = THREE.MathUtils;
const RESORTE = { funda: [150, 19], golpe: [260, 13] };
const CORRE = {
  cm: 13.5,
  tope: 1.04,
  // Lo que el cajón se va para el otro lado, parado y acostado.
  cajon: [0.9, 0.27],
  // Con cuánto recorrido se queda abierta.
  cierra: 0.6,
  // Lo que cuenta el vuelo del dedo (s), y lo más que empuja (1/s).
  vuelo: 0.28,
  empuja: 6,
  // Cerrada no está: sube desde así de abajo (cm) y llega antes de abrirse.
  hondo: 16,
  llega: 0.7,
};
/** De aquí en adelante ya se alcanza lo de adentro. */
const LLEGO = 0.6;
const INCLINA = { gira: 0.27, sube: 0.95 };
const TROMPO = {
  escala: 1.14,
  blanco: [-3.6, 1, 0, 3.6, 8, 0],
  cabecea: -0.32,
  flota: [1.6, 0.16],
  golpe: { v: 7, sube: 1.6, chata: 0.12, estira: 0.18 },
  // Al acercarse a los Tesoros estorba.
  estorba: 0.45,
};
const TESOROS = { k: 0.215, gira: 0.36, ladrillo: 0.5 };
const MECE = { ritmo: 0.4, cm: 0.3 };
const MS = 1000;

/**
 * @param {Puesto} inicial
 * @param {THREE.Group} caja  la de Tesoros, que se asienta aquí
 * @param {boolean} calma  sin vuelos ni rebotes; la mano sí mueve
 */
export function cerillera(inicial, caja, calma) {
  const grupo = new THREE.Group();
  /** @type {(cual: number[]) => ReturnType<typeof resorte>} */
  const nuevo = ([jala, frena]) => resorte(0, jala, frena, calma);
  const corre = nuevo(RESORTE.funda);
  const golpe = nuevo(RESORTE.golpe);
  let puesto = inicial;
  let enTaller = false;
  /** @type {Acomodo} */
  let a = acomoda(1, 1);

  const fondo = cielo(inicial.base);
  const base = new THREE.Group();
  const mueble = new THREE.Group();
  mueble.position.z = -FUNDA.d / 2;
  const tapa = funda(inicial.lugar);
  mueble.add(tapa.grupo);
  base.add(mueble);

  const raiz = new THREE.Group();
  /** @type {WeakMap<THREE.Object3D, (si: boolean) => void>} */
  const orillas = new WeakMap();
  const [suCarrete, suLadrillo, suTarima] = [carrete(), ladrillo(), tarima()];
  suLadrillo.rotation.y = TESOROS.ladrillo;
  caja.scale.setScalar(TESOROS.k);
  caja.rotation.y = TESOROS.gira;
  grupo.add(fondo.grupo, base, raiz, suCarrete, suLadrillo, suTarima, caja);

  // --- Lo que se toca ---
  const { w, h, d } = FUNDA;
  /** @type {Record<string, Blanco>} */
  const blancos = {
    echa: { de: raiz, caja: TROMPO.blanco },
    "cierra-taller": {
      de: tapa.grupo,
      caja: [-w / 2, 0, -d / 2, w / 2, h, d / 2],
    },
  };
  /** El cajón con las piezas: baja aparte (ADR 0041). @type {Cajon | null} */
  let dentro = null;
  /** Lo trae, si no está. */
  async function trae() {
    // Con lo que talla, que sus piezas dañadas ya salgan así (ADR 0030).
    const [{ cajon }] = await Promise.all([import("./cajon.js"), cargaGubia()]);
    if (dentro) return;
    dentro = cajon(puesto, calma);
    dentro.pinta(puesto);
    dentro.grupo.position.y = FUNDA.g;
    mueble.add(dentro.grupo);
    if (enTaller) abre(dentro);
  }
  /** Si la abren antes de que esté armada, se acaba de una vez.
   * @type {(d: Cajon) => void} */
  function abre(d) {
    let falta = true;
    while (falta) falta = d.arma();
    d.abre();
  }
  // Con el dedo encima nunca falta; con el teclado, puede ir llegando.
  const hilera = () => dentro?.hilera(() => a.ancho);
  /** @type {Recorre} */
  const hileras = {
    lleva: (cual, dx) => hilera()?.lleva(cual, dx),
    suelta: (cual, vx) => hilera()?.suelta(cual, vx),
    asoma: (clave) => hilera()?.asoma(clave),
    ganadas: () => hilera()?.ganadas() ?? { pintadas: false, vivas: [] },
  };
  /** @type {(clave: string) => Blanco | undefined} */
  const blancoDe = (clave) =>
    blancos[clave] ??
    dentro?.blanco(clave) ??
    dentro?.casillas().find((c) => c.clave === clave)?.blanco;

  /** @type {(o: number, seg: number) => void} */
  function mueveTrompo(o, seg) {
    const g = golpe.x;
    const { flota, golpe: q } = TROMPO;
    const mece = calma ? 0 : Math.sin(seg * flota[0]) * flota[1] * o;
    const sube = a.alza * o + Math.max(0, g) * q.sube + mece;
    raiz.position.set(0, a.tarima + CARRETE + sube, 0);
    raiz.rotation.x = TROMPO.cabecea * o;
    const k = TROMPO.escala + a.crece * o;
    raiz.scale.set(k - g * q.chata, k + g * q.estira, k - g * q.chata);
  }
  const mira = { ojo: new THREE.Vector3(), mira: new THREE.Vector3() };
  const abierto = () => smoothstep(corre.x, 0, 1);

  return {
    grupo,
    lejos: fondo.lejos,
    /** Lo para ahí, con su orilla de papel. → con qué quitársela.
     * @type {(m: THREE.Object3D) => (si: boolean) => void} */
    para(m) {
      raiz.add(m);
      const orilla = orillas.get(m) ?? halo(m);
      orillas.set(m, orilla);
      orilla(true);
      return orilla;
    },
    trae,
    /** Si ya llegó el cajón. */
    hayCajon: () => !!dentro,
    /** Un paso de lo que falta por armar. → si queda algo. */
    arma: () => !!dentro?.arma(),
    cajon: mueble,
    /** `tapa`: lo que el teléfono tapa arriba y abajo, en partes del alto; `libre`,
     * la proporción de lo que no tapa la página.
     * @type {(aspecto: number, libre: number, tapa: number[]) => void} */
    mide(aspecto, libre, tapa) {
      a = acomoda(aspecto, libre, tapa);
      base.position.set(...a.base);
      suTarima.visible = a.tarima > 0;
      suCarrete.position.y = fondo.grupo.position.y = a.tarima;
      suLadrillo.position.set(...a.ladrillo);
      caja.position.set(...a.tesoros);
      caja.updateMatrixWorld();
    },
    acostado: () => a.acostado,
    /** A qué altura va el letrero (cm). */
    letrero: () => fondo.letrero() + a.tarima,
    /** El cielo de fiesta: cuando se estrena un trompo. @type {(si: boolean) => void} */
    fiesta: fondo.fiesta,
    /** Pinta en la caja lo que cambió. @type {(q: Puesto) => void} */
    pinta(q) {
      const antes = puesto;
      puesto = q;
      dentro?.pinta(q);
      fondo.pon(q.base);
      if (q.lugar !== antes.lugar) tapa.pinta(q.lugar);
    },
    /** Abre el taller, o lo cierra. @type {(p: string) => void} */
    ve(p) {
      const va = p === "taller";
      if (va && !enTaller)
        if (dentro) abre(dentro);
        else void trae().catch(() => {});
      enTaller = va;
      corre.meta = va ? 1 : 0;
    },
    /** Tu trompo salta: le cambiaste algo. */
    salta() {
      if (!calma) golpe.v = TROMPO.golpe.v;
    },
    /** @type {(clave: string) => void} */
    brinca(clave) {
      dentro
        ?.casillas()
        .find((c) => c.clave === clave)
        ?.brinca();
    },
    /** Las hileras que no caben, por su lugar: el dedo las recorre como a la
     * funda. Con el teclado, se asoma la que tiene el foco. */
    hilera: hileras,
    /** El dedo trae la funda: lo que lleva recorrido (partes del ancho de la
     * pantalla). @type {(dx: number) => void} */
    lleva(dx) {
      corre.mano = true;
      corre.x = entre(1 + (dx * a.ancho) / CORRE.cm, 0, CORRE.tope);
    },
    /** La suelta con ese vuelo. → si se queda abierta.
     * @type {(vx: number) => boolean} */
    suelta(vx) {
      const vuelo = (vx * a.ancho) / CORRE.cm;
      corre.mano = false;
      if (!calma) corre.v = entre(vuelo, -CORRE.empuja, CORRE.empuja);
      corre.meta = 1;
      return corre.x + vuelo * CORRE.vuelo >= CORRE.cierra;
    },
    /** Si ya se alcanza lo de esa pantalla. @type {(p: string) => boolean} */
    llego: (p) => (p === "taller" ? corre.x > LLEGO : corre.x < LLEGO),
    /** Dónde se ve algo (px), o nada si no está a la vista.
     * @type {(clave: string, cam: THREE.Camera, w: number, h: number) => { x: number, y: number, w: number, h: number } | null} */
    marco(clave, cam, w, h) {
      const b = blancoDe(clave);
      return b?.de.visible ? enPantalla(b, cam, w, h) : null;
    },
    /** `cerca`: qué tanto se acercó a los Tesoros. → desde dónde se mira.
     * @type {(dt: number, seg: number, cerca: number) => Mirada} */
    avanza(dt, seg, cerca) {
      corre.avanza(dt);
      golpe.avanza(dt);
      const o = abierto();
      const [parado, acostado] = CORRE.cajon;
      tapa.grupo.position.x = corre.x * CORRE.cm;
      if (dentro) {
        dentro.grupo.position.x = -(a.acostado ? acostado : parado) * o;
        dentro.avanza(corre.x, dt, seg);
      }
      // Cerrada no se ve: así no cuesta nada.
      mueble.visible = corre.x > 1 / MS;
      base.rotation.x = INCLINA.gira * o;
      const llega = 1 - smoothstep(corre.x / CORRE.llega, 0, 1);
      mueble.position.y = INCLINA.sube * o - CORRE.hondo * llega;
      fondo.alza(a.sube * o);
      mueveTrompo(o, seg);
      raiz.visible = suCarrete.visible = cerca < TROMPO.estorba;
      const { cerrada, abierta } = a.miradas;
      mira.ojo.lerpVectors(cerrada.ojo, abierta.ojo, o);
      mira.mira.lerpVectors(cerrada.mira, abierta.mira, o);
      if (!calma) mira.ojo.x += Math.sin(seg * MECE.ritmo) * MECE.cm * (1 - o);
      return mira;
    },
  };
}
/** @typedef {ReturnType<typeof cerillera>} Cerillera */
