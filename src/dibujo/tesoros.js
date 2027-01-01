// La caja de los tesoros en el patio (ADR 0021): los trompos recostados en su
// lugar, en la mano o de cerca. Cada uno persigue su sitio con un resorte, y
// así todo se puede interrumpir.
import * as THREE from "three";
import { entre, lista } from "../base/num.js";
import { armados, armar, nombre } from "../piezas/catalogo.js";
import { pinta as pintaDe } from "../piezas/pinta.js";
import { estuche } from "./estuche.js";
import { mirador } from "./mirador.js";
import { brinca, descansa, nace, pasa, persigue, quieto } from "./ejemplar.js";
import { tapa as tapaDe } from "./tapa.js";
import { tino } from "./tino.js";
import { velo } from "./velo.js";
import { pinturero } from "./pinturero.js";
/** @import { Armado } from "../piezas/catalogo.js" */
/** @import { Estados } from "./dano.js" */
/** @import { Pinta } from "../piezas/pinta.js" */
/** @import { Pieza } from "./ejemplar.js" */
/** @import { Mirada } from "./mirador.js" */
/** @import { Pintura } from "./modelo.js" */

/** Las semillas de las muestras. Su orden es el número con el que se guarda el
 * acomodo: no se cambia. */
const MUESTRAS = [12, 35, 43, 73, 81, 94, 127];
// De dónde llegan la primera vez (cm), de este lado de la pantalla, y cada
// cuánto (s).
const LLEGA = { x: 0.3, y: 34, z: 36, cada: 0.05 };
const MANO = { alza: 22, ladea: 0.011, tope: 0.4 };
const CERCA = {
  // Lo que ocupa: a lo ancho y a lo alto de la pantalla.
  ancho: 0.76,
  alto: 0.56,
  sube: 0.075,
  // De acostado, a un lado deja lugar para el rótulo.
  cabecea: 0.2,
  tope: 0.75,
  frena: 2.1,
  gira: 9,
};
// La tapa espera a que la cámara libre su vuelta: `libra` es qué tanto llegó.
// Los trompos llegan cuando ya va así de abierta.
const TAPA = { libra: 0.47, llegan: 0.25 };
const NUNCA = -1;

/** @typedef {{ clave: string, nombre: string, armado: Armado, propio: boolean }} Ejemplar */
/**
 * @param {THREE.Scene} escena  aquí va el velo; la caja, donde la ponga quien la usa
 * @param {THREE.PerspectiveCamera} cam
 * @param {boolean} calma  sin vuelos ni rebotes
 * @param {(que: THREE.Texture | THREE.Object3D) => void} sube  manda a la tarjeta de
 *   video una textura, o los programas de un objeto
 */
export function tesoros(escena, cam, calma, sube) {
  const caja = estuche();
  // Lo de adentro se mide en cm de la caja; en el menú va a escala (ADR 0025).
  const { grupo } = caja;
  const oscurece = velo(cam, calma);
  escena.add(oscurece.malla);
  caja.abre(0);

  const todos = armados();
  /** @type {{ p: Pinta, armado: Armado }[]} */
  const fichas = MUESTRAS.map((s) => ({
    p: pintaDe(s),
    armado: todos[s % todos.length],
  }));
  /** @type {(Pieza | null)[]} */
  const piezas = lista(MUESTRAS.length + 1, () => null);
  /** @type {Ejemplar[]} */
  let ejemplares = [];
  /** @type {Pintura | null} */
  let mia = null;
  /** Cómo está cada uno, por su número (ADR 0030). Quien falte está sano.
   * @type {(Estados | undefined)[]} */
  const danos = [];
  /** @type {number[]} */
  let orden = [];
  let abierta = false;
  let pintada = false;
  const tapa = tapaDe(caja, cam, calma);
  const { mira, enCaja, sobre, ...ve } = tino(cam, caja, tapa, piezas);
  /** @type {(paso: "golpe" | "cerrada") => void} */
  let avisa = () => {};
  let cerca = NUNCA;
  let mano = NUNCA;
  const giro = { y: 0, x: 0, vy: 0, vx: 0, suelto: true };
  const dedo = new THREE.Vector3();
  const agarre = new THREE.Vector3();
  const pinta = pinturero(
    fichas.map(({ p }) => p),
    [...caja.texturas, grupo, oscurece.malla],
    sube,
  );
  /** Lo que falta para que llegue otro (s). */
  let turno = 0;
  const lejos = new THREE.Vector3();
  const alReves = new THREE.Quaternion();
  const q = new THREE.Quaternion();
  const e = new THREE.Euler();

  /** De pixeles a la altura de la cámara, de -1 a 1. @type {(y: number) => number} */
  const enAlto = (y) => 1 - (2 * y) / innerHeight;
  /** Pone el que falta, si ya está pintado. @type {(id: number) => void} */
  function llega(id) {
    const piel = id ? pinta.pieles[id - 1] : mia;
    if (!piel) return;
    const { clave, armado } = ejemplares[id];
    const nueva = nace(clave, armar(armado), piel, orden.indexOf(id));
    nueva.modelo.raja(danos[id]);
    const { position: en } = nueva.raiz;
    if (!calma) en.set(en.x * LLEGA.x, LLEGA.y, LLEGA.z);
    grupo.add(nueva.raiz);
    // Alguien ya lo había pedido.
    if (id === cerca) pasa(nueva, "cerca");
    piezas[id] = nueva;
    turno = LLEGA.cada;
  }
  /** El tuyo cambió en el taller: el de antes se va. */
  function quitaMio() {
    const p = piezas[0];
    if (!p) return;
    grupo.remove(p.raiz);
    p.modelo.libera();
    piezas[0] = null;
  }

  const quiere = new THREE.Vector3();
  const rota = new THREE.Quaternion();
  /** Dónde debe estar y cómo. @type {(p: Pieza) => void} */
  function apunta(p) {
    const casa = descansa(p.forma, p.lugar);
    quiere.copy(casa.en);
    rota.copy(casa.rota);
    if (p.como === "mano") {
      quiere.copy(dedo).add(agarre);
      const { ladea, tope } = MANO;
      e.set(
        entre(p.v.z * ladea, -tope, tope),
        0,
        entre(-p.v.x * ladea, -tope, tope),
      );
      rota.premultiply(q.setFromEuler(e));
    } else if (p.como === "cerca") {
      const t = Math.tan((cam.fov * Math.PI) / 360);
      const d = Math.max(
        p.forma.radio / (CERCA.ancho * t * cam.aspect),
        p.forma.alto / 2 / (CERCA.alto * t),
      );
      quiere.set(0, 2 * CERCA.sube * t * d, -d);
      quiere.multiplyScalar(grupo.scale.x).applyMatrix4(cam.matrixWorld);
      grupo.worldToLocal(quiere);
      grupo.getWorldQuaternion(alReves).invert();
      rota.copy(cam.quaternion).premultiply(alReves);
      rota.multiply(q.setFromEuler(e.set(CERCA.cabecea + giro.x, giro.y, 0)));
    } else {
      quiere.y += brinca(p, quiere);
    }
  }
  /** @type {(dt: number) => void} */
  function giraSolo(dt) {
    if (!giro.suelto) return;
    giro.y += giro.vy * dt;
    giro.x = entre(giro.x + giro.vx * dt, -CERCA.tope, CERCA.tope);
    const k = Math.exp(-CERCA.frena * dt);
    giro.vy *= k;
    giro.vx *= k * k;
  }
  return {
    grupo,
    /** @type {(aspecto: number) => Mirada} */
    mirada(aspecto) {
      const { ojo, mira } = mirador(aspecto);
      grupo.updateWorldMatrix(true, false);
      return { ojo: grupo.localToWorld(ojo), mira: grupo.localToWorld(mira) };
    },
    /** `llego`: qué tanto se acercó la cámara, de 0 a 1. `espera`: si hay algo
     * más urgente que pintar; abierta, no. → si sigue pintando.
     * @type {(dt: number, llego: number, espera: boolean) => boolean} */
    avanza(dt, llego, espera) {
      const carga = (abierta || !espera) && pinta.pinta(abierta);
      if (abierta || !espera) pintada = !carga;
      if (!abierta && !llego && !tapa.cuanto()) return carga;
      const paso = tapa.avanza(dt, abierta && llego > TAPA.libra);
      if (paso) avisa(paso);
      turno -= dt;
      const falta = piezas.indexOf(null);
      if (falta >= 0 && turno <= 0 && tapa.cuanto() > TAPA.llegan) llega(falta);
      giraSolo(dt);
      const seVen = tapa.cuanto() > 0;
      for (const p of piezas) {
        if (!p) continue;
        // Con la tapa puesta no se ven: que no cuesten.
        p.raiz.visible = seVen;
        apunta(p);
        persigue(p, quiere, rota, dt, calma);
      }
      const p = piezas[cerca];
      if (p) grupo.localToWorld(lejos.copy(p.raiz.position));
      oscurece.avanza(dt, p ? lejos : null, grupo.scale.x);
      return carga;
    },
    /** Cómo está uno de la caja; sin decir, sano. El tuyo es el 0.
     * @type {(id: number, estados?: Estados) => void} */
    dana(id, estados) {
      danos[id] = estados;
      piezas[id]?.modelo.raja(estados);
    },
    /** Abre la caja con este acomodo. `estados`: cómo está el tuyo.
     * @type {(suyo: { piel: Pintura, armado: Armado, estados?: Estados }, acomodo: number[]) => Ejemplar[]} */
    abre({ piel, armado, estados }, acomodo) {
      abierta = true;
      tapa.abre();
      orden = acomodo;
      const todas = [{ p: piel.pinta, armado }, ...fichas];
      ejemplares = todas.map(({ p, armado: a }, id) => ({
        clave: `${p.semilla} ${p.nombre} ${nombre(a)}`,
        nombre: p.nombre,
        armado: a,
        propio: !id,
      }));
      if (piezas[0]?.clave !== ejemplares[0].clave || mia !== piel) quitaMio();
      mia = piel;
      this.dana(0, estados);
      this.acomoda(acomodo);
      return ejemplares;
    },
    cierra() {
      abierta = false;
      this.mira(NUNCA);
      this.deja();
    },
    /** @type {(acomodo: number[]) => void} */
    acomoda(acomodo) {
      orden = acomodo;
      piezas.forEach((p, id) => {
        if (p) p.lugar = orden.indexOf(id);
      });
    },
    /** Trae uno a la cámara; -1 lo regresa. @type {(id: number) => void} */
    mira(id) {
      if (id === cerca) return;
      pasa(piezas[cerca], "reposo");
      const antes = piezas[cerca];
      antes?.modelo.viste(antes.piel.quieto, antes.piel.bulto);
      pinta.olvida();
      cerca = id;
      if (id < 0) return;
      tapa.abre();
      Object.assign(giro, { x: 0, y: 0, vx: 0, vy: 0, suelto: true });
      pasa(piezas[id], "cerca");
      // El tuyo ya trae la completa.
      if (!id) return;
      pinta.afina(id - 1, (quieto, bulto) =>
        piezas[id]?.modelo.viste(quieto, bulto),
      );
    },
    /** Gira el que se mira (rad). @type {(y: number, x: number) => void} */
    gira(y, x) {
      giro.suelto = false;
      giro.y += y;
      giro.x = entre(giro.x + x, -CERCA.tope, CERCA.tope);
    },
    /** Lo suelta con este vuelo (rad/s). @type {(vy: number, vx: number) => void} */
    suelta(vy, vx) {
      Object.assign(giro, { vy, vx, suelto: true });
    },
    /** Si ese pixel cae en el que se mira. @type {(x: number, y: number) => boolean} */
    sobre(x, y) {
      const p = piezas[cerca];
      return !!p && sobre(p, x, y);
    },
    /** → si ya estaba ahí para tomarlo.
     * @type {(id: number, x: number, y: number) => boolean} */
    toma(id, x, y) {
      const p = piezas[id];
      if (!p) return false;
      mano = id;
      pasa(p, "mano");
      dedo.copy(enCaja(x, y, MANO.alza));
      agarre.copy(p.raiz.position).sub(enCaja(x, y, p.raiz.position.y));
      agarre.y = 0;
      return true;
    },
    /** → sobre qué lugar va, o -1. @type {(x: number, y: number) => number} */
    lleva(x, y) {
      dedo.copy(enCaja(x, y, MANO.alza));
      const i = this.lugarEn(x, y);
      caja.senala(i);
      return i;
    },
    deja() {
      pasa(piezas[mano], "reposo");
      mano = NUNCA;
      caja.senala(NUNCA);
    },
    /** Marca un lugar sin arrastrar; -1, ninguno. */
    senala: caja.senala,
    ...ve,
    /** Qué hacer cuando la tapa pega y cuando ya se quedó cerrada.
     * @type {(f: (paso: "golpe" | "cerrada") => void) => void} */
    alCerrar(f) {
      avisa = f;
    },
    /** → si ahí estaba la tapa para agarrarla. @type {(x: number, y: number) => boolean} */
    tomaTapa: (x, y) => tapa.toma(mira(x, y), enAlto(y)),
    /** @type {(y: number) => void} */
    llevaTapa: (y) => tapa.lleva(enAlto(y)),
    /** → si se va a cerrar. @type {(cuenta: boolean) => boolean} */
    sueltaTapa: (cuenta) => tapa.suelta(cuenta),
    /** La cierra con su peso. */
    bajaTapa: () => tapa.cierra(),
    /** La delata con un cabeceo. */
    cabecea: () => tapa.cabecea(),
    /** Qué tan abierta va, de 0 a 1. */
    abertura: () => tapa.cuanto(),
    /** Cuál va en la mano, o -1. */
    enMano: () => mano,
    /** Cómo está girado el que se mira (rad). */
    girado: () => [giro.y, giro.x],
    /** Si el que se mira ya trae su pintura completa. */
    fina: () => pinta.hayFina(),
    /** Si ya no falta nada por pintar. */
    pintada: () => pintada,
    /** Si ya están todos en su sitio y quietos. */
    quieta: () => tapa.abierta() && piezas.every((p) => p && quieto(p)),
  };
}
/** @typedef {ReturnType<typeof tesoros>} Tesoros */
