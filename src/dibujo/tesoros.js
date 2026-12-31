// La caja de los tesoros en el patio (ADR 0021): los trompos recostados en su
// lugar, en la mano o de cerca. Cada uno persigue su sitio con un resorte, y
// así todo se puede interrumpir.
import * as THREE from "three";
import { entre, lista, mezcla } from "../base/num.js";
import { alturaPiso } from "../fisica/mundo.js";
import { armados, armar, nombre } from "../piezas/catalogo.js";
import { pinta as pintaDe } from "../piezas/pinta.js";
import { TINTA } from "../piezas/tintas.js";
import { centro, estuche, lugarDe, MEDIO } from "./estuche.js";
import { mirador } from "./mirador.js";
import { brinca, descansa, nace, pasa, persigue, quieto } from "./ejemplar.js";
import { utileria } from "./patio.js";
import { pinturero } from "./pinturero.js";
/** @import { Armado } from "../piezas/catalogo.js" */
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
/** @type {import("./patio.js").Lugar} */
const COSAS = {
  cajas: [{ en: [-8.6, 1, 22.6], gira: [-Math.PI / 2, 0, 0.42], escala: 1.05 }],
  cerillos: [
    [15.6, 12, 0.35],
    [16.2, -8, -0.3],
    [-15.6, -4, 0.2],
    [7, 20.6, 1.75],
    [9.5, 24, 1.2],
  ],
};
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
const VELO = { opaco: 0.62, detras: 8, lado: 400, rapido: 9 };
// La tapa espera a que la cámara libre su vuelta: `libra` es qué tanto llegó.
const TAPA = { abre: 0.3, cierra: 0.2, libra: 0.47, llegan: 0.25, pasa: 1.9 };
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
  utileria(grupo, COSAS);
  const velo = new THREE.Mesh(
    new THREE.PlaneGeometry(VELO.lado, VELO.lado),
    new THREE.MeshBasicMaterial({
      color: TINTA,
      transparent: true,
      opacity: 0,
      depthWrite: false,
      toneMapped: false,
    }),
  );
  velo.visible = false;
  escena.add(grupo, velo);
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
  let tapa = 0;
  let cerca = NUNCA;
  let mano = NUNCA;
  const giro = { y: 0, x: 0, vy: 0, vx: 0, suelto: true };
  const dedo = new THREE.Vector3();
  const agarre = new THREE.Vector3();
  const pinta = pinturero(
    fichas.map(({ p }) => p),
    [...caja.texturas, grupo, velo],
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
  /** @type {(dt: number) => void} */
  function corre(dt) {
    const p = piezas[cerca];
    const m = /** @type {THREE.MeshBasicMaterial} */ (velo.material);
    const k = calma ? 1 : 1 - Math.exp(-VELO.rapido * dt);
    m.opacity = mezcla(m.opacity, p ? VELO.opaco : 0, k);
    velo.visible = m.opacity > 1 / 100;
    const lejos = p
      ? p.raiz.position.clone().add(base).distanceTo(cam.position)
      : velo.userData.lejos;
    velo.userData.lejos = lejos;
    velo.quaternion.copy(cam.quaternion);
    velo.position
      .set(0, 0, -(lejos + VELO.detras))
      .applyMatrix4(cam.matrixWorld);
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
      const abre = abierta && llego > TAPA.libra;
      const paso = abre ? dt / TAPA.abre : -dt / TAPA.cierra;
      tapa = calma ? Number(abre) : entre(tapa + paso, 0, 1);
      grupo.visible = abierta || llego > 0;
      const carga = pinta.pinta(abierta);
      if (!grupo.visible) return carga;
      // Se pasa tantito y regresa, como una tapa con peso.
      const f = 1 - tapa;
      caja.abre(1 - f * f * (1 - TAPA.pasa * tapa));
      turno -= dt;
      const falta = piezas.indexOf(null);
      if (falta >= 0 && turno <= 0 && tapa > TAPA.llegan) llega(falta);
      giraSolo(dt);
      for (const p of piezas) {
        if (!p) continue;
        apunta(p);
        persigue(p, quiere, rota, dt, calma);
      }
      corre(dt);
      return carga;
    },
    /** Abre la caja con este acomodo.
     * @type {(suyo: { piel: Pintura, armado: Armado }, acomodo: number[]) => Ejemplar[]} */
    abre({ piel, armado }, acomodo) {
      abierta = true;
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
    /** Mientras la caja se abre no hay lugares: todavía se mueven.
     * @type {(x: number, y: number) => number} */
    lugarEn(x, y) {
      if (tapa < 1) return NUNCA;
      const { x: a, z } = enCaja(x, y, MEDIO.y - 1);
      return lugarDe(a, z);
    },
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
    quieta: () => tapa === 1 && piezas.every((p) => p && quieto(p)),
  };
}
/** @typedef {ReturnType<typeof tesoros>} Tesoros */
