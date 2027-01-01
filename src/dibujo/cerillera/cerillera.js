// El menú: una caja de cerillos en el suelo (ADR 0025). La funda corre a la
// derecha y deja ver tu trompo en piezas; a la izquierda, la reta. Raspar el
// cerillo es jugar. Aquí se mueve; qué se escoge y a dónde se va lo dice
// `src/interfaz/`.
import * as THREE from "three";
import { entre, rampa } from "../../base/num.js";
import { avisos } from "./avisos.js";
import { cajon } from "./cajon.js";
import { enPantalla } from "./casilla.js";
import { cielo } from "./cielo.js";
import { FUNDA, funda } from "./funda.js";
import { halo } from "./halo.js";
import { raspado } from "./raspado.js";
import {
  CARRETE,
  carrete,
  escalon,
  ficha,
  ladrillo,
  letreroTesoros,
  tarima,
} from "./repisa.js";
import { resorte } from "./resorte.js";
import { acomoda } from "./vistas.js";
/** @import { Escenario } from "../../piezas/escenarios.js" */
/** @import { Tinta } from "../../piezas/pinta.js" */
/** @import { Mirada } from "../mirador.js" */
/** @import { Bolita, Cajon as EnCajon, Devis } from "../../piezas/trofeos.js" */
/** @import { Blanco } from "./casilla.js" */
/** @import { Acomodo } from "./vistas.js" */

/** Lo escogido, como se pinta en la caja.
 * @typedef {{ punta: string, cuerpo: string, cabeza: string, mano: string, rival: string, lugar: Escenario, nombre: string, base: Tinta, va: string, cajon: EnCajon, devis: Devis, bolita: Bolita }} Puesto */
/** @typedef {"inicio" | "taller" | "paga" | "reta" | "tesoros"} Pantalla */

const { smoothstep } = THREE.MathUtils;
const RESORTE = { funda: [150, 19], golpe: [260, 13] };
/** Hacia dónde queda la funda en cada pantalla. @type {Record<Pantalla, number>} */
const LADO = { inicio: 0, taller: 1, paga: 1, reta: -1, tesoros: 0 };
const CORRE = {
  cm: 13.5,
  tope: 1.04,
  // Lo que el cajón se va para el otro lado, parado y acostado.
  cajon: [0.9, 0.27],
  // Con cuánto recorrido se queda abierta: al abrirla y al cerrarla.
  abre: 0.25,
  cierra: 0.6,
  // Lo que cuenta el vuelo del dedo (s), y lo más que empuja (1/s).
  vuelo: 0.28,
  empuja: 6,
};
/** De aquí en adelante ya se alcanza lo de adentro. */
const LLEGO = 0.6;
const INCLINA = { gira: 0.27, sube: 0.95 };
// Se asoma sola, y así se sabe que corre: cuándo empieza y cada cuánto (s).
const ASOMA = { luego: 6.5, cada: 4.2, v: 2.6 };
const TROMPO = {
  escala: 1.14,
  blanco: [-3.6, 1, 0, 3.6, 8, 0],
  cabecea: -0.32,
  flota: [1.6, 0.16],
  golpe: { v: 7, sube: 1.6, chata: 0.12, estira: 0.18 },
  // Acostado, la reta le deja el lugar.
  aparta: { x: -12.6, y: 5.4, k: 0.3 },
  // Al acercarse a los Tesoros estorba.
  estorba: 0.45,
};
// La caja se va tantito con el cerillo (partes de lo que se atora).
const CEDE = 0.05;
// La cámara se mete en la llama.
const CLAVADO = { tarda: 0.6, cuanto: 0.4 };
const TESOROS = {
  k: 0.215,
  gira: 0.36,
  ladrillo: 0.5,
  // Al acercarse, su letrero se quita.
  seVa: 0.4,
  blanco: [-14, 0, -17, 14, 12, 19],
};
const FICHA = { ladea: 0.95 };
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
  /** @type {Pantalla} */
  let pantalla = "inicio";
  /** @type {Acomodo} */
  let a = acomoda(1);

  // --- La caja de cerillos ---
  const fondo = cielo(inicial.base);
  const base = new THREE.Group();
  const mueble = new THREE.Group();
  mueble.position.z = -FUNDA.d / 2;
  const tapa = funda(inicial);
  const dentro = cajon(calma);
  dentro.pinta(inicial);
  dentro.grupo.position.y = FUNDA.g;
  const palito = raspado(calma);
  mueble.add(tapa.grupo);
  const avisa = avisos(tapa.grupo);
  avisa.espera(inicial.devis);
  base.add(mueble);

  // --- Lo que la rodea ---
  const raiz = new THREE.Group();
  /** @type {WeakMap<THREE.Object3D, (si: boolean) => void>} */
  const orillas = new WeakMap();
  const [suCarrete, suLadrillo, suEscalon] = [carrete(), ladrillo(), escalon()];
  const suTarima = tarima();
  suLadrillo.rotation.y = TESOROS.ladrillo;
  const fichas = {
    sonido: ficha("sonido", calma),
    vibra: ficha("vibra", calma),
  };
  const dice = letreroTesoros(TESOROS.k);
  caja.scale.setScalar(TESOROS.k);
  caja.rotation.y = TESOROS.gira;
  caja.add(dice);
  for (const f of Object.values(fichas)) f.grupo.rotation.x = FICHA.ladea;
  grupo.add(
    fondo.grupo,
    base,
    raiz,
    suCarrete,
    suLadrillo,
    suEscalon,
    suTarima,
    fichas.sonido.grupo,
    fichas.vibra.grupo,
    caja,
  );
  if (!("vibrate" in navigator)) fichas.vibra.grupo.visible = false;

  // --- Lo que se toca ---
  const { w, h, d } = FUNDA;
  /** @type {(...caja: number[]) => Blanco} */
  const deFunda = (...caja) => ({ de: tapa.grupo, caja });
  const T = TROMPO.blanco;
  /** @type {Record<string, Blanco>} */
  const blancos = {
    echa: { de: raiz, caja: T },
    "a-tesoros": { de: caja, caja: TESOROS.blanco },
    "a-taller": deFunda(-w / 2, h, -d / 2, 0, h, d / 2),
    "a-reta": deFunda(0, h, -d / 2, w / 2, h, d / 2),
    jugar: deFunda(-w / 2, 0, d / 2, w / 2, h, d / 2),
    llama: { de: palito.fuego, caja: [0, 0, 0, 0, 0, 0] },
    "cierra-taller": deFunda(-w / 2, 0, -d / 2, w / 2, h, d / 2),
    "cierra-reta": deFunda(-w / 2, 0, -d / 2, w / 2, h, d / 2),
    entrale: dentro.solapa,
    aviso: dentro.aviso,
    sonido: fichas.sonido.blanco,
    vibra: fichas.vibra.blanco,
  };
  /** @type {(clave: string) => Blanco | undefined} */
  const blancoDe = (clave) =>
    blancos[clave] ??
    dentro.blanco(clave) ??
    dentro.casillas().find((c) => c.clave === clave)?.blanco;

  let asoma = ASOMA.luego;
  let lado = 1;
  /** @type {(dt: number) => void} */
  function seAsoma(dt) {
    const quieta = pantalla === "inicio" && !corre.mano && !palito.prendido();
    if (calma || !quieta) return;
    asoma -= dt;
    if (asoma > 0) return;
    asoma = ASOMA.cada;
    corre.v += lado * ASOMA.v;
    lado *= -1;
  }
  /** @type {(o: number, seg: number) => void} */
  function mueveTrompo(o, seg) {
    const g = golpe.x;
    const { aparta, flota, golpe: q } = TROMPO;
    const aire = a.acostado && corre.x < 0 ? o : 0;
    const mece = calma ? 0 : Math.sin(seg * flota[0]) * flota[1] * o;
    raiz.position.set(
      aparta.x * aire,
      a.tarima +
        CARRETE +
        a.alza * o +
        aparta.y * aire +
        Math.max(0, g) * q.sube +
        mece,
      0,
    );
    raiz.rotation.x = TROMPO.cabecea * o;
    const k = TROMPO.escala + a.crece * o - aparta.k * aire;
    raiz.scale.set(k - g * q.chata, k + g * q.estira, k - g * q.chata);
  }
  /** @type {(dt: number, seg: number) => void} */
  function mueveFosforo(dt, seg) {
    const {
      de,
      w: ancho,
      h: alto,
    } = corre.x < -1 / 2 ? dentro.lija : tapa.lija;
    if (palito.grupo.parent !== de) de.add(palito.grupo);
    palito.en(ancho, alto);
    palito.grupo.visible = corre.x < 1 / 2;
    palito.avanza(dt, seg);
  }
  /** Si la abren antes de que esté armada, se acaba de una vez. */
  function completa() {
    while (dentro.arma());
  }
  const mira = { ojo: new THREE.Vector3(), mira: new THREE.Vector3() };
  const v = new THREE.Vector3();
  const abierto = () => smoothstep(Math.abs(corre.x), 0, 1);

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
    /** Un paso de lo que falta por armar. → si queda algo. */
    arma: dentro.arma,
    cajon: dentro.grupo,
    /** `tapa`: lo que el teléfono tapa arriba y abajo, en partes del alto.
     * @type {(aspecto: number, tapa: number[]) => void} */
    mide(aspecto, tapa) {
      a = acomoda(aspecto, tapa);
      base.position.set(...a.base);
      suTarima.visible = a.tarima > 0;
      suCarrete.position.y = fondo.grupo.position.y = a.tarima;
      suLadrillo.position.set(...a.ladrillo);
      suEscalon.position.set(...a.escalon);
      caja.position.set(...a.tesoros);
      caja.updateMatrixWorld();
      fichas.sonido.grupo.position.set(...a.fichas[0]);
      fichas.vibra.grupo.position.set(...a.fichas[1]);
    },
    acostado: () => a.acostado,
    /** A qué altura va el letrero (cm). */
    letrero: () => fondo.letrero() + a.tarima,
    /** Pinta en la caja lo que cambió. @type {(q: Puesto) => void} */
    pinta(q) {
      const antes = puesto;
      puesto = q;
      dentro.pinta(q);
      avisa.espera(q.devis);
      fondo.pon(q.base);
      const deTapa = /** @type {const} */ ([
        "punta",
        "cuerpo",
        "cabeza",
        "lugar",
      ]);
      if (deTapa.some((k) => q[k] !== antes[k])) tapa.pinta(q);
    },
    /** @type {(cual: "sonido" | "vibra", si: boolean) => void} */
    voltea: (cual, si) => fichas[cual].pon(si),
    /** @type {(p: Pantalla) => void} */
    ve(p) {
      const antes = pantalla;
      pantalla = p;
      if (LADO[p]) completa();
      if (p === "taller" && !LADO[antes]) dentro.abre();
      asoma = ASOMA.luego;
      corre.meta = LADO[p];
    },
    /** Dónde quedan las piezas ganadas. @type {(si: boolean) => void} */
    senala(si) {
      avisa.senala(si);
      if (si && !calma) corre.v += ASOMA.v;
    },
    /** Tu trompo salta: le cambiaste algo. */
    salta() {
      if (!calma) golpe.v = TROMPO.golpe.v;
    },
    /** @type {(clave: string) => void} */
    brinca(clave) {
      dentro
        .casillas()
        .find((c) => c.clave === clave)
        ?.brinca();
    },
    /** Las hileras que no caben, por su lugar: el dedo las recorre como a la
     * funda. Con el teclado, se asoma la que tiene el foco. */
    hilera: dentro.hilera(() => a.ancho),
    /** El dedo trae la funda: lo que lleva recorrido (partes del ancho de la
     * pantalla). @type {(dx: number) => void} */
    lleva(dx) {
      const de = LADO[pantalla];
      const x = de + (dx * a.ancho) / CORRE.cm;
      completa();
      corre.mano = true;
      corre.x = entre(x, de > 0 ? 0 : -CORRE.tope, de < 0 ? 0 : CORRE.tope);
    },
    /** La suelta con ese vuelo. → en qué pantalla queda.
     * @type {(vx: number) => Pantalla} */
    suelta(vx) {
      const vuelo = (vx * a.ancho) / CORRE.cm;
      corre.mano = false;
      if (!calma) corre.v = entre(vuelo, -CORRE.empuja, CORRE.empuja);
      corre.meta = LADO[pantalla];
      const va = corre.x + vuelo * CORRE.vuelo;
      const pide = LADO[pantalla] ? CORRE.cierra : CORRE.abre;
      if (Math.abs(va) < pide) return "inicio";
      return va > 0 ? "taller" : "reta";
    },
    /** El cerillo: lo que hace el dedo con él, y lo que pasa. */
    cerillo: {
      toma: palito.toma.bind(palito),
      lleva: palito.lleva,
      suelta: palito.suelta,
      brinca: palito.brinca,
      prende: palito.prende,
      apaga: palito.apaga,
      sabe: palito.sabe,
      roce: palito.roce,
      ganas: palito.ganas,
      /** Hace cuánto prendió (s), o 0. */
      prendido: palito.prendido,
      /** @type {(f: () => void) => void} */
      alPrender: (f) =>
        palito.alPrender(() => {
          if (!calma) golpe.v = TROMPO.golpe.v;
          f();
        }),
    },
    /** Si ya se alcanza lo de esa pantalla. @type {(p: string) => boolean} */
    llego: (p) =>
      p === "inicio"
        ? Math.abs(corre.x) < LLEGO
        : corre.x * LADO[/** @type {Pantalla} */ (p)] > LLEGO,
    /** Dónde se ve algo (px), o nada si no está a la vista.
     * @type {(clave: string, cam: THREE.Camera, w: number, h: number) => { x: number, y: number, w: number, h: number } | null} */
    marco(clave, cam, w, h) {
      const b = blancoDe(clave);
      const enRepisa = clave in fichas;
      if (
        !b?.de.visible ||
        (enRepisa && a.acostado && Math.abs(corre.x) > LLEGO / 2)
      )
        return null;
      return enPantalla(b, cam, w, h);
    },
    /** `cerca`: qué tanto se acercó a los Tesoros. → desde dónde se mira.
     * @type {(dt: number, seg: number, cerca: number) => Mirada} */
    avanza(dt, seg, cerca) {
      seAsoma(dt);
      corre.avanza(dt);
      golpe.avanza(dt);
      const o = abierto();
      const [parado, acostado] = CORRE.cajon;
      const lejos = a.acostado ? acostado : parado;
      tapa.grupo.position.x = corre.x * CORRE.cm;
      mueble.position.x = palito.jala() * CEDE;
      dentro.grupo.position.x = -Math.sign(corre.x) * lejos * o;
      // Cerrada, el cajón sale de la escena: así no cuesta nada.
      if (Math.abs(corre.x) > 1 / MS) mueble.add(dentro.grupo);
      else dentro.grupo.removeFromParent();
      dentro.avanza(corre.x, dt, seg);
      base.rotation.x = INCLINA.gira * o;
      mueble.position.y = INCLINA.sube * o;
      fondo.alza(a.sube * o);
      mueveTrompo(o, seg);
      raiz.visible = cerca < TROMPO.estorba;
      dice.visible = cerca < TESOROS.seVa;
      for (const f of Object.values(fichas)) f.avanza(dt);
      mueveFosforo(dt, seg);
      const { cerrada, abierta: normal, reta } = a.miradas;
      const abierta = corre.x < 0 && puesto.bolita.hay ? reta : normal;
      mira.ojo.lerpVectors(cerrada.ojo, abierta.ojo, o);
      mira.mira.lerpVectors(cerrada.mira, abierta.mira, o);
      if (!calma) mira.ojo.x += Math.sin(seg * MECE.ritmo) * MECE.cm * (1 - o);
      const arde = palito.prendido();
      if (arde && !calma) {
        const k = rampa(arde, 0, CLAVADO.tarda);
        palito.fuego.getWorldPosition(v);
        mira.ojo.lerp(v, CLAVADO.cuanto * k * k);
      }
      return mira;
    },
  };
}
/** @typedef {ReturnType<typeof cerillera>} Cerillera */
