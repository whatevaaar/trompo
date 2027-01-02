// El menú en 3D: tu trompo contra el cielo de etiqueta y la caja de Tesoros a un lado
// (ADR 0041); en el taller, solo él, en grande y a la mano (ADR 0042). Lo demás de cada
// pantalla es página, en `src/interfaz/`.
import * as THREE from "three";
import { entre, mezcla } from "../../base/num.js";
import { cielo } from "./cielo.js";
import { estrado, SOL } from "./estrado.js";
import { halo } from "./halo.js";
import { CARRETE, carrete, ladrillo, tarima } from "./repisa.js";
import { resorte } from "./resorte.js";
import { acomoda } from "./vistas.js";
/** @import { Escenario } from "../../piezas/escenarios.js" */
/** @import { Tinta } from "../../piezas/pinta.js" */
/** @import { Mirada } from "../mirador.js" */
/** @import { Acomodo } from "./vistas.js" */

/** Lo tuyo, como se pinta aquí.
 * @typedef {{ mano: string, lugar: Escenario, nombre: string, base: Tinta }} Puesto */

const RESORTE = { abre: [120, 20], golpe: [260, 13], voltea: [90, 15] };
const TROMPO = {
  escala: 1.14,
  // Lo más que mide (cm): bajo el letrero del menú y en el sol del taller.
  cabe: [10.2, 11.4],
  flota: [1.6, 0.16],
  golpe: { v: 7, sube: 1.6, chata: 0.12, estira: 0.18 },
  // Al acercarse a los Tesoros estorba.
  estorba: 0.45,
};
/** Cómo se voltea para enseñar cada parte (rad): cuánto se inclina hacia quien mira y
 * cuánto gira. El adorno va a un cuarto de vuelta del nombre. */
const ENSENA = {
  frente: [0.06, 0],
  cabeza: [0.62, 0],
  cuerpo: [0.06, 0],
  punta: [-0.5, 0],
  adorno: [0.06, Math.PI / 2],
};
/** @typedef {keyof typeof ENSENA} Parte */
// Lo que gira por cada pantalla de ancho que recorre el dedo (rad), y lo que alcanza a
// inclinarse.
const DEDO = { gira: 5, inclina: 2, tope: [-0.75, 0.9] };
// Con el taller así de abierto, lo de atrás ya no se ve.
const TAPA = 0.12;
const TESOROS = { k: 0.215, gira: 0.36, ladrillo: 0.5, barda: 16 };
const MECE = { ritmo: 0.4, cm: 0.3 };

/**
 * @param {Puesto} inicial
 * @param {THREE.Group} caja  la de Tesoros, que se asienta aquí
 * @param {boolean} calma  sin vuelos ni rebotes; la mano sí mueve
 */
export function cerillera(inicial, caja, calma) {
  const grupo = new THREE.Group();
  /** @type {(cual: number[], x?: number) => ReturnType<typeof resorte>} */
  const nuevo = ([jala, frena], x = 0) => resorte(x, jala, frena, calma);
  const abre = nuevo(RESORTE.abre);
  const golpe = nuevo(RESORTE.golpe);
  const [inclina, gira] = [nuevo(RESORTE.voltea), nuevo(RESORTE.voltea)];
  let puesto = inicial;
  let enTaller = false;
  /** @type {Acomodo} */
  let a = acomoda(1, 1);

  const fondo = cielo(inicial.base);
  const suEstrado = estrado();
  const raiz = new THREE.Group();
  /** @type {WeakMap<THREE.Object3D, (si: boolean) => void>} */
  const orillas = new WeakMap();
  const [suCarrete, suLadrillo, suTarima] = [carrete(), ladrillo(), tarima()];
  suLadrillo.rotation.y = TESOROS.ladrillo;
  caja.scale.setScalar(TESOROS.k);
  caja.rotation.y = TESOROS.gira;
  const atras = new THREE.Group().add(
    fondo.grupo,
    suCarrete,
    suLadrillo,
    suTarima,
  );
  grupo.add(atras, suEstrado.grupo, raiz, caja);

  // La orilla del que está parado, y si se ve: contra el sol de papel estorba.
  /** @type {(si: boolean) => void} */
  let orilla = () => {};
  let conOrilla = true;

  /** Lo que mide el que está parado (cm). */
  let mide = 0;
  const medio = new THREE.Vector3();
  /** @type {(o: number, seg: number) => void} */
  function mueveTrompo(o, seg) {
    const g = golpe.x;
    const { flota, golpe: q, escala } = TROMPO;
    const mece = calma ? 0 : Math.sin(seg * flota[0]) * flota[1] * o;
    const sube = Math.max(0, g) * q.sube + mece;
    const y = a.tarima + CARRETE;
    const ang = inclina.x * o;
    // En el sol va su centro, y por ahí se voltea. El más alto se achica para caber.
    const [menu, sol] = TROMPO.cabe.map((cm) => Math.min(1, cm / mide));
    const cabe = mezcla(menu, sol, o);
    const centro = (mide * cabe) / 2;
    raiz.position.set(
      0,
      y + sube + mezcla(0, SOL.alto - centro, o) + centro * (1 - Math.cos(ang)),
      -centro * Math.sin(ang),
    );
    raiz.rotation.set(ang, gira.x * o, 0);
    const k = escala * cabe;
    raiz.scale.set(k - g * q.chata, k + g * q.estira, k - g * q.chata);
    medio.set(0, y + SOL.alto, 0);
  }
  const mira = { ojo: new THREE.Vector3(), mira: new THREE.Vector3() };

  return {
    grupo,
    lejos: fondo.lejos,
    /** Lo para ahí, con su orilla de papel. `alto`: lo que mide (cm). → con qué
     * quitársela. @type {(m: THREE.Object3D, alto: number) => (si: boolean) => void} */
    para(m, alto) {
      mide = alto * TROMPO.escala;
      raiz.add(m);
      orilla = orillas.get(m) ?? halo(m);
      orillas.set(m, orilla);
      orilla(conOrilla);
      return orilla;
    },
    /** `tapa`: lo que el teléfono tapa arriba y abajo, en partes del alto; `libre`,
     * la proporción de lo que no tapa la página.
     * @type {(aspecto: number, libre: number) => void} */
    mide(aspecto, libre) {
      a = acomoda(aspecto, libre);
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
    /** @type {(q: Puesto) => void} */
    pinta(q) {
      puesto = q;
      fondo.pon(puesto.base);
    },
    /** Cambió la pantalla: en el taller y la pintura, tu trompo se queda solo.
     * @type {(p: string) => void} */
    ve(p) {
      const va = p === "taller" || p === "pintura";
      if (!va && enTaller) this.ensena("frente");
      enTaller = va;
      abre.meta = va ? 1 : 0;
    },
    /** Si ya solo se ve él. */
    solo: () => abre.x >= 1 - TAPA && enTaller,
    /** Si ya se ve como en esa pantalla. */
    llego: () => Math.abs(abre.x - abre.meta) < TAPA,
    /** Se voltea a enseñar esa parte. @type {(cual: Parte) => void} */
    ensena(cual) {
      [inclina.meta, gira.meta] = ENSENA[cual];
      // Por donde quede más cerca: las dos caras llevan nombre.
      gira.x -= Math.round((gira.x - gira.meta) / Math.PI) * Math.PI;
    },
    /** El dedo lo voltea: lo que se movió, en partes de la pantalla.
     * @type {(dx: number, dy: number) => void} */
    voltea(dx, dy) {
      const [menos, mas] = DEDO.tope;
      gira.salta(gira.x + dx * DEDO.gira);
      inclina.salta(entre(inclina.x + dy * DEDO.inclina, menos, mas));
    },
    /** Cómo está volteado (rad). */
    volteado: () => [inclina.x, gira.x],
    /** Tu trompo salta: le cambiaste algo. */
    salta() {
      if (!calma) golpe.v = TROMPO.golpe.v;
    },
    /** `cerca`: qué tanto se acercó a los Tesoros. → desde dónde se mira.
     * @type {(dt: number, seg: number, cerca: number) => Mirada} */
    avanza(dt, seg, cerca) {
      for (const r of [abre, golpe, inclina, gira]) r.avanza(dt);
      const o = entre(abre.x, 0, 1);
      mueveTrompo(o, seg);
      raiz.visible = cerca < TROMPO.estorba;
      suCarrete.visible = raiz.visible && o < TAPA;
      for (const x of [suLadrillo, caja]) x.visible = o < TAPA;
      suTarima.visible = a.tarima > 0 && o < TAPA;
      atras.visible = o < 1;
      // La barda se hace para atrás: si no, se come la esquina de la tapa.
      fondo.grupo.position.z = -cerca * TESOROS.barda;
      if (conOrilla !== o < TAPA) orilla((conOrilla = o < TAPA));
      const { cerrada, abierta } = a.miradas;
      mira.ojo.lerpVectors(cerrada.ojo, abierta.ojo, o);
      mira.mira.lerpVectors(cerrada.mira, abierta.mira, o);
      if (!calma) mira.ojo.x += Math.sin(seg * MECE.ritmo) * MECE.cm * (1 - o);
      suEstrado.pon(medio, mira.ojo, mezcla(0, o, Number(cerca < 1)));
      return mira;
    },
  };
}
/** @typedef {ReturnType<typeof cerillera>} Cerillera */
