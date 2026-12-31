// La caja de los tesoros en el patio (ADR 0021): los trompos recostados en su
// lugar, en la mano o de cerca. Cada uno persigue su sitio con un resorte, y
// así todo se puede interrumpir.
import * as THREE from "three";
import { entre, lista } from "../base/num.js";
import { alturaPiso } from "../fisica/mundo.js";
import { armados, armar, nombre } from "../piezas/catalogo.js";
import { pinta as pintaDe } from "../piezas/pinta.js";
import { bultos } from "./bulto.js";
import { CAJITA, cerillo, etiquetas } from "./cerillos.js";
import { centro, estuche, lugarDe, MEDIO } from "./estuche.js";
import { mirador } from "./mirador.js";
import { brinca, descansa, nace, pasa, persigue, quieto } from "./ejemplar.js";
import { tapa as tapaDe } from "./tapa.js";
import { velo } from "./velo.js";
import { deCorrido } from "./pintura.js";
import { pinturero } from "./pinturero.js";
/** @import { Armado } from "../piezas/catalogo.js" */
/** @import { Puesta } from "./bulto.js" */
/** @import { Pinta } from "../piezas/pinta.js" */
/** @import { Pieza } from "./ejemplar.js" */
/** @import { Mirada } from "./mirador.js" */
/** @import { Pintura } from "./modelo.js" */

/** Las semillas de las muestras. Su orden es el número con el que se guarda el
 * acomodo: no se cambia. */
const MUESTRAS = [12, 35, 43, 73, 81, 94, 127];
/** Dónde está la caja en el patio (cm): atrás de quien mira la portada, en la
 * tierra lisa. */
export const EN = { x: 0, z: 66 };
const ACOSTADA = -Math.PI / 2;
const CERILLOS = [
  [15.6, 12, 0.35],
  [16.2, -8, -0.3],
  [-15.6, -4, 0.2],
  [7, 20.6, 1.75],
  [9.5, 24, 1.2],
  [23, 9, 1.1],
  [25, 1, 0.75],
  [-23, 14, 2],
];
/** Lo que hay alrededor de la caja, desde su centro. @type {Puesta[]} */
const COSAS = [
  {
    que: CAJITA,
    en: [-8.6, 22.6, 1],
    gira: [ACOSTADA, 0, 0.42],
    escala: 1.05,
  },
  // De aquí en adelante solo se ve de acostado.
  { que: CAJITA, en: [-24, 1, 1.5], gira: [ACOSTADA, 0, 0.3], escala: 1.6 },
  ...CERILLOS.map(cerillo),
];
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
// La caja se asienta en la tierra (cm).
const HUNDE = 0.1;
const NUNCA = -1;

/** @typedef {{ clave: string, nombre: string, armado: Armado, propio: boolean }} Ejemplar */
/**
 * @param {THREE.Scene} escena
 * @param {THREE.PerspectiveCamera} cam
 * @param {boolean} calma  sin vuelos ni rebotes
 * @param {(que: THREE.Texture | THREE.Object3D) => void} sube  manda a la tarjeta de
 *   video una textura, o los programas de un objeto
 */
export function tesoros(escena, cam, calma, sube) {
  const base = new THREE.Vector3(EN.x, alturaPiso(EN.x, EN.z) - HUNDE, EN.z);
  const caja = estuche();
  const grupo = new THREE.Group();
  grupo.position.copy(base);
  grupo.add(caja.grupo);
  grupo.add(...deCorrido(bultos(COSAS)), ...etiquetas(COSAS));
  const oscurece = velo(cam, calma);
  escena.add(grupo, oscurece.malla);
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
  /** @type {number[]} */
  let orden = [];
  let abierta = false;
  const tapa = tapaDe(caja, cam, calma);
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
  const rayo = new THREE.Raycaster();
  const plano = new THREE.Plane(new THREE.Vector3(0, 1, 0));
  const aqui = new THREE.Vector3();
  const local = new THREE.Vector3();
  const q = new THREE.Quaternion();
  const e = new THREE.Euler();

  /** @type {(x: number, y: number) => THREE.Ray} */
  function mira(x, y) {
    rayo.setFromCamera(
      new THREE.Vector2((2 * x) / innerWidth - 1, 1 - (2 * y) / innerHeight),
      cam,
    );
    return rayo.ray;
  }
  /** De pixeles a la altura de la cámara, de -1 a 1. @type {(y: number) => number} */
  const enAlto = (y) => 1 - (2 * y) / innerHeight;
  /** Qué punto de la caja está bajo un pixel, a esa altura.
   * @type {(x: number, y: number, alto: number) => THREE.Vector3} */
  function enCaja(x, y, alto) {
    plano.constant = -(base.y + alto);
    mira(x, y).intersectPlane(plano, aqui);
    return aqui.sub(base);
  }
  /** Pone el que falta, si ya está pintado. @type {(id: number) => void} */
  function llega(id) {
    const piel = id ? pinta.pieles[id - 1] : mia;
    if (!piel) return;
    const { clave, armado } = ejemplares[id];
    const nueva = nace(clave, armar(armado), piel, orden.indexOf(id));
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
      const lejos = Math.max(
        p.forma.radio / (CERCA.ancho * t * cam.aspect),
        p.forma.alto / 2 / (CERCA.alto * t),
      );
      quiere.set(0, 2 * CERCA.sube * t * lejos, -lejos);
      quiere.applyMatrix4(cam.matrixWorld).sub(base);
      rota.copy(cam.quaternion);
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
      return { ojo: ojo.add(base), mira: mira.add(base) };
    },
    /** `llego`: qué tanto se acercó la cámara, de 0 a 1. → si sigue pintando.
     * @type {(dt: number, llego: number) => boolean} */
    avanza(dt, llego) {
      grupo.visible = abierta || llego > 0;
      const carga = pinta.pinta(abierta);
      if (!grupo.visible) return carga;
      const paso = tapa.avanza(dt, abierta && llego > TAPA.libra);
      if (paso) avisa(paso);
      turno -= dt;
      const falta = piezas.indexOf(null);
      if (falta >= 0 && turno <= 0 && tapa.cuanto() > TAPA.llegan) llega(falta);
      giraSolo(dt);
      for (const p of piezas) {
        if (!p) continue;
        apunta(p);
        persigue(p, quiere, rota, dt, calma);
      }
      const p = piezas[cerca];
      if (p) local.copy(p.raiz.position).add(base);
      oscurece.avanza(dt, p ? local : null);
      return carga;
    },
    /** Abre la caja con este acomodo.
     * @type {(suyo: { piel: Pintura, armado: Armado }, acomodo: number[]) => Ejemplar[]} */
    abre({ piel, armado }, acomodo) {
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
      if (!p) return false;
      local.copy(p.raiz.position).add(base);
      return mira(x, y).distanceToPoint(local) < p.forma.alto / 2;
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
    /** Mientras la caja se abre o se cierra no hay lugares.
     * @type {(x: number, y: number) => number} */
    lugarEn(x, y) {
      if (!tapa.abierta()) return NUNCA;
      const { x: a, z } = enCaja(x, y, MEDIO.y - 1);
      const i = lugarDe(a, z);
      if (i >= 0) return i;
      // Los de la primera fila se asoman sobre la tapa: también son ellos.
      const asoma = piezas.find((p) => {
        if (p?.como !== "reposo") return false;
        local.copy(p.raiz.position).add(base);
        return mira(x, y).distanceToPoint(local) < p.forma.radio;
      });
      return asoma ? asoma.lugar : NUNCA;
    },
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
    /** Si ahí no hay ni caja ni tapa, solo tierra. @type {(x: number, y: number) => boolean} */
    afuera(x, y) {
      const r = mira(x, y);
      return !caja.toca(r) && !caja.tocaTapa(r);
    },
    /** Qué tan abierta va, de 0 a 1. */
    abertura: () => tapa.cuanto(),
    /** Dónde se ve un lugar (px). @type {(i: number) => { x: number, y: number, w: number, h: number }} */
    marco(i) {
      const c = centro(i);
      const [a, b] = [-1, 1].map((s) => {
        local.set(c.x + s * MEDIO.x, MEDIO.y, c.z + s * MEDIO.z);
        local.add(base).project(cam);
        return [
          ((local.x + 1) / 2) * innerWidth,
          ((1 - local.y) / 2) * innerHeight,
        ];
      });
      return { x: a[0], y: a[1], w: b[0] - a[0], h: b[1] - a[1] };
    },
    /** Cuál va en la mano, o -1. */
    enMano: () => mano,
    /** Cómo está girado el que se mira (rad). */
    girado: () => [giro.y, giro.x],
    /** Si el que se mira ya trae su pintura completa. */
    fina: () => pinta.hayFina(),
    /** Si ya están todos en su sitio y quietos. */
    quieta: () => tapa.abierta() && piezas.every((p) => p && quieto(p)),
  };
}
/** @typedef {ReturnType<typeof tesoros>} Tesoros */
