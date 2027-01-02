// La apertura en 3D (ADR 0044), con la misma luz, tinta y trama de la cuadra: el paquete en
// tu puerta, lo que trae adentro y el camión. Qué sigue lo dice la página; aquí se ve.
import * as THREE from "three";
import { entre, mezcla, rampa } from "../../base/num.js";
import { armar } from "../../piezas/catalogo.js";
import { SIEMPRE } from "../../piezas/juego.js";
import { paraDibujar } from "../../piezas/pintado.js";
import { RENEGADO } from "../../piezas/renegado.js";
import { despinta, modelo, pintura } from "../modelo.js";
import { tarde } from "../tarde.js";
import { camion } from "./camion.js";
import { suelta } from "./hechura.js";
import { paquete } from "./paquete.js";
import { polvo } from "./polvo.js";
import { puerta } from "./puerta.js";
/** @import { Funcion } from "../escena.js" */

/** @typedef {"puerta" | "mecate" | "carta" | "renegado" | "falta" | "camion"} Toma */
/** Qué se ve: a dónde se mira, desde qué tan arriba y de qué lado (rad), y medio ancho y
 * medio alto de lo que tiene que caber (cm).
 * @typedef {{ en: number[], sube: number, lado: number, cabe: number[] }} Encuadre */
/** @type {Record<Toma, Encuadre>} */
const TOMAS = {
  puerta: { en: [0, 9.5, 0], sube: 0.4, lado: 0.1, cabe: [14.5, 23] },
  mecate: { en: [0.4, 6.4, 2], sube: 0.72, lado: 0.08, cabe: [9, 13.5] },
  carta: { en: [0, 7, 0.6], sube: 1.05, lado: 0, cabe: [8.5, 11] },
  renegado: { en: [0, 27, 0], sube: 0.06, lado: 0, cabe: [4.3, 7.4] },
  falta: { en: [0.3, 4.4, 0.9], sube: 1.2, lado: 0.06, cabe: [8, 11.5] },
  camion: { en: [0, 14, 0], sube: 0.02, lado: 0, cabe: [14.6, 26] },
};
const CAMARA = { campo: 30, ritmo: 3.4, baja: 0.045, fondo: 400, quieta: 0.02 };
const LUZ = { puerta: 34, camion: 44 };
/** El camión está en otro lado: de la puerta no se alcanza a ver. */
const LEJOS = 600;
/** Qué tan afuera de la ventana alumbra el sol. */
const CALLE = -12;
const PAQUETE = { en: [0, 0.5, 2.2], gira: 0.12 };
const VELOZ = { abre: 0.85, saca: 1.5, sube: 1.1, limpia: 2.6, prende: 1.9 };
/** En qué parte de prender ya arde del todo. */
const ARDE = 0.6;
const TROMPO = {
  // Dentro de la caja, en el aire y, ya visto, recostado en el tapete.
  dentro: [0, 5.2, 0],
  arriba: [0, 27, 0],
  fuera: [-10.6, 3.1, 7],
  eje: [-0.75, 0.62, 0.35],
  radio: 3.5,
  flota: [0.13, 1.3],
  sigue: 9,
  mira: -Math.PI / 2,
};
const SENTADO = { en: [6.6, 3, 4.6], eje: [0.24, 1, 0.1], fase: -1.5 };
const ARRIBA = { x: 0, y: 1, z: 0 };

/** @type {(k: number) => number} */
const suave = (k) => (1 - Math.cos(Math.PI * k)) / 2;
/** @type {(p: number[]) => { x: number, y: number, z: number }} */
const punto = ([x, y, z]) => ({ x, y, z });

/** @type {(calma: boolean) => (render: THREE.WebGLRenderer) => Teatro} */
export const teatro = (calma) => (render) => arma(render, calma);

/**
 * @typedef {object} Papel  lo que la página le pide
 * @property {(t: Toma) => void} toma
 * @property {(k: number) => void} jala  el mecate, de 0 a 1
 * @property {() => void} abre
 * @property {() => void} saca  la carta
 * @property {(x: number, y: number) => number} frota  → qué parte ya está limpia
 * @property {() => boolean} listo  si ya se puede limpiar
 * @property {() => void} limpio
 * @property {(k: number) => void} gira  a qué parte de la vuelta
 * @property {(x: number) => void} raspa  de -1 a 1
 * @property {() => void} prende
 * @property {(k: number) => void} viaja  qué parte del camino lleva
 * @typedef {Funcion & Papel} Teatro
 */
/** @type {(render: THREE.WebGLRenderer, calma: boolean) => Teatro} */
function arma(render, calma) {
  const escena = new THREE.Scene();
  const luz = tarde(render, escena);
  const cam = new THREE.PerspectiveCamera(CAMARA.campo, 1, 1, CAMARA.fondo);
  const casa = puerta();
  const caja = paquete();
  caja.grupo.position.fromArray(PAQUETE.en);
  caja.grupo.rotation.y = PAQUETE.gira;
  const viaje = camion();
  viaje.grupo.position.x = LEJOS;
  const piel = pintura(paraDibujar(RENEGADO));
  const m = modelo(armar(SIEMPRE), piel);
  const sucio = polvo(m.grupo);
  escena.add(casa, caja.grupo, viaje.grupo, m.grupo);

  /** @type {Toma} */
  let cual = "puerta";
  let aspecto = 1;
  /** Lo que va cambiando: en cuánto está y a cuánto va, de 0 a 1. */
  const va = {
    abre: { k: 0, a: 0, v: VELOZ.abre },
    saca: { k: 0, a: 0, v: VELOZ.saca },
    sube: { k: 0, a: 0, v: VELOZ.sube },
    limpia: { k: 0, a: 0, v: VELOZ.limpia },
    prende: { k: 0, a: 0, v: VELOZ.prende },
  };
  let [fase, quiere] = [0, 0];
  let camino = 0;
  let raspa = 0;
  let cayo = false;
  const aqui = {
    en: new THREE.Vector3(),
    sube: 0,
    lado: 0,
    lejos: 0,
  };
  /** A dónde va la cámara. @type {(t: Toma) => typeof aqui} */
  function meta(t) {
    const { en, sube, lado, cabe } = TOMAS[t];
    const medio = Math.tan((CAMARA.campo * Math.PI) / 360);
    const p = new THREE.Vector3().fromArray(en);
    if (t === "camion") p.x += LEJOS;
    return {
      en: p,
      sube,
      lado,
      lejos: Math.max(cabe[0] / (medio * aspecto), cabe[1] / medio),
    };
  }
  function mira() {
    const { en, sube, lado, lejos } = aqui;
    const plano = Math.cos(sube) * lejos;
    cam.position.set(
      en.x + Math.sin(lado) * plano,
      en.y + Math.sin(sube) * lejos,
      en.z + Math.cos(lado) * plano,
    );
    cam.lookAt(en);
  }
  function salta() {
    const t = meta(cual);
    aqui.en.copy(t.en);
    Object.assign(aqui, { sube: t.sube, lado: t.lado, lejos: t.lejos });
    mira();
  }
  function ilumina() {
    const fuera = cual === "camion";
    luz.modo(
      "mesa",
      { x: fuera ? LEJOS : 0, z: fuera ? CALLE : 0 },
      fuera ? LUZ.camion : LUZ.puerta,
    );
    casa.visible = caja.grupo.visible = !fuera;
    viaje.grupo.visible = fuera;
  }
  /** @type {(seg: number) => void} */
  function ponTrompo(seg) {
    if (cual === "camion") {
      const { x, y, z } = punto(SENTADO.en);
      const e = punto(SENTADO.eje);
      const n = Math.hypot(e.x, e.y, e.z);
      m.posa(
        {
          pos: { x: x + LEJOS, y, z },
          eje: { x: e.x / n, y: e.y / n, z: e.z / n },
          fase: SENTADO.fase,
          giro: 0,
        },
        seg,
      );
      return;
    }
    const acostado = cual === "falta";
    const k = suave(va.sube.k);
    const [a, b] = [TROMPO.dentro, TROMPO.arriba];
    const flota = calma
      ? 0
      : Math.sin(seg * TROMPO.flota[1]) * TROMPO.flota[0] * k;
    const p = acostado
      ? punto(TROMPO.fuera)
      : punto(a.map((v, i) => mezcla(v, b[i], k) + (i === 1 ? flota : 0)));
    const e = acostado ? punto(TROMPO.eje) : ARRIBA;
    const n = Math.hypot(e.x, e.y, e.z);
    m.posa(
      {
        pos: p,
        eje: { x: e.x / n, y: e.y / n, z: e.z / n },
        fase: TROMPO.mira + fase * 2 * Math.PI,
        giro: 0,
      },
      seg,
    );
  }
  const tam = new THREE.Vector2();
  ilumina();
  return {
    mide(a) {
      aspecto = cam.aspect = a;
      const alto = 1000;
      cam.setViewOffset(alto * a, alto, 0, alto * CAMARA.baja, alto * a, alto);
      salta();
    },
    toma(t) {
      const corte = t === "camion" || cual === "camion";
      cual = t;
      ilumina();
      if (t === "renegado") va.sube.a = 1;
      if (corte || calma) salta();
    },
    jala: caja.jala,
    abre() {
      va.abre.a = 1;
    },
    saca() {
      va.saca.a = 1;
    },
    frota(x, y) {
      if (!cayo) return 0;
      render.getDrawingBufferSize(tam);
      return sucio.frota(x, y, tam.x, tam.y);
    },
    listo: () => cayo,
    limpio() {
      va.limpia.a = 1;
    },
    gira(k) {
      quiere = k;
    },
    raspa(x) {
      raspa = x;
    },
    prende() {
      va.prende.a = 1;
    },
    viaja(k) {
      camino = k;
    },
    avanza(dt, seg) {
      for (const q of Object.values(va))
        q.k = calma ? q.a : Math.min(q.a, q.k + dt * q.v);
      caja.abre(va.abre.k);
      caja.saca(va.saca.k);
      // Con todo y su inercia, por el lado más corto.
      fase += (quiere - fase) * (calma ? 1 : 1 - Math.exp(-TROMPO.sigue * dt));
      const t = meta(cual);
      const k = calma ? 1 : 1 - Math.exp(-CAMARA.ritmo * dt);
      aqui.en.lerp(t.en, k);
      aqui.sube = mezcla(aqui.sube, t.sube, k);
      aqui.lado = mezcla(aqui.lado, t.lado, k);
      aqui.lejos = mezcla(aqui.lejos, t.lejos, k);
      mira();
      ponTrompo(cayo && va.limpia.k < 1 ? 0 : seg);
      cam.updateMatrixWorld();
      // Cuando ya no se mueve, se busca dónde quedó en la pantalla.
      const quieta =
        cual === "renegado" &&
        va.sube.k === 1 &&
        aqui.en.distanceTo(t.en) < CAMARA.quieta;
      if (quieta && !cayo) {
        cayo = true;
        ponTrompo(0);
        m.grupo.updateMatrixWorld(true);
        render.getDrawingBufferSize(tam);
        sucio.cae(cam, m.grupo.position, TROMPO.radio, tam.x, tam.y);
      }
      sucio.queda(1 - va.limpia.k);
      if (cual === "falta") caja.cerillos.raspa(raspa);
      caja.cerillos.arde(rampa(va.prende.k, 0, ARDE), seg, cam.quaternion);
      if (cual === "camion") viaje.avanza(entre(camino, 0, 1), seg);
      luz.mece(seg);
      render.render(escena, cam);
    },
    suelta() {
      sucio.suelta();
      caja.cerillos.suelta();
      m.grupo.removeFromParent();
      m.libera();
      despinta(piel);
      suelta(escena);
      escena.environment?.dispose();
    },
  };
}
